/**
 * src/ui/embed.ts
 *
 * O QUE É
 * O bloco ```tabulae numa nota, que monta nele a grade (ui/grid), a mesma
 * do painel, com edição; e a prévia ao passar o mouse sobre um link de
 * .csv, que desenha uma tabela HTML simples, só para ler, a partir da
 * leitura compartilhada.
 *
 * POR QUE EXISTE
 * O bloco embutido é a DEC-06 (EMB-01), e edita como a visualização
 * embutida do Bases (DEC-87); a prévia é a GRA-13, porque a prévia de
 * página do Obsidian não desenha .csv (F-06), e só lê, pelo ReadCache, uma
 * leitura por CSV (EMB-02, VIS-05), refeita quando o arquivo muda.
 *
 * CONTRATO
 * - EmbedHost: o que o plugin dá aos dois (o ReadCache, pelo caminho do
 *   arquivo na vault, o GridHost da grade do bloco, a configuração e abrir
 *   o CSV).
 * - Sem visualização (o bloco sem view, o link sem #), vale a padrão do
 *   CSV, a primeira da ordem (D-068).
 * - registerEmbeds(plugin, host) registra o processador do bloco e o
 *   ouvinte do hover-link.
 * - O texto do bloco é lido pelo YAML do Obsidian (parseBlockText) e
 *   conferido por view/embed; o filters é a linguagem do Bases (view/expr),
 *   com o ExprHost daqui: agora, o moment do Obsidian e o arquivo achado
 *   pelo link a partir da nota (file.tags, file.links, as propriedades);
 *   this é a nota que tem o bloco. A expressão que não se avalia mostra a
 *   expressão e o motivo na faixa da grade (D-086, D-088).
 * - O bloco monta a grade só quando aparece na tela (IntersectionObserver),
 *   só o conteúdo, sem a barra (D-089), com o filtro, as colunas e o limite
 *   dele por cima da visualização (D-088); a grade divide a sessão com os painéis do mesmo CSV e se
 *   redesenha sozinha. refreshEmbeds refaz o bloco que mostra um aviso
 *   (o CSV ausente, a visualização que não existe, o YAML recusado), e o
 *   que já mostra a grade do mesmo CSV fica como está.
 * - A prévia mostra as primeiras PREVIEW_ROWS linhas da visualização
 *   padrão (ou da citada no subcaminho do link). Cada valor passa pelo
 *   renderValue, como na grade (D-085).
 * - A fórmula que cita outro CSV (Compras[valor], 'Pasta/Compras'[valor])
 *   calcula na prévia como na grade: o arquivo é achado pela regra
 *   de links a partir do CSV do bloco, lido pela leitura compartilhada, e o
 *   bloco se redesenha quando ele muda; sem o arquivo ou a coluna, #REF!
 *   (D-066, D-074).
 * - previewUnderCursor(app, host, editor, nota) mostra numa janela a mesma
 *   prévia do link .csv sob o cursor (a prévia pelo teclado, GRA-13,
 *   D-039); devolve false se o cursor não está num link de .csv. O link vem
 *   do cache de links do Obsidian, nunca de regra própria de sintaxe.
 * - blockUnderCursor(editor) devolve o texto do bloco tabulae que contém o
 *   cursor, ou null (o comando "abrir o CSV do bloco").
 *
 * DEPENDÊNCIAS
 * Pode importar: data/readCache, data/table, view/config, view/embed, view/project, formula/load, ui/external, ui/grid, ui/locale, ui/value, ui/types, view/expr
 * Não pode importar: data/session, ui/gridView
 *
 * TESTES
 * O texto do bloco em tests/embed.test.ts; a leitura compartilhada em
 * tests/readCache.test.ts; o desenho é do aceite (seção 7.3).
 *
 * REFERÊNCIAS
 * Especificação, seções 5.2 (itens 3 e 7) e 7. D-026, D-031, D-039, D-066, D-068, D-074, D-077, D-085, D-086, D-088, D-089. DEC-84, DEC-87, DEC-88.
 *
 * NOTAS PARA IA
 * O evento hover-link não está nos tipos do Obsidian; é registrado pelo
 * on(nome) genérico, como na sondagem (F-06).
 * O bloco é a grade, nunca uma tabela própria com outro jeito de editar; a
 * prévia usa a mesma projeção da grade (filtro, ordem, fórmulas). O motor das fórmulas só carrega se o CSV tem fórmula
 * (formula/load).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o bloco junta o filtro dele ao da visualização com E.
 *   Por quê: como o filtro do bloco ```base, que restringe a visualização
 *   citada; nunca troca o que a visualização já mostra por outra coisa.
 *   Status: ativa.
 */

import { getAllTags, MarkdownRenderChild, HoverPopover, Modal, moment, parseYaml, TFile, type Editor, type Plugin, type App, type HoverParent } from "obsidian";
import type { ReadCache } from "../data/readCache.js";
import type { Table } from "../data/table.js";
import { defaultView, resolveView, type PluginConfig, type ViewConfig } from "../view/config.js";
import { Grid, type GridHost } from "./grid.js";
import { blockWhere, linkAt, readBlock, splitLink, untab, type Block, type BlockError } from "../view/embed.js";
import type { ExprHost, FileInfo } from "../view/expr.js";
import { project } from "../view/project.js";
import { loadEngine, type Engine } from "../formula/load.js";
import { citedTables, resolveCsv } from "./external.js";
import { t, tn } from "./locale.js";
import { renderValue } from "./value.js";
import { columnType } from "./types.js";

const PREVIEW_ROWS = 8;

export interface EmbedHost {
  readCache(): ReadCache;
  /** O que a grade do bloco usa do plugin: a sessão dividida, a configuração, os avisos (D-088). */
  gridHost(): GridHost;
  config(): PluginConfig;
  openCsv(file: TFile, view: string): Promise<void>;
}

const live = new Set<EmbedChild>();

export function refreshEmbeds(): void {
  for (const child of live) child.render();
}

function message(el: HTMLElement, text: string): void {
  el.empty();
  el.createDiv({ cls: "tabulae-embed-message", text });
}

/**
 * Os outros CSVs que as fórmulas citam (Compras[valor], D-066), achados pela
 * regra de links a partir do CSV do bloco, e lidos pela leitura compartilhada;
 * o que não se acha, ou não se lê, fica null (a fórmula dá #REF!, D-074).
 */
interface Externals {
  tables: Map<string, Table | null>;
  paths: string[];
}

async function readExternals(app: App, host: EmbedHost, csv: TFile, formulas: readonly { formula: string }[]): Promise<Externals> {
  const names = citedTables(formulas.map((f) => f.formula));
  const tables = new Map<string, Table | null>();
  const paths: string[] = [];
  await Promise.all(
    names.map(async (name) => {
      const target = resolveCsv(app, name, csv.path);
      if (target) paths.push(target.path);
      tables.set(name, target ? await host.readCache().get(target.path).catch(() => null) : null);
    }),
  );
  return { tables, paths };
}

/** Desenha a tabela de uma visualização, só para ler (a prévia do link). */
function drawTable(app: App, origin: string, el: HTMLElement, table: Table, view: ViewConfig, formulas: { name: string; formula: string }[], engine: Engine | null, limit: number, externals: ReadonlyMap<string, Table | null>): void {
  const usable = engine ? formulas.filter((f) => !table.columns.includes(f.name)) : [];
  const sheet = engine && usable.length > 0 ? engine.sheetFor(table, usable, externals) : null;
  const texts = { yes: t("formula.true"), no: t("formula.false") };
  const formulaText = (row: number, k: number) => (sheet && engine ? engine.display(sheet.value(row, k), texts) : "");
  const proj = project(table, view, usable.map((f) => f.name), formulaText);
  const shown = proj.columns;
  el.empty();
  if (proj.rows.length === 0 && table.columns.length === 0) {
    el.createDiv({ cls: "tabulae-embed-message", text: t("hover.empty") });
    return;
  }
  const wrap = el.createDiv({ cls: "tabulae-embed-table" });
  const html = wrap.createEl("table");
  const head = html.createEl("thead").createEl("tr");
  head.createEl("th", { text: t("grid.key_line") });
  for (const c of shown) head.createEl("th", { text: c.name });
  const body = html.createEl("tbody");
  for (const row of proj.rows.slice(0, limit)) {
    const tr = body.createEl("tr");
    tr.createEl("td", { text: String(row + 1) });
    for (const c of shown) renderValue(app, tr.createEl("td"), c.formula >= 0 ? formulaText(row, c.formula) : c.file < 0 ? "" : table.values[c.file]![row]!, origin);
  }
  const rest = proj.rows.length - limit;
  if (rest > 0) el.createDiv({ cls: "tabulae-embed-more", text: tn("embed.more", rest, { n: rest }) });
}

/**
 * O bloco numa nota: a mesma grade do painel (ui/grid), montada quando o
 * bloco aparece na tela, com o filtro, as colunas e o limite do bloco por
 * cima da visualização (DEC-87, D-088). Sem o CSV ou sem a visualização, o
 * motivo no lugar da grade.
 */
class EmbedChild extends MarkdownRenderChild {
  private visible = false;
  private observer: IntersectionObserver | null = null;
  private body: HTMLElement;
  private grid: Grid | null = null;

  constructor(
    el: HTMLElement,
    private readonly source: string,
    private readonly notePath: string,
    private readonly host: EmbedHost,
    private readonly app: App,
  ) {
    super(el);
    this.body = el.createDiv({ cls: "tabulae-embed" });
  }

  onload(): void {
    live.add(this);
    this.observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting) && !this.visible) {
        this.visible = true;
        this.render();
      }
    });
    this.observer.observe(this.containerEl);
  }

  onunload(): void {
    live.delete(this);
    this.observer?.disconnect();
  }

  private block(): Block | null {
    const parsed = parseBlockText(this.source);
    if (parsed.kind === "error") {
      message(this.body, blockErrorText(parsed));
      return null;
    }
    return parsed.block;
  }

  /** Tira a grade montada (a sessão volta ao plugin). */
  private drop(): void {
    if (this.grid) this.removeChild(this.grid);
    this.grid = null;
  }

  /** Monta a grade, ou mostra o motivo; a grade já montada no mesmo CSV fica (ela se redesenha sozinha). */
  render(): void {
    if (!this.visible) return;
    const block = this.block();
    if (!block) {
      this.drop();
      return;
    }
    const file = resolveCsv(this.app, block.source, this.notePath);
    if (!file) {
      this.drop();
      message(this.body, t("embed.missing", { source: block.source }));
      return;
    }
    if (this.grid?.file === file) return;
    const csv = this.host.config().csvs[file.path];
    // Sem view no bloco, a visualização padrão do CSV: a primeira da ordem (D-068).
    if (!resolveView(csv, block.view)) {
      this.drop();
      message(this.body, t("embed.unknown_view", { view: block.view, source: file.path }));
      return;
    }
    this.drop();
    this.body.empty();
    const holder = this.body.createDiv({ cls: "tabulae-embed-grid" });
    const filters = block.filters;
    const grid = new Grid(this.app, holder, this.host.gridHost(), {
      block: {
        where: filters
          ? (table, formulaNames, formulaText) => {
              const note = this.app.vault.getAbstractFileByPath(this.notePath);
              const self = note instanceof TFile ? fileInfo(this.app, note) : null;
              return blockWhere(filters, table, formulaNames, formulaText, (c) => columnType(this.app, c), self, exprHost(this.app, this.notePath));
            }
          : null,
        columns: block.columns,
        limit: block.limit,
        source: file.path,
      },
    });
    grid.viewName = block.view === "" ? defaultView(csv) : block.view;
    this.grid = this.addChild(grid);
    grid.open(file).catch((e: unknown) => {
      this.drop();
      message(this.body, t("embed.failed", { source: file.path, reason: e instanceof Error ? e.message : String(e) }));
    });
  }
}

/** O texto do bloco lido pelo YAML do Obsidian e conferido (D-086). */
export function parseBlockText(text: string): ReturnType<typeof readBlock> {
  let data: unknown;
  try {
    data = parseYaml(untab(text));
  } catch (e) {
    return { kind: "error", key: "embed.bad_yaml", values: { reason: e instanceof Error ? e.message.split("\n")[0]! : String(e) } };
  }
  return readBlock(data);
}

/** A mensagem de um bloco recusado, com o motivo do filtro quando houver. */
export function blockErrorText(e: BlockError): string {
  return t(e.key, { ...e.values, reason: e.reason ? t(e.reason.key, e.reason.values) : "" });
}

/** Um arquivo da vault como a linguagem do Bases o vê (file.name, file.tags, file.links…). */
function fileInfo(app: App, file: TFile): FileInfo {
  const cache = app.metadataCache.getFileCache(file);
  return {
    name: file.name,
    basename: file.basename,
    path: file.path,
    folder: file.parent && !file.parent.isRoot() ? file.parent.path : "",
    ext: file.extension,
    size: file.stat.size,
    ctime: file.stat.ctime,
    mtime: file.stat.mtime,
    tags: cache ? (getAllTags(cache) ?? []) : [],
    links: Object.keys(app.metadataCache.resolvedLinks[file.path] ?? {}),
    properties: (cache?.frontmatter as Record<string, unknown> | undefined) ?? {},
  };
}

/** O moment que o Obsidian traz (o mesmo do Bases); os tipos dele o declaram como módulo, não como função. */
const clock = moment as unknown as (ms: number) => { format(pattern: string): string; fromNow(): string };

/** O que só o Obsidian sabe para a linguagem do Bases: agora, o moment e achar um arquivo pelo link. */
function exprHost(app: App, from: string): ExprHost {
  // Um desenho pergunta o mesmo arquivo a cada linha: a resposta fica guardada até o próximo desenho.
  const found = new Map<string, FileInfo | null>();
  return {
    now: () => Date.now(),
    format: (ms, pattern) => clock(ms).format(pattern),
    relative: (ms) => clock(ms).fromNow(),
    file: (path) => {
      if (!found.has(path)) {
        const file = app.metadataCache.getFirstLinkpathDest(path.replace(/#.*$/, ""), from) ?? app.vault.getAbstractFileByPath(path);
        found.set(path, file instanceof TFile ? fileInfo(app, file) : null);
      }
      return found.get(path)!;
    },
  };
}

/** A prévia de um CSV: o título e as primeiras PREVIEW_ROWS linhas da visualização citada (ou da padrão). */
function drawPreview(app: App, el: HTMLElement, host: EmbedHost, file: TFile, viewName: string): void {
  el.createDiv({ cls: "tabulae-hover-title", text: file.basename });
  const body = el.createDiv();
  const csv = host.config().csvs[file.path];
  // A visualização que não existe tem o mesmo aviso do bloco (D-077).
  const view = resolveView(csv, viewName)?.view;
  if (!view) {
    message(body, t("embed.unknown_view", { view: viewName, source: file.path }));
    return;
  }
  const formulas = csv?.formulas ?? [];
  void Promise.all([host.readCache().get(file.path), formulas.length > 0 ? loadEngine() : Promise.resolve(null), readExternals(app, host, file, formulas)]).then(
    ([table, engine, externals]) => void drawTable(app, file.path, body, table, view, formulas, engine, PREVIEW_ROWS, externals.tables),
    (e: unknown) => message(body, t("hover.failed", { file: file.path, reason: e instanceof Error ? e.message : String(e) })),
  );
}

/** A prévia pelo teclado (D-039): o link .csv sob o cursor, numa janela. */
export function previewUnderCursor(app: App, host: EmbedHost, editor: Editor, note: TFile): boolean {
  const cache = app.metadataCache.getFileCache(note);
  const cursor = editor.getCursor();
  const link = linkAt([...(cache?.links ?? []), ...(cache?.embeds ?? [])], cursor.line, cursor.ch);
  const file = link ? app.metadataCache.getFirstLinkpathDest(link.path, note.path) : null;
  if (!link || !(file instanceof TFile) || file.extension !== "csv") return false;
  const modal = new Modal(app);
  drawPreview(app, modal.contentEl.createDiv({ cls: "tabulae-hover" }), host, file, link.subpath);
  modal.open();
  return true;
}

/** O texto do bloco tabulae que contém o cursor, ou null. */
export function blockUnderCursor(editor: Editor): string | null {
  const at = editor.getCursor().line;
  let start = -1;
  for (let i = at; i >= 0; i--) {
    const line = editor.getLine(i).trim();
    if (/^```+\s*tabulae\s*$/.test(line)) {
      start = i;
      break;
    }
    if (/^```/.test(line) && i !== at) return null;
  }
  if (start < 0) return null;
  const lines: string[] = [];
  for (let i = start + 1; i < editor.lineCount(); i++) {
    const line = editor.getLine(i);
    if (/^```/.test(line.trim())) return i >= at ? lines.join("\n") : null;
    lines.push(line);
  }
  return null;
}

export function registerEmbeds(plugin: Plugin, host: EmbedHost): void {
  const app = plugin.app;
  plugin.registerMarkdownCodeBlockProcessor("tabulae", (source, el, ctx) => {
    ctx.addChild(new EmbedChild(el, source, ctx.sourcePath, host, app));
  });
  plugin.registerEvent(
    app.workspace.on("hover-link" as "quit", (...args: unknown[]) => {
      const info = (args[0] ?? {}) as { hoverParent?: HoverParent; targetEl?: HTMLElement; linktext?: string; sourcePath?: string };
      if (!info.hoverParent || !info.linktext) return;
      const { path, subpath: viewName } = splitLink(info.linktext);
      const file = app.metadataCache.getFirstLinkpathDest(path, info.sourcePath ?? "");
      if (!(file instanceof TFile) || file.extension !== "csv") return;
      const popover = new HoverPopover(info.hoverParent, info.targetEl ?? null);
      drawPreview(app, popover.hoverEl.createDiv({ cls: "tabulae-hover" }), host, file, viewName);
    }),
  );
}
