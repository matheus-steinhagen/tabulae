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
 * - footerValue(tabela, linhas, fórmula, valorExtra) calcula a fórmula do
 *   rodapé sobre as linhas dadas (as que a visualização mostra), com as
 *   colunas do arquivo e as de fórmula (pelo valorExtra); [@x] no rodapé
 *   é #REF!.
 * - display(valor, textos) é o texto mostrado: número com até 15 algarismos
 *   significativos e ponto decimal; data como AAAA-MM-DD; verdadeiro e falso
 *   do locale; o erro como o LibreOffice o escreve (Err:522 no ciclo).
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
 * Especificação, seção 6. D-028, D-029.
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
 */

import { DetailedCellError, HyperFormula } from "hyperformula";
import { toA1 } from "./syntax.js";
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
  ) {}

  static build(table: Table, formulas: readonly FormulaDef[]): FormulaSheet {
    const rows = rowCount(table);
    if (formulas.length === 0 || rows === 0) return new FormulaSheet(null, table.columns.length, formulas.map(() => null));
    const names = [...table.columns, ...formulas.map((f) => f.name)];
    const column = (name: string) => names.indexOf(name);
    const broken = formulas.map((f) => (unsupported(f.formula).length > 0 ? "#NAME?" : toA1(f.formula, column, 0, rows) === null ? "#REF!" : null));
    const data: (string | number | null)[][] = [];
    for (let r = 0; r < rows; r++) {
      const line: (string | number | null)[] = table.columns.map((_, c) => cellInput(cellSource(table, r, c)));
      formulas.forEach((f, k) => line.push(broken[k] ? null : `=${toA1(f.formula, column, r, rows)}`));
      data.push(line);
    }
    return new FormulaSheet(HyperFormula.buildFromArray(data, CONFIG), table.columns.length, broken);
  }

  value(row: number, index: number): FormulaValue {
    const broken = this.broken[index];
    if (broken) return { kind: "error", code: broken };
    if (!this.hf) return { kind: "empty" };
    return read(this.hf, this.firstFormula + index, row);
  }

  destroy(): void {
    this.hf?.destroy();
  }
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

/** O rodapé: a fórmula sobre as linhas dadas, com as colunas do arquivo e as extras (de fórmula). */
export function footerValue(table: Table, rows: readonly number[], formula: string, extraColumns: readonly string[], extra: (row: number, name: string) => string): FormulaValue {
  if (unsupported(formula).length > 0) return { kind: "error", code: "#NAME?" };
  const names = [...table.columns, ...extraColumns];
  const translated = toA1(formula, (n) => names.indexOf(n), -1, rows.length);
  if (translated === null) return { kind: "error", code: "#REF!" };
  const data: (string | number | null)[][] = rows.map((r) => [
    ...table.columns.map((_, c) => cellInput(cellSource(table, r, c))),
    ...extraColumns.map((n) => cellInput(extra(r, n))),
  ]);
  const width = names.length;
  if (data.length === 0) data.push(new Array(width).fill(null));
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
    default: return "";
  }
}

/** O texto do número como o LibreOffice o escreve no CSV (15 algarismos significativos). */
export function oracleText(v: FormulaValue): string {
  if (v.kind === "number") return canonicalNumber(v.value);
  if (v.kind === "bool") return v.value ? "TRUE" : "FALSE";
  return display(v, { yes: "TRUE", no: "FALSE" });
}
