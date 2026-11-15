/**
 * src/plugin/main.ts
 *
 * O QUE É
 * O plugin do Obsidian: registra o painel de .csv, os comandos, a tela de
 * configurações, o contador da barra de status e a configuração da vault
 * (as visualizações, D-021).
 *
 * POR QUE EXISTE
 * É a entrada que o Obsidian carrega (D-010). Nada pesado acontece ao
 * carregar (ARQ-10): o incisa só é conferido no primeiro CSV aberto ou no
 * diagnóstico; as gravações pendentes de outra sessão (ARQ-11) só são
 * consultadas se existirem.
 *
 * CONTRATO
 * - Registra VIEW_TYPE para a extensão csv (ARQ-03).
 * - Cada ação da grade (linha nova, apagar e renomear a linha, apagar a
 *   coluna, esvaziar, copiar a de cima, copiar, desfazer, refazer) é um
 *   comando "Tabulae: …", desligado sem grade ativa, sem atalho padrão
 *   no Obsidian; as teclas da grade chamam as mesmas ações (GRD-01).
 * - ensureIncisa() lê o manifesto uma vez por sessão do Obsidian (ou depois
 *   que o caminho muda) e confere o contrato e as capacidades da fase
 *   do núcleo (CORE_CAPABILITIES); o diagnóstico mostra o resultado
 *   (GRD-13), também as capacidades de fora do núcleo que faltam.
 * - featureAvailable(função) diz se o incisa anuncia a capacidade de que a
 *   função depende (P-16, D-032); o comando sem ela some da paleta.
 * - O contador da barra de status mostra as linhas mudadas por fora na grade
 *   da área principal usada por último (getMostRecentLeaf); um clique vai à próxima; o comando "limpar os destaques" zera
 *   (DEC-44).
 * - As ações da visualização (abrir, salvar como, renomear e apagar a visualização;
 *   ordenar, filtrar, mover, alargar, estreitar, esconder e inserir coluna;
 *   ir para a linha e para a coluna; buscar) também são comandos (GRD-01,
 *   GRA-14).
 * - A configuração é lida ao carregar (o data.json é pequeno) e relida no
 *   onExternalSettingsChange; o rename de um .csv dentro do Obsidian leva a
 *   configuração dele junto (VIS-03); uma mudança numa grade redesenha as
 *   outras grades abertas do mesmo CSV.
 * - Uma medição por vez (D-014): duas ao mesmo tempo disputam o processador
 *   e estragam os números das duas.
 * - probeLog grava no .tabulae-sondagem.jsonl só quando esse arquivo
 *   existe (a sondagem o cria na vault de teste, D-013).
 * - "Novo CSV…" cria o arquivo pelo incisa na pasta da nota aberta, pede a
 *   primeira linha quando as linhas têm nome e abre a grade quando o
 *   Obsidian vê o arquivo (D-025).
 * - A leitura compartilhada (ReadCache, D-026) é de quem só lê (o bloco e a
 *   prévia); o modify, delete, create e rename de um .csv a descartam; uma
 *   mudança da configuração redesenha também os blocos.
 * - "Abrir o CSV do bloco sob o cursor" abre a grade na visualização do
 *   bloco (D-031); as fórmulas, o rodapé, a cópia em Markdown e o histórico
 *   são comandos da grade.
 *
 * DEPENDÊNCIAS
 * Pode importar: plugin/gridView, plugin/settings, plugin/locale, plugin/measure, plugin/configStore, plugin/modals, plugin/embed, plugin/external, incisa/manifest, core/csvSession, core/readCache, core/collection, view/config, view/embed
 * Não pode importar: grid/table
 *
 * TESTES
 * Sem teste automático (depende do Obsidian); aceite da fase 2, item 3.
 *
 * REFERÊNCIAS
 * Especificação, seções 2.2, 2.9, 3.2, 4.2, 5.2, 6.2 e 7.2. D-010, D-012, D-013, D-014, D-016, D-021, D-025, D-026, D-031, D-032, D-035, D-036, D-037, D-039, D-041, D-043, D-044.
 *
 * NOTAS PARA IA
 * O plugin roda dentro do Flatpak do Obsidian; o incisa é chamado lá dentro,
 * sem prefixo (o callBase não usa commandPrefix), com o estado do incisa da
 * pasta pessoal (incisaEnv, D-016); na vault de teste, o estado fica dentro
 * dela (D-015).
 * As gravações pendentes ficam no armazenamento local (por máquina): o
 * request_id só vale no estado do incisa desta máquina.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o resultado do manifesto fica em memória e é refeito
 *   quando o caminho muda ou no diagnóstico. Por quê: a impressão do
 *   manifesto (GRD-13) é para quando houver o que guardar entre sessões;
 *   nesta fase, uma leitura por sessão custa ~0,2 s uma vez. Status: ativa.
 * L-02 (2026-11-11): o contador segue a grade da área principal usada por
 *   último, e não a folha ativa, e cada atualização vai ao registro da
 *   sondagem. Por quê: o Stein viu o destaque e não viu o contador; um
 *   clique na barra lateral torna ativa a folha dela, e o
 *   getActiveViewOfType deixava de achar a grade. Status: ativa.
 */

import { FileSystemAdapter, MarkdownView, Notice, Plugin, TFile, TFolder, type WorkspaceLeaf } from "obsidian";
import { join } from "node:path";
import { GridView, VIEW_TYPE, type GridHost } from "./gridView.js";
import { SettingsTab, incisaEnv, incisaPath } from "./settings.js";
import { errorText, t, tn } from "./locale.js";
import { askConvert, askNewCsv, askText } from "./modals.js";
import { blockUnderCursor, previewUnderCursor, refreshEmbeds, registerEmbeds, type EmbedHost } from "./embed.js";
import { ReadCache } from "../core/readCache.js";
import { convertCsv, createCsv } from "../core/collection.js";
import { parseBlock } from "../view/embed.js";
import { measureView } from "./measure.js";
import { ALL_CAPABILITIES, CORE_CAPABILITIES, capabilityOf, checkManifest, readManifest } from "../incisa/manifest.js";
import { CsvSession, readTable, type CallBase, type PendingEntry, type PendingStore } from "../core/csvSession.js";
import { ConfigStore } from "./configStore.js";
import { renameCsv } from "../view/config.js";
import { columnRenamed, csvRenamed } from "./external.js";

const PENDING_KEY = "tabulae-pending";
const PROBE_FILE = ".tabulae-sondagem.jsonl";
const MEASURE_FILE = ".tabulae-medicao.jsonl";
const MEASURE_REPS = 10;
const FILE_WAIT_TRIES = 40;
const FILE_WAIT_MS = 50;
/** As codificações oferecidas na conversão, as mais comuns de planilhas antigas; nomes do Python, que o incisa usa (D-370 dele). */
const ENCODINGS = ["cp1252", "latin-1", "iso-8859-15", "cp850", "mac-roman", "utf-16"] as const;

export default class TabulaePlugin extends Plugin implements GridHost {
  private statusEl: HTMLElement | null = null;
  private incisaChecked: { path: string; ok: boolean; present: Set<string> } | null = null;
  private measuring = false;
  private store: ConfigStore | null = null;
  private cache: ReadCache | null = null;

  async onload(): Promise<void> {
    this.store = new ConfigStore(this.app, this.manifest.dir ?? `${this.app.vault.configDir}/plugins/${this.manifest.id}`, () => this.refreshGrids(null));
    await this.store.load();
    this.cache = new ReadCache(async (path) => {
      const r = await readTable(this.callBase(), path);
      if (r.kind === "ok") return r.table;
      throw new Error(errorText(r.code, r.message));
    });
    const invalidate = (file: unknown, oldPath?: string) => {
      if (!(file instanceof TFile) || file.extension !== "csv") return;
      const abs = this.absolutePath(file);
      if (abs) this.cache?.invalidate(abs);
      const base = this.basePath();
      if (oldPath && base) this.cache?.invalidate(join(base, oldPath));
    };
    this.registerEvent(this.app.vault.on("modify", (file) => invalidate(file)));
    // Uma cópia de conflito do Syncthing chega ou sai como outro arquivo da pasta: as grades conferem de novo (D-036).
    const recheck = (file: unknown) => {
      if (!(file instanceof TFile) || file.extension !== "csv") return;
      for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
        const view = leaf.view;
        if (view instanceof GridView && view.file && view.file !== file && view.file.parent === file.parent) void view.checkConflicts();
      }
    };
    this.registerEvent(this.app.vault.on("delete", (file) => (invalidate(file), recheck(file))));
    this.registerEvent(this.app.vault.on("create", (file) => (invalidate(file), recheck(file))));
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        invalidate(file, oldPath);
        if (!(file instanceof TFile) || file.extension !== "csv" || !this.store) return;
        // As fórmulas que citam o CSV pelo nome acompanham a renomeação (FOR-04, D-066).
        const moved = renameCsv(this.store.config, oldPath, file.path);
        if (csvRenamed(this.app, this.store.config, oldPath, file.path) || moved) this.store.changed();
      }),
    );
    const embedHost: EmbedHost = {
      readCache: () => this.cache!,
      config: () => this.store!.config,
      absolutePath: (file) => this.absolutePath(file),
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
      checkCallback: (checking) => {
        if (!this.featureAvailable("new-csv")) return false;
        if (!checking) void this.newCsv();
        return true;
      },
    });
    this.addCommand({
      id: "convert-csv",
      name: t("command.convert_csv"),
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!(file instanceof TFile) || file.extension !== "csv" || !this.featureAvailable("convert-csv")) return false;
        if (!checking) void this.convertCsv(file);
        return true;
      },
    });
    this.addCommand({
      id: "open-embed-source",
      name: t("command.open_embed_source"),
      editorCallback: (editor, ctx) => {
        const text = blockUnderCursor(editor);
        const parsed = text === null ? null : parseBlock(text);
        if (!parsed) {
          new Notice(t("embed.no_block"));
          return;
        }
        if (parsed.kind === "error") {
          new Notice(t(parsed.key, parsed.values));
          return;
        }
        const from = ctx instanceof MarkdownView ? (ctx.file?.path ?? "") : "";
        const file = this.app.metadataCache.getFirstLinkpathDest(parsed.block.source, from);
        if (!file) new Notice(t("embed.missing", { source: parsed.block.source }));
        else void this.app.workspace.openLinkText(parsed.block.view === "" ? file.path : `${file.path}#${parsed.block.view}`, from, false);
      },
    });
    this.registerView(VIEW_TYPE, (leaf: WorkspaceLeaf) => new GridView(leaf, this));
    this.registerExtensions(["csv"], VIEW_TYPE);
    this.addSettingTab(new SettingsTab(this.app, this));
    this.statusEl = this.addStatusBarItem();
    this.statusEl.addClass("tabulae-status");
    this.statusEl.hide();
    this.registerDomEvent(this.statusEl, "click", () => this.activeGrid()?.gotoNextChanged());
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.refreshStatus()));
    this.addCommand({ id: "diagnose", name: t("command.diagnose"), callback: () => void this.diagnose() });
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
    const gridActions: [string, (view: GridView) => Promise<void>][] = [
      ["add-row", (v) => v.addRow()],
      ["delete-row", (v) => v.deleteRow()],
      ["rename-row", (v) => v.renameRow()],
      ["edit-row", (v) => v.editRow()],
      ["delete-column", (v) => v.deleteColumn()],
      ["rename-column", (v) => v.renameColumn()],
      ["empty-cell", (v) => v.emptyCell()],
      ["copy-above", (v) => v.copyAbove()],
      ["copy-cell", (v) => v.copyCell()],
      ["paste", (v) => v.paste()],
      ["fill-series", (v) => v.fillSeries()],
      ["full-value", async (v) => v.showFullValue()],
      ["undo", (v) => v.undo()],
      ["redo", (v) => v.redo()],
      ["choose-view", (v) => v.chooseView()],
      ["save-view-as", (v) => v.saveViewAs()],
      ["rename-view", (v) => v.renameView()],
      ["delete-view", (v) => v.deleteView()],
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
      ["set-limit", (v) => v.setLimit()],
      ["row-height", (v) => v.chooseRowHeight()],
      ["view-type", (v) => v.chooseViewType()],
      ["card-options", (v) => v.cardOptions()],
      ["list-options", (v) => v.listOptions()],
      ["view-options", (v) => v.viewOptions()],
      ["groups", (v) => v.groupsDialog()],
      ["toggle-group", async (v) => v.toggleActiveGroup()],
      ["fold-groups", (v) => v.foldGroups()],
      ["kanban-options", (v) => v.kanbanOptions()],
      ["move-to-column", (v) => v.moveToColumn()],
      ["group-by-pick", (v) => v.groupByPick()],
      ["row-search", async (v) => v.focusRowSearch()],
      ["move-column-left", async (v) => v.moveColumnBy(-1)],
      ["move-column-right", async (v) => v.moveColumnBy(1)],
      ["widen-column", async (v) => v.resizeColumnBy(40)],
      ["narrow-column", async (v) => v.resizeColumnBy(-40)],
      ["hide-column", async (v) => v.hideColumn()],
      ["show-all-columns", async (v) => v.showAllColumns()],
      ["insert-column", (v) => v.insertColumn()],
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
      ["history", (v) => v.showHistory()],
      ["conflicts", (v) => v.resolveConflicts()],
    ];
    for (const [id, action] of gridActions) {
      this.addCommand({
        id,
        name: t(`command.${id.replace(/-/g, "_")}`),
        checkCallback: (checking) => {
          const view = this.activeGrid();
          if (!view?.session || !this.featureAvailable(id)) return false;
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
    this.app.workspace.onLayoutReady(() => void this.resolveOldPending());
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

  viewConfigChanged(source: GridView): void {
    this.refreshGrids(source);
  }

  /** Redesenha as grades abertas (menos a que mudou, que já se redesenhou) e os blocos embutidos. */
  private refreshGrids(source: GridView | null): void {
    refreshEmbeds();
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      const view = leaf.view;
      if (view instanceof GridView && view !== source && (!source || view.file === source.file)) view.refresh();
    }
  }

  callBase(): CallBase {
    return { executable: incisaPath(this.app), env: incisaEnv(this.basePath()) };
  }

  private basePath(): string | null {
    const adapter = this.app.vault.adapter;
    return adapter instanceof FileSystemAdapter ? adapter.getBasePath() : null;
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

  absolutePath(file: TFile): string | null {
    const base = this.basePath();
    return base === null ? null : join(base, file.path);
  }

  /** Novo CSV (GRD-03): o incisa cria o arquivo vazio na pasta da nota aberta; com nome nas linhas, pede a primeira (DEC-40). */
  private async newCsv(): Promise<void> {
    const base = this.basePath();
    if (base === null) {
      new Notice(t("banner.no_filesystem"));
      return;
    }
    if (!(await this.ensureIncisa())) {
      new Notice(t("banner.incisa_unavailable"));
      return;
    }
    const parent = this.app.workspace.getActiveFile()?.parent;
    const folder = parent instanceof TFolder && !parent.isRoot() ? parent.path : "";
    const answer = await askNewCsv(this.app, folder);
    if (!answer) return;
    const created = await createCsv(this.callBase(), join(base, folder), answer.name);
    if (created.kind !== "created") {
      new Notice(t("csv.create_failed", { reason: errorText(created.code, created.message) }), 0);
      return;
    }
    const path = folder === "" ? `${answer.name}.csv` : `${folder}/${answer.name}.csv`;
    if (answer.named) {
      const first = await askText(this.app, t("csv.first_row_title"), "");
      if (first !== null) {
        const session = new CsvSession(join(base, path), this.callBase());
        const loaded = await session.load();
        const r = loaded.kind === "ok" ? await session.addRow(first, {}) : null;
        if (r && r.kind !== "committed") new Notice(t("csv.create_failed", { reason: r.kind === "refused" || r.kind === "error" ? errorText(r.code, r.message) : r.kind }), 0);
      }
    }
    const file = await this.waitForFile(path);
    if (file) await this.app.workspace.getLeaf(false).openFile(file);
  }

  /** Converte para UTF-8 (D-035): o incisa grava um CSV novo ao lado, na codificação que a pessoa escolhe, e o novo abre. */
  private async convertCsv(file: TFile): Promise<void> {
    const abs = this.absolutePath(file);
    if (abs === null) {
      new Notice(t("banner.no_filesystem"));
      return;
    }
    if (!(await this.ensureIncisa())) {
      new Notice(t("banner.incisa_unavailable"));
      return;
    }
    const answer = await askConvert(this.app, file.basename, ENCODINGS, async (encoding, name) => {
      const r = await convertCsv(this.callBase(), abs, encoding, name, true);
      return r.kind === "preview" ? { kind: "ok", text: r.text, records: r.records } : { kind: "failed", reason: r.kind === "converted" ? "" : errorText(r.code, r.message) };
    });
    if (!answer) return;
    const r = await convertCsv(this.callBase(), abs, answer.encoding, answer.name, false);
    if (r.kind !== "converted") {
      new Notice(t("convert.failed", { reason: r.kind === "preview" ? "" : errorText(r.code, r.message) }), 0);
      return;
    }
    const folder = file.parent && !file.parent.isRoot() ? `${file.parent.path}/` : "";
    const created = await this.waitForFile(`${folder}${answer.name}.csv`);
    if (created) await this.app.workspace.getLeaf(false).openFile(created);
  }

  /** O arquivo criado pelo incisa aparece na vault quando o Obsidian o vê no disco (poucos ms, F-06). */
  private async waitForFile(path: string): Promise<TFile | null> {
    for (let i = 0; i < FILE_WAIT_TRIES; i++) {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (file instanceof TFile) return file;
      await new Promise((resolve) => window.setTimeout(resolve, FILE_WAIT_MS));
    }
    return null;
  }

  /** Uma sessão por CSV, dividida entre os painéis que o mostram (D-037). */
  private readonly sessions = new Map<string, { session: CsvSession; users: number }>();

  acquireSession(csvPath: string): CsvSession {
    const shared = this.sessions.get(csvPath);
    if (shared) {
      shared.users++;
      return shared.session;
    }
    const session = new CsvSession(csvPath, this.callBase(), this.pendingStore());
    this.sessions.set(csvPath, { session, users: 1 });
    return session;
  }

  releaseSession(session: CsvSession): void {
    const shared = this.sessions.get(session.csvPath);
    if (!shared || shared.session !== session) return;
    if (--shared.users <= 0) this.sessions.delete(session.csvPath);
  }

  pendingStore(): PendingStore {
    return {
      load: () => {
        const raw = this.app.loadLocalStorage(PENDING_KEY);
        return Array.isArray(raw) ? (raw as PendingEntry[]) : [];
      },
      save: (entries) => this.app.saveLocalStorage(PENDING_KEY, entries.length > 0 ? entries : null),
    };
  }

  async ensureIncisa(): Promise<boolean> {
    const path = incisaPath(this.app);
    if (this.incisaChecked?.path === path) return this.incisaChecked.ok;
    const result = await readManifest(path);
    const check = result.ok ? checkManifest(result.manifest, CORE_CAPABILITIES) : null;
    const present = new Set(result.ok ? result.manifest.capabilities.map((c) => c.id) : []);
    this.incisaChecked = { path, ok: check !== null && check.contractOk && check.missing.length === 0, present };
    return this.incisaChecked.ok;
  }

  /** Se o incisa anuncia a capacidade de que a função depende (P-16); antes da primeira conferência, sim. */
  featureAvailable(feature: string): boolean {
    const capability = capabilityOf(feature);
    return capability === null || !this.incisaChecked || this.incisaChecked.present.has(capability);
  }

  async diagnose(): Promise<void> {
    this.incisaChecked = null;
    const path = incisaPath(this.app);
    const result = await readManifest(path);
    if (!result.ok) {
      new Notice(t("diagnose.unreachable", { path, reason: result.reason }), 0);
      return;
    }
    const check = checkManifest(result.manifest, CORE_CAPABILITIES);
    const optional = checkManifest(result.manifest, ALL_CAPABILITIES).missing.filter((c) => !check.missing.includes(c));
    if (!check.contractOk) new Notice(t("diagnose.contract", { path, contract: String(result.manifest.contractVersion) }), 0);
    else if (check.missing.length > 0) new Notice(t("diagnose.missing", { path, missing: check.missing.join(", ") }), 0);
    else if (optional.length > 0) new Notice(t("diagnose.partial", { path, version: result.manifest.version, missing: optional.join(", ") }), 0);
    else new Notice(t("diagnose.ok", { path, version: result.manifest.version }));
    this.incisaChecked = { path, ok: check.contractOk && check.missing.length === 0, present: new Set(result.manifest.capabilities.map((c) => c.id)) };
  }

  changedCountUpdated(view: GridView): void {
    if (view === this.activeGrid()) this.refreshStatus();
  }

  probeLog(event: string, payload: Record<string, unknown>): void {
    const adapter = this.app.vault.adapter;
    void adapter.exists(PROBE_FILE).then((exists) => {
      if (exists) void adapter.append(PROBE_FILE, JSON.stringify({ at: new Date().toISOString(), source: "tabulae", event, ...payload }) + "\n");
    });
  }

  /** A grade da área principal usada por último (não a folha ativa: um clique na barra lateral não a esconde). */
  private activeGrid(): GridView | null {
    const view = this.app.workspace.getMostRecentLeaf()?.view;
    return view instanceof GridView ? view : null;
  }

  private refreshStatus(): void {
    if (!this.statusEl) return;
    const view = this.activeGrid();
    const n = view?.changed.size ?? 0;
    this.probeLog("status.refresh", { file: view?.file?.path ?? null, changed: n });
    if (n === 0) {
      this.statusEl.hide();
      return;
    }
    this.statusEl.setText(tn("status.changed", n));
    this.statusEl.setAttr("aria-label", t("status.changed_hint"));
    this.statusEl.show();
  }

  private async resolveOldPending(): Promise<void> {
    const store = this.pendingStore();
    const paths = [...new Set(store.load().map((e) => e.csvPath))];
    if (paths.length === 0) return;
    let committed = 0;
    let notWritten = 0;
    let unknown = 0;
    for (const path of paths) {
      const s = await new CsvSession(path, this.callBase(), store).resolvePendingWrites();
      committed += s.committed;
      notWritten += s.notWritten;
      unknown += s.unknown;
    }
    new Notice(t("pending.resolved", { committed, notWritten, unknown }));
  }

  private async measure(view: GridView): Promise<void> {
    if (this.measuring) {
      new Notice(t("measure.busy"));
      return;
    }
    this.measuring = true;
    new Notice(t("measure.started", { reps: MEASURE_REPS }));
    const result = await measureView(view, MEASURE_REPS).finally(() => (this.measuring = false));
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
