/**
 * src/view/config.ts
 *
 * O QUE É
 * A configuração da vault guardada no data.json do plugin (versão de
 * esquema 1): por CSV, as colunas de intenção, as colunas de fórmula e as
 * visualizações (a sem nome e as com nome), cada uma com a ordem, as
 * larguras e as escondidas das colunas, a ordem das linhas, o filtro e o
 * rodapé. Valida a configuração lida, entrada por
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
 *   versão mais nova do plugin noutra máquina), ou o formulaSyntax é maior
 *   que o SYNTAX_VERSION do analisador (FOR-03, D-062): a configuração vem
 *   vazia e não deve ser gravada. serialize grava o formulaSyntax.
 * - config.quarantine guarda as entradas inválidas como vieram; serialize
 *   as devolve ao arquivo.
 * - A chave "" das visualizações é a visualização padrão; um nome de visualização não é vazio.
 * - displayColumns(view, fileColumns, intents, formulas) é a ordem da tela:
 *   as citadas na visualização que existem (no arquivo, como intenção ou
 *   como fórmula), depois as do arquivo não citadas, na ordem do arquivo,
 *   depois as intenções e as fórmulas não citadas; sem as escondidas.
 * - renameColumnInCsv(csv, de, para) troca a coluna de pela para em toda a
 *   configuração do CSV: em cada visualização (ordem, larguras, escondidas,
 *   ordem das linhas, filtro, rodapé, inclusive dentro das fórmulas do
 *   rodapé, e o agrupamento), nas colunas de fórmula (o nome e a fórmula) e nas intenções; devolve
 *   se algo mudou (D-040).
 * - csv.formulas: [{ name, formula }], a fórmula na forma canônica (FOR-03,
 *   FOR-06); view.footer: { coluna: fórmula canônica } (DEC-22).
 * - view.groupOrder: a ordem manual dos grupos (null é o sem valor; o valor
 *   fora da lista fica escondido), só com groupBy; setGroupOrder (D-057).
 * - view.groupBy: { property, direction: "ASC" | "DESC" } e view.limit
 *   (inteiro > 0), com os nomes do Bases (DEC-55, D-052); setGroupBy e
 *   setLimit (null tira). view.rowHeight: "medium", "tall" ou "extra" (2×,
 *   4×, 8× a baixa, que é sem a chave; o rowHeight do Bases, D-053);
 *   rowHeightFactor e setRowHeight. view.follow: true é seguir as linhas
 *   novas (sem a chave, desligado); setFollow (D-061).
 * - view.type: "cards", "list" ou "kanban" (sem a chave, a tabela; o type
 *   do Bases); os cartões: cardSize (50 a 800), image (a coluna da capa),
 *   imageFit ("contain"; sem a chave, cortar), imageAspectRatio (0,25 a 2,5)
 *   (D-054); setViewType e setCardOptions (o padrão do Bases tira a chave).
 *   A lista: markers ("number" ou "none"; sem a chave, o marcador),
 *   indentProperties (true), separator (texto; sem a chave, ", ") (D-055);
 *   setListOptions. O kanban: columnWidth (200 a 500; sem a chave, 280) e as
 *   mesmas chaves da capa, com a proporção padrão 0,5 (D-056);
 *   setKanbanOptions.
 *   setFormula(csv, nome, fórmula, colunas do arquivo) cria ou troca (false
 *   se o nome é vazio, do arquivo ou de uma intenção); removeFormula;
 *   setFooter(view, coluna, fórmula ou null).
 * - As funções de mudança (moveColumn, setWidth, hideColumn, showAll,
 *   addIntent, adoptIntents, renameCsv, saveViewAs,
 *   renameView, deleteView) mudam o objeto recebido e não leem nada de fora.
 * - adoptIntents tira das intenções as colunas que já existem no arquivo,
 *   pela mesma grafia (DEC-41), e devolve as adotadas.
 * - exampleConfig() é o exemplo da versão 1, gerado por estas funções
 *   (VIS-06); invalidExample() é o exemplo com entradas estragadas.
 *
 * - rewriteExternal(config, reescrever) troca, em todas as fórmulas e rodapés,
 *   as referências a outros CSVs (a renomeação do CSV e da coluna, D-066).
 * - columnOrder é a ordem de displayColumns com as escondidas no lugar delas;
 *   setShown, hideAll e setColumnOrder servem o menu Propriedades (D-067).
 * - csv.order é a ordem das visualizações ("" é a sem nome); viewOrder a
 *   completa (as que faltam, a sem nome primeiro e as outras em ordem
 *   alfabética), e a primeira é a padrão (defaultView). saveViewAs e addView
 *   põem a nova no fim; renameView mantém a posição; deleteView e moveView
 *   regravam a ordem; freeViewName dá "Base", "Base 2"…; a sem nome se renomeia
 *   e se apaga como as outras, e só a última que sobra não se apaga (D-068).
 *
 * DEPENDÊNCIAS
 * Pode importar: view/match, view/sort, view/cards, formula/syntax
 * Não pode importar: obsidian, incisa/transport
 *
 * TESTES
 * tests/config.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seções 4.2 (itens 1, 2, 5 e 6), 4.4 e 6.2. D-021, D-022,
 * D-030, D-040, D-052, D-053, D-054, D-055, D-056, D-057, D-061, D-062, D-066,
 * D-067, D-068, D-078.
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
 * L-03 (2026-11-11): as fórmulas e o rodapé entram no esquema 1, como campos
 *   opcionais. Por quê: o plugin viaja com o .obsidian pelo Syncthing
 *   (DEC-14), então as máquinas têm a mesma versão; um plugin da fase 4 que
 *   gravasse descartaria as fórmulas, e o risco foi aceito para não migrar
 *   os exemplos (P-10). Status: ativa.
 */

import { isValidFilter, type Filter } from "./match.js";
import { isValidSortKey, type SortKey } from "./sort.js";
import { CARD_DEFAULTS, CARD_LIMITS, KANBAN_DEFAULTS, KANBAN_LIMITS, LIST_DEFAULTS } from "./cards.js";
import { renameExternal, renameReference, SYNTAX_VERSION, type Reference } from "../formula/syntax.js";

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
  footer?: Record<string, string>;
  /** Agrupar por uma coluna (o groupBy do Bases, D-052). */
  groupBy?: GroupBy;
  /**
   * A ordem manual dos grupos (o groupOrder do Bases, D-057): os grupos mostrados,
   * nessa ordem; null é o grupo sem valor. O valor fora da lista fica escondido.
   */
  groupOrder?: (string | null)[];
  /** Quantas linhas mostrar, no máximo (o limit do Bases, D-052). */
  limit?: number;
  /** A altura das linhas da tabela; sem ela, a baixa (o rowHeight do Bases, D-053). */
  rowHeight?: "medium" | "tall" | "extra";
  /** O tipo da visualização (o type do Bases); sem ele, a tabela (D-054). */
  type?: "cards" | "list" | "kanban";
  /** Os cartões (D-054): a largura desejada, a coluna da capa, caber em vez de cortar, a proporção. */
  cardSize?: number;
  image?: string;
  imageFit?: "contain";
  imageAspectRatio?: number;
  /** O kanban (D-056): a largura das colunas. */
  columnWidth?: number;
  /** A lista (D-055): os marcadores, as propriedades indentadas, o separador. */
  markers?: "number" | "none";
  indentProperties?: true;
  separator?: string;
  /** Seguir as linhas novas: abre no fim e, no fim, acompanha o que chega (DEC-66, D-061). */
  follow?: true;
}

export const VIEW_TYPES: readonly ("table" | "cards" | "list" | "kanban")[] = ["table", "cards", "list", "kanban"];

/** As alturas do Bases: baixa (sem a chave), média (2×), alta (4×) e extra (8×) (D-053). */
export const ROW_HEIGHTS: readonly ("short" | "medium" | "tall" | "extra")[] = ["short", "medium", "tall", "extra"];

export function rowHeightFactor(height: ViewConfig["rowHeight"]): number {
  return height === "medium" ? 2 : height === "tall" ? 4 : height === "extra" ? 8 : 1;
}

/** Troca o tipo da visualização; "table" tira a chave (D-054). */
export function setViewType(view: ViewConfig, type: (typeof VIEW_TYPES)[number]): void {
  if (type === "table") delete view.type;
  else view.type = type;
}

/** Grava a chave, ou a tira quando o valor é o padrão do Bases: a regra única das opções (D-054). */
function setOrDefault<K extends keyof ViewConfig>(view: ViewConfig, key: K, value: ViewConfig[K], byDefault: ViewConfig[K]): void {
  if (value === byDefault) delete view[key];
  else view[key] = value;
}

/** A capa, comum aos cartões e ao kanban: a coluna da imagem, o ajuste e a proporção (D-054, D-056). */
function setCover(view: ViewConfig, options: { image: string | null; contain: boolean; imageAspectRatio: number }, aspect: number): void {
  setOrDefault(view, "image", options.image ?? undefined, undefined);
  setOrDefault(view, "imageFit", options.contain ? "contain" : undefined, undefined);
  setOrDefault(view, "imageAspectRatio", options.imageAspectRatio, aspect);
}

/** As opções dos cartões; o valor igual ao padrão do Bases tira a chave (D-054). */
export function setCardOptions(view: ViewConfig, options: { cardSize: number; image: string | null; contain: boolean; imageAspectRatio: number }): void {
  setOrDefault(view, "cardSize", options.cardSize, CARD_DEFAULTS.cardSize);
  setCover(view, options, CARD_DEFAULTS.imageAspectRatio);
}

/** As opções do kanban; o padrão do Bases (coluna de 280, proporção 0,5) tira a chave (D-056). */
export function setKanbanOptions(view: ViewConfig, options: { columnWidth: number; image: string | null; contain: boolean; imageAspectRatio: number }): void {
  setOrDefault(view, "columnWidth", options.columnWidth, KANBAN_DEFAULTS.columnWidth);
  setCover(view, options, KANBAN_DEFAULTS.imageAspectRatio);
}

/** As opções da lista; o padrão do Bases (marcador, sem indentar, ", ") tira a chave (D-055). */
export function setListOptions(view: ViewConfig, options: { markers: "bullet" | "number" | "none"; indentProperties: boolean; separator: string }): void {
  setOrDefault(view, "markers", options.markers === LIST_DEFAULTS.markers ? undefined : options.markers, undefined);
  setOrDefault(view, "indentProperties", options.indentProperties || undefined, undefined);
  setOrDefault(view, "separator", options.separator, LIST_DEFAULTS.separator);
}

/** Liga ou desliga o seguir as linhas novas; desligado, sem a chave (D-061). */
export function setFollow(view: ViewConfig, on: boolean): void {
  if (on) view.follow = true;
  else delete view.follow;
}

export function setRowHeight(view: ViewConfig, height: (typeof ROW_HEIGHTS)[number]): void {
  if (height === "short") delete view.rowHeight;
  else view.rowHeight = height;
}

export interface GroupBy {
  property: string;
  direction: "ASC" | "DESC";
}

export interface FormulaColumn {
  name: string;
  formula: string;
}

export interface CsvConfig {
  intents: string[];
  formulas?: FormulaColumn[];
  views: Record<string, ViewConfig>;
  /** A ordem das visualizações, com "" para a sem nome; a primeira é a padrão (D-068). */
  order?: string[];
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
  const footer = raw.footer;
  if (footer !== undefined && !(isObject(footer) && Object.values(footer).every((v) => typeof v === "string"))) return null;
  const groupBy = raw.groupBy;
  if (groupBy !== undefined && !(isObject(groupBy) && typeof groupBy.property === "string" && groupBy.property !== "" && (groupBy.direction === "ASC" || groupBy.direction === "DESC"))) return null;
  const groupOrder = raw.groupOrder;
  if (groupOrder !== undefined && !(Array.isArray(groupOrder) && groupOrder.every((k) => k === null || typeof k === "string"))) return null;
  const limit = raw.limit;
  if (limit !== undefined && !(typeof limit === "number" && Number.isInteger(limit) && limit > 0)) return null;
  const rowHeight = raw.rowHeight;
  if (rowHeight !== undefined && rowHeight !== "medium" && rowHeight !== "tall" && rowHeight !== "extra") return null;
  const type = raw.type;
  if (type !== undefined && type !== "cards" && type !== "list" && type !== "kanban") return null;
  const inRange = (v: unknown, min: number, max: number) => v === undefined || (typeof v === "number" && v >= min && v <= max);
  if (!inRange(raw.cardSize, CARD_LIMITS.cardSize.min, CARD_LIMITS.cardSize.max) || !inRange(raw.imageAspectRatio, CARD_LIMITS.imageAspectRatio.min, CARD_LIMITS.imageAspectRatio.max) || !inRange(raw.columnWidth, KANBAN_LIMITS.columnWidth.min, KANBAN_LIMITS.columnWidth.max)) return null;
  if (raw.image !== undefined && (typeof raw.image !== "string" || raw.image === "")) return null;
  if (raw.imageFit !== undefined && raw.imageFit !== "contain") return null;
  if (raw.markers !== undefined && raw.markers !== "number" && raw.markers !== "none") return null;
  if (raw.indentProperties !== undefined && raw.indentProperties !== true) return null;
  if (raw.separator !== undefined && typeof raw.separator !== "string") return null;
  if (raw.follow !== undefined && raw.follow !== true) return null;
  return {
    columns: (columns as Record<string, unknown>[]).map((c) => {
      const width = typeof c.width === "number" && c.width >= MIN_WIDTH && c.width <= MAX_WIDTH ? Math.round(c.width) : undefined;
      return width === undefined ? { name: c.name as string } : { name: c.name as string, width };
    }),
    hidden: [...hidden],
    sort: sort.map((k: SortKey) => ({ column: k.column, ...(k.desc ? { desc: true } : {}), ...(k.values ? { values: [...k.values] } : {}) })),
    filter: filter as Filter | null,
    ...(footer && Object.keys(footer).length > 0 ? { footer: { ...(footer as Record<string, string>) } } : {}),
    ...(groupBy ? { groupBy: { property: groupBy.property as string, direction: groupBy.direction as "ASC" | "DESC" } } : {}),
    ...(groupBy && groupOrder !== undefined ? { groupOrder: [...(groupOrder as (string | null)[])] } : {}),
    ...(limit !== undefined ? { limit: limit as number } : {}),
    ...(rowHeight !== undefined ? { rowHeight: rowHeight as "medium" | "tall" | "extra" } : {}),
    ...(type !== undefined ? { type: type as "cards" | "list" | "kanban" } : {}),
    ...(raw.cardSize !== undefined ? { cardSize: raw.cardSize as number } : {}),
    ...(raw.image !== undefined ? { image: raw.image as string } : {}),
    ...(raw.imageFit !== undefined ? { imageFit: "contain" as const } : {}),
    ...(raw.imageAspectRatio !== undefined ? { imageAspectRatio: raw.imageAspectRatio as number } : {}),
    ...(raw.columnWidth !== undefined ? { columnWidth: raw.columnWidth as number } : {}),
    ...(raw.markers !== undefined ? { markers: raw.markers as "number" | "none" } : {}),
    ...(raw.indentProperties === true ? { indentProperties: true as const } : {}),
    ...(raw.separator !== undefined ? { separator: raw.separator as string } : {}),
    ...(raw.follow === true ? { follow: true as const } : {}),
  };
}

const isFormulaColumn = (v: unknown): v is FormulaColumn => isObject(v) && typeof v.name === "string" && v.name.trim() !== "" && typeof v.formula === "string";

export function parseConfig(raw: unknown): ParseResult {
  const config = emptyConfig();
  const problems: string[] = [];
  if (raw === null || raw === undefined) return { config, problems, newer: false };
  if (!isObject(raw)) {
    config.quarantine.push({ path: "", value: raw });
    return { config, problems: [""], newer: false };
  }
  if (typeof raw.schema === "number" && raw.schema > SCHEMA) return { config, problems, newer: true };
  // As fórmulas escritas por um analisador mais novo não são lidas nem regravadas (FOR-03, D-062).
  if (typeof raw.formulaSyntax === "number" && raw.formulaSyntax > SYNTAX_VERSION) return { config, problems, newer: true };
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
    if (Array.isArray(entry.formulas) && entry.formulas.every(isFormulaColumn)) {
      const formulas = entry.formulas.filter((f, i) => entry.formulas !== undefined && (entry.formulas as FormulaColumn[]).findIndex((g) => g.name === f.name) === i);
      if (formulas.length > 0) csv.formulas = formulas.map((f) => ({ name: f.name, formula: f.formula }));
    } else if (entry.formulas !== undefined) {
      config.quarantine.push({ path: `csvs/${path}/formulas`, value: entry.formulas });
      problems.push(`${path} (formulas)`);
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
    if (isStringList(entry.order)) {
      const order = [...new Set(entry.order)];
      if (order.length > 0) csv.order = order;
    } else if (entry.order !== undefined) {
      config.quarantine.push({ path: `csvs/${path}/order`, value: entry.order });
      problems.push(`${path} (order)`);
    }
    config.csvs[path] = csv;
  }
  return { config, problems, newer: false };
}

/** A forma gravada no data.json (sem chaves vazias nas visualizações). */
export function serialize(config: PluginConfig): Record<string, unknown> {
  const csvs: Record<string, unknown> = {};
  for (const [path, csv] of Object.entries(config.csvs)) {
    const formulas = csv.formulas ?? [];
    if (csv.intents.length === 0 && formulas.length === 0 && Object.keys(csv.views).length === 0) continue;
    csvs[path] = { intents: csv.intents, ...(formulas.length > 0 ? { formulas } : {}), views: csv.views, ...(csv.order && csv.order.length > 0 ? { order: csv.order } : {}) };
  }
  return { schema: SCHEMA, formulaSyntax: SYNTAX_VERSION, csvs, ...(config.quarantine.length > 0 ? { quarantine: config.quarantine } : {}) };
}

export function csvConfig(config: PluginConfig, path: string): CsvConfig {
  return (config.csvs[path] ??= { intents: [], views: {} });
}

export function viewConfig(config: PluginConfig, path: string, name: string): ViewConfig {
  return (csvConfig(config, path).views[name] ??= emptyView());
}

export function displayColumns(view: ViewConfig, fileColumns: readonly string[], intents: readonly string[], formulas: readonly string[] = []): string[] {
  const hidden = new Set(view.hidden);
  return columnOrder(view, fileColumns, intents, formulas).filter((c) => !hidden.has(c));
}

/** A ordem de todas as colunas da visualização, as escondidas no lugar delas (o menu Propriedades, D-067). */
export function columnOrder(view: ViewConfig, fileColumns: readonly string[], intents: readonly string[], formulas: readonly string[] = []): string[] {
  const known = new Set([...fileColumns, ...intents, ...formulas]);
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
  for (const c of formulas) push(c);
  return order;
}

export function widthOf(view: ViewConfig, column: string): number {
  return view.columns.find((c) => c.name === column)?.width ?? DEFAULT_WIDTH;
}

/**
 * Fixa a ordem das colunas na visualização, guardando as larguras: a mostrada
 * (antes de mover) ou a de todas, as escondidas junto (arrastar no menu
 * Propriedades, D-067).
 */
export function setColumnOrder(view: ViewConfig, shown: readonly string[]): void {
  const widths = new Map(view.columns.map((c) => [c.name, c.width]));
  const rest = view.columns.filter((c) => !shown.includes(c.name));
  view.columns = [...shown.map((name) => (widths.get(name) === undefined ? { name } : { name, width: widths.get(name)! })), ...rest];
}

export function moveColumn(view: ViewConfig, shown: readonly string[], from: number, to: number): void {
  if (from < 0 || from >= shown.length || to < 0 || to >= shown.length || from === to) return;
  const order = [...shown];
  const [moved] = order.splice(from, 1);
  order.splice(to, 0, moved!);
  setColumnOrder(view, order);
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

/** Mostra ou esconde uma coluna (o interruptor do menu Propriedades, D-067). */
export function setShown(view: ViewConfig, column: string, on: boolean): void {
  if (on) view.hidden = view.hidden.filter((c) => c !== column);
  else hideColumn(view, column);
}

/** Esconde todas as colunas dadas (o "Esconder todas" do menu Propriedades, D-067). */
export function hideAll(view: ViewConfig, columns: readonly string[]): void {
  view.hidden = [...new Set([...view.hidden, ...columns])];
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

/** A coluna de fórmula nova ou com a fórmula trocada; false se o nome é vazio ou de outra coluna. */
export function setFormula(csv: CsvConfig, name: string, formula: string, taken: readonly string[]): boolean {
  const formulas = (csv.formulas ??= []);
  const existing = formulas.find((f) => f.name === name);
  if (existing) {
    existing.formula = formula;
    return true;
  }
  if (name.trim() === "" || taken.includes(name) || csv.intents.includes(name)) return false;
  formulas.push({ name, formula });
  return true;
}

export function removeFormula(csv: CsvConfig, name: string): void {
  csv.formulas = (csv.formulas ?? []).filter((f) => f.name !== name);
  if (csv.formulas.length === 0) delete csv.formulas;
}

/**
 * Agrupa por uma coluna, ou desagrupa com null (D-052). Como o Bases (D-057):
 * desagrupar apaga a ordem manual; trocar a coluna com a ordem manual a esvazia.
 */
export function setGroupBy(view: ViewConfig, groupBy: GroupBy | null): void {
  if (!groupBy) {
    delete view.groupBy;
    delete view.groupOrder;
    return;
  }
  if (view.groupOrder && view.groupBy?.property !== groupBy.property) view.groupOrder = [];
  view.groupBy = { ...groupBy };
}

/**
 * A ordem manual dos grupos, ou a automática com null (o groupOrder do Bases,
 * D-057). A chave do grupo sem valor ("") vai como null, a forma do Bases.
 */
export function setGroupOrder(view: ViewConfig, order: readonly (string | null)[] | null): void {
  if (order && view.groupBy) view.groupOrder = order.map((k) => (k === "" ? null : k));
  else delete view.groupOrder;
}

/** O limite de linhas, ou sem limite com null (D-052). */
export function setLimit(view: ViewConfig, limit: number | null): void {
  if (limit !== null && Number.isInteger(limit) && limit > 0) view.limit = limit;
  else delete view.limit;
}

/** O rodapé de uma coluna; null o tira. */
export function setFooter(view: ViewConfig, column: string, formula: string | null): void {
  const footer = { ...(view.footer ?? {}) };
  if (formula === null) delete footer[column];
  else footer[column] = formula;
  if (Object.keys(footer).length > 0) view.footer = footer;
  else delete view.footer;
}

export function removeIntent(csv: CsvConfig, column: string): void {
  csv.intents = csv.intents.filter((c) => c !== column);
}

/** Troca uma coluna por outra em toda a configuração do CSV (D-040); devolve se algo mudou. */
export function renameColumnInCsv(csv: CsvConfig, from: string, to: string): boolean {
  const before = JSON.stringify(csv);
  const name = (c: string) => (c === from ? to : c);
  const renameFilter = (f: Filter): Filter => {
    if ("all" in f) return { all: f.all.map(renameFilter) };
    if ("any" in f) return { any: f.any.map(renameFilter) };
    if ("not" in f) return { not: renameFilter(f.not) };
    return { ...f, field: name(f.field) };
  };
  for (const view of Object.values(csv.views)) {
    view.columns = view.columns.map((c) => ({ ...c, name: name(c.name) }));
    view.hidden = view.hidden.map(name);
    view.sort = view.sort.map((k) => ({ ...k, column: name(k.column) }));
    if (view.filter) view.filter = renameFilter(view.filter);
    if (view.footer) view.footer = Object.fromEntries(Object.entries(view.footer).map(([c, f]) => [name(c), renameReference(f, from, to)]));
    if (view.groupBy) view.groupBy = { ...view.groupBy, property: name(view.groupBy.property) };
    if (view.image) view.image = name(view.image);
  }
  if (csv.formulas) csv.formulas = csv.formulas.map((f) => ({ name: name(f.name), formula: renameReference(f.formula, from, to) }));
  csv.intents = csv.intents.map(name);
  return JSON.stringify(csv) !== before;
}

/**
 * Reescreve as referências a outros CSVs em todas as fórmulas da vault (as
 * colunas e os rodapés): rewrite(caminho do CSV da fórmula, referência) dá a
 * nova ou null. A renomeação de um CSV, ou de uma coluna dele, passa por
 * aqui (FOR-04, DEC-67, D-066).
 */
export function rewriteExternal(config: PluginConfig, rewrite: (csvPath: string, ref: Reference & { table: string }) => Reference | null): boolean {
  let changed = false;
  const apply = (path: string, formula: string) => {
    const out = renameExternal(formula, (r) => rewrite(path, r));
    if (out !== formula) changed = true;
    return out;
  };
  for (const [path, csv] of Object.entries(config.csvs)) {
    if (csv.formulas) csv.formulas = csv.formulas.map((f) => ({ ...f, formula: apply(path, f.formula) }));
    for (const view of Object.values(csv.views)) if (view.footer) view.footer = Object.fromEntries(Object.entries(view.footer).map(([c, f]) => [c, apply(path, f)]));
  }
  return changed;
}

export function renameCsv(config: PluginConfig, oldPath: string, newPath: string): boolean {
  const entry = config.csvs[oldPath];
  if (!entry || config.csvs[newPath]) return false;
  config.csvs[newPath] = entry;
  delete config.csvs[oldPath];
  return true;
}

/**
 * A ordem das visualizações (D-068): a gravada em csv.order, depois as que
 * faltam nela (a sem nome primeiro, as outras em ordem alfabética, como antes
 * da ordem existir). A sem nome ("") está na lista enquanto não foi renomeada
 * nem apagada: sem ordem gravada, quando está na ordem ou nas visualizações, ou
 * quando não sobra outra. A primeira é a padrão.
 */
export function viewOrder(csv: CsvConfig | undefined): string[] {
  const keys = Object.keys(csv?.views ?? {});
  const unnamed = !csv?.order || csv.order.includes("") || keys.includes("") || keys.length === 0;
  const names = new Set([...(unnamed ? [""] : []), ...keys]);
  const order = [...new Set((csv?.order ?? []).filter((n) => names.has(n)))];
  const rest = [...names].filter((n) => !order.includes(n)).sort((a, b) => (a === "" ? -1 : b === "" ? 1 : a < b ? -1 : a > b ? 1 : 0));
  return [...order, ...rest];
}

/**
 * A visualização pedida pelo nome, com "" para a padrão; null quando o CSV não
 * a tem. A regra única do bloco, da prévia e do link (D-077).
 */
export function resolveView(csv: CsvConfig | undefined, name: string): { name: string; view: ViewConfig } | null {
  const order = viewOrder(csv);
  const wanted = name === "" ? order[0]! : name;
  return order.includes(wanted) ? { name: wanted, view: csv?.views[wanted] ?? emptyView() } : null;
}

/** A visualização padrão: a primeira da ordem, aberta quando o pedido não diz qual (D-068). */
export function defaultView(csv: CsvConfig | undefined): string {
  return viewOrder(csv)[0]!;
}

/** Um nome livre: o base, ou o base com o menor número a partir de 2 que não existe (D-068). */
export function freeViewName(csv: CsvConfig | undefined, base: string): string {
  const taken = new Set(viewOrder(csv));
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base} ${n}`)) return `${base} ${n}`;
}

export function saveViewAs(csv: CsvConfig, from: string, name: string): boolean {
  if (name.trim() === "" || csv.views[name]) return false;
  const order = viewOrder(csv);
  csv.views[name] = structuredClone(csv.views[from] ?? emptyView());
  csv.order = [...order, name];
  return true;
}

/** Cria uma visualização vazia do tipo dado, no fim da lista (o "Adicionar visualização" do Bases, D-068). */
export function addView(csv: CsvConfig, name: string, type: (typeof VIEW_TYPES)[number]): boolean {
  if (name.trim() === "" || csv.views[name]) return false;
  const order = viewOrder(csv);
  const view = emptyView();
  setViewType(view, type);
  csv.views[name] = view;
  csv.order = [...order, name];
  return true;
}

/** Renomeia mantendo o lugar; a sem nome também se renomeia e passa a ter nome (D-068). */
export function renameView(csv: CsvConfig, from: string, to: string): boolean {
  const order0 = viewOrder(csv);
  if (to.trim() === "" || !order0.includes(from) || order0.includes(to)) return false;
  const order = order0.map((n) => (n === from ? to : n));
  csv.views[to] = csv.views[from] ?? emptyView();
  delete csv.views[from];
  csv.order = order;
  return true;
}

/** Apaga qualquer visualização, menos a última que sobra (como o Bases, D-068). */
export function deleteView(csv: CsvConfig, name: string): boolean {
  const order0 = viewOrder(csv);
  if (!order0.includes(name) || order0.length < 2) return false;
  const order = order0.filter((n) => n !== name);
  delete csv.views[name];
  csv.order = order;
  return true;
}

/** Leva a visualização para a posição dada da ordem (arrastar no menu, D-068). */
export function moveView(csv: CsvConfig, name: string, to: number): boolean {
  const order = viewOrder(csv);
  const from = order.indexOf(name);
  if (from < 0 || to < 0 || to >= order.length || from === to) return false;
  order.splice(to, 0, order.splice(from, 1)[0]!);
  csv.order = order;
  return true;
}

/** As visualizações com nome, na ordem (D-068). */
export function viewNames(csv: CsvConfig | undefined): string[] {
  return viewOrder(csv).filter((n) => n !== "");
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
  main.sort = [{ column: "ano", desc: true }];
  saveViewAs(books, "", "Lendo");
  const reading = viewConfig(config, "Pasta/Livros.csv", "Lendo");
  reading.sort = [{ column: "status", values: ["lendo", "a ler", "lido"] }];
  reading.filter = { all: [{ field: "status", op: "ne", value: "lido" }, { any: [{ field: "ano", op: "gte", value: "1960" }, { not: { field: "tags", op: "contains", value: "classico" } }] }] };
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
