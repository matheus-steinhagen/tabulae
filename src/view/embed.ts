/**
 * src/view/embed.ts
 *
 * O QUE É
 * O texto de um bloco ```tabulae numa nota: as linhas source:, view:,
 * filter:, columns: e limit:, lidas e conferidas, e o filtro do bloco com
 * this.<propriedade> trocado pelo valor da nota.
 *
 * POR QUE EXISTE
 * O bloco embutido mostra uma tabela de CSV dentro de uma nota, só para
 * leitura (DEC-06, EMB-01), com a sintaxe do bloco ```base onde couber;
 * this.<propriedade> é como o Bases cita a nota (F-04). A leitura do texto é
 * pura, testável sem o Obsidian.
 *
 * CONTRATO
 * - parseBlock(texto) devolve { kind: "ok", block } ou
 *   { kind: "error", key, values } (key de locale embed.*):
 *   - source: o CSV, como um link (com ou sem [[ ]] e .csv); obrigatório;
 *   - view: o nome de uma visualização do CSV (vazio é a padrão);
 *   - filter: uma condição por linha "campo op valor", op ==, !=, >, <, >=,
 *     <=, contains; o valor entre aspas, um número, uma palavra ou
 *     this.<propriedade>; "campo exists" e "!campo exists"; várias valem
 *     juntas (E), e juntas com o filtro da visualização;
 *   - columns: a lista de colunas mostradas, separadas por vírgula, na
 *     ordem (sem ela, as da visualização);
 *   - limit: quantas linhas mostrar (padrão DEFAULT_LIMIT).
 *   Linha vazia e linha começada por # são ignoradas.
 * - blockFilter(block, propriedade) devolve o Filter do bloco (null sem
 *   condições), com this.x trocado pelo texto da propriedade da nota (uma
 *   lista vira o primeiro item; ausente vira vazio), ou o erro
 *   embed.bad_filter quando a condição é uma que o incisa recusaria.
 * - splitLink(link) separa o caminho e a visualização (depois do #,
 *   decodificada); viewOfSubpath(subpath) dá o nome da visualização de um
 *   "#Nome". É a regra única do link, da prévia e da grade (D-077).
 * - linkAt(links, linha, coluna) devolve o link do cache da nota (os links
 *   e os embeds que o Obsidian já achou, com a posição) que contém o
 *   cursor, separado em caminho e subcaminho (o que vem depois do #), ou
 *   null (a prévia pelo teclado, GRA-13, D-039).
 *
 * DEPENDÊNCIAS
 * Pode importar: view/match
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/embed.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 7. D-031, D-039, D-077.
 *
 * NOTAS PARA IA
 * Os operadores são os do filtro das visualizações (o where do incisa);
 * nada de expressão nova.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o bloco mostra no máximo DEFAULT_LIMIT linhas, a
 *   menos que limit: diga outro número. Por quê: a nota é lida, não
 *   rolada como a grade; 30 mil linhas numa nota travariam o Celeron, e o
 *   resto está a um clique, na grade. Status: ativa.
 */

import { isValidComparison, type Comparison, type Filter, type Op } from "./match.js";

export const DEFAULT_LIMIT = 100;

export type Operand = { text: string } | { property: string };

export interface BlockCondition {
  field: string;
  op: Op;
  value: Operand | boolean;
}

export interface Block {
  source: string;
  view: string;
  conditions: BlockCondition[];
  columns: string[] | null;
  limit: number;
}

export type BlockError = { kind: "error"; key: string; values: Record<string, string> };

const OPERATORS: [string, Op][] = [["==", "eq"], ["!=", "ne"], [">=", "gte"], ["<=", "lte"], [">", "gt"], ["<", "lt"]];

function operand(text: string): Operand {
  const t = text.trim();
  const quoted = /^"(.*)"$/.exec(t) ?? /^'(.*)'$/.exec(t);
  if (quoted) return { text: quoted[1]! };
  const prop = /^this\.(.+)$/.exec(t);
  if (prop) return { property: prop[1]!.trim() };
  return { text: t };
}

function condition(text: string): BlockCondition | null {
  const exists = /^(!?)\s*(.+?)\s+exists$/.exec(text);
  if (exists) return { field: exists[2]!.trim(), op: "exists", value: exists[1] !== "!" };
  const contains = /^(.+?)\s+contains\s+(.+)$/.exec(text);
  if (contains) return { field: contains[1]!.trim(), op: "contains", value: operand(contains[2]!) };
  for (const [symbol, op] of OPERATORS) {
    const at = text.indexOf(symbol);
    if (at > 0) {
      const field = text.slice(0, at).trim();
      const value = text.slice(at + symbol.length);
      if (field !== "" && value.trim() !== "") return { field, op, value: operand(value) };
    }
  }
  return null;
}

function cleanSource(text: string): string {
  let s = text.trim().replace(/^\[\[/, "").replace(/\]\]$/, "").trim();
  if (s.includes("|")) s = s.slice(0, s.indexOf("|"));
  return /\.csv$/i.test(s) ? s : `${s}.csv`;
}

export function parseBlock(text: string): { kind: "ok"; block: Block } | BlockError {
  const block: Block = { source: "", view: "", conditions: [], columns: null, limit: DEFAULT_LIMIT };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    const m = /^(source|view|filter|columns|limit)\s*:\s*(.*)$/.exec(line);
    if (!m) return { kind: "error", key: "embed.bad_line", values: { line } };
    const value = m[2]!.trim();
    if (m[1] === "source") block.source = value === "" ? "" : cleanSource(value);
    else if (m[1] === "view") block.view = value;
    else if (m[1] === "columns") block.columns = value.split(",").map((c) => c.trim()).filter((c) => c !== "");
    else if (m[1] === "limit") {
      if (!/^\d+$/.test(value) || Number(value) < 1) return { kind: "error", key: "embed.bad_line", values: { line } };
      block.limit = Number(value);
    } else {
      const c = condition(value);
      if (!c) return { kind: "error", key: "embed.bad_filter", values: { filter: value } };
      block.conditions.push(c);
    }
  }
  if (block.source === "") return { kind: "error", key: "embed.no_source", values: {} };
  return { kind: "ok", block };
}

export function blockFilter(block: Block, property: (name: string) => unknown): { kind: "ok"; filter: Filter | null } | BlockError {
  const all: Comparison[] = [];
  for (const c of block.conditions) {
    let value: string | boolean;
    if (typeof c.value === "boolean") value = c.value;
    else if ("text" in c.value) value = c.value.text;
    else {
      const p = property(c.value.property);
      const first = Array.isArray(p) ? p[0] : p;
      value = first === undefined || first === null ? "" : String(first);
    }
    const comparison: Comparison = { field: c.field, op: c.op, value };
    if (!isValidComparison(comparison as unknown as Record<string, unknown>)) {
      return { kind: "error", key: "embed.bad_filter", values: { filter: `${c.field} ${c.op} ${String(value)}` } };
    }
    all.push(comparison);
  }
  return { kind: "ok", filter: all.length === 0 ? null : all.length === 1 ? all[0]! : { all } };
}

/** Um link como o cache de metadados do Obsidian o dá: o alvo e a posição na nota. */
export interface CachedLink {
  link: string;
  position: { start: { line: number; col: number }; end: { line: number; col: number } };
}

/** O link sob o cursor, separado em caminho e subcaminho; null se o cursor não está num link (D-039). */
/**
 * O link de um CSV separado em caminho e visualização (o que vem depois do #,
 * decodificado como o Obsidian o escreve num link Markdown: %20 é espaço). A
 * regra única do link, da prévia e da grade aberta por um link (D-077).
 */
export function splitLink(link: string): { path: string; subpath: string } {
  const hash = link.indexOf("#");
  return hash < 0 ? { path: link, subpath: "" } : { path: link.slice(0, hash), subpath: viewOfSubpath(link.slice(hash)) };
}

/** O nome da visualização num subpath ("#Lendo", ou "Lendo"); o texto que não decodifica fica como está. */
export function viewOfSubpath(subpath: string): string {
  const text = subpath.startsWith("#") ? subpath.slice(1) : subpath;
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function linkAt(links: readonly CachedLink[], line: number, col: number): { path: string; subpath: string } | null {
  const hit = links.find((l) => {
    const { start, end } = l.position;
    const after = line > start.line || (line === start.line && col >= start.col);
    const before = line < end.line || (line === end.line && col <= end.col);
    return after && before;
  });
  return hit ? splitLink(hit.link) : null;
}
