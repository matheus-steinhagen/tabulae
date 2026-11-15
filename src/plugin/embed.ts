/**
 * src/plugin/embed.ts
 *
 * O QUE É
 * O bloco ```tabulae numa nota (só leitura) e a prévia ao passar o mouse
 * sobre um link de .csv: as duas desenham uma tabela HTML simples a partir
 * da leitura compartilhada.
 *
 * POR QUE EXISTE
 * O bloco embutido é a DEC-06 (EMB-01); a prévia é a GRA-13, porque a
 * prévia de página do Obsidian não desenha .csv (F-06). Os dois só leem: a
 * leitura é a do ReadCache, uma por CSV (EMB-02, VIS-05), refeita quando o
 * arquivo muda.
 *
 * CONTRATO
 * - EmbedHost: o que o plugin dá aos dois (o ReadCache, a configuração, o
 *   caminho absoluto de um arquivo da vault).
 * - Sem visualização (o bloco sem view, o link sem #), vale a padrão do
 *   CSV, a primeira da ordem (D-068).
 * - registerEmbeds(plugin, host) registra o processador do bloco e o
 *   ouvinte do hover-link.
 * - O bloco lê só quando aparece na tela (IntersectionObserver); se
 *   redesenha quando o CSV muda ou quando a configuração muda
 *   (refreshEmbeds); um CSV ausente, uma visualização ou coluna que não
 *   existe e um filtro que o incisa recusaria mostram o motivo no lugar da
 *   tabela.
 * - A tabela mostra o nome da linha (ou o número), as colunas e até limit
 *   linhas, com "… e mais N"; o botão abre o CSV na grade, na visualização
 *   do bloco.
 * - A prévia mostra as primeiras PREVIEW_ROWS linhas da visualização
 *   padrão (ou da citada no subcaminho do link).
 * - A fórmula que cita outro CSV (Compras[valor], 'Pasta/Compras'[valor])
 *   calcula no bloco e na prévia como na grade: o arquivo é achado pela regra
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
 * Pode importar: core/readCache, grid/table, view/config, view/embed, view/match, view/project, formula/load, formula/syntax, plugin/external, plugin/locale
 * Não pode importar: core/csvSession, plugin/gridView
 *
 * TESTES
 * O texto do bloco em tests/embed.test.ts; a leitura compartilhada em
 * tests/readCache.test.ts; o desenho é do aceite (seção 7.3).
 *
 * REFERÊNCIAS
 * Especificação, seções 5.2 (itens 3 e 7) e 7. D-026, D-031, D-039, D-066, D-068, D-074.
 *
 * NOTAS PARA IA
 * O evento hover-link não está nos tipos do Obsidian; é registrado pelo
 * on(nome) genérico, como na sondagem (F-06).
 * O bloco usa a mesma projeção da grade (filtro, ordem, fórmulas), nunca
 * uma regra própria. O motor das fórmulas só carrega se o CSV tem fórmula
 * (formula/load).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o bloco junta o filtro dele ao da visualização com E.
 *   Por quê: como o filtro do bloco ```base, que restringe a visualização
 *   citada; nunca troca o que a visualização já mostra por outra coisa.
 *   Status: ativa.
 */

import { MarkdownRenderChild, HoverPopover, Modal, TFile, type Editor, type Plugin, type App, type HoverParent } from "obsidian";
import type { ReadCache } from "../core/readCache.js";
import type { Table } from "../grid/table.js";
import { defaultView, emptyView, type PluginConfig, type ViewConfig } from "../view/config.js";
import { blockFilter, linkAt, parseBlock, type Block } from "../view/embed.js";
import type { Filter } from "../view/match.js";
import { project } from "../view/project.js";
import { loadEngine, type Engine } from "../formula/load.js";
import { references } from "../formula/syntax.js";
import { resolveCsv } from "./external.js";
import { t, tn } from "./locale.js";

const PREVIEW_ROWS = 8;

export interface EmbedHost {
  readCache(): ReadCache;
  config(): PluginConfig;
  absolutePath(file: TFile): string | null;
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
  const names = new Set(formulas.flatMap((f) => references(f.formula).flatMap((r) => (r.table === undefined ? [] : [r.table]))));
  const tables = new Map<string, Table | null>();
  const paths: string[] = [];
  await Promise.all(
    [...names].map(async (name) => {
      const target = resolveCsv(app, name, csv.path);
      const path = target ? host.absolutePath(target) : null;
      if (path) paths.push(path);
      tables.set(name, path ? await host.readCache().get(path).catch(() => null) : null);
    }),
  );
  return { tables, paths };
}

/** Desenha a tabela de uma visualização (o bloco e a prévia). */
function drawTable(el: HTMLElement, table: Table, view: ViewConfig, intents: string[], formulas: { name: string; formula: string }[], engine: Engine | null, limit: number, columns: string[] | null, externals: ReadonlyMap<string, Table | null>): string | null {
  const usable = engine ? formulas.filter((f) => !table.columns.includes(f.name)) : [];
  const sheet = engine && usable.length > 0 ? engine.sheetFor(table, usable, externals) : null;
  const texts = { yes: t("formula.true"), no: t("formula.false") };
  const formulaText = (row: number, k: number) => (sheet && engine ? engine.display(sheet.value(row, k), texts) : "");
  const proj = project(table, view, intents, usable.map((f) => f.name), formulaText);
  let shown = proj.columns;
  if (columns) {
    const missing = columns.find((c) => !proj.columns.some((p) => p.name === c) && !table.columns.includes(c));
    if (missing !== undefined) return missing;
    const all = project(table, { ...view, hidden: [] }, intents, usable.map((f) => f.name), formulaText).columns;
    shown = columns.map((c) => all.find((p) => p.name === c)!).filter((c) => c !== undefined);
  }
  el.empty();
  if (proj.rows.length === 0 && table.columns.length === 0) {
    el.createDiv({ cls: "tabulae-embed-message", text: t("hover.empty") });
    return null;
  }
  const wrap = el.createDiv({ cls: "tabulae-embed-table" });
  const html = wrap.createEl("table");
  const head = html.createEl("thead").createEl("tr");
  head.createEl("th", { text: table.named ? t("grid.key_named") : t("grid.key_line") });
  for (const c of shown) head.createEl("th", { text: c.name });
  const body = html.createEl("tbody");
  for (const row of proj.rows.slice(0, limit)) {
    const tr = body.createEl("tr");
    tr.createEl("td", { text: table.titles[row]! });
    for (const c of shown) tr.createEl("td", { text: c.formula >= 0 ? formulaText(row, c.formula) : c.file < 0 ? "" : table.values[c.file]![row]! });
  }
  const rest = proj.rows.length - limit;
  if (rest > 0) el.createDiv({ cls: "tabulae-embed-more", text: tn("embed.more", rest, { n: rest }) });
  return null;
}

class EmbedChild extends MarkdownRenderChild {
  private visible = false;
  private stop: (() => void) | null = null;
  /** Ouvir os outros CSVs que as fórmulas citam: quando um muda, o bloco se redesenha (D-074). */
  private stopExternals: (() => void) | null = null;
  private observer: IntersectionObserver | null = null;
  private body: HTMLElement;
  private generation = 0;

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
    this.stop?.();
    this.stopExternals?.();
  }

  private block(): Block | null {
    const parsed = parseBlock(this.source);
    if (parsed.kind === "error") {
      message(this.body, t(parsed.key, parsed.values));
      return null;
    }
    return parsed.block;
  }

  render(): void {
    if (!this.visible) return;
    const block = this.block();
    if (!block) return;
    const file = this.app.metadataCache.getFirstLinkpathDest(block.source, this.notePath);
    const abs = file instanceof TFile && file.extension === "csv" ? this.host.absolutePath(file) : null;
    if (!file || !abs) {
      message(this.body, t("embed.missing", { source: block.source }));
      return;
    }
    this.stop?.();
    this.stop = this.host.readCache().subscribe(abs, () => this.render());
    const generation = ++this.generation;
    const note = this.app.vault.getAbstractFileByPath(this.notePath);
    const frontmatter = note instanceof TFile ? this.app.metadataCache.getFileCache(note)?.frontmatter : undefined;
    const filter = blockFilter(block, (p) => frontmatter?.[p]);
    if (filter.kind === "error") {
      message(this.body, t(filter.key, filter.values));
      return;
    }
    const csv = this.host.config().csvs[file.path];
    if (block.view !== "" && !csv?.views[block.view]) {
      message(this.body, t("embed.unknown_view", { view: block.view, source: file.path }));
      return;
    }
    // Sem view no bloco, a visualização padrão do CSV: a primeira da ordem (D-068).
    const base = csv?.views[block.view === "" ? defaultView(csv) : block.view] ?? emptyView();
    const combined: Filter | null = filter.filter === null ? base.filter : base.filter === null ? filter.filter : { all: [base.filter, filter.filter] };
    const view: ViewConfig = { ...base, filter: combined };
    const formulas = csv?.formulas ?? [];
    const engine = formulas.length > 0 ? loadEngine() : Promise.resolve(null);
    void Promise.all([this.host.readCache().get(abs), engine, readExternals(this.app, this.host, file, formulas)]).then(
      ([table, loaded, externals]) => {
        if (generation !== this.generation) return;
        this.stopExternals?.();
        const stops = externals.paths.map((p) => this.host.readCache().subscribe(p, () => this.render()));
        this.stopExternals = () => stops.forEach((stop) => stop());
        const missing = drawTable(this.body, table, view, csv?.intents ?? [], formulas, loaded, block.limit, block.columns, externals.tables);
        if (missing !== null) message(this.body, t("embed.unknown_column", { column: missing, source: file.path }));
        else {
          const open = this.body.createEl("button", { cls: "tabulae-embed-open", text: t("embed.open") });
          open.addEventListener("click", () => void this.host.openCsv(file, block.view));
        }
      },
      (e: unknown) => {
        if (generation === this.generation) message(this.body, t("embed.failed", { source: file.path, reason: e instanceof Error ? e.message : String(e) }));
      },
    );
  }
}

/** A prévia de um CSV: o título e as primeiras PREVIEW_ROWS linhas da visualização citada (ou da padrão). */
function drawPreview(app: App, el: HTMLElement, host: EmbedHost, file: TFile, viewName: string): void {
  const abs = host.absolutePath(file);
  el.createDiv({ cls: "tabulae-hover-title", text: file.basename });
  const body = el.createDiv();
  if (!abs) return;
  const csv = host.config().csvs[file.path];
  const view = csv?.views[viewName === "" ? defaultView(csv) : viewName] ?? csv?.views[defaultView(csv)] ?? emptyView();
  const formulas = csv?.formulas ?? [];
  void Promise.all([host.readCache().get(abs), formulas.length > 0 ? loadEngine() : Promise.resolve(null), readExternals(app, host, file, formulas)]).then(
    ([table, engine, externals]) => void drawTable(body, table, view, csv?.intents ?? [], formulas, engine, PREVIEW_ROWS, null, externals.tables),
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
      const hash = info.linktext.indexOf("#");
      const path = hash < 0 ? info.linktext : info.linktext.slice(0, hash);
      const viewName = hash < 0 ? "" : info.linktext.slice(hash + 1);
      const file = app.metadataCache.getFirstLinkpathDest(path, info.sourcePath ?? "");
      if (!(file instanceof TFile) || file.extension !== "csv" || !host.absolutePath(file)) return;
      const popover = new HoverPopover(info.hoverParent, info.targetEl ?? null);
      drawPreview(app, popover.hoverEl.createDiv({ cls: "tabulae-hover" }), host, file, viewName);
    }),
  );
}
