/**
 * src/formula/xlsx.ts
 *
 * O QUE É
 * Escreve a exportação com as fórmulas num .xlsx, pela SheetJS: as mesmas
 * folhas do .fods (exportSheets), com as referências e as fórmulas na forma
 * do Excel.
 *
 * POR QUE EXISTE
 * A exportação com as fórmulas (FOR-05) começou pelo .fods (DEC-68); o .xlsx
 * vem pela SheetJS (DEC-32), para quem abre a planilha no Excel ou no Google
 * Planilhas. A conta (que célula vai onde, que linha vai escondida, o #REF!)
 * é uma só, a de formula/fods; aqui só muda a escrita (D-073).
 *
 * CONTRATO
 * - exportXlsx(e) devolve os bytes do .xlsx; carrega a SheetJS na primeira
 *   vez (import dinâmico, como o HyperFormula).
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
 *   interpretado (cellInput).
 *
 * DEPENDÊNCIAS
 * Pode importar: formula/fods, formula/syntax
 * Não pode importar: obsidian, formula/engine
 *
 * TESTES
 * tests/xlsx.test.ts (lê de volta o arquivo pela própria SheetJS); conferido
 * no LibreOffice 26.8 do Flatpak.
 *
 * REFERÊNCIAS
 * D-045, D-065, D-066, D-073.
 *
 * NOTAS PARA IA
 * A SheetJS vem do CDN dela (xlsx-0.20.3, Apache-2.0), não do registro do
 * npm, onde o pacote parou na 0.18.5. Usa a build "mini" (xlsx/dist/xlsx.mini.min),
 * que escreve o .xlsx e pesa cerca de um quarto da completa no main.js.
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
  // A build "mini" da SheetJS escreve o .xlsx e pesa um quarto da completa no main.js.
  // Ela é UMD: pelo import do Node, vem em default; pelo pacote do esbuild, também na raiz.
  const loaded = (await import("xlsx/dist/xlsx.mini.min")) as typeof import("xlsx") & { default?: typeof import("xlsx") };
  const X = loaded.default?.utils ? loaded.default : loaded;
  const original = [e.name, ...(e.externals ?? []).map((x) => x.name)];
  const names = sheetNames(original);
  const safe = new Map(original.map((n, i) => [n, names[i]!]));
  const quote = (sheet: string) => `'${(safe.get(sheet) ?? sheet).replace(/'/g, "''")}'!`;
  const excel: Addressing = { cell: a1, range: (c, f, l, sheet) => `${sheet === undefined ? "" : quote(sheet)}${a1Range(c, f, l)}` };
  const book = X.utils.book_new();
  for (const sheet of exportSheets(e, belowHeader(excel))) {
    const ws: import("xlsx").WorkSheet = {};
    let width = 0;
    sheet.rows.forEach((row, r) => {
      width = Math.max(width, row.cells.length);
      row.cells.forEach((cell, c) => {
        const out = xlsxCell(cell);
        if (out) ws[X.utils.encode_cell({ r, c })] = out;
      });
    });
    ws["!ref"] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, sheet.rows.length - 1), c: Math.max(0, width - 1) } });
    ws["!rows"] = sheet.rows.map((row) => (row.hidden ? { hidden: true } : {}));
    X.utils.book_append_sheet(book, ws, safe.get(sheet.name) ?? sheet.name);
  }
  return new Uint8Array(X.write(book, { type: "array", bookType: "xlsx", compression: true }) as ArrayBuffer);
}

function xlsxCell(cell: SheetCell): Record<string, unknown> | null {
  switch (cell.kind) {
    case "empty":
      return null;
    case "text":
      return { t: "s", v: cell.value };
    case "number":
      return { t: "n", v: cell.value };
    case "date":
      return { t: "n", v: serial(cell.value), z: "yyyy-mm-dd" };
    case "formula":
      return { t: "n", f: excelFormula(cell.formula) };
  }
}
