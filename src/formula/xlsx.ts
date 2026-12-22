/**
 * src/formula/xlsx.ts
 *
 * O QUE É
 * Escreve a exportação com as fórmulas num .xlsx: as mesmas folhas do .fods
 * (exportSheets), com as referências e as fórmulas na forma do Excel, nas
 * partes XML do formato e num zip feito aqui (D-094).
 *
 * POR QUE EXISTE
 * A exportação com as fórmulas (FOR-05) começou pelo .fods (DEC-68); o .xlsx
 * é para quem abre a planilha no Excel ou no Google Planilhas (DEC-32). A
 * conta (que célula vai onde, que linha vai escondida, o #REF!) é uma só, a
 * de formula/fods; aqui só muda a escrita. O zip e os XMLs são poucos e
 * fixos: uma biblioteca de planilha (a SheetJS, 267 KB) pesaria mais que o
 * resto do plugin (D-094).
 *
 * CONTRATO
 * - exportXlsx(e) devolve os bytes do .xlsx: cada parte comprimida pelo
 *   CompressionStream("deflate-raw") do navegador, com a data fixa de
 *   1980-01-01 (o mesmo CSV dá os mesmos bytes); o texto em inlineStr, sem a
 *   tabela de textos compartilhados.
 * - excelFormula(a1) passa a fórmula em A1 (como o ODF a escreve, com ; entre
 *   os argumentos) para a do arquivo do Excel: , entre os argumentos; o
 *   prefixo _xlfn. nas funções que o Excel 2007 não tinha (XLOOKUP); e o
 *   SUBTOTAL de código 1 a 11 passa a 101 a 111, porque no Excel só esses
 *   deixam de fora a linha escondida sem filtro, e no tabulae os dois códigos
 *   já dão o mesmo resultado (D-045).
 * - sheetNames(nomes): os nomes das folhas como o Excel aceita (sem
 *   [ ] : * ? / \, até 31 caracteres, sem repetir); a referência a outro CSV
 *   aponta a folha pelo nome assim corrigido ('Pasta_Compras'!B2:B9).
 * - A data do CSV vai como o número de série do Excel, com o formato
 *   aaaa-mm-dd; o número, como número; o texto, como texto, nunca
 *   interpretado (cellInput). O caractere de controle vai como _xHHHH_, e o
 *   _xHHHH_ do texto, como _x005F_xHHHH_, para voltar igual.
 *
 * DEPENDÊNCIAS
 * Pode importar: formula/fods, formula/syntax
 * Não pode importar: obsidian, formula/engine
 *
 * TESTES
 * tests/xlsx.test.ts (lê de volta o arquivo pela SheetJS, que é só dos
 * testes); conferido no LibreOffice 26.8 do Flatpak.
 *
 * REFERÊNCIAS
 * D-045, D-065, D-066, D-094.
 *
 * NOTAS PARA IA
 * Nada de biblioteca de zip ou de planilha no plugin: o que o formato pede
 * está aqui (D-094). O zip não tem Zip64: serve até 4 GB, muito além de um CSV.
 * Os nomes seguros das folhas (sheetNames) saem de uma vez, para a lista
 * inteira: o (2) de um nome repetido depende dos anteriores.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-14): a fórmula vai sem o valor calculado. Por quê: o valor
 *   guardado seria uma segunda conta, a do HyperFormula; o arquivo sem o
 *   calcId da versão do Excel é recalculado ao abrir, e o LibreOffice calcula a
 *   fórmula sem valor (conferido no LibreOffice 26.8). Status: ativa.
 */

import { belowHeader, exportSheets, type FodsExport, type SheetCell } from "./fods.js";
import { a1, a1Range, type Addressing } from "./syntax.js";

/** As funções que o arquivo do Excel escreve com o prefixo das funções novas. */
const XLFN = new Set(["XLOOKUP"]);

export function excelFormula(formula: string): string {
  let out = "";
  let i = 0;
  while (i < formula.length) {
    const c = formula[i]!;
    if (c === '"' || c === "'") {
      // O texto ("…") e o nome de folha ('…') passam como estão; a aspa dobrada é a aspa dentro.
      let j = i + 1;
      while (j < formula.length && !(formula[j] === c && formula[j + 1] !== c)) j += formula[j] === c ? 2 : 1;
      out += formula.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    const fn = /^([A-Za-z][A-Za-z0-9.]*)\s*\(/.exec(formula.slice(i));
    if (fn && !/[A-Za-z0-9_.!]/.test(formula[i - 1] ?? "")) {
      const name = fn[1]!.toUpperCase();
      out += `${XLFN.has(name) ? `_xlfn.${name}` : name}(`;
      i += fn[0].length;
      if (name === "SUBTOTAL") {
        const code = /^\s*(\d+)\s*(?=;)/.exec(formula.slice(i));
        if (code && Number(code[1]) >= 1 && Number(code[1]) <= 11) {
          out += String(Number(code[1]) + 100);
          i += code[0].length;
        }
      }
      continue;
    }
    out += c === ";" ? "," : c;
    i++;
  }
  return out;
}

export function sheetNames(names: readonly string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const base = (name.replace(/[[\]:*?/\\]/g, "_").replace(/^'+|'+$/g, "").trim() || "_").slice(0, 31);
    let candidate = base;
    for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = `${base.slice(0, 31 - String(n).length - 3)} (${n})`;
    used.add(candidate.toLowerCase());
    return candidate;
  });
}

/** O número de série do Excel de uma data AAAA-MM-DD (dias desde 1899-12-30). */
const serial = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y!, m! - 1, d!) / 86_400_000 + 25_569;
};

export async function exportXlsx(e: FodsExport): Promise<Uint8Array> {
  const original = [e.name, ...(e.externals ?? []).map((x) => x.name)];
  const names = sheetNames(original);
  const safe = new Map(original.map((n, i) => [n, names[i]!]));
  const quote = (sheet: string) => `'${(safe.get(sheet) ?? sheet).replace(/'/g, "''")}'!`;
  const excel: Addressing = { cell: a1, range: (c, f, l, sheet) => `${sheet === undefined ? "" : quote(sheet)}${a1Range(c, f, l)}` };
  const sheets = exportSheets(e, belowHeader(excel));
  const list = (f: (i: number) => string) => sheets.map((_, i) => f(i + 1)).join("");
  return zip([
    ["[Content_Types].xml", `<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/>${list((n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${CT}.worksheet+xml"/>`)}</Types>`],
    ["_rels/.rels", rels(`<Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/>`)],
    ["xl/workbook.xml", `<workbook xmlns="${MAIN}" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets>${sheets.map((sh, i) => `<sheet name="${xml(safe.get(sh.name) ?? sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><calcPr fullCalcOnLoad="1"/></workbook>`],
    ["xl/_rels/workbook.xml.rels", rels(`${list((n) => `<Relationship Id="rId${n}" Type="${REL}/worksheet" Target="worksheets/sheet${n}.xml"/>`)}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/>`)],
    ["xl/styles.xml", STYLES],
    ...sheets.map((sheet, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(sheet.rows)]),
  ]);
}

const NS = "http://schemas.openxmlformats.org";
const MAIN = `${NS}/spreadsheetml/2006/main`;
const REL = `${NS}/officeDocument/2006/relationships`;
const CT = "application/vnd.openxmlformats-officedocument.spreadsheetml";
const rels = (body: string) => `<Relationships xmlns="${NS}/package/2006/relationships">${body}</Relationships>`;
// O estilo 1 é o da data (aaaa-mm-dd); o 0, o comum.
const STYLES = `<styleSheet xmlns="${MAIN}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`;

/** O texto dentro do XML (a fórmula, o nome da folha). */
const xml = (text: string) => text.replace(/[&<>"]/g, (c) => `&${{ "&": "amp", "<": "lt", ">": "gt", '"': "quot" }[c]};`);

/**
 * O valor de texto da célula: o caractere que o XML 1.0 não aceita ou não
 * guarda (o de controle, o \r, U+FFFE e U+FFFF) vai como _xHHHH_ (OOXML), e o
 * _xHHHH_ que já está no texto, como _x005F_xHHHH_.
 */
const xstring = (text: string) =>
  xml(text.replace(/_x(?=[0-9A-Fa-f]{4}_)/g, "_x005F_x")).replace(/[\x00-\x08\x0B-\x1F\uFFFE\uFFFF]/g, (c) => `_x${c.charCodeAt(0).toString(16).padStart(4, "0").toUpperCase()}_`);

function sheetXml(rows: readonly { cells: readonly SheetCell[]; hidden?: boolean }[]): string {
  let width = 0;
  const body = rows.map((row, r) => {
    width = Math.max(width, row.cells.length);
    const cells = row.cells.map((cell, c) => cellXml(cell, a1(c, r))).join("");
    return cells || row.hidden ? `<row r="${r + 1}"${row.hidden ? ' hidden="1"' : ""}>${cells}</row>` : "";
  });
  const last = a1(Math.max(0, width - 1), Math.max(0, rows.length - 1));
  return `<worksheet xmlns="${MAIN}"><dimension ref="A1:${last}"/><sheetData>${body.join("")}</sheetData></worksheet>`;
}

function cellXml(cell: SheetCell, ref: string): string {
  switch (cell.kind) {
    case "empty":
      return "";
    case "text":
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xstring(cell.value)}</t></is></c>`;
    case "number":
      return `<c r="${ref}"><v>${cell.value}</v></c>`;
    case "date":
      return `<c r="${ref}" s="1"><v>${serial(cell.value)}</v></c>`;
    case "formula":
      return `<c r="${ref}"><f>${xml(excelFormula(cell.formula))}</f></c>`;
  }
}

/** O pacote zip do .xlsx: cada parte comprimida (deflate), com a data fixa de 1980-01-01. */
async function zip(files: readonly [string, string][]): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const [name, text] of files) {
    const raw = encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${text}`);
    const data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
    const path = encoder.encode(name);
    const common: [number, 2 | 4][] = [[20, 2], [0, 2], [8, 2], [0, 2], [33, 2], [crc32(raw), 4], [data.length, 4], [raw.length, 4], [path.length, 2], [0, 2]];
    const head = le([0x04034b50, 4], ...common);
    central.push(le([0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]), path);
    local.push(head, path, data);
    offset += head.length + path.length + data.length;
  }
  const size = central.reduce((n, b) => n + b.length, 0);
  const parts = [...local, ...central, le([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [offset, 4], [0, 2])];
  const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  let at = 0;
  for (const b of parts) out.set(b, (at += b.length) - b.length);
  return out;
}

/** Os campos do zip, em little-endian. */
function le(...fields: [number, 2 | 4][]): Uint8Array {
  const out = new Uint8Array(fields.reduce((n, [, size]) => n + size, 0));
  const view = new DataView(out.buffer);
  let at = 0;
  for (const [value, size] of fields) {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  }
  return out;
}

let crcTable: Uint32Array | null = null;

function crc32(bytes: Uint8Array): number {
  const table = (crcTable ??= Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n;
  }));
  let c = ~0;
  for (const b of bytes) c = table[(c ^ b) & 255]! ^ (c >>> 8);
  return ~c >>> 0;
}
