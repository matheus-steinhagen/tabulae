/**
 * src/view/project.ts
 *
 * O QUE É
 * A projeção da leitura em memória pela visualização: quais linhas, em que ordem,
 * e quais colunas, em que ordem e com que largura; a busca na tela; e a
 * diferença de colunas entre duas leituras.
 *
 * POR QUE EXISTE
 * A grade trabalha em posições da tela, e a sessão, em linhas e colunas do
 * arquivo. Este módulo é a ponte, puro e testável: a grade nunca filtra nem
 * ordena por conta própria (FRO-04, D-023).
 *
 * CONTRATO
 * - project(table, view, fórmulas, textoDaFórmula, opções) devolve
 *   { rows, columns, prefix, shown, matched, groups, lines, lineOf }: rows
 *   são os índices de linha da tabela que passam no filtro, no teste a mais
 *   (options.where, o filtro do bloco) e na busca
 *   (opções.search, sem acentos nem maiúsculas, em qualquer coluna mostrada:
 *   o Search do Bases), na ordem da visualização, até o limite (view.limit),
 *   sem as dos grupos recolhidos (opções.collapsed); shown tem também essas;
 *   matched é quantas passaram antes do limite. Com view.groupBy, groups são
 *   os grupos na ordem do valor (a regra da ordenação; o grupo sem valor por
 *   último), e lines é a tela com os cabeçalhos (-(g+1)) e lineOf a linha
 *   da tela de cada item de rows (D-052). Com view.groupOrder (a ordem
 *   manual do Bases), os grupos são os da lista, nessa ordem, também os
 *   vazios; as linhas de valor fora da lista saem de tudo, e unlisted traz
 *   os grupos delas (D-057). Cada grupo traz members, as linhas dele; columns são as colunas
 *   mostradas ({ name, file, formula, width }: file -1 fora do arquivo;
 *   formula, o índice da coluna de fórmula, ou -1); prefix são as posições
 *   acumuladas das larguras. O filtro e a ordem veem o texto calculado de
 *   uma coluna de fórmula, como o mostrado.
 * - fieldValue(table, row, campo) é o valor que o filtro vê: a lista como
 *   lista, o texto como texto, undefined numa coluna que não existe.
 * - sortText(table, row, coluna) é o texto que a ordem vê: o da célula como
 *   o arquivo o tem (a lista em JSON), vazio numa coluna que não existe.
 * - findNext(table, projection, texto, de, para trás, textoDaFórmula)
 *   procura, sem acentos nem maiúsculas, o mesmo texto que a busca da barra
 *   vê em cada célula mostrada (o mostrado, o do arquivo, cada item de uma
 *   lista e o calculado de uma coluna de fórmula, D-077), da célula
 *   seguinte em diante, linha por linha, dando a volta; null se não há.
 * - columnChanges(antes, depois, citadas) devolve as colunas novas e as
 *   sumidas (e, das sumidas, as que a visualização cita).
 * - columnChoices(antes, agora, sumida) são as colunas de agora para onde
 *   apontar a citação de uma coluna sumida: a que ficou no lugar dela, se é
 *   nova (a renomeada), depois as outras novas, depois as demais (D-040).
 *
 * DEPENDÊNCIAS
 * Pode importar: data/csv, data/table, view/config, view/match, view/sort
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/project.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seções 4.2 (itens 2, 3, 4, 7 e 8) e 6.2. D-023, D-024,
 * D-030, D-040, D-052, D-057, D-077, D-086.
 *
 * NOTAS PARA IA
 * A projeção é refeita a cada leitura e a cada mudança da visualização; com 30 mil
 * linhas, o filtro e a ordem custam dezenas de milissegundos, o que basta
 * (nunca por quadro de rolagem).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): a busca casa por "contém", sem acentos nem maiúsculas,
 *   e não segue a semântica do filtro. Por quê: FRO-04, rodada 7 (dois
 *   casadores). Status: ativa.
 */

import { normalize } from "../data/csv.js";
import { cellSource, listOf, rowCount, type Table } from "../data/table.js";
import { displayColumns, widthOf, type ViewConfig } from "./config.js";
import { matches, type FieldValue } from "./match.js";
import { sortRows } from "./sort.js";

export interface DisplayColumn {
  name: string;
  file: number;
  formula: number;
  width: number;
}

export interface Projection {
  /** As linhas navegáveis, na ordem da tela (sem as dos grupos recolhidos). */
  rows: number[];
  columns: DisplayColumn[];
  prefix: number[];
  /** As linhas que a visualização mostra, também as dos grupos recolhidos (o SUBTOTAL do rodapé). */
  shown: number[];
  /** Quantas linhas passaram no filtro e na busca, antes do limite. */
  matched: number;
  /** Os grupos, na ordem da tela, ou null sem agrupamento (D-052). */
  groups: Group[] | null;
  /** Na ordem manual, os grupos fora da lista, escondidos (D-057); senão, []. */
  unlisted: Group[];
  /**
   * As linhas da tela com os cabeçalhos dos grupos: cada item >= 0 é o índice em
   * rows; -(g + 1) é o cabeçalho do grupo g. null sem agrupamento (uma linha por item de rows).
   */
  lines: number[] | null;
  /** A linha da tela de cada item de rows (com os cabeçalhos), ou null sem agrupamento. */
  lineOf: number[] | null;
}

export interface Group {
  /** O valor do grupo, como a ordem o vê; "" é o grupo dos sem valor. */
  key: string;
  /** Quantas linhas o grupo tem (também recolhido). */
  size: number;
  collapsed: boolean;
  /** As linhas do grupo, também recolhido (o SUBTOTAL do resumo do grupo, D-057). */
  members: number[];
}

export interface ProjectOptions {
  /** A busca da barra (o Search do Bases): só as linhas com o texto numa coluna mostrada. */
  search?: string;
  /** Os grupos recolhidos, pela chave. */
  collapsed?: ReadonlySet<string>;
  /** Um teste a mais de cada linha, junto (E) com o filtro da visualização: o filtro do bloco (D-086). */
  where?: (row: number) => boolean;
}

export interface Position {
  row: number;
  col: number;
}

export function fieldValue(table: Table, row: number, field: string): FieldValue {
  const col = table.columns.indexOf(field);
  if (col < 0) return undefined;
  return listOf(table, row, col) ?? table.values[col]![row];
}

export function sortText(table: Table, row: number, column: string): string {
  const col = table.columns.indexOf(column);
  return col < 0 ? "" : cellSource(table, row, col);
}

/** O valor de uma coluna de fórmula (o texto calculado), para o filtro e a ordem. */
export type FormulaText = (row: number, index: number) => string;

export function project(
  table: Table,
  view: ViewConfig,
  formulas: readonly string[] = [],
  formulaText: FormulaText = () => "",
  options: ProjectOptions = {},
): Projection {
  const all = Array.from({ length: rowCount(table) }, (_, i) => i);
  const formulaOf = (row: number, field: string): string | undefined => {
    const k = table.columns.includes(field) ? -1 : formulas.indexOf(field);
    return k < 0 ? undefined : formulaText(row, k);
  };
  const byView = view.filter === null ? all : all.filter((row) => matches(view.filter, (field) => fieldValue(table, row, field) ?? formulaOf(row, field)));
  const filtered = options.where ? byView.filter(options.where) : byView;
  const columns = displayColumns(view, table.columns, formulas).map((name) => {
    const file = table.columns.indexOf(name);
    return { name, file, formula: file < 0 ? formulas.indexOf(name) : -1, width: widthOf(view, name) };
  });
  const wanted = normalize(options.search ?? "");
  const hit = (text: string) => normalize(text).includes(wanted);
  const searched =
    wanted === "" ? filtered : filtered.filter((row) => columns.some((c) => searchText(table, row, c, formulaText).some(hit)));
  const textOf = (row: number, column: string) => formulaOf(row, column) ?? sortText(table, row, column);
  const sorted = view.sort.length === 0 ? searched : sortRows(searched, view.sort, textOf);
  // Na ordem manual, o valor fora da lista sai de tudo, como no Bases (D-057).
  const listed = view.groupBy && view.groupOrder ? new Set(view.groupOrder.map((k) => k ?? "")) : null;
  const property = view.groupBy?.property ?? "";
  const unlistedRows = listed ? sorted.filter((row) => !listed.has(textOf(row, property))) : [];
  const kept = listed ? sorted.filter((row) => listed.has(textOf(row, property))) : sorted;
  const shown = view.limit !== undefined && kept.length > view.limit ? kept.slice(0, view.limit) : kept;
  const prefix = [0];
  for (const c of columns) prefix.push(prefix[prefix.length - 1]! + c.width);
  const base = { columns, prefix, shown, matched: kept.length };
  if (!view.groupBy) return { ...base, rows: shown, groups: null, unlisted: [], lines: null, lineOf: null };
  const collapsed = options.collapsed ?? new Set<string>();
  const unlisted = listed ? grouped(unlistedRows, property, false, textOf, new Set(), null).groups : [];
  return { ...base, unlisted, ...grouped(shown, property, view.groupBy.direction === "DESC", textOf, collapsed, view.groupOrder?.map((k) => k ?? "") ?? null) };
}

/** O texto que a busca vê numa célula mostrada: o mostrado, o do arquivo e cada item da lista. */
function searchText(table: Table, row: number, column: DisplayColumn, formulaText: FormulaText): string[] {
  if (column.formula >= 0) return [formulaText(row, column.formula)];
  if (column.file < 0) return [];
  return [table.values[column.file]![row]!, cellSource(table, row, column.file), ...(listOf(table, row, column.file) ?? [])];
}

/**
 * Agrupa as linhas já ordenadas pelo valor de uma coluna (o groupBy do Bases):
 * a ordem dentro do grupo é a da visualização; os grupos seguem a ordem do valor
 * (a mesma regra da ordenação), e o grupo dos sem valor vai por último.
 */
function grouped(
  shown: number[],
  property: string,
  desc: boolean,
  textOf: (row: number, column: string) => string,
  collapsed: ReadonlySet<string>,
  manual: readonly string[] | null,
): { rows: number[]; groups: Group[]; lines: number[]; lineOf: number[] } {
  const members = new Map<string, number[]>();
  for (const row of shown) {
    const key = textOf(row, property);
    const list = members.get(key);
    if (list) list.push(row);
    else members.set(key, [row]);
  }
  let order: string[];
  if (manual) order = [...new Set(manual)];
  else {
    const firsts = [...members].filter(([key]) => key !== "").map(([, list]) => list[0]!);
    order = sortRows(firsts, [{ column: property, ...(desc ? { desc: true } : {}) }], textOf).map((row) => textOf(row, property));
    if (members.has("")) order.push("");
  }
  const rows: number[] = [];
  const lines: number[] = [];
  const lineOf: number[] = [];
  const groups: Group[] = order.map((key, g) => {
    const list = members.get(key) ?? [];
    const isCollapsed = collapsed.has(key);
    lines.push(-(g + 1));
    if (!isCollapsed) {
      for (const row of list) {
        lineOf.push(lines.length);
        lines.push(rows.length);
        rows.push(row);
      }
    }
    return { key, size: list.length, collapsed: isCollapsed, members: list };
  });
  return { rows, groups, lines, lineOf };
}

/** Ctrl+F vê nas células o mesmo texto que a busca da barra (searchText), também nas de fórmula (D-077). */
export function findNext(table: Table, projection: Projection, text: string, from: Position, backward = false, formulaText: FormulaText = () => ""): Position | null {
  const wanted = normalize(text);
  const rows = projection.rows.length;
  const cols = projection.columns.length;
  if (wanted === "" || rows === 0 || cols === 0) return null;
  const total = rows * cols;
  const start = Math.min(from.row, rows - 1) * cols + Math.min(from.col, cols - 1);
  const step = backward ? -1 : 1;
  for (let i = 1; i <= total; i++) {
    const at = (((start + step * i) % total) + total) % total;
    const row = Math.floor(at / cols);
    const col = at % cols;
    if (searchText(table, projection.rows[row]!, projection.columns[col]!, formulaText).some((t) => normalize(t).includes(wanted))) return { row, col };
  }
  return null;
}

export interface ColumnChanges {
  added: string[];
  removed: string[];
  removedCited: string[];
}

export function columnChanges(before: readonly string[], after: readonly string[], cited: readonly string[]): ColumnChanges {
  const added = after.filter((c) => !before.includes(c));
  const removed = before.filter((c) => !after.includes(c));
  return { added, removed, removedCited: removed.filter((c) => cited.includes(c)) };
}

/** As colunas que a visualização cita: na ordem, nas larguras, na ordem das linhas e no filtro. */
export function citedColumns(view: ViewConfig, filterFields: readonly string[]): string[] {
  return [...new Set([...view.columns.map((c) => c.name), ...view.sort.map((k) => k.column), ...filterFields])];
}

export function columnChoices(before: readonly string[], now: readonly string[], column: string): string[] {
  const fresh = now.filter((c) => !before.includes(c));
  const same = now[before.indexOf(column)];
  const first = same !== undefined && fresh.includes(same) ? [same] : [];
  return [...first, ...fresh.filter((c) => !first.includes(c)), ...now.filter((c) => before.includes(c))];
}
