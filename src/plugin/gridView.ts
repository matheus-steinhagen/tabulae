/**
 * src/plugin/gridView.ts
 *
 * O QUE É
 * A vista do Obsidian que abre um .csv numa grade: desenha só o que se vê,
 * navega pelo teclado, edita células e listas, acrescenta, apaga e renomeia
 * linhas, apaga colunas, desfaz e refaz, e se atualiza quando o arquivo muda.
 *
 * POR QUE EXISTE
 * É a apresentação (DEC-18): toda leitura e gravação vai à CsvSession, que
 * fala com o incisa. Aqui ficam só o DOM, o teclado, os estados da célula,
 * as janelas e os avisos (especificação 2.5 a 2.7 e 3).
 *
 * CONTRATO
 * - VIEW_TYPE é o tipo registrado para a extensão csv (ARQ-03).
 * - A grade é role="grid"; a célula ativa é anunciada por
 *   aria-activedescendant; aria-rowcount e aria-colcount são os reais.
 * - Tab e Shift+Tab andam entre as células, como no LibreOffice (GRD-01);
 *   sai-se da grade com Ctrl+Tab (trocar de aba) ou pelo mouse. Duplo
 *   clique, Enter e F2 editam.
 * - Uma gravação mostra a célula "em confirmação" até a resposta; uma
 *   recusa mostra a faixa com o motivo e o que foi digitado; um resultado
 *   desconhecido fica "em confirmação" (ARQ-11); a divergence na mesma
 *   coluna abre a escolha (SIN-02).
 * - As ações públicas (addRow, deleteRow, renameRow, deleteColumn,
 *   emptyCell, copyAbove, copyCell, undo, redo) são as dos comandos; as
 *   teclas da grade e o menu (botão direito, tecla de menu ou Shift+F10)
 *   chamam as mesmas (GRD-01). Ctrl++ insere e Ctrl+- apaga a linha, como
 *   no LibreOffice.
 * - Com o .~lock do LibreOffice ao lado, a grade fica só para leitura
 *   (GRD-09, D-019).
 * - O evento modify do próprio arquivo agenda uma releitura (300 ms, dobrando
 *   até 2 s, ARQ-04); as linhas mudadas por fora ficam destacadas, e o
 *   plugin mostra o contador na barra de status (DEC-44).
 * - reload(), editCell() e firstPaint() servem também à medição (2.9);
 *   suspendAutoReload desliga a releitura automática.
 *
 * DEPENDÊNCIAS
 * Pode importar: core/csvSession, core/changes, grid/table, grid/viewport, grid/navigation, plugin/locale, plugin/modals
 * Não pode importar: incisa/transport
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); as regras estão nos módulos puros
 * testados (viewport, navigation, changes, merge, csvSession). Aceite das
 * fases 2 e 3.
 *
 * REFERÊNCIAS
 * Especificação, seções 2.4 a 2.7 e 3.2 a 3.5. D-009, D-011, D-017, D-019.
 *
 * NOTAS PARA IA
 * O desenho é refeito inteiro a cada quadro de rolagem (só as células
 * visíveis, umas centenas); não guarde referência a um elemento de célula,
 * guarde a linha e a coluna lógicas.
 * A coluna da chave (nome ou número da linha) é cabeçalho de linha, não
 * navegável; o nome muda pelo comando "renomear a linha".
 * A linha de rascunho (D-017) é a última linha lógica, depois das do
 * arquivo; rowCount da tabela não a conta, totalRows() sim.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): altura de linha 28 px, largura de coluna 160 px, chave
 *   180 px. Por quê: D-009, tamanhos fixos na fase 2. Status: ativa.
 * L-02 (2026-11-11): o valor digitado aparece na célula enquanto a gravação
 *   está em confirmação. Por quê: a pessoa vê o que digitou; o estado diz
 *   que ainda não está no arquivo (ARQ-11). Status: ativa.
 * L-05 (2026-11-11): o redesenho nunca tira o editor do DOM. Por quê: no
 *   teste do Stein, a rolagem até a linha nova (Gastos-5000) redesenhava,
 *   o blur fechava o editor e gravava uma letra por vez. Status: ativa.
 * L-06 (2026-11-11): duplo clique pela posição lógica, no mousedown. Por
 *   quê: o dblclick do navegador falhava porque o primeiro clique troca os
 *   elementos. Status: ativa.
 * L-07 (2026-11-11): Tab anda entre as células. Por quê: GRD-01 ("Tab e
 *   Enter como lá"); o Stein esperava isso, e o Tab saía para os botões do
 *   Obsidian. Status: ativa.
 * L-04 (2026-11-11): menu na grade e Ctrl++/Ctrl+-. Por quê: o Stein
 *   procurou a linha nova no Tab e no botão direito; só a paleta não basta.
 *   O menu também abre pelo teclado (nada só no mouse, GRD-01). Grupos:
 *   linha, célula, apagar (linha e coluna juntas, mesmo ícone, pedido do
 *   Stein), desfazer. Status: ativa.
 * L-03 (2026-11-11): a célula de lista se edita como o JSON do arquivo; o
 *   texto que não é lista de textos é recusado na faixa, sem gravar. Por
 *   quê: VAL-04 e R-04 (nunca adivinhar). Status: ativa.
 */

import { FileSystemAdapter, FileView, Menu, type TFile, type ViewStateResult, type WorkspaceLeaf } from "obsidian";
import { basename, dirname, join } from "node:path";
import { CsvSession, valueText, type CallBase, type CellValue, type LoadResult, type OwnOperation, type PendingStore, type WriteResult } from "../core/csvSession.js";
import { nextDelay } from "../core/changes.js";
import { cellSource, isList, listOf, parseListText, rowCount, type Table } from "../grid/table.js";
import { scrollToShow, visibleRange } from "../grid/viewport.js";
import { move, type Cell, type NavKey } from "../grid/navigation.js";
import { errorText, t } from "./locale.js";
import { askText, chooseSide, confirm } from "./modals.js";

export const VIEW_TYPE = "tabularium-grid";

const ROW_H = 28;
const COL_W = 160;
const KEY_W = 180;
const HEADER_H = 30;
const OVERSCAN = 4;
const LOCK_CHECK_MS = 5000;
const DOUBLE_CLICK_MS = 450;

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
  locked = false;
  private readonly uid = `tabularium-${++viewCounter}`;
  private active: Cell = { row: 0, col: 0 };
  private inflight = new Map<string, string>();
  private draft = false;
  private bannerEl!: HTMLElement;
  private gridEl!: HTMLElement;
  private spacerEl!: HTMLElement;
  private editorEl: HTMLInputElement | null = null;
  private frame = 0;
  private reloadTimer: number | null = null;
  private reloadDelay: number | null = null;
  private paintResolvers: (() => void)[] = [];
  private lastClick: (Cell & { at: number }) | null = null;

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
    this.registerDomEvent(this.gridEl, "mousedown", (e) => this.onMouseDown(e));
    this.registerDomEvent(this.gridEl, "contextmenu", (e) => {
      e.preventDefault();
      this.onClick(e);
      this.openMenu(e);
    });
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file === this.file && !this.suspendAutoReload) this.scheduleReload();
      }),
    );
    this.registerInterval(window.setInterval(() => void this.checkLock(), LOCK_CHECK_MS));
    const resize = new ResizeObserver(() => this.schedulePaint());
    resize.observe(this.gridEl);
    this.register(() => resize.disconnect());
  }

  async onLoadFile(file: TFile): Promise<void> {
    this.session = null;
    this.changed.clear();
    this.inflight.clear();
    this.draft = false;
    this.locked = false;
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
    this.clampActive();
    await this.checkLock();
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
    const table = this.table();
    if (!table || this.changed.size === 0) return;
    const rows = [...this.changed].map((k) => table.keys.indexOf(k)).filter((r) => r >= 0).sort((a, b) => a - b);
    const next = rows.find((r) => r > this.active.row) ?? rows[0];
    if (next === undefined) return;
    this.setActive({ row: next, col: this.active.col });
    this.gridEl.focus();
  }

  /** Grava uma célula (texto, lista ou null para esvaziar); a linha de rascunho vira record.add (D-017). */
  async editCell(row: number, col: number, value: CellValue): Promise<WriteResult | null> {
    const session = this.session;
    const table = session?.table;
    if (!session || !table || !this.writable()) return null;
    const column = table.columns[col];
    if (column === undefined) return null;
    if (this.isDraftRow(row)) {
      if (value === null || valueText(value) === "") return null;
      const r = await session.addRow(null, { [column]: valueText(value) });
      if (r.kind === "committed") this.draft = false;
      await this.afterWrite(r, valueText(value));
      return r;
    }
    const key = table.keys[row];
    if (key === undefined) return null;
    const id = cellId(key, column);
    this.inflight.set(id, valueText(value));
    this.schedulePaint();
    const result = await session.edit(key, column, value);
    if (result.kind !== "unknown") this.inflight.delete(id);
    if (result.kind === "choose") await this.resolveChoice(result.choice.column, result.choice.theirs, result.choice.mine, () => session.writeChosen(result.choice));
    else await this.afterWrite(result, valueText(value), false);
    return result;
  }

  // ----- ações dos comandos (GRD-01) -----

  async addRow(): Promise<void> {
    const table = this.table();
    if (!this.session || !table || !this.writable()) return;
    if (!table.named) {
      this.draft = true;
      this.setActive({ row: rowCount(table), col: 0 });
      this.showBanner(t("banner.draft_row"));
      return;
    }
    const name = await askText(this.app, t("row.add_title"), "");
    if (name === null) return;
    const r = await this.session.addRow(name, {});
    await this.afterWrite(r, name);
    const row = this.table()?.keys.indexOf(name) ?? -1;
    if (row >= 0) this.setActive({ row, col: this.active.col });
  }

  async deleteRow(): Promise<void> {
    const table = this.table();
    if (!this.session || !table || !this.writable()) return;
    if (this.isDraftRow(this.active.row)) {
      this.draft = false;
      this.clampActive();
      this.hideBanner();
      this.paintNow();
      return;
    }
    const key = table.keys[this.active.row];
    if (key === undefined) return;
    const values = table.columns.map((c, i) => `${c}: ${cellSource(table, this.active.row, i)}`).filter((l) => !l.endsWith(": "));
    if (!(await confirm(this.app, t("row.delete_title", { key }), values, t("row.delete_action")))) return;
    await this.afterWrite(await this.session.deleteRow(key), key);
  }

  async renameRow(): Promise<void> {
    const table = this.table();
    if (!this.session || !table || !this.writable()) return;
    if (!table.named) {
      this.showBanner(t("banner.rename_needs_name"));
      return;
    }
    const key = table.keys[this.active.row];
    if (key === undefined) return;
    const name = await askText(this.app, t("row.rename_title", { key }), key);
    if (name === null || name === key) return;
    await this.afterWrite(await this.session.renameRow(key, name), name);
    const row = this.table()?.keys.indexOf(name) ?? -1;
    if (row >= 0) this.setActive({ row, col: this.active.col });
  }

  async deleteColumn(): Promise<void> {
    const table = this.table();
    if (!this.session || !table || !this.writable()) return;
    const column = table.columns[this.active.col];
    if (column === undefined) return;
    const filled = table.values[this.active.col]!.filter((v) => v !== "").length;
    const lines = [filled === 0 ? t("column.delete_empty") : t("column.delete_filled", { n: filled })];
    if (!(await confirm(this.app, t("column.delete_title", { column }), lines, t("column.delete_action")))) return;
    await this.afterWrite(await this.session.deleteColumn(column), column);
  }

  async emptyCell(): Promise<void> {
    const table = this.table();
    if (!table || this.isDraftRow(this.active.row) || cellSource(table, this.active.row, this.active.col) === "") return;
    await this.editCell(this.active.row, this.active.col, null);
  }

  async copyAbove(): Promise<void> {
    const table = this.table();
    const { row, col } = this.active;
    if (!table || row === 0) return;
    const value: CellValue = listOf(table, row - 1, col) ?? (table.values[col]?.[row - 1] || null);
    await this.editCell(row, col, value);
  }

  async copyCell(): Promise<void> {
    const table = this.table();
    if (!table || this.isDraftRow(this.active.row)) return;
    await navigator.clipboard.writeText(cellSource(table, this.active.row, this.active.col));
  }

  async undo(): Promise<void> {
    if (!this.session || !this.writable()) return;
    const r = await this.session.undo();
    if (r.kind === "refused" && r.op?.action === "edit") {
      await this.offerRevert(r.op, r.code, r.message);
      return;
    }
    await this.afterWrite(r, "");
  }

  async redo(): Promise<void> {
    if (!this.session || !this.writable()) return;
    await this.afterWrite(await this.session.redo(), "");
  }

  // ----- gravação: o que a tela faz com cada resultado -----

  private async afterWrite(r: WriteResult, typed: string, reloadOnSuccess = true): Promise<void> {
    if (r.kind === "committed" || r.kind === "already") {
      this.hideBanner();
      if (reloadOnSuccess || r.kind === "already") await this.reload();
    } else if (r.kind === "refused") {
      this.showBanner(r.typed || typed ? t("banner.refused", { reason: errorText(r.code, r.message), typed: r.typed || typed }) : t("banner.refused_plain", { reason: errorText(r.code, r.message) }));
    } else if (r.kind === "error") {
      this.showBanner(t("banner.write_failed", { reason: errorText(r.code, r.message), typed: r.typed || typed }));
    } else if (r.kind === "unknown") {
      this.showBanner(t("banner.unknown_outcome"));
    }
    this.schedulePaint();
  }

  /** A escolha da mesclagem (SIN-02): o valor da pessoa ou o do arquivo. */
  private async resolveChoice(column: string, theirs: string, mine: CellValue, writeMine: () => Promise<WriteResult>): Promise<void> {
    const pick = await chooseSide(this.app, t("merge.title", { column }), [
      { label: t("merge.mine"), value: valueText(mine) },
      { label: t("merge.theirs"), value: theirs },
    ]);
    if (pick === 0) await this.afterWrite(await writeMine(), valueText(mine));
    else if (pick === 1) {
      this.hideBanner();
      await this.reload();
    } else this.showBanner(t("merge.kept", { typed: valueText(mine) }));
    this.gridEl.focus();
  }

  /** Recusado o desfazer de uma célula: oferecer reverter ao valor de antes (SIN-05). */
  private async offerRevert(op: OwnOperation, code: string, message: string): Promise<void> {
    const table = this.table();
    const row = table ? table.keys.indexOf(op.key) : -1;
    const col = table ? table.columns.indexOf(op.column) : -1;
    const current = table && row >= 0 && col >= 0 ? cellSource(table, row, col) : "";
    const ok = await confirm(
      this.app,
      t("undo.refused_title"),
      [errorText(code, message), t("undo.revert_line", { column: op.column, key: op.key, current, before: valueText(op.before) })],
      t("undo.revert_action"),
    );
    if (ok && this.session) await this.afterWrite(await this.session.revert(op), valueText(op.before));
    this.gridEl.focus();
  }

  private writable(): boolean {
    if (!this.locked) return true;
    this.showBanner(t("banner.locked", { lock: this.lockName() }));
    return false;
  }

  private lockName(): string {
    return this.file ? `.~lock.${basename(this.file.path)}#` : "";
  }

  private async checkLock(): Promise<void> {
    if (!this.file) return;
    const dir = dirname(this.file.path);
    const path = dir === "." ? this.lockName() : `${dir}/${this.lockName()}`;
    const locked = await this.app.vault.adapter.exists(path);
    if (locked === this.locked) return;
    this.locked = locked;
    if (locked) this.showBanner(t("banner.locked", { lock: this.lockName() }));
    else this.hideBanner();
    this.schedulePaint();
  }

  private table(): Table | null {
    return this.session?.table ?? null;
  }

  private totalRows(): number {
    const table = this.table();
    return table ? rowCount(table) + (this.draft ? 1 : 0) : 0;
  }

  private isDraftRow(row: number): boolean {
    const table = this.table();
    return this.draft && table !== null && row === rowCount(table);
  }

  private clampActive(): void {
    const table = this.table();
    if (!table) return;
    this.active = {
      row: Math.min(this.active.row, Math.max(0, this.totalRows() - 1)),
      col: Math.min(this.active.col, Math.max(0, table.columns.length - 1)),
    };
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
    if (this.locked) {
      this.bannerEl.setText(t("banner.locked", { lock: this.lockName() }));
      return;
    }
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
    // Nunca tirar o editor do DOM: tirar o campo com foco dispara o blur, que
    // fecha a edição e grava o que foi digitado até ali (L-05).
    for (const child of Array.from(this.spacerEl.children)) if (child !== this.editorEl) child.remove();
    this.gridEl.toggleClass("is-locked", this.locked);
    if (!table) {
      this.flushPaint();
      return;
    }
    const rows = this.totalRows();
    const cols = table.columns.length;
    this.gridEl.setAttr("aria-rowcount", String(rows + 1));
    this.gridEl.setAttr("aria-colcount", String(cols + 1));
    this.gridEl.setAttr("aria-readonly", String(this.locked));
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
      const draft = this.isDraftRow(r);
      const key = draft ? "" : table.keys[r]!;
      const rowEl = this.spacerEl.createDiv({ cls: "tabularium-row", attr: { role: "row", "aria-rowindex": String(r + 2) } });
      rowEl.style.top = `${HEADER_H + r * ROW_H}px`;
      const changed = !draft && this.changed.has(key);
      if (changed) rowEl.addClass("is-changed");
      if (draft) rowEl.addClass("is-draft");
      const keyEl = rowEl.createDiv({ cls: "tabularium-cell tabularium-key", attr: { role: "rowheader", "aria-colindex": "1" } });
      keyEl.style.left = `${left}px`;
      keyEl.setText(draft ? t("grid.draft_key") : key);
      if (changed) keyEl.createSpan({ cls: "tabularium-sr", text: t("cell.changed_outside") });
      for (let c = cRange.first; c <= cRange.last; c++) {
        const column = table.columns[c]!;
        const typed = draft ? undefined : this.inflight.get(cellId(key, column));
        const pending = typed !== undefined || (!draft && this.session?.isPending(key, column) === true);
        const cell = rowEl.createDiv({
          cls: "tabularium-cell",
          attr: { role: "gridcell", "aria-colindex": String(c + 2), id: this.domId(r, c), "data-row": String(r), "data-col": String(c) },
        });
        cell.style.left = `${KEY_W + c * COL_W}px`;
        cell.setText(draft ? "" : (typed ?? table.values[c]![r]!));
        if (r === this.active.row && c === this.active.col) {
          cell.addClass("is-active");
          cell.setAttr("aria-selected", "true");
        }
        if (pending) {
          cell.addClass("is-pending");
          cell.createSpan({ cls: "tabularium-sr", text: t("cell.pending") });
        }
        if (!draft && isList(table, r, c)) {
          cell.addClass("is-list");
          cell.createSpan({ cls: "tabularium-sr", text: t("cell.list") });
        }
      }
    }
    const activeVisible = this.active.row >= rRange.first && this.active.row <= rRange.last && this.active.col >= cRange.first && this.active.col <= cRange.last;
    if (rows > 0 && cols > 0 && activeVisible) this.gridEl.setAttr("aria-activedescendant", this.domId(this.active.row, this.active.col));
    else this.gridEl.removeAttribute("aria-activedescendant");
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
    this.gridEl.scrollTop = scrollToShow(cell.row, this.gridEl.scrollTop, Math.max(ROW_H, this.gridEl.clientHeight - HEADER_H), ROW_H);
    this.gridEl.scrollLeft = scrollToShow(cell.col, this.gridEl.scrollLeft, Math.max(COL_W, this.gridEl.clientWidth - KEY_W), COL_W);
    this.paintNow();
  }

  private onClick(e: MouseEvent): void {
    const cell = cellAt(e);
    if (!cell) return;
    this.setActive(cell);
    this.gridEl.focus();
  }

  /**
   * O duplo clique pela posição lógica: o primeiro clique redesenha a grade, e
   * o dblclick do navegador não junta cliques em elementos diferentes (L-06).
   */
  private onMouseDown(e: MouseEvent): void {
    if (e.button !== 0 || this.editorEl) return;
    const cell = cellAt(e);
    if (!cell) return;
    const now = performance.now();
    const last = this.lastClick;
    this.lastClick = { ...cell, at: now };
    if (last && last.row === cell.row && last.col === cell.col && now - last.at < DOUBLE_CLICK_MS) {
      e.preventDefault();
      this.lastClick = null;
      this.setActive(cell);
      this.startEdit(null);
    }
  }

  private onKey(e: KeyboardEvent): void {
    const table = this.table();
    if (this.editorEl || !table) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const nav = navKey(e);
    const lower = e.key.toLowerCase();
    if (nav) {
      const pageRows = Math.max(1, Math.floor((this.gridEl.clientHeight - HEADER_H) / ROW_H) - 1);
      this.setActive(move(this.active, nav, { rows: this.totalRows(), cols: table.columns.length, pageRows }));
    } else if (ctrl && (e.key === "+" || e.key === "=")) void this.addRow();
    else if (ctrl && e.key === "-") void this.deleteRow();
    else if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) this.openMenu(null);
    else if (ctrl && lower === "z" && !e.shiftKey) void this.undo();
    else if (ctrl && (lower === "y" || (lower === "z" && e.shiftKey))) void this.redo();
    else if (ctrl && lower === "d") void this.copyAbove();
    else if (ctrl && lower === "c") void this.copyCell();
    else if (e.key === "Delete") void this.emptyCell();
    else if (e.key === "Enter" || e.key === "F2") this.startEdit(null);
    else if (e.key.length === 1 && !ctrl && !e.altKey) this.startEdit(e.key);
    else return;
    e.preventDefault();
    e.stopPropagation();
  }

  /** O menu da grade (botão direito, tecla de menu ou Shift+F10): as mesmas ações dos comandos. */
  private openMenu(e: MouseEvent | null): void {
    if (!this.session?.table) return;
    const menu = new Menu();
    // Grupos: a linha; a célula; apagar (linha e coluna juntas, mesmo ícone); desfazer.
    const groups: [string, string, () => Promise<void>][][] = [
      [
        ["command.add_row", "plus", () => this.addRow()],
        ["command.rename_row", "pencil", () => this.renameRow()],
      ],
      [
        ["command.empty_cell", "eraser", () => this.emptyCell()],
        ["command.copy_cell", "copy", () => this.copyCell()],
        ["command.copy_above", "arrow-down", () => this.copyAbove()],
      ],
      [
        ["command.delete_row", "trash-2", () => this.deleteRow()],
        ["command.delete_column", "trash-2", () => this.deleteColumn()],
      ],
      [
        ["command.undo", "undo-2", () => this.undo()],
        ["command.redo", "redo-2", () => this.redo()],
      ],
    ];
    groups.forEach((group, i) => {
      if (i > 0) menu.addSeparator();
      for (const [key, icon, action] of group) menu.addItem((item) => item.setTitle(t(key)).setIcon(icon).onClick(() => void action()));
    });
    if (e) menu.showAtMouseEvent(e);
    else {
      const cell = this.gridEl.querySelector(".tabularium-cell.is-active")?.getBoundingClientRect() ?? this.gridEl.getBoundingClientRect();
      menu.showAtPosition({ x: cell.left, y: cell.bottom });
    }
  }

  /** Abre o editor na célula ativa; initial substitui o conteúdo (digitar começa a editar). */
  private startEdit(initial: string | null): void {
    const table = this.table();
    if (!table || this.totalRows() === 0 || table.columns.length === 0 || !this.writable()) return;
    const { row, col } = this.active;
    const draft = this.isDraftRow(row);
    const list = !draft && isList(table, row, col);
    const column = table.columns[col]!;
    const key = draft ? t("grid.draft_key") : table.keys[row]!;
    const current = draft ? "" : (this.inflight.get(cellId(key, column)) ?? cellSource(table, row, col));
    const input = createEl("input", { cls: "tabularium-editor", attr: { type: "text", "aria-label": t(list ? "editor.label_list" : "editor.label", { column, key }) } });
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
      if (commit && input.value !== current) this.commitText(row, col, input.value, list);
      if (after) this.setActive(move(this.active, after, { rows: this.totalRows(), cols: table.columns.length, pageRows: 1 }));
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

  private commitText(row: number, col: number, text: string, list: boolean): void {
    if (!list) {
      void this.editCell(row, col, text === "" ? null : text);
      return;
    }
    const parsed = text.trim() === "" ? null : parseListText(text);
    if (parsed === null && text.trim() !== "") {
      this.showBanner(t("banner.list_invalid", { typed: text }));
      return;
    }
    void this.editCell(row, col, parsed);
  }
}

function cellAt(e: MouseEvent): Cell | null {
  const target = (e.target as HTMLElement).closest("[data-row]");
  if (!(target instanceof HTMLElement)) return null;
  return { row: Number(target.dataset.row), col: Number(target.dataset.col) };
}

function cellId(key: string, column: string): string {
  return `${key}\u0000${column}`;
}

function navKey(e: KeyboardEvent): NavKey | null {
  const ctrl = e.ctrlKey || e.metaKey;
  switch (e.key) {
    case "Tab": return e.shiftKey ? "left" : "right";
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
