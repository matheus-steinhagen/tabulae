/**
 * src/formula/engine.ts
 *
 * O QUE É
 * O motor das fórmulas: monta, a partir da leitura em memória, uma planilha
 * do HyperFormula com as colunas do arquivo e as colunas de fórmula, calcula
 * e devolve o valor de cada célula de fórmula; calcula também o rodapé de
 * uma coluna sobre as linhas que a visualização mostra.
 *
 * POR QUE EXISTE
 * As fórmulas são do tabulae e nunca vão para o CSV (DEC-22). O motor é o
 * HyperFormula, escolhido pela prova eliminatória contra o LibreOffice
 * (ARQ-09, GRA-09); o código que o conhece cabe neste módulo só, para que
 * a troca de motor mexa num lugar (ARQ-09, rodada 7).
 *
 * CONTRATO
 * - withFormulas(tabela, fórmulas, outros) é o outro CSV com as colunas de
 *   fórmula dele no fim, com o valor calculado como texto (a data AAAA-MM-DD,
 *   TRUE/FALSE, o código do erro), para quem o cita (P-04, D-095); guardada
 *   por tabela, fórmulas e outros CSVs.
 * - Uma fórmula com função fora do subconjunto (formula/functions) dá
 *   #NAME?, como o LibreOffice para uma função que não conhece (a tela já a
 *   recusa ao digitar); com coluna que não existe, #REF! (FOR-01).
 * - cellInput(texto) (de formula/fods, D-065) é como um valor do CSV entra
 *   no motor (e no arquivo exportado e no da bateria): vazio é célula vazia; ^-?\d+(\.\d+)?$ é número; AAAA-MM-DD é
 *   data; o resto é texto, nunca interpretado (nem "=", nem "TRUE", nem
 *   "R$ 5").
 * - sheetFor(tabela, fórmulas) devolve a planilha calculada; fica guardada
 *   só a última de cada tabela, com a lista de fórmulas e os outros CSVs
 *   (uma vez por leitura, ARQ-09 rodada 8).
 *   sheet.value(linha, índice) dá o FormulaValue da célula.
 * - footerValue(tabela, visíveis, fórmula, valorExtra) calcula a fórmula do
 *   rodapé sobre todas as linhas do arquivo (SOMA conta todas) e, dentro do
 *   SUBTOTAL, só sobre as visíveis (as que a visualização mostra), como o
 *   LibreOffice com as linhas escondidas pelo filtro (R-05, D-045), com as
 *   colunas do arquivo e as de fórmula (pelo valorExtra); [@x] no rodapé
 *   é #REF!. Com dono (a planilha das fórmulas, ou a tabela sem fórmula), o
 *   resultado fica guardado por dono, fórmula e outros CSVs; com SUBTOTAL,
 *   até 64 conjuntos de visíveis (o total e os grupos): a mesma conta não se refaz a cada
 *   desenho, e a memória não cresce a cada busca (D-075).
 * - A coluna cuja fórmula é inteira IMAGE(x) (o image() do Bases) calcula x
 *   e dá { kind: "image", source: texto de x }; a tela desenha a imagem
 *   (D-051). No rodapé, IMAGE é #NAME?.
 * - display(valor, textos) é o texto mostrado: número com até 15 algarismos
 *   significativos e ponto decimal; data como AAAA-MM-DD; verdadeiro e falso
 *   do locale; o erro como o LibreOffice o escreve (Err:522 no ciclo).
 * - fullText(valor) é o valor calculado completo, sem o arredondamento da
 *   tela: o número com todos os algarismos do double (o mais curto que volta
 *   ao mesmo número); a data com o número de série ao lado; o resto, null
 *   (VAL-06, D-043).
 *
 * DEPENDÊNCIAS
 * Pode importar: formula/syntax, formula/functions, formula/fods, data/table
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/formulaEngine.test.ts; tests/formulaOracle.test.ts (a bateria
 * contra o resultado guardado do LibreOffice).
 *
 * REFERÊNCIAS
 * Especificação, seção 6. D-028, D-029, D-043, D-045, D-051, D-065, D-066, D-075, D-095, D-096.
 *
 * NOTAS PARA IA
 * Este módulo é carregado só por formula/load (import dinâmico): executar
 * o HyperFormula custa ~127 ms no Celeron. Rode npm run oracle depois de
 * mudar a bateria (bench/formulaBattery.ts). A versão do HyperFormula é fixa (portão de
 * atualização, ARQ-09).
 * O motor vê as linhas na ordem do arquivo, nunca na da visualização
 * (ARQ-09).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o texto que não é número nem data entra com o
 *   apóstrofo do HyperFormula (texto puro). Por quê: sem ele, "TRUE",
 *   "$5" e "=x" vindos do CSV virariam booleano, número e fórmula; o valor
 *   é o do arquivo, nunca adivinhado (R-04). Status: ativa.
 * L-02 (2026-11-12): o motor recebe só as colunas do arquivo que as
 *   fórmulas citam, e o rodapé só as que ele cita. Por quê: a medição da
 *   P-15 (bench/formulas.ts) deu 3,9 s para calcular 30 mil linhas com as
 *   cinco colunas do arquivo no Celeron; as colunas não citadas não mudam
 *   nenhum resultado. Status: ativa.
 * L-03 (2026-11-12): a coluna de fórmula que só cita [@x] e só usa funções
 *   célula a célula (ELEMENTWISE) vira uma fórmula de matriz só
 *   (ARRAYFORMULA na primeira linha, o resultado se espalha pelas outras);
 *   as outras seguem uma fórmula por linha. Por quê: no Celeron, 30 mil
 *   linhas com três colunas levaram 2,4 s com uma fórmula por linha e
 *   0,5 s com três de matriz (sondagem de 2026-11-12); as funções que
 *   juntam (SUM, AND…) mudariam de sentido na matriz e ficam de fora. A
 *   bateria contra o LibreOffice confere os dois caminhos. A fórmula sem
 *   nenhuma referência é calculada uma vez, na primeira linha, e vale
 *   para todas, salvo a que outra fórmula cita, que segue por linha
 *   (D-096). Status: ativa.
 */

import { DetailedCellError, HyperFormula } from "hyperformula";
import { functionNames, imageInner, references, renameInside, scan, toA1, toColumnA1, A1, type External } from "./syntax.js";
import { unsupported } from "./functions.js";
import { cellInput } from "./fods.js";
import { buildTable, cellSource, rowCount, type Table } from "../data/table.js";

export interface FormulaDef {
  name: string;
  formula: string;
}

export type FormulaValue =
  | { kind: "number"; value: number; date: boolean }
  | { kind: "text"; value: string }
  | { kind: "bool"; value: boolean }
  | { kind: "error"; code: string }
  | { kind: "image"; source: string }
  | { kind: "empty" };

const CONFIG = {
  licenseKey: "gpl-v3",
  functionArgSeparator: ";",
  decimalSeparator: "." as const,
  thousandSeparator: "" as const,
  dateFormats: ["YYYY-MM-DD"],
  evaluateNullToZero: true,
  precisionRounding: 15,
};


const ERROR_TEXT: Record<string, string> = {
  DIV_BY_ZERO: "#DIV/0!",
  NAME: "#NAME?",
  VALUE: "#VALUE!",
  NUM: "#NUM!",
  NA: "#N/A",
  CYCLE: "Err:522",
  REF: "#REF!",
};

function read(hf: HyperFormula, col: number, row: number): FormulaValue {
  const address = { sheet: 0, col, row };
  const v = hf.getCellValue(address);
  if (v instanceof DetailedCellError) return { kind: "error", code: ERROR_TEXT[v.type] ?? "Err:502" };
  if (v === null || v === "") return { kind: "empty" };
  if (typeof v === "boolean") return { kind: "bool", value: v };
  if (typeof v === "string") return { kind: "text", value: v };
  const type = String(hf.getCellValueDetailedType(address));
  return { kind: "number", value: v, date: type === "NUMBER_DATE" };
}

export class FormulaSheet {
  private constructor(
    private readonly hf: HyperFormula | null,
    private readonly firstFormula: number,
    private readonly broken: (string | null)[],
    private readonly image: boolean[],
    /** A coluna sem referência a coluna: o mesmo valor em toda linha, calculado só na primeira (D-096). */
    private readonly constant: boolean[] = [],
  ) {}

  static build(table: Table, formulas: readonly FormulaDef[], externals: Externals = NO_EXTERNALS): FormulaSheet {
    const rows = rowCount(table);
    const image = formulas.map((f) => imageInner(f.formula) !== null);
    // A fórmula inteira IMAGE(x) calcula ""&(x): o texto de x, e a célula vazia fica
    // vazia (a referência pura daria 0); o valor vira a imagem na leitura (D-051).
    formulas = formulas.map((f) => {
      const inner = imageInner(f.formula);
      return inner === null ? f : { ...f, formula: `""&(${inner})` };
    });
    if (formulas.length === 0 || rows === 0) return new FormulaSheet(null, 0, formulas.map(() => null), image);
    const used = usedColumns(table, formulas.map((f) => f.formula));
    const ext = externalColumns(formulas.map((f) => f.formula), externals, used.length);
    const names = [...used.map((c) => table.columns[c]!), ...ext.columns.map(() => ""), ...formulas.map((f) => f.name)];
    const column = (name: string) => (name === "" ? -1 : names.indexOf(name));
    const broken = formulas.map((f) => (unsupported(f.formula).length > 0 ? "#NAME?" : toA1(f.formula, column, 0, rows, A1, ext.at) === null ? "#REF!" : null));
    // A coluna que outra fórmula cita segue por linha: [@c] e [c] leem todas as linhas dela.
    const cited = new Set(formulas.flatMap((f) => references(f.formula).filter((r) => r.table === undefined).map((r) => r.column)));
    const constant = formulas.map((f, k) => !broken[k] && !cited.has(f.name) && references(f.formula).length === 0);
    const asArray = formulas.map((f, k) => !broken[k] && !constant[k] && elementwise(f.formula));
    const data: (string | number | null)[][] = [];
    // As colunas do outro CSV ficam ao lado, com o tamanho delas (DEC-67); a planilha tem a altura da maior.
    const height = Math.max(rows, ...ext.columns.map((c) => rowCount(c.table)));
    for (let r = 0; r < height; r++) {
      const own = r < rows;
      const line: (string | number | null)[] = used.map((c) => (own ? cellInput(cellSource(table, r, c)) : null));
      for (const c of ext.columns) line.push(r < rowCount(c.table) ? cellInput(cellSource(c.table, r, c.col)) : null);
      formulas.forEach((f, k) => {
        if (broken[k] || !own) line.push(null);
        else if (constant[k]) line.push(r === 0 ? `=${f.formula}` : null);
        else if (asArray[k]) line.push(r === 0 ? `=ARRAYFORMULA(${toColumnA1(f.formula, column, rows)})` : null);
        else line.push(`=${toA1(f.formula, column, r, rows, A1, ext.at)}`);
      });
      data.push(line);
    }
    return new FormulaSheet(HyperFormula.buildFromArray(data, CONFIG), used.length + ext.columns.length, broken, image, constant);
  }

  value(row: number, index: number): FormulaValue {
    const broken = this.broken[index];
    if (broken) return { kind: "error", code: broken };
    if (!this.hf) return { kind: "empty" };
    const v = read(this.hf, this.firstFormula + index, this.constant[index] ? 0 : row);
    if (!this.image[index] || v.kind === "error" || v.kind === "empty") return v;
    const source = display(v, { yes: "TRUE", no: "FALSE" });
    return source === "" ? { kind: "empty" } : { kind: "image", source };
  }

  destroy(): void {
    this.hf?.destroy();
  }
}

/** As funções que valem célula a célula numa fórmula de matriz (L-03). */
const ELEMENTWISE: ReadonlySet<string> = new Set([
  "IF", "IFERROR", "NOT", "ROUND", "ROUNDUP", "ROUNDDOWN", "INT", "ABS", "MOD", "POWER", "SQRT", "LEFT", "RIGHT", "MID", "LEN",
  "UPPER", "LOWER", "TRIM", "DATE", "YEAR", "MONTH", "DAY", "WEEKDAY", "EDATE", "EOMONTH", "ISBLANK",
]);

/** A fórmula por linha que pode virar uma fórmula de matriz da coluna inteira: só [@x] e funções célula a célula. */
function elementwise(formula: string): boolean {
  // Só a referência ([@x]) não é conta: o HyperFormula dá #VALUE! numa matriz que só aponta um intervalo.
  const bare = scan(formula, { ref: () => "" }).trim() === "";
  const refs = references(formula);
  // Sem referência, a matriz teria uma célula só, e o valor cairia só na primeira linha (D-096).
  return !bare && refs.length > 0 && refs.every((r) => r.row) && functionNames(formula).every((n) => ELEMENTWISE.has(n));
}

/** Os índices das colunas do arquivo citadas pelas fórmulas, na ordem do arquivo (L-02). */
function usedColumns(table: Table, formulas: readonly string[]): number[] {
  const cited = new Set(formulas.flatMap((f) => references(f).filter((r) => r.table === undefined).map((r) => r.column)));
  return table.columns.map((_, c) => c).filter((c) => cited.has(table.columns[c]!));
}

/**
 * Os outros CSVs que as fórmulas citam (DEC-67): o nome como está escrito,
 * e a leitura dele, ou null quando o arquivo não existe ou não foi lido.
 */
export type Externals = ReadonlyMap<string, Table | null>;
const NO_EXTERNALS: Externals = new Map();

/**
 * As colunas de outros CSVs citadas, cada uma uma vez, a partir da coluna
 * first da planilha; at é o External de toA1: só as colunas do arquivo do
 * outro CSV contam (as de fórmula dele não, e não há ciclo entre arquivos).
 */
function externalColumns(formulas: readonly string[], externals: Externals, first: number): { columns: { table: Table; col: number }[]; at: External } {
  const columns: { table: Table; col: number }[] = [];
  const index = new Map<string, number>();
  for (const f of formulas) {
    for (const r of references(f)) {
      if (r.table === undefined || r.row) continue;
      const key = `${r.table}\u0000${r.column}`;
      const table = externals.get(r.table);
      const col = table ? table.columns.indexOf(r.column) : -1;
      if (index.has(key) || !table || col < 0) continue;
      index.set(key, columns.length);
      columns.push({ table, col });
    }
  }
  const at: External = (table, column) => {
    const k = index.get(`${table}\u0000${column}`);
    return k === undefined ? null : { col: first + k, rows: rowCount(columns[k]!.table) };
  };
  return { columns, at };
}

/** A última planilha de cada tabela, com a chave dela; a anterior sai da memória ao ser trocada (só a referência: quem ainda a desenha continua lendo). */
const sheets = new WeakMap<Table, { key: string; sheet: FormulaSheet }>();
const tableIds = new WeakMap<Table, number>();
let nextTableId = 1;
const tableId = (t: Table | null) => {
  if (!t) return 0;
  let id = tableIds.get(t);
  if (id === undefined) tableIds.set(t, (id = nextTableId++));
  return id;
};

/**
 * O outro CSV com as colunas de fórmula dele (P-04, D-095): as colunas do
 * arquivo e, depois delas, cada coluna de fórmula com o valor calculado, como
 * a grade o mostra (a data em AAAA-MM-DD, o booleano como TRUE/FALSE, o erro
 * pelo código). Guardada por tabela, fórmulas e outros CSVs: enquanto nada
 * muda, volta a mesma tabela, e a planilha de quem cita não se refaz.
 */
export function withFormulas(table: Table, formulas: readonly FormulaDef[], externals: Externals = NO_EXTERNALS): Table {
  const key = JSON.stringify([formulas, [...externals].map(([n, t]) => [n, tableId(t)])]);
  const last = widened.get(table);
  if (last?.key === key) return last.out;
  const sheet = sheetFor(table, formulas, externals);
  const rows = Array.from({ length: rowCount(table) }, (_, r) => [...table.columns.map((_, c) => cellSource(table, r, c)), ...formulas.map((_, k) => display(sheet.value(r, k), BOOLEAN))]);
  const out = buildTable([...table.columns, ...formulas.map((f) => f.name)], rows);
  widened.set(table, { key, out });
  return out;
}

const BOOLEAN = { yes: "TRUE", no: "FALSE" };
const widened = new WeakMap<Table, { key: string; out: Table }>();

export function sheetFor(table: Table, formulas: readonly FormulaDef[], externals: Externals = NO_EXTERNALS): FormulaSheet {
  const key = JSON.stringify([formulas, [...externals].map(([n, t]) => [n, tableId(t)])]);
  const last = sheets.get(table);
  if (last?.key === key) return last.sheet;
  const sheet = FormulaSheet.build(table, formulas, externals);
  sheets.set(table, { key, sheet });
  return sheet;
}

/** A marca das cópias só com as linhas visíveis, que o SUBTOTAL do rodapé vê (D-045). */
const VISIBLE = "\u0001";

/**
 * O rodapé (R-05, D-045): a fórmula sobre todas as linhas do arquivo, como o
 * SOMA do LibreOffice; dentro do SUBTOTAL, só sobre as linhas visíveis (as
 * da visualização, na ordem dela), como o SUBTOTAL do LibreOffice com as
 * linhas escondidas pelo filtro (S-13).
 */
export function footerValue(
  table: Table,
  visible: readonly number[],
  formula: string,
  extraColumns: readonly string[],
  extra: (row: number, name: string) => string,
  externals: Externals = NO_EXTERNALS,
  owner: object | null = null,
): FormulaValue {
  if (imageInner(formula) !== null || unsupported(formula).length > 0) return { kind: "error", code: "#NAME?" };
  const marked = renameInside(formula, "SUBTOTAL", (c) => c + VISIBLE);
  if (!owner) return computeFooter(table, visible, marked, extraColumns, extra, externals);
  // O SOMA não depende das linhas mostradas; só o SUBTOTAL (D-045). Por dono e
  // fórmula ficam no máximo FOOTER_CAP conjuntos de visíveis (o total e os grupos):
  // a memória não cresce a cada busca.
  const key = JSON.stringify([formula, extraColumns, [...externals].map(([n, t]) => [n, tableId(t)])]);
  const shown = marked === formula ? "" : visible.join(",");
  let byKey = footers.get(owner);
  if (!byKey) footers.set(owner, (byKey = new Map()));
  let byShown = byKey.get(key);
  if (!byShown) byKey.set(key, (byShown = new Map()));
  const hit = byShown.get(shown);
  if (hit) return hit;
  const value = computeFooter(table, visible, marked, extraColumns, extra, externals);
  if (byShown.size >= FOOTER_CAP) byShown.clear();
  byShown.set(shown, value);
  return value;
}

const FOOTER_CAP = 64;
const footers = new WeakMap<object, Map<string, Map<string, FormulaValue>>>();

function computeFooter(table: Table, visible: readonly number[], marked: string, extraColumns: readonly string[], extra: (row: number, name: string) => string, externals: Externals): FormulaValue {
  const cited = new Set(references(marked).filter((r) => r.table === undefined).map((r) => r.column));
  const all = [...table.columns, ...extraColumns.filter((n) => !table.columns.includes(n))];
  const value = (r: number, name: string) => {
    const c = table.columns.indexOf(name);
    return cellInput(c >= 0 ? cellSource(table, r, c) : extra(r, name));
  };
  const plain = all.filter((n) => cited.has(n));
  const shown = all.filter((n) => cited.has(n + VISIBLE));
  const names = [...plain, ...shown.map((n) => n + VISIBLE)];
  const rows = rowCount(table);
  const ext = externalColumns([marked], externals, names.length);
  // As colunas do arquivo aberto têm a altura de antes; a do outro CSV, a dela.
  const own = Math.max(rows, visible.length, 1);
  const height = Math.max(own, ...ext.columns.map((c) => rowCount(c.table)));
  const translated = toA1(marked, (n) => names.indexOf(n), -1, own, A1, ext.at);
  if (translated === null) return { kind: "error", code: "#REF!" };
  const data: (string | number | null)[][] = [];
  for (let k = 0; k < height; k++) {
    data.push([
      ...plain.map((n) => (k < rows ? value(k, n) : null)),
      ...shown.map((n) => (k < visible.length ? value(visible[k]!, n) : null)),
      ...ext.columns.map((c) => (k < rowCount(c.table) ? cellInput(cellSource(c.table, k, c.col)) : null)),
    ]);
  }
  const width = names.length + ext.columns.length;
  data[0] = [...data[0]!, `=${translated}`];
  const hf = HyperFormula.buildFromArray(data, CONFIG);
  try {
    return read(hf, width, 0);
  } finally {
    hf.destroy();
  }
}

function canonicalNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const s = String(Number(n.toPrecision(15)));
  return s === "-0" ? "0" : s;
}

function isoDate(serial: number): string {
  const ms = Date.UTC(1899, 11, 30) + Math.round(serial) * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function display(v: FormulaValue, texts: { yes: string; no: string }): string {
  switch (v.kind) {
    case "number": return v.date ? isoDate(v.value) : canonicalNumber(v.value);
    case "text": return v.value;
    case "bool": return v.value ? texts.yes : texts.no;
    case "error": return v.code;
    case "image": return v.source;
    default: return "";
  }
}

/** O valor completo, sem o arredondamento da tela (VAL-06, D-043); null quando não é número. */
export function fullText(v: FormulaValue): string | null {
  if (v.kind !== "number") return null;
  return v.date ? `${isoDate(v.value)} (${String(v.value)})` : String(v.value);
}
