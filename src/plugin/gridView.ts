/**
 * src/plugin/gridView.ts
 *
 * O QUE É
 * A vista do Obsidian que abre um .csv numa grade: desenha só o que se vê,
 * navega pelo teclado, edita uma célula e se atualiza quando o arquivo muda.
 *
 * POR QUE EXISTE
 * É a apresentação (DEC-18): toda leitura e gravação vai à CsvSession, que
 * fala com o incisa. Aqui ficam só o DOM, o teclado, os estados da célula e
 * os avisos (especificação 2.5 a 2.7).
 *
 * CONTRATO
 * - VIEW_TYPE é o tipo registrado para a extensão csv (ARQ-03).
 * - A grade é role="grid", com uma parada de Tab; a célula ativa é anunciada
 *   por aria-activedescendant; aria-rowcount e aria-colcount são os reais.
 * - Uma gravação mostra a célula "em confirmação" até a resposta; uma
 *   recusa volta ao valor do arquivo e mostra a faixa com o motivo e o texto
 *   digitado; um resultado desconhecido fica "em confirmação" (ARQ-11).
 * - O evento modify do próprio arquivo agenda uma releitura (300 ms, dobrando
 *   até 2 s, ARQ-04); as linhas mudadas por fora ficam destacadas, e o
 *   plugin mostra o contador na barra de status (DEC-44).
 * - reload(), editCell() e firstPaint() existem também para a medição
 *   (especificação 2.9); suspendAutoReload desliga a releitura automática.
 *
 * DEPENDÊNCIAS
 * Pode importar: core/csvSession, core/changes, grid/table, grid/viewport, grid/navigation, plugin/locale
 * Não pode importar: incisa/transport
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); as regras estão nos módulos puros
 * testados (viewport, navigation, changes, csvSession). Aceite da fase 2,
 * item 3.
 *
 * REFERÊNCIAS
 * Especificação, seções 2.4 a 2.7. D-009, D-011.
 *
 * NOTAS PARA IA
 * O desenho é refeito inteiro a cada quadro de rolagem (só as células
 * visíveis, umas centenas); não guarde referência a um elemento de célula,
 * guarde a linha e a coluna lógicas.
 * A coluna da chave (nome ou número da linha) é cabeçalho de linha, não
 * navegável e não editável nesta fase (renomear fica fora, 2.3).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): altura de linha 28 px, largura de coluna 160 px, chave
 *   180 px. Por quê: D-009, tamanhos fixos na fase 2. Status: ativa.
 * L-02 (2026-11-11): o valor digitado aparece na célula enquanto a gravação
 *   está em confirmação. Por quê: a pessoa vê o que digitou; o estado diz
 *   que ainda não está no arquivo (ARQ-11). Status: ativa.
 */

import { FileSystemAdapter, FileView, type TFile, type ViewStateResult, type WorkspaceLeaf } from "obsidian";
import { join } from "node:path";
import { CsvSession, type CallBase, type EditResult, type LoadResult, type PendingStore } from "../core/csvSession.js";
import { nextDelay } from "../core/changes.js";
import { isList, rowCount, type Table } from "../grid/table.js";
import { scrollToShow, visibleRange } from "../grid/viewport.js";
import { move, type Cell, type NavKey } from "../grid/navigation.js";
import { errorText, t } from "./locale.js";

export const VIEW_TYPE = "tabularium-grid";

const ROW_H = 28;
const COL_W = 160;
const KEY_W = 180;
const HEADER_H = 30;
const OVERSCAN = 4;

export interface GridHost {
  callBase(): CallBase;
  pendingStore(): PendingStore;
  ensureIncisa(): Promise<boolean>;
  changedCountUpdated(view: GridView): void;
  probeLog(event: string, payload: Record<string, unknown>): void;
}

let viewCounter = 0;

export class GridView extends FileView {
  session: CsvSession | null = null;
  changed = new Set<string>();
  suspendAutoReload = false;
  private readonly uid = `tabularium-${++viewCounter}`;
  private active: Cell = { row: 0, col: 0 };
  private inflight = new Map<string, string>();
  private bannerEl!: HTMLElement;
  private gridEl!: HTMLElement;
  private spacerEl!: HTMLElement;
  private editorEl: HTMLInputElement | null = null;
  private frame = 0;
  private reloadTimer: number | null = null;
  private reloadDelay: number | null = null;
  private paintResolvers: (() => void)[] = [];

  constructor(leaf: WorkspaceLeaf, private readonly host: GridHost) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE;
  }

  getDisplayText(): string {
    return this.file?.basename ?? t("view.empty_title");
  }

  getIcon(): string {
    return "table";
  }

  async setState(state: unknown, result: ViewStateResult): Promise<void> {
    this.host.probeLog("view.setState", { state });
    await super.setState(state, result);
  }

  setEphemeralState(state: unknown): void {
    this.host.probeLog("view.setEphemeralState", { state });
    super.setEphemeralState(state);
  }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("tabularium-view");
    this.bannerEl = this.contentEl.createDiv({ cls: "tabularium-banner" });
    this.bannerEl.hide();
    this.gridEl = this.contentEl.createDiv({ cls: "tabularium-grid", attr: { role: "grid", tabindex: "0" } });
    this.spacerEl = this.gridEl.createDiv({ cls: "tabularium-spacer" });
    this.registerDomEvent(this.gridEl, "scroll", () => this.schedulePaint());
    this.registerDomEvent(this.gridEl, "keydown", (e) => this.onKey(e));
    this.registerDomEvent(this.gridEl, "click", (e) => this.onClick(e));
    this.registerDomEvent(this.gridEl, "dblclick", () => this.startEdit(null));
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file === this.file && !this.suspendAutoReload) this.scheduleReload();
      }),
    );
    const resize = new ResizeObserver(() => this.schedulePaint());
    resize.observe(this.gridEl);
    this.register(() => resize.disconnect());
  }

  async onLoadFile(file: TFile): Promise<void> {
    this.session = null;
    this.changed.clear();
    this.inflight.clear();
    this.active = { row: 0, col: 0 };
    this.hideBanner();
    if (!(await this.host.ensureIncisa())) {
      this.showBanner(t("banner.incisa_unavailable"));
      return;
    }
    const adapter = this.app.vault.adapter;
    if (!(adapter instanceof FileSystemAdapter)) {
      this.showBanner(t("banner.no_filesystem"));
      return;
    }
    this.session = new CsvSession(join(adapter.getBasePath(), file.path), this.host.callBase(), this.host.pendingStore());
    const summary = await this.session.resolvePendingWrites();
    if (summary.unknown > 0) this.showBanner(t("banner.still_unknown"));
    await this.reload();
  }

  async onUnloadFile(_file: TFile): Promise<void> {
    if (this.reloadTimer !== null) window.clearTimeout(this.reloadTimer);
    this.reloadTimer = null;
    this.session = null;
    this.changed.clear();
    this.host.changedCountUpdated(this);
  }

  async onClose(): Promise<void> {
    if (this.reloadTimer !== null) window.clearTimeout(this.reloadTimer);
    this.changed.clear();
    this.host.changedCountUpdated(this);
  }

  /** Lê de novo e redesenha; devolve o resultado da sessão (a medição usa os tempos). */
  async reload(): Promise<LoadResult | null> {
    const session = this.session;
    if (!session) return null;
    const result = await session.load();
    if (session !== this.session || result.kind === "stale") return result;
    if (result.kind === "error") {
      this.showBanner(t("banner.read_failed", { reason: errorText(result.code, result.message) }));
      return result;
    }
    for (const key of result.changed) this.changed.add(key);
    const table = result.table;
    for (const key of [...this.changed]) if (!table.keys.includes(key)) this.changed.delete(key);
    this.active = {
      row: Math.min(this.active.row, Math.max(0, rowCount(table) - 1)),
      col: Math.min(this.active.col, Math.max(0, table.columns.length - 1)),
    };
    this.host.changedCountUpdated(this);
    this.paintNow();
    return result;
  }

  /** Resolve depois do próximo desenho completo (medição, 2.9). */
  firstPaint(): Promise<void> {
    return new Promise((resolve) => {
      this.paintResolvers.push(resolve);
      this.schedulePaint();
    });
  }

  clearHighlights(): void {
    this.changed.clear();
    this.host.changedCountUpdated(this);
    this.schedulePaint();
  }

  /** Vai à próxima linha mudada por fora, depois da célula ativa (DEC-44). */
  gotoNextChanged(): void {
    const table = this.session?.table;
    if (!table || this.changed.size === 0) return;
    const rows = [...this.changed].map((k) => table.keys.indexOf(k)).filter((r) => r >= 0).sort((a, b) => a - b);
    const next = rows.find((r) => r > this.active.row) ?? rows[0];
    if (next === undefined) return;
    this.setActive({ row: next, col: this.active.col });
    this.gridEl.focus();
  }

  async editCell(row: number, col: number, text: string): Promise<EditResult | null> {
    const session = this.session;
    const table = session?.table;
    if (!session || !table) return null;
    const key = table.keys[row];
    const column = table.columns[col];
    if (key === undefined || column === undefined) return null;
    const id = cellId(key, column);
    this.inflight.set(id, text);
    this.schedulePaint();
    const result = await session.edit(key, column, text);
    if (result.kind !== "unknown") this.inflight.delete(id);
    if (result.kind === "refused") {
      this.showBanner(t("banner.refused", { reason: errorText(result.code, result.message), typed: result.typed }));
    } else if (result.kind === "error") {
      this.showBanner(t("banner.write_failed", { reason: errorText(result.code, result.message), typed: text }));
    } else if (result.kind === "unknown") {
      this.showBanner(t("banner.unknown_outcome"));
    } else this.hideBanner();
    this.schedulePaint();
    return result;
  }

  private table(): Table | null {
    return this.session?.table ?? null;
  }

  private scheduleReload(): void {
    if (this.reloadTimer !== null) window.clearTimeout(this.reloadTimer);
    this.reloadDelay = nextDelay(this.reloadDelay);
    this.reloadTimer = window.setTimeout(() => {
      this.reloadTimer = null;
      this.reloadDelay = null;
      void this.reload();
    }, this.reloadDelay);
  }

  private showBanner(text: string): void {
    this.bannerEl.setText(text);
    this.bannerEl.setAttr("role", "alert");
    this.bannerEl.show();
  }

  private hideBanner(): void {
    this.bannerEl.hide();
    this.bannerEl.setText("");
  }

  private schedulePaint(): void {
    if (this.frame) return;
    this.frame = window.requestAnimationFrame(() => {
      this.frame = 0;
      this.paintNow();
    });
  }

  private paintNow(): void {
    const table = this.table();
    this.spacerEl.empty();
    if (!table) {
      this.flushPaint();
      return;
    }
    const rows = rowCount(table);
    const cols = table.columns.length;
    this.gridEl.setAttr("aria-rowcount", String(rows + 1));
    this.gridEl.setAttr("aria-colcount", String(cols + 1));
    this.spacerEl.style.height = `${HEADER_H + rows * ROW_H}px`;
    this.spacerEl.style.width = `${KEY_W + cols * COL_W}px`;
    const top = this.gridEl.scrollTop;
    const left = this.gridEl.scrollLeft;
    const rRange = visibleRange(top, Math.max(0, this.gridEl.clientHeight - HEADER_H), ROW_H, rows, OVERSCAN);
    const cRange = visibleRange(left, Math.max(0, this.gridEl.clientWidth - KEY_W), COL_W, cols, 1);

    const header = this.spacerEl.createDiv({ cls: "tabularium-row tabularium-header", attr: { role: "row", "aria-rowindex": "1" } });
    header.style.top = `${top}px`;
    const corner = header.createDiv({ cls: "tabularium-cell tabularium-key", attr: { role: "columnheader", "aria-colindex": "1" } });
    corner.style.left = `${left}px`;
    corner.setText(table.named ? t("grid.key_named") : t("grid.key_line"));
    for (let c = cRange.first; c <= cRange.last; c++) {
      const h = header.createDiv({ cls: "tabularium-cell", attr: { role: "columnheader", "aria-colindex": String(c + 2) } });
      h.style.left = `${KEY_W + c * COL_W}px`;
      h.setText(table.columns[c]!);
    }

    for (let r = rRange.first; r <= rRange.last; r++) {
      const key = table.keys[r]!;
      const rowEl = this.spacerEl.createDiv({ cls: "tabularium-row", attr: { role: "row", "aria-rowindex": String(r + 2) } });
      rowEl.style.top = `${HEADER_H + r * ROW_H}px`;
      const changed = this.changed.has(key);
      if (changed) rowEl.addClass("is-changed");
      const keyEl = rowEl.createDiv({ cls: "tabularium-cell tabularium-key", attr: { role: "rowheader", "aria-colindex": "1" } });
      keyEl.style.left = `${left}px`;
      keyEl.setText(key);
      if (changed) keyEl.createSpan({ cls: "tabularium-sr", text: t("cell.changed_outside") });
      for (let c = cRange.first; c <= cRange.last; c++) {
        const column = table.columns[c]!;
        const id = cellId(key, column);
        const typed = this.inflight.get(id);
        const pending = typed !== undefined || this.session?.isPending(key, column) === true;
        const cell = rowEl.createDiv({
          cls: "tabularium-cell",
          attr: { role: "gridcell", "aria-colindex": String(c + 2), id: this.domId(r, c), "data-row": String(r), "data-col": String(c) },
        });
        cell.style.left = `${KEY_W + c * COL_W}px`;
        cell.setText(typed ?? table.values[c]![r]!);
        if (r === this.active.row && c === this.active.col) {
          cell.addClass("is-active");
          cell.setAttr("aria-selected", "true");
        }
        if (pending) {
          cell.addClass("is-pending");
          cell.createSpan({ cls: "tabularium-sr", text: t("cell.pending") });
        }
        if (isList(table, r, c)) {
          cell.addClass("is-readonly");
          cell.setAttr("aria-readonly", "true");
          cell.createSpan({ cls: "tabularium-sr", text: t("cell.readonly_list") });
        }
      }
    }
    const activeVisible = this.active.row >= rRange.first && this.active.row <= rRange.last && this.active.col >= cRange.first && this.active.col <= cRange.last;
    if (rows > 0 && cols > 0 && activeVisible) this.gridEl.setAttr("aria-activedescendant", this.domId(this.active.row, this.active.col));
    else this.gridEl.removeAttribute("aria-activedescendant");
    if (this.editorEl) this.spacerEl.appendChild(this.editorEl);
    this.flushPaint();
  }

  private flushPaint(): void {
    const resolvers = this.paintResolvers;
    this.paintResolvers = [];
    for (const resolve of resolvers) resolve();
  }

  private domId(row: number, col: number): string {
    return `${this.uid}-r${row}-c${col}`;
  }

  private setActive(cell: Cell): void {
    this.active = cell;
    const maxTop = scrollToShow(cell.row, this.gridEl.scrollTop, Math.max(ROW_H, this.gridEl.clientHeight - HEADER_H), ROW_H);
    const maxLeft = scrollToShow(cell.col, this.gridEl.scrollLeft, Math.max(COL_W, this.gridEl.clientWidth - KEY_W), COL_W);
    this.gridEl.scrollTop = maxTop;
    this.gridEl.scrollLeft = maxLeft;
    this.paintNow();
  }

  private onClick(e: MouseEvent): void {
    const target = (e.target as HTMLElement).closest("[data-row]");
    if (!(target instanceof HTMLElement)) return;
    this.setActive({ row: Number(target.dataset.row), col: Number(target.dataset.col) });
    this.gridEl.focus();
  }

  private onKey(e: KeyboardEvent): void {
    if (this.editorEl || !this.table()) return;
    const nav = navKey(e);
    if (nav) {
      const table = this.table()!;
      const pageRows = Math.max(1, Math.floor((this.gridEl.clientHeight - HEADER_H) / ROW_H) - 1);
      this.setActive(move(this.active, nav, { rows: rowCount(table), cols: table.columns.length, pageRows }));
    } else if (e.key === "Enter" || e.key === "F2") this.startEdit(null);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) this.startEdit(e.key);
    else return;
    e.preventDefault();
    e.stopPropagation();
  }

  /** Abre o editor na célula ativa; initial substitui o conteúdo (digitar começa a editar). */
  private startEdit(initial: string | null): void {
    const table = this.table();
    if (!table || rowCount(table) === 0 || table.columns.length === 0) return;
    const { row, col } = this.active;
    if (isList(table, row, col)) {
      this.showBanner(t("banner.list_readonly"));
      return;
    }
    const key = table.keys[row]!;
    const column = table.columns[col]!;
    const current = this.inflight.get(cellId(key, column)) ?? table.values[col]![row]!;
    const input = createEl("input", { cls: "tabularium-editor", attr: { type: "text", "aria-label": t("editor.label", { column, key }) } });
    input.value = initial ?? current;
    input.style.top = `${HEADER_H + row * ROW_H}px`;
    input.style.left = `${KEY_W + col * COL_W}px`;
    this.editorEl = input;
    this.spacerEl.appendChild(input);
    input.focus();
    if (initial === null) input.select();
    else input.setSelectionRange(input.value.length, input.value.length);
    const finish = (commit: boolean, after: NavKey | null): void => {
      if (this.editorEl !== input) return;
      this.editorEl = null;
      input.remove();
      this.gridEl.focus();
      if (commit && input.value !== current) void this.editCell(row, col, input.value);
      if (after) this.setActive(move(this.active, after, { rows: rowCount(table), cols: table.columns.length, pageRows: 1 }));
      else this.paintNow();
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") finish(true, "down");
      else if (e.key === "Tab") finish(true, e.shiftKey ? "left" : "right");
      else if (e.key === "Escape") finish(false, null);
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    input.addEventListener("blur", () => finish(true, null));
  }
}

function cellId(key: string, column: string): string {
  return `${key}\u0000${column}`;
}

function navKey(e: KeyboardEvent): NavKey | null {
  const ctrl = e.ctrlKey || e.metaKey;
  switch (e.key) {
    case "ArrowUp": return ctrl ? "edgeUp" : "up";
    case "ArrowDown": return ctrl ? "edgeDown" : "down";
    case "ArrowLeft": return ctrl ? "edgeLeft" : "left";
    case "ArrowRight": return ctrl ? "edgeRight" : "right";
    case "Home": return ctrl ? "docStart" : "home";
    case "End": return ctrl ? "docEnd" : "end";
    case "PageUp": return "pageUp";
    case "PageDown": return "pageDown";
    default: return null;
  }
}
