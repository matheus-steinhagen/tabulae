/**
 * src/data/csv.ts
 *
 * O QUE É
 * O formato do arquivo: lê o texto de um CSV (o separador, o cabeçalho, as
 * linhas, a quebra de linha, o BOM e o fim) e escreve de volta, com aspas
 * só onde precisa.
 *
 * POR QUE EXISTE
 * Toda a sintaxe de CSV do tabulae mora aqui, na leitura e na escrita
 * (D-079): o formato da RFC 4180, o separador decidido pela leitura e o
 * cabeçalho de nomes únicos, para o arquivo abrir e voltar igual ao que
 * era (DEC-80).
 *
 * CONTRATO
 * - parseCsv(texto) devolve { kind: "ok", doc } ou { kind: "error", reason }
 *   (reason é chave de locale csv.*): aspas fora da RFC 4180, CR isolado ou
 *   separador que não se decide.
 *   - O separador é a vírgula, o ponto e vírgula ou a tabulação que lê todo
 *     registro com o mesmo número de campos, dois ou mais; só um pode ler
 *     assim. Sem nenhum, o CSV é de uma coluna (a vírgula na escrita).
 *   - O primeiro registro é o cabeçalho. Num CSV de duas colunas ou mais, a
 *     linha vazia ou só com espaços não é registro e sai na escrita seguinte;
 *     as linhas vazias do fim ficam em doc.end e voltam iguais.
 *   - readOnly (chave de locale) quando o cabeçalho tem nome vazio ou dois
 *     nomes iguais na comparação sem acentos nem maiúsculas, ou quando o
 *     arquivo mistura LF e CRLF: o CSV abre, mas não grava.
 * - writeCsv(doc, colunas, células por coluna, linhas) escreve o texto: o
 *   BOM, o cabeçalho e as linhas com a quebra do arquivo, e doc.end.
 * - A regra única das aspas, na escrita: entre aspas quando há aspa, CR, LF
 *   ou o separador; num CSV de uma coluna, também vírgula, ponto e vírgula,
 *   tabulação e o valor vazio; a aspa interna é dobrada.
 * - parseTail(doc, texto) lê só o que veio depois de um texto já lido que
 *   terminava numa quebra (a releitura do arquivo que só cresceu): as linhas
 *   novas e o fim novo, ou null quando a leitura tem de ser inteira.
 * - normalize(texto) é a comparação sem acentos nem maiúsculas: a dos nomes
 *   do cabeçalho, a do filtro e a da busca.
 * - decodeCsv(bytes) é o texto do arquivo em UTF-8 (com o BOM, se houver), ou
 *   null quando os bytes não são UTF-8.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/csv.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 8.2. D-079.
 *
 * NOTAS PARA IA
 * A leitura rápida corta pelo separador a linha que não tem aspa; a que tem
 * segue campo a campo. O separador só é testado entre os que aparecem na
 * primeira linha: um que não aparece no cabeçalho dá um campo só nele e
 * nunca lê o arquivo com dois ou mais.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

export type Separator = "," | ";" | "\t";

export interface CsvDoc {
  bom: boolean;
  separator: Separator;
  eol: "\n" | "\r\n";
  header: string[];
  rows: string[][];
  /** O que vem depois do último registro: a quebra dele e as linhas vazias do fim. */
  end: string;
  readOnly: string | null;
}

/** A comparação de nomes e textos: sem acentos nem maiúsculas (NFD sem as marcas, minúsculas, NFC). */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().normalize("NFC");
}

const CANDIDATES: readonly Separator[] = [",", ";", "\t"];
const BOM = "﻿";

/** kind de cada registro: 0 comum, 1 em branco (só espaços, sem separador), 2 vazio (sem nada). */
type Records = { rows: string[][]; kind: number[]; eols: Set<string> };

/** Os registros com um separador, pela RFC 4180; o texto do erro quando a leitura a quebra. */
function readRecords(text: string, start: number, sep: string): Records | string {
  const rows: string[][] = [];
  const kind: number[] = [];
  const eols = new Set<string>();
  const n = text.length;
  let i = start;
  // A próxima aspa e o próximo CR, procurados de novo só quando ficam para
  // trás: sem nenhum no arquivo, cada linha não varre o resto do texto.
  let quote = text.indexOf('"', i);
  let cr = text.indexOf("\r", i);
  while (i < n) {
    if (quote >= 0 && quote < i) quote = text.indexOf('"', i);
    if (cr >= 0 && cr < i) cr = text.indexOf("\r", i);
    let lineEnd = text.indexOf("\n", i);
    if (lineEnd < 0) lineEnd = n;
    if (cr >= 0 && cr < lineEnd) lineEnd = cr;
    if (quote < 0 || quote >= lineEnd) {
      const line = text.slice(i, lineEnd);
      rows.push(line.split(sep));
      kind.push(line === "" ? 2 : line.trim() === "" && !line.includes(sep) ? 1 : 0);
      i = lineEnd;
    } else {
      const row: string[] = [];
      for (;;) {
        if (text.charCodeAt(i) === 34) {
          let value = "";
          let p = i + 1;
          for (;;) {
            const close = text.indexOf('"', p);
            if (close < 0) return "csv.unclosed_quote";
            value += text.slice(p, close);
            if (text.charCodeAt(close + 1) === 34) {
              value += '"';
              p = close + 2;
              continue;
            }
            i = close + 1;
            break;
          }
          const c = text[i];
          if (i < n && c !== sep && c !== "\r" && c !== "\n") return "csv.text_after_quote";
          row.push(value);
        } else {
          let p = i;
          while (p < n) {
            const c = text[p];
            if (c === sep || c === "\r" || c === "\n") break;
            if (c === '"') return "csv.quote_inside";
            p++;
          }
          row.push(text.slice(i, p));
          i = p;
        }
        if (i < n && text[i] === sep) {
          i++;
          continue;
        }
        break;
      }
      // O registro com aspa nunca é vazio nem em branco.
      rows.push(row);
      kind.push(0);
      quote = text.indexOf('"', i);
    }
    if (i >= n) break;
    if (text[i] === "\r") {
      if (text[i + 1] !== "\n") return "csv.lone_cr";
      eols.add("\r\n");
      i += 2;
    } else {
      eols.add("\n");
      i += 1;
    }
  }
  // As linhas vazias do fim não são registros: ficam no fim do arquivo, como estão.
  let count = rows.length;
  while (count > 0 && kind[count - 1] === 2) count--;
  rows.length = count;
  kind.length = count;
  return { rows, kind, eols };
}

/** O fim do arquivo: o que vem depois do último registro (as quebras finais). */
function endText(text: string, start: number): string {
  let e = text.length;
  while (e > start && (text[e - 1] === "\n" || text[e - 1] === "\r")) e--;
  return text.slice(e);
}

/** O número de campos comum ao cabeçalho e aos registros comuns, ou -1 quando varia. */
function oneWidth(r: Records): number {
  const w = r.rows[0]!.length;
  for (let k = 1; k < r.rows.length; k++) if (r.kind[k] === 0 && r.rows[k]!.length !== w) return -1;
  return w;
}

/** Sem stream, cada decode() recomeça do zero: o mesmo decodificador serve a todo arquivo. */
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

export function decodeCsv(bytes: Uint8Array): string | null {
  try {
    return decoder.decode(bytes);
  } catch {
    return null;
  }
}

export function parseCsv(text: string): { kind: "ok"; doc: CsvDoc } | { kind: "error"; reason: string } {
  const bom = text.startsWith(BOM);
  const start = bom ? 1 : 0;
  const firstBreak = text.slice(start).search(/[\r\n]/);
  const firstLine = text.slice(start, firstBreak < 0 ? undefined : start + firstBreak);
  const tried = new Map<Separator, Records | string>();
  const read = (sep: Separator) => {
    let r = tried.get(sep);
    if (r === undefined) tried.set(sep, (r = readRecords(text, start, sep)));
    return r;
  };
  const inHeader = CANDIDATES.filter((c) => firstLine.includes(c));
  const wide = inHeader.filter((c) => {
    const r = read(c);
    if (typeof r === "string" || r.rows.length === 0) return false;
    return oneWidth(r) >= 2;
  });
  if (wide.length > 1) return { kind: "error", reason: "csv.ambiguous" };
  let separator: Separator = wide[0] ?? ",";
  let records: Records;
  if (wide.length === 1) records = read(separator) as Records;
  else {
    // Uma coluna só: nenhum separador pode partir um registro fora das aspas.
    for (const c of CANDIDATES) {
      const r = read(c);
      if (typeof r === "string") return { kind: "error", reason: r };
      if (r.rows.length > 0 && oneWidth(r) !== 1) return { kind: "error", reason: "csv.inconsistent" };
    }
    separator = ",";
    records = read(",") as Records;
  }
  const eol = records.eols.has("\r\n") && !records.eols.has("\n") ? "\r\n" : "\n";
  if (records.rows.length === 0) return { kind: "ok", doc: { bom, separator, eol, header: [], rows: [], end: text.slice(start), readOnly: null } };
  const header = records.rows[0]!;
  const rows = bodyRows(records, header.length === 1, 1);
  const readOnly = headerProblem(header) ?? (records.eols.size > 1 ? "csv.mixed_breaks" : null);
  return { kind: "ok", doc: { bom, separator, eol, header, rows, end: endText(text, start), readOnly } };
}

/** As linhas de dados: num CSV de duas colunas ou mais, a linha em branco não é registro. */
function bodyRows(r: Records, single: boolean, from: number): string[][] {
  const rows: string[][] = [];
  for (let k = from; k < r.rows.length; k++) if (single || r.kind[k] === 0) rows.push(r.rows[k]!);
  return rows;
}

/** O cabeçalho que não grava: nome vazio, ou dois nomes iguais sem acentos nem maiúsculas. */
function headerProblem(header: readonly string[]): string | null {
  if (header.some((h) => h === "")) return "csv.empty_column_name";
  const seen = new Set<string>();
  for (const h of header) {
    const k = normalize(h);
    if (seen.has(k)) return "csv.repeated_column";
    seen.add(k);
  }
  return null;
}

export function parseTail(doc: CsvDoc, tail: string): { rows: string[][]; end: string } | null {
  const r = readRecords(tail, 0, doc.separator);
  if (typeof r === "string" || [...r.eols].some((e) => e !== doc.eol)) return null;
  const rows = bodyRows(r, doc.header.length === 1, 0);
  return rows.every((row) => row.length === doc.header.length) ? { rows, end: endText(tail, 0) } : null;
}

function quoted(value: string, separator: Separator, single: boolean): string {
  const needs =
    value.includes('"') || value.includes("\n") || value.includes("\r") || value.includes(separator) ||
    (single && (value === "" || value.includes(",") || value.includes(";") || value.includes("\t")));
  return needs ? `"${value.replaceAll('"', '""')}"` : value;
}

export function writeCsv(doc: Pick<CsvDoc, "bom" | "separator" | "eol" | "end">, header: readonly string[], cells: readonly (readonly string[])[], rowCount: number): string {
  if (header.length === 0) return `${doc.bom ? BOM : ""}${doc.end}`;
  const sep = doc.separator;
  const single = header.length === 1;
  const lines = new Array<string>(rowCount + 1);
  lines[0] = header.map((h) => quoted(h, sep, single)).join(sep);
  for (let r = 0; r < rowCount; r++) {
    let line = quoted(cells[0]![r]!, sep, single);
    for (let c = 1; c < header.length; c++) line += sep + quoted(cells[c]![r]!, sep, single);
    lines[r + 1] = line;
  }
  return `${doc.bom ? BOM : ""}${lines.join(doc.eol)}${doc.end}`;
}
