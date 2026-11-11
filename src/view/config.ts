/**
 * src/view/config.ts
 *
 * O QUE É
 * A configuração da vault guardada no data.json do plugin (versão de
 * esquema 1): por CSV, as colunas de intenção e as visualizações (a sem nome e as
 * com nome), cada uma com a ordem, as larguras e as escondidas das colunas,
 * a ordem das linhas e o filtro. Valida a configuração lida, entrada por
 * entrada, e faz as mudanças como funções puras.
 *
 * POR QUE EXISTE
 * O que é da vault fica no data.json, que viaja (DEC-11); o arquivo é a
 * verdade, e a configuração só diz como mostrá-lo (R-01). Uma entrada
 * estragada não pode derrubar as outras: ela fica de quarentena, com aviso,
 * e volta ao arquivo intacta na gravação seguinte (R-01, VIS-04).
 *
 * CONTRATO
 * - parseConfig(raw) devolve { config, problems, newer }: config só com as
 *   entradas válidas; problems com o caminho de cada entrada posta de
 *   quarentena; newer quando o schema é maior que SCHEMA (gravado por uma
 *   versão mais nova do plugin noutra máquina): a configuração vem vazia e
 *   não deve ser gravada.
 * - config.quarantine guarda as entradas inválidas como vieram; serialize
 *   as devolve ao arquivo.
 * - A chave "" das visualizações é a visualização padrão; um nome de visualização não é vazio.
 * - displayColumns(view, fileColumns, intents) é a ordem da tela: as citadas
 *   na visualização que existem (no arquivo ou como intenção), depois as do arquivo
 *   não citadas, na ordem do arquivo, depois as intenções não citadas; sem
 *   as escondidas.
 * - As funções de mudança (moveColumn, setWidth, hideColumn, showAll,
 *   setSort, setFilter, addIntent, adoptIntents, renameCsv, saveViewAs,
 *   renameView, deleteView) mudam o objeto recebido e não leem nada de fora.
 * - adoptIntents tira das intenções as colunas que já existem no arquivo,
 *   pela mesma grafia (DEC-41), e devolve as adotadas.
 * - exampleConfig() é o exemplo da versão 1, gerado por estas funções
 *   (VIS-06); invalidExample() é o exemplo com entradas estragadas.
 *
 * DEPENDÊNCIAS
 * Pode importar: view/match, view/sort
 * Não pode importar: obsidian, incisa/transport
 *
 * TESTES
 * tests/config.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seções 4.2 (itens 1, 2, 5 e 6) e 4.4. D-021, D-022.
 *
 * NOTAS PARA IA
 * Um campo novo numa visualização é uma versão nova do esquema só se o plugin
 * antigo não souber ignorá-lo; um campo desconhecido é descartado pela
 * validação, sem quarentena (a versão mais nova grava schema maior).
 * A largura é um número de pixels entre MIN_WIDTH e MAX_WIDTH; fora disso, a
 * coluna volta à largura padrão (não é quarentena: é só uma largura).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): a quarentena é guardada e regravada. Por quê: gravar a
 *   configuração sem ela apagaria a entrada que a pessoa ainda pode
 *   consertar à mão (R-01: nunca perder sem a pessoa ver). Status: ativa.
 * L-02 (2026-11-11): schema maior trava a gravação. Por quê: o plugin velho
 *   noutra máquina, pelo Syncthing, apagaria o que a versão nova sabe
 *   guardar. Status: ativa.
 */

import { isValidFilter, type Filter } from "./match.js";
import { isValidSortKey, type SortKey } from "./sort.js";

export const SCHEMA = 1;
export const DEFAULT_WIDTH = 160;
export const MIN_WIDTH = 40;
export const MAX_WIDTH = 2000;

export interface ColumnSetting {
  name: string;
  width?: number;
}

export interface ViewConfig {
  columns: ColumnSetting[];
  hidden: string[];
  sort: SortKey[];
  filter: Filter | null;
}

export interface CsvConfig {
  intents: string[];
  views: Record<string, ViewConfig>;
}

export interface Quarantined {
  path: string;
  value: unknown;
}

export interface PluginConfig {
  schema: number;
  csvs: Record<string, CsvConfig>;
  quarantine: Quarantined[];
}

export interface ParseResult {
  config: PluginConfig;
  problems: string[];
  newer: boolean;
}

export function emptyConfig(): PluginConfig {
  return { schema: SCHEMA, csvs: {}, quarantine: [] };
}

export function emptyView(): ViewConfig {
  return { columns: [], hidden: [], sort: [], filter: null };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isStringList = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

function parseView(raw: unknown): ViewConfig | null {
  if (!isObject(raw)) return null;
  const columns = raw.columns ?? [];
  const hidden = raw.hidden ?? [];
  const sort = raw.sort ?? [];
  const filter = raw.filter ?? null;
  if (!Array.isArray(columns) || !columns.every((c) => isObject(c) && typeof c.name === "string")) return null;
  if (!isStringList(hidden) || !Array.isArray(sort) || !sort.every(isValidSortKey)) return null;
  if (filter !== null && !isValidFilter(filter)) return null;
  return {
    columns: (columns as Record<string, unknown>[]).map((c) => {
      const width = typeof c.width === "number" && c.width >= MIN_WIDTH && c.width <= MAX_WIDTH ? Math.round(c.width) : undefined;
      return width === undefined ? { name: c.name as string } : { name: c.name as string, width };
    }),
    hidden: [...hidden],
    sort: sort.map((k: SortKey) => ({ column: k.column, ...(k.desc ? { desc: true } : {}), ...(k.values ? { values: [...k.values] } : {}) })),
    filter: filter as Filter | null,
  };
}

export function parseConfig(raw: unknown): ParseResult {
  const config = emptyConfig();
  const problems: string[] = [];
  if (raw === null || raw === undefined) return { config, problems, newer: false };
  if (!isObject(raw)) {
    config.quarantine.push({ path: "", value: raw });
    return { config, problems: [""], newer: false };
  }
  if (typeof raw.schema === "number" && raw.schema > SCHEMA) return { config, problems, newer: true };
  if (Array.isArray(raw.quarantine)) {
    for (const q of raw.quarantine) if (isObject(q) && typeof q.path === "string") config.quarantine.push({ path: q.path, value: q.value });
  }
  const csvs = isObject(raw.csvs) ? raw.csvs : {};
  for (const [path, entry] of Object.entries(csvs)) {
    if (!isObject(entry)) {
      config.quarantine.push({ path: `csvs/${path}`, value: entry });
      problems.push(path);
      continue;
    }
    const csv: CsvConfig = { intents: [], views: {} };
    if (isStringList(entry.intents)) csv.intents = [...new Set(entry.intents.filter((s) => s.trim() !== ""))];
    else if (entry.intents !== undefined) {
      config.quarantine.push({ path: `csvs/${path}/intents`, value: entry.intents });
      problems.push(`${path} (intents)`);
    }
    const views = isObject(entry.views) ? entry.views : {};
    for (const [name, rawView] of Object.entries(views)) {
      const view = parseView(rawView);
      if (view) csv.views[name] = view;
      else {
        config.quarantine.push({ path: `csvs/${path}/views/${name}`, value: rawView });
        problems.push(name === "" ? path : `${path}#${name}`);
      }
    }
    config.csvs[path] = csv;
  }
  return { config, problems, newer: false };
}

/** A forma gravada no data.json (sem chaves vazias nas visualizações). */
export function serialize(config: PluginConfig): Record<string, unknown> {
  const csvs: Record<string, unknown> = {};
  for (const [path, csv] of Object.entries(config.csvs)) {
    if (csv.intents.length === 0 && Object.keys(csv.views).length === 0) continue;
    csvs[path] = { intents: csv.intents, views: csv.views };
  }
  return { schema: SCHEMA, csvs, ...(config.quarantine.length > 0 ? { quarantine: config.quarantine } : {}) };
}

export function csvConfig(config: PluginConfig, path: string): CsvConfig {
  return (config.csvs[path] ??= { intents: [], views: {} });
}

export function viewConfig(config: PluginConfig, path: string, name: string): ViewConfig {
  return (csvConfig(config, path).views[name] ??= emptyView());
}

export function displayColumns(view: ViewConfig, fileColumns: readonly string[], intents: readonly string[]): string[] {
  const known = new Set([...fileColumns, ...intents]);
  const seen = new Set<string>();
  const order: string[] = [];
  const push = (name: string) => {
    if (known.has(name) && !seen.has(name)) {
      seen.add(name);
      order.push(name);
    }
  };
  for (const c of view.columns) push(c.name);
  for (const c of fileColumns) push(c);
  for (const c of intents) push(c);
  const hidden = new Set(view.hidden);
  return order.filter((c) => !hidden.has(c));
}

export function widthOf(view: ViewConfig, column: string): number {
  return view.columns.find((c) => c.name === column)?.width ?? DEFAULT_WIDTH;
}

/** Fixa a ordem mostrada na visualização, guardando as larguras (antes de mover). */
function pinOrder(view: ViewConfig, shown: readonly string[]): void {
  const widths = new Map(view.columns.map((c) => [c.name, c.width]));
  const rest = view.columns.filter((c) => !shown.includes(c.name));
  view.columns = [...shown.map((name) => (widths.get(name) === undefined ? { name } : { name, width: widths.get(name)! })), ...rest];
}

export function moveColumn(view: ViewConfig, shown: readonly string[], from: number, to: number): void {
  if (from < 0 || from >= shown.length || to < 0 || to >= shown.length || from === to) return;
  const order = [...shown];
  const [moved] = order.splice(from, 1);
  order.splice(to, 0, moved!);
  pinOrder(view, order);
}

export function setWidth(view: ViewConfig, column: string, width: number): void {
  const w = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(width)));
  const entry = view.columns.find((c) => c.name === column);
  if (entry) entry.width = w;
  else view.columns.push({ name: column, width: w });
}

export function hideColumn(view: ViewConfig, column: string): void {
  if (!view.hidden.includes(column)) view.hidden.push(column);
}

export function showAll(view: ViewConfig): void {
  view.hidden = [];
}

export function setSort(view: ViewConfig, sort: SortKey[]): void {
  view.sort = sort;
}

export function setFilter(view: ViewConfig, filter: Filter | null): void {
  view.filter = filter;
}

export function addIntent(csv: CsvConfig, column: string): boolean {
  if (column.trim() === "" || csv.intents.includes(column)) return false;
  csv.intents.push(column);
  return true;
}

export function adoptIntents(csv: CsvConfig, fileColumns: readonly string[]): string[] {
  const adopted = csv.intents.filter((c) => fileColumns.includes(c));
  csv.intents = csv.intents.filter((c) => !fileColumns.includes(c));
  return adopted;
}

export function removeIntent(csv: CsvConfig, column: string): void {
  csv.intents = csv.intents.filter((c) => c !== column);
}

export function renameCsv(config: PluginConfig, oldPath: string, newPath: string): boolean {
  const entry = config.csvs[oldPath];
  if (!entry || config.csvs[newPath]) return false;
  config.csvs[newPath] = entry;
  delete config.csvs[oldPath];
  return true;
}

export function saveViewAs(csv: CsvConfig, from: string, name: string): boolean {
  if (name.trim() === "" || csv.views[name]) return false;
  csv.views[name] = structuredClone(csv.views[from] ?? emptyView());
  return true;
}

export function renameView(csv: CsvConfig, from: string, to: string): boolean {
  if (from === "" || to.trim() === "" || !csv.views[from] || csv.views[to]) return false;
  csv.views[to] = csv.views[from]!;
  delete csv.views[from];
  return true;
}

export function deleteView(csv: CsvConfig, name: string): boolean {
  if (name === "" || !csv.views[name]) return false;
  delete csv.views[name];
  return true;
}

export function viewNames(csv: CsvConfig | undefined): string[] {
  return csv ? Object.keys(csv.views).filter((n) => n !== "").sort() : [];
}

/** O exemplo da versão 1 (VIS-06), feito pelas mesmas funções do plugin. */
export function exampleConfig(): Record<string, unknown> {
  const config = emptyConfig();
  const books = csvConfig(config, "Pasta/Livros.csv");
  addIntent(books, "status");
  addIntent(books, "nota");
  adoptIntents(books, ["autor", "ano", "tags", "nota"]);
  const main = viewConfig(config, "Pasta/Livros.csv", "");
  moveColumn(main, displayColumns(main, ["autor", "ano", "tags"], books.intents), 1, 0);
  setWidth(main, "autor", 220);
  hideColumn(main, "tags");
  setSort(main, [{ column: "ano", desc: true }]);
  saveViewAs(books, "", "Lendo");
  const reading = viewConfig(config, "Pasta/Livros.csv", "Lendo");
  setSort(reading, [{ column: "status", values: ["lendo", "a ler", "lido"] }]);
  setFilter(reading, { all: [{ field: "status", op: "ne", value: "lido" }, { any: [{ field: "ano", op: "gte", value: "1960" }, { not: { field: "tags", op: "contains", value: "classico" } }] }] });
  return serialize(config);
}

/** O exemplo inválido (VIS-06): uma visualização e as intenções estragadas, uma visualização boa. */
export function invalidExample(): Record<string, unknown> {
  const good = exampleConfig() as { csvs: Record<string, { views: Record<string, unknown> }> };
  const books = good.csvs["Pasta/Livros.csv"]!;
  return {
    schema: SCHEMA,
    csvs: {
      "Pasta/Livros.csv": { intents: "status", views: { ...books.views, Quebrada: { columns: "autor", filter: { field: "ano", op: "between", value: "1" } } } },
      "Gastos.csv": 7,
    },
  };
}
