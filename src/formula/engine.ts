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
 * - Uma fórmula com função fora do subconjunto (formula/functions) dá
 *   #NAME?, como o LibreOffice para uma função que não conhece (a tela já a
 *   recusa ao digitar); com coluna que não existe, #REF! (FOR-01).
 * - cellInput(texto) é como um valor do CSV entra no motor (e no arquivo da
 *   bateria): vazio é célula vazia; ^-?\d+(\.\d+)?$ é número; AAAA-MM-DD é
 *   data; o resto é texto, nunca interpretado (nem "=", nem "TRUE", nem
 *   "R$ 5").
 * - sheetFor(tabela, fórmulas) devolve a planilha calculada, guardada por
 *   tabela e por lista de fórmulas (uma vez por leitura, ARQ-09 rodada 8).
 *   sheet.value(linha, índice) dá o FormulaValue da célula.
 * - footerValue(tabela, visíveis, fórmula, valorExtra) calcula a fórmula do
 *   rodapé sobre todas as linhas do arquivo (SOMA conta todas) e, dentro do
 *   SUBTOTAL, só sobre as visíveis (as que a visualização mostra), como o
 *   LibreOffice com as linhas escondidas pelo filtro (R-05, D-045), com as
 *   colunas do arquivo e as de fórmula (pelo valorExtra); [@x] no rodapé
 *   é #REF!.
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
 * Pode importar: formula/syntax, formula/functions, grid/table
 * Não pode importar: obsidian, incisa/transport
 *
 * TESTES
 * tests/formulaEngine.test.ts; tests/formulaOracle.test.ts (a bateria
 * contra o resultado guardado do LibreOffice).
 *
 * REFERÊNCIAS
 * Especificação, seção 6. D-028, D-029, D-043, D-045, D-051.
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
 *   bateria contra o LibreOffice confere os dois caminhos. Status: ativa.
 */

import { DetailedCellError, HyperFormula } from "hyperformula";
import { functionNames, imageInner, references, renameInside, scan, toA1, toColumnA1 } from "./syntax.js";
import { unsupported } from "./functions.js";
import { cellSource, rowCount, type Table } from "../grid/table.js";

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

const NUMBER = /^-?\d+(\.\d+)?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const ERROR_TEXT: Record<string, string> = {
  DIV_BY_ZERO: "#DIV/0!",
  NAME: "#NAME?",
  VALUE: "#VALUE!",
  NUM: "#NUM!",
  NA: "#N/A",
  CYCLE: "Err:522",
  REF: "#REF!",
};

export function cellInput(text: string): string | number | null {
  if (text === "") return null;
  if (NUMBER.test(text)) return Number(text);
  if (DATE.test(text)) return text;
  return `'${text}`;
}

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
  ) {}

  static build(table: Table, formulas: readonly FormulaDef[]): FormulaSheet {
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
    const names = [...used.map((c) => table.columns[c]!), ...formulas.map((f) => f.name)];
    const column = (name: string) => names.indexOf(name);
    const broken = formulas.map((f) => (unsupported(f.formula).length > 0 ? "#NAME?" : toA1(f.formula, column, 0, rows) === null ? "#REF!" : null));
    const asArray = formulas.map((f, k) => !broken[k] && elementwise(f.formula));
    const data: (string | number | null)[][] = [];
    for (let r = 0; r < rows; r++) {
      const line: (string | number | null)[] = used.map((c) => cellInput(cellSource(table, r, c)));
      formulas.forEach((f, k) => {
        if (broken[k]) line.push(null);
        else if (asArray[k]) line.push(r === 0 ? `=ARRAYFORMULA(${toColumnA1(f.formula, column, rows)})` : null);
        else line.push(`=${toA1(f.formula, column, r, rows)}`);
      });
      data.push(line);
    }
    return new FormulaSheet(HyperFormula.buildFromArray(data, CONFIG), used.length, broken, image);
  }

  value(row: number, index: number): FormulaValue {
    const broken = this.broken[index];
    if (broken) return { kind: "error", code: broken };
    if (!this.hf) return { kind: "empty" };
    const v = read(this.hf, this.firstFormula + index, row);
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
  return !bare && references(formula).every((r) => r.row) && functionNames(formula).every((n) => ELEMENTWISE.has(n));
}

/** Os índices das colunas do arquivo citadas pelas fórmulas, na ordem do arquivo (L-02). */
function usedColumns(table: Table, formulas: readonly string[]): number[] {
  const cited = new Set(formulas.flatMap((f) => references(f).map((r) => r.column)));
  return table.columns.map((_, c) => c).filter((c) => cited.has(table.columns[c]!));
}

const sheets = new WeakMap<Table, Map<string, FormulaSheet>>();

export function sheetFor(table: Table, formulas: readonly FormulaDef[]): FormulaSheet {
  const key = JSON.stringify(formulas);
  let byKey = sheets.get(table);
  if (!byKey) {
    byKey = new Map();
    sheets.set(table, byKey);
  }
  let sheet = byKey.get(key);
  if (!sheet) {
    sheet = FormulaSheet.build(table, formulas);
    byKey.set(key, sheet);
  }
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
export function footerValue(table: Table, visible: readonly number[], formula: string, extraColumns: readonly string[], extra: (row: number, name: string) => string): FormulaValue {
  if (imageInner(formula) !== null || unsupported(formula).length > 0) return { kind: "error", code: "#NAME?" };
  const marked = renameInside(formula, "SUBTOTAL", (c) => c + VISIBLE);
  const cited = new Set(references(marked).map((r) => r.column));
  const all = [...table.columns, ...extraColumns.filter((n) => !table.columns.includes(n))];
  const value = (r: number, name: string) => {
    const c = table.columns.indexOf(name);
    return cellInput(c >= 0 ? cellSource(table, r, c) : extra(r, name));
  };
  const plain = all.filter((n) => cited.has(n));
  const shown = all.filter((n) => cited.has(n + VISIBLE));
  const names = [...plain, ...shown.map((n) => n + VISIBLE)];
  const rows = rowCount(table);
  const height = Math.max(rows, visible.length, 1);
  const translated = toA1(marked, (n) => names.indexOf(n), -1, height);
  if (translated === null) return { kind: "error", code: "#REF!" };
  const data: (string | number | null)[][] = [];
  for (let k = 0; k < height; k++) {
    data.push([...plain.map((n) => (k < rows ? value(k, n) : null)), ...shown.map((n) => (k < visible.length ? value(visible[k]!, n) : null))]);
  }
  const width = names.length;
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

/** O texto do número como o LibreOffice o escreve no CSV (15 algarismos significativos). */
export function oracleText(v: FormulaValue): string {
  if (v.kind === "number") return canonicalNumber(v.value);
  if (v.kind === "bool") return v.value ? "TRUE" : "FALSE";
  return display(v, { yes: "TRUE", no: "FALSE" });
}
