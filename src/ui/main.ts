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
 * - Cada ação da grade (GRID_ACTIONS, ui/grid) é um comando "Tabulae: …",
 *   desligado sem grade ativa com o CSV aberto (o limpar os destaques basta a
 *   grade; o ir à próxima mudada pede uma), sem atalho padrão no Obsidian; as
 *   teclas e os menus da grade chamam as mesmas ações (GRD-01).
 * - Uma sessão por CSV (o TFile), dividida entre os painéis que o mostram
 *   (D-037); o renomear do arquivo não a troca.
 * - O contador da barra de status mostra as linhas mudadas por fora na grade
 *   da área principal usada por último (getMostRecentLeaf); um clique vai à
 *   próxima; o comando "limpar os destaques" zera (DEC-44).
 * - A configuração é lida ao carregar (o data.json é pequeno) e relida no
 *   onExternalSettingsChange; o rename de um .csv dentro do Obsidian leva a
 *   configuração dele junto (VIS-03); uma mudança numa grade redesenha as
 *   outras grades abertas do mesmo CSV.
 * - "Nova planilha" (comando, e o menu de uma pasta na árvore de arquivos) cria
 *   o CSV vazio Sem título, sem perguntar, na pasta clicada ou na das notas
 *   novas, e o abre com o título em edição, como o Bases (D-097); "Converter para UTF-8…" grava o CSV novo ao lado (D-035).
 * - A leitura compartilhada (ReadCache, D-026), pelo caminho na vault, é de
 *   quem só lê (o bloco e a prévia); o modify, delete, create e rename de um
 *   .csv a descartam; uma mudança da configuração redesenha também os blocos
 *   e todas as grades abertas, porque a coluna de fórmula de um CSV aparece
 *   no que o cita (D-095).
 * - "Abrir o CSV do bloco sob o cursor" abre a grade na visualização do
 *   bloco (D-089).
 * - A medição não é do plugin: fica no bench (npm run bench, D-092).
 * - O create, delete e rename de qualquer arquivo redesenham as grades e os
 *   blocos abertos, juntos numa rajada de RELINK_MS, para o [[link]] de um
 *   valor ficar apagado ou aceso conforme a nota existe (D-085).
 *
 * DEPENDÊNCIAS
 * Pode importar: ui/gridView, ui/grid, ui/locale, ui/configStore, ui/modals, ui/embed, ui/external, ui/files, ui/types, data/session, data/readCache, view/config
 * Não pode importar: data/table
 *
 * TESTES
 * Sem teste automático (depende do Obsidian); aceite da fase 2, item 3.
 *
 * REFERÊNCIAS
 * Especificação, seções 2.2, 2.9, 3.2, 4.2, 5.2, 6.2, 7.2 e 8. D-021, D-026, D-035, D-036, D-037, D-039, D-043, D-044, D-077, D-080, D-083, D-084, D-085, D-092, D-095, D-097.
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
import { GRID_ACTIONS, liveGrids, type Grid, type GridHost } from "./grid.js";
import { t, tn } from "./locale.js";
import { askConvert } from "./modals.js";
import { blockErrorText, blockUnderCursor, parseBlockText, previewUnderCursor, refreshEmbeds, registerEmbeds } from "./embed.js";
import { ReadCache } from "../data/readCache.js";
import { CsvSession } from "../data/session.js";
import { ConfigStore } from "./configStore.js";
import { renameCsv } from "../view/config.js";
import { columnRenamed, csvRenamed, resolveCsv } from "./external.js";
import { convertCsv, convertPreview, createCsv, ENCODINGS, readTable, vaultFile } from "./files.js";
import { loadTypes } from "./types.js";

/** A rajada de arquivos criados, apagados ou renomeados (uma sincronização) vira um redesenho só. */
const RELINK_MS = 300;

export default class TabulaePlugin extends Plugin implements GridHost {
  private statusEl: HTMLElement | null = null;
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
        for (const grid of liveGrids) grid.schedulePaint();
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
    registerEmbeds(this, this);
    this.addCommand({
      id: "preview-link",
      name: t("command.preview_link"),
      editorCallback: (editor, ctx) => {
        if (!ctx.file || !previewUnderCursor(this.app, this, editor, ctx.file)) new Notice(t("hover.no_link"));
      },
    });
    this.addCommand({
      id: "new-csv",
      name: t("command.new_csv"),
      callback: () => void this.newCsv(),
    });
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (!(file instanceof TFolder)) return;
        menu.addItem((item) => item.setSection("action-primary").setTitle(t("command.new_csv")).setIcon("table").onClick(() => void this.newCsv(file)));
      }),
    );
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
        else void this.openCsv(file, parsed.block.view);
      },
    });
    this.registerView(VIEW_TYPE, (leaf: WorkspaceLeaf) => new GridView(leaf, this));
    this.registerExtensions(["csv"], VIEW_TYPE);
    this.statusEl = this.addStatusBarItem();
    this.statusEl.addClass("tabulae-status");
    this.statusEl.hide();
    this.registerDomEvent(this.statusEl, "click", () => this.activeGrid()?.gotoNextChanged());
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.refreshStatus()));
    // O limpar os destaques basta a grade; o ir à próxima mudada pede uma; as outras, o CSV aberto.
    const when: Partial<Record<keyof typeof GRID_ACTIONS, (grid: Grid) => boolean>> = {
      "clear-highlights": () => true,
      "next-changed": (grid) => grid.changed.size > 0,
    };
    for (const id of Object.keys(GRID_ACTIONS) as (keyof typeof GRID_ACTIONS)[]) {
      const [run] = GRID_ACTIONS[id];
      const ready = when[id] ?? ((grid: Grid) => grid.session !== null);
      this.addCommand({
        id,
        name: t(`command.${id.replace(/-/g, "_")}`),
        checkCallback: (checking) => {
          const grid = this.activeGrid();
          if (!grid || !ready(grid)) return false;
          if (!checking) void run(grid);
          return true;
        },
      });
    }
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
   * que já se redesenhou), e os blocos que ainda mostram um aviso. Todas, e
   * não só as do mesmo CSV: a coluna de fórmula de um CSV aparece no que o
   * cita (D-095).
   */
  private refreshGrids(source: Grid | null): void {
    refreshEmbeds();
    for (const grid of liveGrids) if (grid !== source) grid.refresh();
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

  /** Abre o CSV numa aba, na visualização pedida ("" é a padrão, D-089). */
  private openCsv(file: TFile, view: string): Promise<void> {
    return this.app.workspace.openLinkText(view === "" ? file.path : `${file.path}#${view}`, "", false);
  }

  /**
   * Nova planilha (D-097): o CSV vazio Sem título na pasta dada ou na das notas
   * novas, aberto com o título em edição, como o Bases.
   */
  private async newCsv(parent?: TFolder): Promise<void> {
    const folder = parent ?? this.app.fileManager.getNewFileParent(this.app.workspace.getActiveFile()?.path ?? "");
    const file = await createCsv(this.app, folder.isRoot() ? "" : folder.path);
    if (typeof file === "string") new Notice(t("csv.create_failed", { reason: file }), 0);
    else await this.app.workspace.getLeaf(false).openFile(file, { eState: { rename: "all" } });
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
    for (const grid of liveGrids) if (grid.embedded && grid.contentEl.contains(document.activeElement)) return grid;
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
}
