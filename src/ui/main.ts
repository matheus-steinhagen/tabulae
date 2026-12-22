/**
 * src/ui/main.ts
 *
 * O QUE É
 * O plugin do Obsidian: registra o painel de .csv, os comandos, o contador
 * da barra de status, a leitura compartilhada e a configuração da vault
 * (as visualizações, D-021).
 *
 * POR QUE EXISTE
 * É a entrada que o Obsidian carrega (D-084). Nada pesado acontece ao
 * carregar (ARQ-10): um CSV só é lido quando aparece numa grade, num bloco
 * ou numa prévia.
 *
 * CONTRATO
 * - Registra VIEW_TYPE para a extensão csv (ARQ-03).
 * - Cada ação da grade é um comando "Tabulae: …", desligado sem grade
 *   ativa, sem atalho padrão no Obsidian; as teclas da grade chamam as
 *   mesmas ações (GRD-01).
 * - Uma sessão por CSV (o TFile), dividida entre os painéis que o mostram
 *   (D-037); o renomear do arquivo não a troca.
 * - O contador da barra de status mostra as linhas mudadas por fora na grade
 *   da área principal usada por último (getMostRecentLeaf); um clique vai à
 *   próxima; o comando "limpar os destaques" zera (DEC-44).
 * - A configuração é lida ao carregar (o data.json é pequeno) e relida no
 *   onExternalSettingsChange; o rename de um .csv dentro do Obsidian leva a
 *   configuração dele junto (VIS-03); uma mudança numa grade redesenha as
 *   outras grades abertas do mesmo CSV.
 * - Uma medição por vez (D-014): duas ao mesmo tempo disputam o processador
 *   e estragam os números das duas.
 * - "Novo CSV…" cria o arquivo vazio na pasta da nota aberta e abre a grade
 *   (D-025); "Converter para UTF-8…" grava o CSV novo ao lado (D-035).
 * - A leitura compartilhada (ReadCache, D-026), pelo caminho na vault, é de
 *   quem só lê (o bloco e a prévia); o modify, delete, create e rename de um
 *   .csv a descartam; uma mudança da configuração redesenha também os blocos.
 * - "Abrir o CSV do bloco sob o cursor" abre a grade na visualização do
 *   bloco (D-031).
 * - O create, delete e rename de qualquer arquivo redesenham as grades e os
 *   blocos abertos, juntos numa rajada de RELINK_MS, para o [[link]] de um
 *   valor ficar apagado ou aceso conforme a nota existe (D-085).
 *
 * DEPENDÊNCIAS
 * Pode importar: ui/gridView, ui/grid, ui/locale, ui/measure, ui/configStore, ui/modals, ui/embed, ui/external, ui/files, ui/types, data/session, data/readCache, view/config
 * Não pode importar: data/table
 *
 * TESTES
 * Sem teste automático (depende do Obsidian); aceite da fase 2, item 3.
 *
 * REFERÊNCIAS
 * Especificação, seções 2.2, 2.9, 3.2, 4.2, 5.2, 6.2, 7.2 e 8. D-014, D-021, D-025, D-026, D-031, D-035, D-036, D-037, D-039, D-043, D-044, D-077, D-080, D-083, D-084, D-085.
 *
 * NOTAS PARA IA
 * Tudo passa pela API da vault (ui/files), a mesma no desktop e no celular:
 * nada de caminho absoluto nem de módulo do Node.
 *
 * DIÁRIO DE DECISÕES
 * L-02 (2026-11-11): o contador segue a grade da área principal usada por
 *   último, e não a folha ativa. Por quê: o Stein viu o destaque e não viu o contador; um
 *   clique na barra lateral torna ativa a folha dela, e o
 *   getActiveViewOfType deixava de achar a grade. Status: ativa.
 */

import { debounce, MarkdownView, Notice, Plugin, TFile, TFolder, type WorkspaceLeaf } from "obsidian";
import { GridView, VIEW_TYPE } from "./gridView.js";
import { liveGrids, WIDTH_STEP, type Grid, type GridHost } from "./grid.js";
import { t, tn } from "./locale.js";
import { askConvert, askText } from "./modals.js";
import { blockErrorText, blockUnderCursor, parseBlockText, previewUnderCursor, refreshEmbeds, registerEmbeds, type EmbedHost } from "./embed.js";
import { ReadCache } from "../data/readCache.js";
import { CsvSession } from "../data/session.js";
import { measureView } from "./measure.js";
import { ConfigStore } from "./configStore.js";
import { renameCsv } from "../view/config.js";
import { columnRenamed, csvRenamed, resolveCsv } from "./external.js";
import { convertCsv, convertPreview, createCsv, ENCODINGS, readTable, vaultFile } from "./files.js";
import { loadTypes } from "./types.js";

const MEASURE_FILE = ".tabulae-medicao.jsonl";
const MEASURE_REPS = 10;
/** A rajada de arquivos criados, apagados ou renomeados (uma sincronização) vira um redesenho só. */
const RELINK_MS = 300;

export default class TabulaePlugin extends Plugin implements GridHost {
  private statusEl: HTMLElement | null = null;
  private measuring = false;
  private store: ConfigStore | null = null;
  private cache: ReadCache | null = null;

  async onload(): Promise<void> {
    this.store = new ConfigStore(this.app, this.manifest.dir ?? `${this.app.vault.configDir}/plugins/${this.manifest.id}`, () => this.refreshGrids(null));
    await this.store.load();
    this.app.workspace.onLayoutReady(() => void loadTypes(this.app));
    this.cache = new ReadCache((path) => readTable(this.app, path));
    const invalidate = (file: unknown, oldPath?: string) => {
      if (!(file instanceof TFile) || file.extension !== "csv") return;
      this.cache?.invalidate(file.path);
      if (oldPath) this.cache?.invalidate(oldPath);
    };
    this.registerEvent(this.app.vault.on("modify", (file) => invalidate(file)));
    // Uma cópia de conflito do Syncthing chega ou sai como outro arquivo da pasta: as grades conferem de novo (D-036).
    const recheck = (file: unknown) => {
      if (!(file instanceof TFile) || file.extension !== "csv") return;
      for (const grid of liveGrids) if (grid.file && grid.file !== file && grid.file.parent === file.parent) grid.checkConflicts();
    };
    // Um arquivo que nasce, some ou muda de nome muda quais links existem: grades e blocos redesenham, uma vez por rajada (D-085).
    const relink = debounce(
      () => {
        for (const grid of liveGrids) grid.repaintLinks();
        refreshEmbeds();
      },
      RELINK_MS,
      true,
    );
    this.registerEvent(this.app.vault.on("delete", (file) => (invalidate(file), recheck(file), relink())));
    this.registerEvent(this.app.vault.on("create", (file) => (invalidate(file), recheck(file), relink())));
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        invalidate(file, oldPath);
        relink();
        if (!(file instanceof TFile) || file.extension !== "csv" || !this.store) return;
        // As fórmulas que citam o CSV pelo nome acompanham a renomeação (FOR-04, D-066).
        const moved = renameCsv(this.store.config, oldPath, file.path);
        if (csvRenamed(this.app, this.store.config, oldPath, file.path) || moved) this.store.changed();
      }),
    );
    const embedHost: EmbedHost = {
      readCache: () => this.cache!,
      config: () => this.store!.config,
      gridHost: () => this,
      openCsv: (file, view) => this.app.workspace.openLinkText(view === "" ? file.path : `${file.path}#${view}`, "", false),
    };
    registerEmbeds(this, embedHost);
    this.addCommand({
      id: "preview-link",
      name: t("command.preview_link"),
      editorCallback: (editor, ctx) => {
        if (!ctx.file || !previewUnderCursor(this.app, embedHost, editor, ctx.file)) new Notice(t("hover.no_link"));
      },
    });
    this.addCommand({
      id: "new-csv",
      name: t("command.new_csv"),
      callback: () => void this.newCsv(),
    });
    this.addCommand({
      id: "convert-csv",
      name: t("command.convert_csv"),
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!(file instanceof TFile) || file.extension !== "csv") return false;
        if (!checking) void this.convertCsv(file);
        return true;
      },
    });
    this.addCommand({
      id: "open-embed-source",
      name: t("command.open_embed_source"),
      editorCallback: (editor, ctx) => {
        const text = blockUnderCursor(editor);
        const parsed = text === null ? null : parseBlockText(text);
        if (!parsed) {
          new Notice(t("embed.no_block"));
          return;
        }
        if (parsed.kind === "error") {
          new Notice(blockErrorText(parsed));
          return;
        }
        const from = ctx instanceof MarkdownView ? (ctx.file?.path ?? "") : "";
        const file = resolveCsv(this.app, parsed.block.source, from);
        if (!file) new Notice(t("embed.missing", { source: parsed.block.source }));
        else void embedHost.openCsv(file, parsed.block.view);
      },
    });
    this.registerView(VIEW_TYPE, (leaf: WorkspaceLeaf) => new GridView(leaf, this));
    this.registerExtensions(["csv"], VIEW_TYPE);
    this.statusEl = this.addStatusBarItem();
    this.statusEl.addClass("tabulae-status");
    this.statusEl.hide();
    this.registerDomEvent(this.statusEl, "click", () => this.activeGrid()?.gotoNextChanged());
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.refreshStatus()));
    this.addCommand({
      id: "clear-highlights",
      name: t("command.clear_highlights"),
      checkCallback: (checking) => {
        const view = this.activeGrid();
        if (!view) return false;
        if (!checking) view.clearHighlights();
        return true;
      },
    });
    this.addCommand({
      id: "next-changed",
      name: t("command.next_changed"),
      checkCallback: (checking) => {
        const view = this.activeGrid();
        if (!view || view.changed.size === 0) return false;
        if (!checking) view.gotoNextChanged();
        return true;
      },
    });
    const gridActions: [string, (view: Grid) => Promise<void>][] = [
      ["add-row", (v) => v.addRow()],
      ["delete-row", (v) => v.deleteRow()],
      ["edit-row", (v) => v.editRow()],
      ["delete-column", (v) => v.columns.deleteColumn()],
      ["rename-column", (v) => v.columns.renameColumn()],
      ["column-type", (v) => v.columns.setType()],
      ["empty-cell", (v) => v.emptyCell()],
      ["copy-above", (v) => v.copyAbove()],
      ["copy-cell", (v) => v.copyCell()],
      ["paste", (v) => v.paste()],
      ["fill-series", (v) => v.fillSeries()],
      ["full-value", async (v) => v.showFullValue()],
      ["undo", (v) => v.undo()],
      ["redo", (v) => v.redo()],
      ["choose-view", (v) => v.chooseView()],
      ["views-menu", (v) => v.viewsMenu()],
      ["configure-view", (v) => v.configureView()],
      ["columns-menu", (v) => v.columns.columnsMenu()],
      ["sort-asc", async (v) => v.sortBy(false, false)],
      ["sort-desc", async (v) => v.sortBy(true, false)],
      ["sort-add-asc", async (v) => v.sortBy(false, true)],
      ["sort-values", (v) => v.sortByValues()],
      ["clear-sort", async (v) => v.clearSort()],
      ["filter-column", (v) => v.filterColumn(false)],
      ["filter-by-cell", (v) => v.filterColumn(true)],
      ["edit-filter", (v) => v.editFilter()],
      ["clear-filter", async (v) => v.clearFilter()],
      ["group-by", async (v) => v.groupByColumn()],
      ["clear-group", async (v) => v.clearGroup()],
      ["groups", (v) => v.groupsDialog()],
      ["toggle-group", async (v) => v.toggleActiveGroup()],
      ["fold-groups", (v) => v.foldGroups()],
      ["move-to-column", (v) => v.moveToColumn()],
      ["group-by-pick", (v) => v.groupByPick()],
      ["row-search", async (v) => v.focusRowSearch()],
      ["move-column-left", async (v) => v.columns.moveColumnBy(-1)],
      ["move-column-right", async (v) => v.columns.moveColumnBy(1)],
      ["widen-column", async (v) => v.columns.resizeColumnBy(WIDTH_STEP)],
      ["narrow-column", async (v) => v.columns.resizeColumnBy(-WIDTH_STEP)],
      ["hide-column", async (v) => v.columns.hideColumn()],
      ["show-all-columns", async (v) => v.columns.showAllColumns()],
      ["insert-column", (v) => v.columns.insertColumn()],
      ["goto-row", (v) => v.gotoRow()],
      ["goto-column", (v) => v.gotoColumn()],
      ["search", async (v) => v.openSearch()],
      ["find-next", async (v) => v.findAgain(false)],
      ["find-previous", async (v) => v.findAgain(true)],
      ["new-formula-column", (v) => v.newFormulaColumn()],
      ["edit-formula", (v) => v.editFormula()],
      ["edit-footer", (v) => v.editFooter()],
      ["copy-markdown", (v) => v.copyMarkdown()],
      ["export-fods", (v) => v.exportFods()],
      ["export-xlsx", (v) => v.exportXlsx()],
      ["conflicts", (v) => v.resolveConflicts()],
    ];
    for (const [id, action] of gridActions) {
      this.addCommand({
        id,
        name: t(`command.${id.replace(/-/g, "_")}`),
        checkCallback: (checking) => {
          const view = this.activeGrid();
          if (!view?.session) return false;
          if (!checking) void action(view);
          return true;
        },
      });
    }
    this.addCommand({
      id: "measure",
      name: t("command.measure"),
      checkCallback: (checking) => {
        const view = this.activeGrid();
        if (!view?.session) return false;
        if (!checking) void this.measure(view);
        return true;
      },
    });
  }

  onunload(): void {
    void this.store?.flush();
  }

  async onExternalSettingsChange(): Promise<void> {
    await this.store?.externalChange();
  }

  configStore(): ConfigStore {
    return this.store!;
  }

  viewConfigChanged(source: Grid): void {
    this.refreshGrids(source);
  }

  /**
   * Redesenha as grades abertas, nos painéis e nos blocos (menos a que mudou,
   * que já se redesenhou), e os blocos que ainda mostram um aviso.
   */
  private refreshGrids(source: Grid | null): void {
    refreshEmbeds();
    for (const grid of liveGrids) if (grid !== source && (!source || grid.file === source.file)) grid.refresh();
  }

  readCache(): ReadCache {
    return this.cache!;
  }

  /** A coluna renomeada pelo tabulae: as fórmulas de outros CSVs que a citam acompanham (D-066). */
  columnRenamed(csvPath: string, from: string, to: string): void {
    if (this.store && columnRenamed(this.app, this.store.config, csvPath, from, to)) {
      this.store.changed();
      this.refreshGrids(null);
    }
  }

  /** Novo CSV (GRD-03): o arquivo vazio na pasta da nota aberta; a grade abre nele (D-025). */
  private async newCsv(): Promise<void> {
    const parent = this.app.workspace.getActiveFile()?.parent;
    const folder = parent instanceof TFolder && !parent.isRoot() ? parent.path : "";
    const name = (await askText(this.app, t("csv.new_title", { folder: folder === "" ? "/" : folder }), ""))?.trim();
    if (!name) return;
    const file = await createCsv(this.app, folder, name);
    if (typeof file === "string") new Notice(t("csv.create_failed", { reason: file }), 0);
    else await this.app.workspace.getLeaf(false).openFile(file);
  }

  /** Converte para UTF-8 (D-035): o CSV novo ao lado, na codificação que a pessoa escolhe, e o novo abre. */
  private async convertCsv(file: TFile): Promise<void> {
    const answer = await askConvert(this.app, file.basename, ENCODINGS, (encoding) => convertPreview(this.app, file, encoding));
    if (!answer) return;
    const created = await convertCsv(this.app, file, answer.encoding, answer.name);
    if (typeof created === "string") new Notice(t("convert.failed", { reason: created }), 0);
    else await this.app.workspace.getLeaf(false).openFile(created);
  }

  /** Uma sessão por CSV, dividida entre os painéis que o mostram (D-037). */
  private readonly sessions = new Map<TFile, { session: CsvSession; users: number }>();

  acquireSession(file: TFile): CsvSession {
    const shared = this.sessions.get(file);
    if (shared) {
      shared.users++;
      return shared.session;
    }
    const session = new CsvSession(vaultFile(this.app, file));
    this.sessions.set(file, { session, users: 1 });
    return session;
  }

  releaseSession(file: TFile, session: CsvSession): void {
    const shared = this.sessions.get(file);
    if (!shared || shared.session !== session) return;
    if (--shared.users <= 0) this.sessions.delete(file);
  }

  changedCountUpdated(view: Grid): void {
    if (view === this.activeGrid()) this.refreshStatus();
  }

  /** A grade da área principal usada por último (não a folha ativa: um clique na barra lateral não a esconde). */
  private activeGrid(): Grid | null {
    // A grade do bloco de uma nota vale enquanto tem o foco (D-088).
    for (const grid of liveGrids) if (grid.embedded && grid.focusEl.contains(document.activeElement)) return grid;
    const view = this.app.workspace.getMostRecentLeaf()?.view;
    return view instanceof GridView ? view.grid : null;
  }

  private refreshStatus(): void {
    if (!this.statusEl) return;
    const view = this.activeGrid();
    const n = view?.changed.size ?? 0;
    if (n === 0) {
      this.statusEl.hide();
      return;
    }
    this.statusEl.setText(tn("status.changed", n));
    this.statusEl.setAttr("aria-label", t("status.changed_hint"));
    this.statusEl.show();
  }

  private async measure(view: Grid): Promise<void> {
    if (this.measuring) {
      new Notice(t("measure.busy"));
      return;
    }
    this.measuring = true;
    new Notice(t("measure.started", { reps: MEASURE_REPS }));
    const result = await measureView(this.app, view, MEASURE_REPS).finally(() => (this.measuring = false));
    if (!result) {
      new Notice(t("measure.aborted"), 0);
      return;
    }
    const adapter = this.app.vault.adapter;
    const line = JSON.stringify(result) + "\n";
    if (await adapter.exists(MEASURE_FILE)) await adapter.append(MEASURE_FILE, line);
    else await adapter.write(MEASURE_FILE, line);
    new Notice(t("measure.done", { file: MEASURE_FILE }));
  }
}
