/**
 * src/view/embed.ts
 *
 * O QUE É
 * O bloco ```tabulae numa nota, já lido como YAML: as chaves source, view,
 * filters, columns e limit, conferidas; e o teste de cada linha da tabela
 * por um filtro do Bases (view/expr), o do bloco junto com o da
 * visualização.
 *
 * POR QUE EXISTE
 * O bloco embutido mostra uma tabela de CSV dentro de uma nota, com a
 * mesma grade do painel, que edita (DEC-06, EMB-01, D-088, D-089), com a
 * sintaxe do bloco ```base: o YAML e o
 * filters com and, or e not (DEC-84). A conferência é pura, testável sem o
 * Obsidian; quem lê o YAML é o Obsidian (parseYaml, em ui/embed).
 *
 * CONTRATO
 * - untab(texto) troca o recuo de cada linha por espaços comuns (o tab por
 *   dois; o espaço não separável e os outros espaços do Unicode por um),
 *   antes de o YAML ser lido.
 * - readBlock(dados do YAML) devolve { kind: "ok", block } ou
 *   { kind: "error", key, values, reason? } (key de locale embed.*; reason,
 *   a chave expr.* do motivo de um filtro não entendido):
 *   - source: o CSV, como um link (com ou sem [[ ]] e .csv; o [[x]] sem
 *     aspas, que o YAML lê como lista dentro de lista, também); obrigatório;
 *   - view: o nome de uma visualização do CSV (vazio é a padrão);
 *   - filters: o filtro do Bases (view/expr, compileFilter): uma expressão,
 *     uma lista delas (todas valem) ou and, or e not recuados; vale junto
 *     com o filtro da visualização;
 *   - columns: as colunas mostradas, na ordem, separadas por vírgula ou em
 *     lista (sem ela, as da visualização);
 *   - limit: quantas linhas mostrar, no lugar do limite da visualização
 *     (sem ele, o da visualização; D-088).
 *   Outra chave é erro (embed.bad_key), com as chaves que valem.
 * - filterWhere(filtro, tabela, fórmulas, texto da fórmula, tipo da coluna,
 *   nota, host) devolve o teste de cada linha: a coluna pelo tipo dela no
 *   Obsidian (expr.fromText), a coluna de fórmula pelo texto calculado; um
 *   escopo só, trocado de linha a linha, sem objeto novo por linha. É o
 *   único caminho do filtro, o da visualização e o do bloco (D-093).
 * - splitLink(link) separa o caminho e a visualização (depois do #,
 *   decodificada); viewOfSubpath(subpath) dá o nome da visualização de um
 *   "#Nome". É a regra única do link, da prévia e da grade (D-077).
 * - linkAt(links, linha, coluna) devolve o link do cache da nota (os links
 *   e os embeds que o Obsidian já achou, com a posição) que contém o
 *   cursor, separado em caminho e subcaminho (o que vem depois do #), ou
 *   null (a prévia pelo teclado, GRA-13, D-039).
 *
 * DEPENDÊNCIAS
 * Pode importar: view/expr, data/table
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/embed.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 7. DEC-84, DEC-89. D-039, D-077, D-086, D-088, D-089, D-093.
 *
 * NOTAS PARA IA
 * O filtro é o do Bases, nunca uma sintaxe própria; a antiga filter: de uma
 * linha saiu sem leitura de compatibilidade (DEC-84).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o bloco mostra no máximo DEFAULT_LIMIT linhas, a
 *   menos que limit: diga outro número. Por quê: a nota é lida, não
 *   rolada como a grade; 30 mil linhas numa nota travariam o Celeron, e o
 *   resto está a um clique, na grade. Status: revogada → D-088 (o bloco é a
 *   grade, que desenha só o que se vê e rola; sem limit, todas as linhas,
 *   como no Bases).
 */

import { listOf, type Table } from "../data/table.js";
import { compileFilter, fromText, testFilter, type ExprHost, type FileInfo, type Filter, type RowScope, type Value } from "./expr.js";

const KEYS = ["source", "view", "filters", "columns", "limit"];

export interface Block {
  source: string;
  view: string;
  filters: Filter | null;
  columns: string[] | null;
  /** null: sem limite próprio, vale o da visualização. */
  limit: number | null;
}

export type BlockError = { kind: "error"; key: string; values: Record<string, string>; reason?: { key: string; values: Record<string, string> } };

function cleanSource(text: string): string {
  let s = text.trim().replace(/^\[\[/, "").replace(/\]\]$/, "").trim();
  if (s.includes("|")) s = s.slice(0, s.indexOf("|"));
  return /\.csv$/i.test(s) ? s : `${s}.csv`;
}

/**
 * O recuo vira espaço comum: o tab, dois espaços (o editor do Obsidian recua
 * com tab por padrão); o espaço não separável e os outros espaços do
 * Unicode (o texto copiado de uma página ou de um chat), um. O YAML só
 * aceita o espaço comum no recuo (D-086).
 */
export function untab(text: string): string {
  return text.replace(/^[ \t\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]+/gm, (indent) => indent.replace(/\t/g, "  ").replace(/[\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]/g, " "));
}

/** O texto de um valor simples do YAML; o [[x]] sem aspas chega como [["x"]]. */
function scalar(v: unknown): string | null {
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v) && v.length === 1 && Array.isArray(v[0]) && v[0].length === 1 && typeof v[0][0] === "string") return v[0][0];
  return null;
}

export function readBlock(data: unknown): { kind: "ok"; block: Block } | BlockError {
  const block: Block = { source: "", view: "", filters: null, columns: null, limit: null };
  if (data === null || data === undefined) return { kind: "error", key: "embed.no_source", values: {} };
  if (typeof data !== "object" || Array.isArray(data)) return { kind: "error", key: "embed.bad_key", values: { key: String(data), keys: KEYS.join(", ") } };
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (!KEYS.includes(key)) return { kind: "error", key: "embed.bad_key", values: { key, keys: KEYS.join(", ") } };
    if (value === null || value === undefined) continue;
    const bad: BlockError = { kind: "error", key: "embed.bad_value", values: { key } };
    if (key === "source") {
      const text = scalar(value);
      if (text === null) return bad;
      block.source = text.trim() === "" ? "" : cleanSource(text);
    } else if (key === "view") {
      const text = scalar(value);
      if (text === null) return bad;
      block.view = text.trim();
    } else if (key === "columns") {
      const items = typeof value === "string" ? value.split(",") : Array.isArray(value) ? value.map((v) => scalar(v) ?? "") : null;
      if (items === null) return bad;
      block.columns = items.map((c) => c.trim()).filter((c) => c !== "");
    } else if (key === "limit") {
      if (typeof value !== "number" || !Number.isInteger(value) || value < 1) return bad;
      block.limit = value;
    } else {
      const compiled = compileFilter(value);
      if (compiled.kind === "error") {
        return { kind: "error", key: "embed.bad_filter", values: { filter: compiled.statement }, reason: { key: `expr.${compiled.code}`, values: compiled.args } };
      }
      block.filters = compiled.filter;
    }
  }
  if (block.source === "") return { kind: "error", key: "embed.no_source", values: {} };
  return { kind: "ok", block };
}

/** O teste de cada linha da tabela por um filtro (o do bloco e o da visualização); lança ExprError quando a expressão não se avalia. */
export function filterWhere(
  filter: Filter,
  table: Table,
  formulas: readonly string[],
  formulaText: (row: number, k: number) => string,
  typeOf: (column: string) => string | null,
  self: FileInfo | null,
  host: ExprHost,
): (row: number) => boolean {
  const types = table.columns.map(typeOf);
  let row = 0;
  const scope: RowScope = {
    column: (name) => {
      const col = table.columns.indexOf(name);
      if (col < 0) return undefined;
      const items = listOf(table, row, col);
      if (items) return items.map((i): Value => fromText(i));
      return fromText(table.values[col]![row]!, types[col]!);
    },
    formula: (name) => {
      const k = table.columns.includes(name) ? -1 : formulas.indexOf(name);
      return k < 0 ? undefined : fromText(formulaText(row, k));
    },
    self,
    host,
  };
  return (r) => {
    row = r;
    return testFilter(filter, scope);
  };
}

/** Um link como o cache de metadados do Obsidian o dá: o alvo e a posição na nota. */
interface CachedLink {
  link: string;
  position: { start: { line: number; col: number }; end: { line: number; col: number } };
}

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

/** O link sob o cursor, separado em caminho e subcaminho; null se o cursor não está num link (D-039). */
export function linkAt(links: readonly CachedLink[], line: number, col: number): { path: string; subpath: string } | null {
  const hit = links.find((l) => {
    const { start, end } = l.position;
    const after = line > start.line || (line === start.line && col >= start.col);
    const before = line < end.line || (line === end.line && col <= end.col);
    return after && before;
  });
  return hit ? splitLink(hit.link) : null;
}
