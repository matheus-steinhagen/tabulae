/**
 * src/formula/fods.ts
 *
 * O QUE É
 * Escreve um .fods (a planilha ODS num XML só, que o LibreOffice abre): os
 * valores do CSV na ordem do arquivo, as colunas de fórmula com as fórmulas
 * vivas em A1 e o rodapé numa linha embaixo. Diz também como um valor do
 * CSV entra numa planilha (cellInput), para o motor e para o arquivo.
 *
 * POR QUE EXISTE
 * A exportação com as fórmulas (FOR-05) começa pelo .fods (DEC-68): sem
 * biblioteca, e o mesmo formato que a bateria manda ao LibreOffice
 * (bench/oracle). O LibreOffice não calcula a referência estruturada
 * (S-16), por isso cada uma vira o A1 absoluto da linha, na ordem do
 * arquivo, nunca na da visualização (FOR-05).
 *
 * CONTRATO
 * - cellInput(texto): vazio é null; ^-?\d+(\.\d+)?$ é número; AAAA-MM-DD é
 *   data (o texto); o resto é texto, com o apóstrofo na frente, nunca
 *   interpretado (L-01 de formula/engine).
 * - dataCell(texto) e formulaCell(fórmulaA1 | null): as células em XML; a
 *   fórmula vai com os nomes do ODF (toOdfNames); null é uma célula vazia.
 * - fodsDocument(folhas) embrulha as folhas (<table:table>) no documento.
 * - exportFods({ name, titles?, header, rows, formulas, footers, hidden })
 *   devolve o documento: a linha 1 é o cabeçalho (o rótulo do nome, quando
 *   há titles, que fica na coluna A sem ser referência; header, as colunas
 *   do arquivo; e os nomes das colunas de fórmula); as linhas do arquivo vêm da 2
 *   em diante; uma linha em hidden vai escondida pelo filtro (o SUBTOTAL do
 *   LibreOffice a deixa de fora, como o do tabulae, D-045); o rodapé, se
 *   houver, é a última linha. A fórmula que cita uma coluna que não existe
 *   vai como o texto #REF!; IMAGE(x) vai como x (o LibreOffice não tem a
 *   imagem do Bases, D-051). Cada outro CSV citado (externals) vai numa
 *   folha a mais, com o nome como está escrito na fórmula, e a referência
 *   aponta a coluna dele lá (DEC-67, D-066).
 *
 * DEPENDÊNCIAS
 * Pode importar: formula/syntax
 * Não pode importar: obsidian, formula/engine
 *
 * TESTES
 * tests/fods.test.ts; a bateria (tests/formulaOracle.test.ts) passa pelo
 * mesmo dataCell e formulaCell.
 *
 * REFERÊNCIAS
 * D-029, D-065, D-066.
 *
 * NOTAS PARA IA
 * Leve de propósito: o plugin o carrega sem o HyperFormula (formula/engine
 * é carregado só quando há fórmula).
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { imageInner, odf, odfRange, odfSheetRange, toA1, toOdfNames, type Addressing, type External } from "./syntax.js";

const NUMBER = /^-?\d+(\.\d+)?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function cellInput(text: string): string | number | null {
  if (text === "") return null;
  if (NUMBER.test(text)) return Number(text);
  if (DATE.test(text)) return text;
  return `'${text}`;
}

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const textCell = (s: string) => `<table:table-cell office:value-type="string"><text:p>${xml(s)}</text:p></table:table-cell>`;

export function dataCell(text: string): string {
  const v = cellInput(text);
  if (v === null) return "<table:table-cell/>";
  if (typeof v === "number") return `<table:table-cell office:value-type="float" office:value="${v}"/>`;
  if (!v.startsWith("'")) return `<table:table-cell table:style-name="date" office:value-type="date" office:date-value="${v}"/>`;
  return textCell(v.slice(1));
}

export const formulaCell = (formula: string | null): string =>
  formula === null ? "<table:table-cell/>" : `<table:table-cell table:formula="${xml(`of:=${toOdfNames(formula)}`)}"/>`;

export function fodsDocument(sheets: string[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<office:document xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:number="urn:oasis:names:tc:opendocument:xmlns:datastyle:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:of="urn:oasis:names:tc:opendocument:xmlns:of:1.2" office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.spreadsheet">
<office:automatic-styles><number:date-style style:name="iso"><number:year number:style="long"/><number:text>-</number:text><number:month number:style="long"/><number:text>-</number:text><number:day number:style="long"/></number:date-style><style:style style:name="date" style:family="table-cell" style:data-style-name="iso"/></office:automatic-styles>
<office:body><office:spreadsheet>${sheets.join("\n")}</office:spreadsheet></office:body></office:document>`;
}

export interface FodsExport {
  name: string;
  /** O nome das linhas, quando o CSV os tem: o rótulo e o nome de cada linha; vai na coluna A, fora das referências. */
  titles?: { label: string; values: string[] };
  header: string[];
  /** As linhas na ordem do arquivo, com o texto de cada coluna de header. */
  rows: string[][];
  formulas: { name: string; formula: string }[];
  /** A fórmula do rodapé de cada coluna (pelo nome). */
  footers: Record<string, string>;
  hidden: ReadonlySet<number>;
  /** Os outros CSVs que as fórmulas citam, cada um numa folha com o nome como está escrito (DEC-67). */
  externals?: { name: string; header: string[]; rows: string[][] }[];
}

/** A linha 1 é o cabeçalho: a linha r do arquivo é a r + 2 da planilha. */
const BELOW_HEADER: Addressing = {
  cell: (c, r) => odf(c, r + 1),
  range: (c, f, l, sheet) => (sheet === undefined ? odfRange(c, f + 1, l + 1) : odfSheetRange(sheet, c, f + 1, l + 1)),
};

const dataSheet = (name: string, header: string[], rows: string[][]) =>
  `<table:table table:name="${xml(name)}"><table:table-row>${header.map(textCell).join("")}</table:table-row>${rows.map((row) => `<table:table-row>${row.map(dataCell).join("")}</table:table-row>`).join("")}</table:table>`;

export function exportFods(e: FodsExport): string {
  const names = [...e.header, ...e.formulas.map((f) => f.name)];
  const lead = e.titles ? 1 : 0;
  const column = (n: string) => {
    const i = names.indexOf(n);
    return i < 0 ? -1 : i + lead;
  };
  const external: External = (table, name) => {
    const x = e.externals?.find((t) => t.name === table);
    const col = x ? x.header.indexOf(name) : -1;
    return x && col >= 0 ? { col, rows: x.rows.length, sheet: x.name } : null;
  };
  const live = (formula: string, row: number) => {
    const a1 = toA1(imageInner(formula) ?? formula, column, row, e.rows.length, BELOW_HEADER, external);
    return a1 === null ? textCell("#REF!") : formulaCell(a1);
  };
  const first = e.titles ? [textCell(e.titles.label)] : [];
  const lines = [`<table:table-row>${[...first, ...names.map(textCell)].join("")}</table:table-row>`];
  e.rows.forEach((row, r) => {
    const hidden = e.hidden.has(r) ? ' table:visibility="filter"' : "";
    const title = e.titles ? [textCell(e.titles.values[r] ?? "")] : [];
    lines.push(`<table:table-row${hidden}>${[...title, ...row.map(dataCell)].join("")}${e.formulas.map((f) => live(f.formula, r)).join("")}</table:table-row>`);
  });
  const footer = [...(e.titles ? ["<table:table-cell/>"] : []), ...names.map((n) => (e.footers[n] === undefined ? "<table:table-cell/>" : live(e.footers[n]!, -1)))];
  if (Object.keys(e.footers).length > 0) lines.push(`<table:table-row>${footer.join("")}</table:table-row>`);
  return fodsDocument([`<table:table table:name="${xml(e.name)}">${lines.join("")}</table:table>`, ...(e.externals ?? []).map((x) => dataSheet(x.name, x.header, x.rows))]);
}
