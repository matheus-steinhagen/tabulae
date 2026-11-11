/**
 * src/plugin/main.ts
 *
 * O QUE É
 * O plugin do Obsidian: registra a vista de .csv, os comandos, a tela de
 * configurações e o contador da barra de status.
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
 *   comando "Tabularium: …", desligado sem grade ativa, sem atalho padrão
 *   no Obsidian; as teclas da grade chamam as mesmas ações (GRD-01).
 * - ensureIncisa() lê o manifesto uma vez por sessão do Obsidian (ou depois
 *   que o caminho muda) e confere o contrato e as capacidades da fase
 *   (PHASE1_CAPABILITIES); o diagnóstico mostra o resultado (GRD-13).
 * - O contador da barra de status mostra as linhas mudadas por fora na grade
 *   da área principal usada por último (getMostRecentLeaf); um clique vai à próxima; o comando "limpar os destaques" zera
 *   (DEC-44).
 * - Uma medição por vez (D-014): duas ao mesmo tempo disputam o processador
 *   e estragam os números das duas.
 * - probeLog grava no .tabularium-sondagem.jsonl só quando esse arquivo
 *   existe (a sondagem o cria na vault de teste, D-013).
 *
 * DEPENDÊNCIAS
 * Pode importar: plugin/gridView, plugin/settings, plugin/locale, plugin/measure, incisa/manifest, core/csvSession
 * Não pode importar: grid/table
 *
 * TESTES
 * Sem teste automático (depende do Obsidian); aceite da fase 2, item 3.
 *
 * REFERÊNCIAS
 * Especificação, seções 2.2, 2.9 e 3.2. D-010, D-012, D-013, D-014, D-016.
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

import { FileSystemAdapter, Notice, Plugin, type WorkspaceLeaf } from "obsidian";
import { GridView, VIEW_TYPE, type GridHost } from "./gridView.js";
import { SettingsTab, incisaEnv, incisaPath } from "./settings.js";
import { t, tn } from "./locale.js";
import { measureView } from "./measure.js";
import { PHASE1_CAPABILITIES, checkManifest, readManifest } from "../incisa/manifest.js";
import { CsvSession, type CallBase, type PendingEntry, type PendingStore } from "../core/csvSession.js";

const PENDING_KEY = "tabularium-pending";
const PROBE_FILE = ".tabularium-sondagem.jsonl";
const MEASURE_FILE = ".tabularium-medicao.jsonl";
const MEASURE_REPS = 10;

export default class TabulariumPlugin extends Plugin implements GridHost {
  private statusEl: HTMLElement | null = null;
  private incisaChecked: { path: string; ok: boolean } | null = null;
  private measuring = false;

  async onload(): Promise<void> {
    this.registerView(VIEW_TYPE, (leaf: WorkspaceLeaf) => new GridView(leaf, this));
    this.registerExtensions(["csv"], VIEW_TYPE);
    this.addSettingTab(new SettingsTab(this.app, this));
    this.statusEl = this.addStatusBarItem();
    this.statusEl.addClass("tabularium-status");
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
      ["delete-column", (v) => v.deleteColumn()],
      ["empty-cell", (v) => v.emptyCell()],
      ["copy-above", (v) => v.copyAbove()],
      ["copy-cell", (v) => v.copyCell()],
      ["undo", (v) => v.undo()],
      ["redo", (v) => v.redo()],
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
    this.app.workspace.onLayoutReady(() => void this.resolveOldPending());
  }

  callBase(): CallBase {
    const adapter = this.app.vault.adapter;
    const base = adapter instanceof FileSystemAdapter ? adapter.getBasePath() : null;
    return { executable: incisaPath(this.app), env: incisaEnv(base) };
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
    const ok = result.ok && checkManifest(result.manifest, PHASE1_CAPABILITIES).contractOk && checkManifest(result.manifest, PHASE1_CAPABILITIES).missing.length === 0;
    this.incisaChecked = { path, ok };
    return ok;
  }

  async diagnose(): Promise<void> {
    this.incisaChecked = null;
    const path = incisaPath(this.app);
    const result = await readManifest(path);
    if (!result.ok) {
      new Notice(t("diagnose.unreachable", { path, reason: result.reason }), 0);
      return;
    }
    const check = checkManifest(result.manifest, PHASE1_CAPABILITIES);
    if (!check.contractOk) new Notice(t("diagnose.contract", { path, contract: String(result.manifest.contractVersion) }), 0);
    else if (check.missing.length > 0) new Notice(t("diagnose.missing", { path, missing: check.missing.join(", ") }), 0);
    else new Notice(t("diagnose.ok", { path, version: result.manifest.version }));
    this.incisaChecked = { path, ok: check.contractOk && check.missing.length === 0 };
  }

  changedCountUpdated(view: GridView): void {
    if (view === this.activeGrid()) this.refreshStatus();
  }

  probeLog(event: string, payload: Record<string, unknown>): void {
    const adapter = this.app.vault.adapter;
    void adapter.exists(PROBE_FILE).then((exists) => {
      if (exists) void adapter.append(PROBE_FILE, JSON.stringify({ at: new Date().toISOString(), source: "tabularium", event, ...payload }) + "\n");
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
