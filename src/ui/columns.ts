/**
 * src/ui/columns.ts
 *
 * O QUE É
 * As ações de coluna da grade: inserir, renomear, apagar, o tipo, mover,
 * alargar, esconder e mostrar, o menu Propriedades, a ordem das colunas no
 * arquivo, o arraste da largura e da ordem pelo cabeçalho, e o aviso das
 * colunas que aparecem ou somem numa releitura.
 *
 * POR QUE EXISTE
 * A P-34: a grade (ui/grid) fica dona do estado, do teclado e do desenho;
 * as ordens de coluna moram à parte e falam com ela só pelo ColumnHost
 * (D-091).
 *
 * CONTRATO
 * - new ColumnActions(host): o ColumnHost é o que a grade dá (a sessão, a
 *   tabela, a projeção, a célula ativa, as colunas do arquivo e as de
 *   fórmula (allColumns), gravar a visualização e a
 *   configuração do CSV, o resultado de uma ordem, o foco e o redesenho).
 * - A coluna nova entra no cabeçalho na hora, vazia, no fim do arquivo; na
 *   tela, à direita da ativa (DEC-81, placeNew, também para a de fórmula);
 *   no bloco, a nova não muda a visualização e, com columns, avisa (D-089).
 * - Renomear: a do arquivo no cabeçalho, a de fórmula só na configuração;
 *   a configuração, as fórmulas de outros CSVs e a lembrança das colunas
 *   seguem o nome novo (followRename, D-041, D-066).
 * - Apagar é apagar (D-077): toda coluna pede a mesma confirmação.
 * - nameRefused: um nome de coluna é o de uma propriedade, um só no CSV
 *   entre as do arquivo e as de fórmula (D-077, D-082).
 * - Toda mudança de ordem na visualização (o arraste, Alt+←/→, o menu
 *   Propriedades) vale também no cabeçalho do arquivo, com as escondidas no
 *   lugar (syncFileOrder); desfazer e refazer essa ordem levam a
 *   visualização junto (followFileOrder). No bloco, nada muda a ordem
 *   (DEC-86, D-087, D-089).
 * - O arraste pelo cabeçalho: a alça da borda direita muda a largura (só a
 *   projeção durante o arraste; a configuração no fim); o resto do
 *   cabeçalho, passados COLUMN_DRAG_PX, muda a ordem, com a marca de onde
 *   a coluna entra (dropMarks). No bloco, nenhum dos dois.
 * - notice(tabela) avisa as colunas novas e sumidas desde a leitura
 *   anterior (GRD-11): a nova fica destacada (isNew); a sumida que a
 *   configuração cita abre a escolha de apontar para outra coluna (D-040).
 *
 * DEPENDÊNCIAS
 * Pode importar: data/session, data/table, grid/navigation, view/config, view/match, view/project, formula/syntax, ui/locale, ui/modals, ui/types
 * Não pode importar: data/csv, ui/grid, ui/main
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); as regras estão nos módulos puros
 * testados (session, config, project).
 *
 * REFERÊNCIAS
 * Especificação, seções 2.6, 4.2 e 8. D-040, D-041, D-066, D-067, D-077, D-081, D-082, D-083, D-087, D-089, D-091.
 *
 * NOTAS PARA IA
 * O ColumnHost é feito de funções, para a grade continuar com o estado
 * privado; não guarde aqui a tabela nem a projeção, peça ao host.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { Notice, type App } from "obsidian";
import { columnNameProblem, type CsvSession, type WriteResult } from "../data/session.js";
import type { Table } from "../data/table.js";
import type { Cell } from "../grid/navigation.js";
import {
  columnOrder, hideAll, hideColumn, moveColumn, removeFormula, renameColumnInCsv, setColumnOrder, setShown, setWidth, showAll,
  type csvConfig, type FormulaColumn, type ViewConfig,
} from "../view/config.js";
import { filterFields } from "../view/match.js";
import { citedColumns, columnChanges, columnChoices, type DisplayColumn, type Projection } from "../view/project.js";
import { references } from "../formula/syntax.js";
import { errorText, t } from "./locale.js";
import { askColumns, askText, chooseSide, confirm, pick, type ColumnsChange } from "./modals.js";
import { columnType, setColumnType, TYPES } from "./types.js";

type CsvConfig = ReturnType<typeof csvConfig>;

/** Quanto o mouse anda no cabeçalho antes de o clique virar arraste da coluna. */
const COLUMN_DRAG_PX = 5;
/** A largura da alça da borda direita do cabeçalho; a coluna não fica mais estreita que quatro dela. */
const RESIZE_HANDLE = 6;

/** O que a grade dá às ações de coluna. */
export interface ColumnHost {
  app: App;
  gridEl: HTMLElement;
  /** A largura da coluna do número da linha, à esquerda das colunas. */
  keyWidth: number;
  embedded: boolean;
  /** As colunas do bloco (columns:), ou null. */
  blockColumns: string[] | null;
  session(): CsvSession | null;
  table(): Table | null;
  proj(): Projection | null;
  active(): Cell;
  setActive(cell: Cell): void;
  activeColumn(): DisplayColumn | undefined;
  writable(): boolean;
  afterWrite(r: WriteResult): void;
  /** Muda a visualização aberta; no bloco, só avisa. */
  editView(change: (view: ViewConfig) => void): void;
  /** Muda a visualização guardada sem a guarda do bloco (a que segue o arquivo). */
  writeView(change: (view: ViewConfig) => void): void;
  editCsv(change: (csv: CsvConfig) => void): void;
  /** No bloco, avisa que a visualização vem da chave view: e devolve true. */
  viewFixed(): boolean;
  readView(): ViewConfig;
  storedView(): ViewConfig;
  csv(): CsvConfig | undefined;
  formulas(): FormulaColumn[];
  /** As colunas do arquivo e as de fórmula, nesta ordem. */
  allColumns(): string[];
  localized(formula: string): string;
  columnRenamed(from: string, to: string): void;
  newFormulaColumn(initial?: string): void;
  barButton(key: "columns"): HTMLElement;
  toggledClosed(key: string): boolean;
  focus(): void;
  schedulePaint(): void;
}

interface Resize {
  column: string;
  startX: number;
  startWidth: number;
}

export class ColumnActions {
  /** As colunas da leitura anterior, para o aviso das novas e das sumidas (GRD-11). */
  private prevColumns: string[] | null = null;
  private readonly newColumns = new Set<string>();
  private resize: Resize | null = null;
  /** A coluna arrastada pelo cabeçalho: de onde saiu, onde o mouse começou e onde ela entraria (D-087). */
  private colDrag: { from: number; startX: number; moved: boolean; insert: number } | null = null;

  constructor(private readonly g: ColumnHost) {}

  // ----- a lembrança das colunas (GRD-11) -----

  /** Esquece a leitura anterior (outro arquivo aberto). */
  reset(): void {
    this.prevColumns = null;
    this.newColumns.clear();
  }

  /** As colunas de uma ordem desta sessão: não são novidade. */
  remember(columns: readonly string[]): void {
    this.prevColumns = [...columns];
  }

  isNew(name: string): boolean {
    return this.newColumns.has(name);
  }

  clearNew(): void {
    this.newColumns.clear();
  }

  /** As colunas novas e sumidas desde a leitura anterior (GRD-11). */
  notice(table: Table): void {
    const before = this.prevColumns;
    this.prevColumns = [...table.columns];
    this.newColumns.clear();
    const csv = this.g.csv();
    if (before === null) return;
    const view = this.g.readView();
    const changes = columnChanges(before, table.columns, citedColumns(view, filterFields(view.filter)));
    for (const column of changes.added) {
      const filled = table.values[table.columns.indexOf(column)]!.filter((v) => v !== "").length;
      this.newColumns.add(column);
      new Notice(t("column.appeared", { column, n: filled }));
    }
    // A coluna sumida que a configuração cita (visualização, fórmulas, rodapé): oferecer a troca (D-040).
    const formulaCited = [...(csv?.formulas ?? []).map((f) => f.formula), ...Object.values(view.footer ?? {})].flatMap((f) => references(f).filter((r) => r.table === undefined).map((r) => r.column));
    for (const column of changes.removed) {
      const cited = changes.removedCited.includes(column) || formulaCited.includes(column);
      new Notice(t(cited ? "column.gone_cited" : "column.gone", { column }));
      if (cited) void this.pointCitations(column, before, table.columns);
    }
  }

  /** Troca a citação de uma coluna sumida por uma coluna de agora, em toda a configuração do CSV (D-040). */
  private async pointCitations(column: string, before: readonly string[], now: readonly string[]): Promise<void> {
    const columns = columnChoices(before, now, column);
    if (columns.length === 0) return;
    const choice = await chooseSide(this.g.app, t("column.point_title", { column }), [
      ...columns.map((c) => ({ label: t("column.point_to", { column: c }), value: "" })),
      { label: t("column.point_keep"), value: "" },
    ]);
    if (choice === null || choice >= columns.length) return;
    this.g.editCsv((c) => void renameColumnInCsv(c, column, columns[choice]!));
    new Notice(t("column.pointed", { from: column, to: columns[choice]! }));
  }

  // ----- as ordens -----

  /**
   * Um nome de coluna é o de uma propriedade do Obsidian, um só no CSV entre
   * as do arquivo e as de fórmula, sem acentos nem maiúsculas (D-077, D-082);
   * o recusado avisa. self é a coluna que está sendo renomeada.
   */
  nameRefused(name: string, self?: string): boolean {
    const taken = this.g.allColumns().filter((c) => c !== self);
    const problem = columnNameProblem(name, taken);
    if (problem) new Notice(errorText(problem, { column: name }));
    return problem !== null;
  }

  /**
   * A coluna nova entra no cabeçalho na hora, vazia, no fim do arquivo; na
   * tela, à direita da ativa (DEC-81). "=…" faz uma coluna de fórmula.
   */
  async insertColumn(): Promise<void> {
    if (!this.g.session() || !this.g.writable()) return;
    const name = await askText(this.g.app, t("column.insert_title"), "");
    if (name === null || name === "") return;
    if (name.startsWith("=")) {
      this.g.newFormulaColumn(name.slice(1));
      return;
    }
    if (this.nameRefused(name)) return;
    const shown = this.shownNames();
    const session = this.g.session();
    if (!session) return;
    const r = await session.insertColumn(name);
    this.g.afterWrite(r);
    if (r.kind === "done") this.placeNew(name, shown);
  }

  /** Os nomes das colunas mostradas agora, na ordem da tela. */
  shownNames(): string[] {
    return this.g.proj()?.columns.map((c) => c.name) ?? [];
  }

  /**
   * A coluna nova (do arquivo ou de fórmula) à direita da ativa, e ativa;
   * shown são as mostradas antes dela. No bloco, a nova não muda a
   * visualização; com columns, o bloco não a mostra e avisa (D-088, D-089).
   */
  placeNew(name: string, shown: readonly string[]): void {
    const active = this.g.active();
    if (this.g.embedded) {
      if (this.g.blockColumns !== null) new Notice(t("embed.column_hidden", { column: name }));
    } else this.g.editView((view) => moveColumn(view, [...shown, name], shown.length, Math.min(active.col + 1, shown.length)));
    const col = this.g.proj()?.columns.findIndex((c) => c.name === name) ?? -1;
    if (col >= 0) this.g.setActive({ row: active.row, col });
  }

  /**
   * Renomeia a coluna ativa (D-041): a do arquivo no cabeçalho; a de fórmula
   * só na configuração. A configuração do CSV acompanha o nome novo.
   */
  async renameColumn(): Promise<void> {
    const column = this.g.activeColumn();
    if (!this.g.session() || !column || !this.g.writable()) return;
    const name = await askText(this.g.app, t("column.rename_title", { column: column.name }), column.name);
    if (name === null || name === column.name || this.nameRefused(name, column.name)) return;
    const session = this.g.session();
    if (column.file < 0) this.g.editCsv((csv) => void renameColumnInCsv(csv, column.name, name));
    else if (session) this.g.afterWrite(await session.renameColumn(column.name, name));
  }

  /** A configuração e a lembrança das colunas seguem a coluna renomeada (D-041). */
  followRename(from: string, to: string): void {
    this.g.editCsv((csv) => void renameColumnInCsv(csv, from, to));
    // As fórmulas de outros CSVs que citam esta coluna também (D-066).
    this.g.columnRenamed(from, to);
    this.prevColumns = this.prevColumns?.map((c) => (c === from ? to : c)) ?? null;
  }

  async deleteColumn(): Promise<void> {
    const table = this.g.table();
    const column = this.g.activeColumn();
    if (!this.g.session() || !table || !column || !this.g.writable()) return;
    // Apagar é apagar (D-077): toda coluna pede a mesma confirmação, a do arquivo e a de fórmula.
    const def = column.formula >= 0 ? this.g.formulas()[column.formula] : undefined;
    const filled = column.file >= 0 ? table.values[column.file]!.filter((v) => v !== "").length : 0;
    const lines =
      column.file >= 0
        ? [filled === 0 ? t("column.delete_empty") : t("column.delete_filled", { n: filled })]
        : [...(def ? [t("column.delete_formula", { formula: `=${this.g.localized(def.formula)}` })] : []), t("column.delete_config")];
    if (!(await confirm(this.g.app, t("column.delete_title", { column: column.name }), lines, t("column.delete_action")))) return;
    const session = this.g.session();
    if (column.formula >= 0) this.g.editCsv((csv) => removeFormula(csv, column.name));
    else if (session) this.g.afterWrite(await session.deleteColumn(column.name));
  }

  /** O tipo da propriedade da coluna ativa, trocado na vault como no Obsidian (D-083). */
  async setType(): Promise<void> {
    const column = this.g.activeColumn();
    if (!column || column.file < 0) return;
    const app = this.g.app;
    const current = columnType(app, column.name);
    const items = TYPES.map((type) => ({ type, text: `${t(`type.${type}`)}${type === current ? " ✓" : ""}` }));
    const picked = await pick(app, t("type.pick", { column: column.name }), items, (x) => x.text);
    if (!picked || picked.type === current) return;
    await setColumnType(app, column.name, picked.type);
    this.g.schedulePaint();
    this.g.focus();
  }

  resizeColumnBy(delta: number): void {
    const column = this.g.activeColumn();
    if (!column) return;
    this.g.editView((view) => setWidth(view, column.name, column.width + delta));
  }

  hideColumn(): void {
    if (this.g.viewFixed()) return;
    const column = this.g.activeColumn();
    if (column) this.g.editView((view) => hideColumn(view, column.name));
  }

  showAllColumns(): void {
    this.g.editView((view) => showAll(view));
  }

  // ----- a ordem das colunas (D-087) -----

  moveColumnBy(delta: number): void {
    if (this.g.viewFixed()) return;
    this.moveShown(this.g.active().col, this.g.active().col + delta);
  }

  /** Move a coluna mostrada from para to, na visualização e no arquivo, e a deixa ativa. */
  private moveShown(from: number, to: number): void {
    const shown = this.shownNames();
    if (to < 0 || to >= shown.length || to === from) return;
    this.g.editView((view) => moveColumn(view, shown, from, to));
    this.syncFileOrder();
    this.g.setActive({ row: this.g.active().row, col: to });
  }

  /** O menu Propriedades (o do Bases, D-067): mostrar, esconder e reordenar as colunas. */
  async columnsMenu(): Promise<void> {
    const table = this.g.table();
    if (!table || this.g.toggledClosed("columns") || this.g.viewFixed()) return;
    const formulas = this.g.formulas().map((f) => f.name);
    const order = () => columnOrder(this.g.readView(), table.columns, formulas);
    const state = () => {
      const hidden = new Set(this.g.readView().hidden);
      const fx = new Set(formulas);
      return order().map((name) => ({ name, kind: (fx.has(name) ? "formula" : "file") as "file" | "formula", shown: !hidden.has(name) }));
    };
    await askColumns(this.g.barButton("columns"), state, (c: ColumnsChange) => {
      if (c.kind === "shown") this.g.editView((v) => setShown(v, c.name, c.on));
      else if (c.kind === "all") this.g.editView((v) => (c.on ? showAll(v) : hideAll(v, order())));
      else {
        const next = order();
        const from = next.indexOf(c.name);
        if (from < 0) return;
        next.splice(c.to, 0, next.splice(from, 1)[0]!);
        this.g.editView((v) => setColumnOrder(v, next));
        this.syncFileOrder(true);
      }
    }, () => this.g.newFormulaColumn());
    this.g.focus();
  }

  /**
   * A ordem das colunas mudada na visualização vale também no arquivo (DEC-86,
   * D-087): as colunas do CSV ficam no cabeçalho na ordem em que a
   * visualização as tem, com as escondidas no lugar delas. Num arquivo só de
   * leitura, só a visualização muda.
   */
  private syncFileOrder(withHidden = false): void {
    const table = this.g.table();
    const session = this.g.session();
    // O bloco não muda a ordem das colunas (D-089).
    if (this.g.embedded || !session || !table || !this.g.writable()) return;
    const view = this.g.storedView();
    const hidden = new Set(withHidden ? [] : view.hidden);
    // As colunas que mudaram de lugar (todas, pelo menu; senão, as mostradas) ocupam, na ordem nova, as casas que já eram delas no arquivo; as outras não saem do lugar.
    const inFile = new Set(table.columns.filter((c) => !hidden.has(c)));
    const moved = columnOrder(view, table.columns, this.g.formulas().map((f) => f.name)).filter((c) => inFile.has(c));
    let k = 0;
    const order = table.columns.map((c) => (inFile.has(c) ? moved[k++]! : c));
    void session.reorderColumns(order).then((r) => this.g.afterWrite(r));
  }

  /** Depois de desfazer ou refazer uma ordem do arquivo, a visualização segue a ordem dele (D-087). */
  followFileOrder(): void {
    const table = this.g.table();
    if (!table) return;
    const inFile = new Set(table.columns);
    const full = columnOrder(this.g.storedView(), table.columns, this.g.formulas().map((f) => f.name));
    let k = 0;
    const next = full.map((c) => (inFile.has(c) ? table.columns[k++]! : c));
    this.g.writeView((v) => setColumnOrder(v, next));
  }

  // ----- o arraste pelo cabeçalho -----

  /**
   * O botão apertado no cabeçalho: a alça da borda direita começa o arraste
   * da largura; o resto, o da ordem (D-087). Devolve true se o cabeçalho
   * tomou o clique. No bloco, o cabeçalho só põe o foco (D-089).
   */
  startDrag(e: MouseEvent, header: number | null): boolean {
    const handle = (e.target as HTMLElement).closest("[data-resize]");
    if (handle instanceof HTMLElement && !this.g.embedded) {
      const column = this.g.proj()?.columns[Number(handle.dataset.resize)];
      if (column) {
        e.preventDefault();
        this.resize = { column: column.name, startX: e.clientX, startWidth: column.width };
      }
      return true;
    }
    if (header === null) return false;
    // O clique sem arrastar segue como antes.
    e.preventDefault();
    this.g.focus();
    if (!this.g.embedded) this.colDrag = { from: header, startX: e.clientX, moved: false, insert: header };
    return true;
  }

  /** O mouse andando: a largura muda só na projeção; a ordem marca onde a coluna entraria. */
  dragMove(e: MouseEvent): void {
    if (this.colDrag) {
      this.orderMove(e);
      return;
    }
    const r = this.resize;
    const proj = this.g.proj();
    if (!r || !proj) return;
    const column = proj.columns.find((c) => c.name === r.column);
    if (!column) return;
    // Durante o arraste, só a projeção muda; a configuração é gravada no fim.
    column.width = Math.max(RESIZE_HANDLE * 4, r.startWidth + e.clientX - r.startX);
    proj.prefix = [0];
    for (const c of proj.columns) proj.prefix.push(proj.prefix[proj.prefix.length - 1]! + c.width);
    this.g.schedulePaint();
  }

  /** O arraste da coluna: passa de COLUMN_DRAG_PX, marca onde ela entraria, entre duas colunas. */
  private orderMove(e: MouseEvent): void {
    const d = this.colDrag!;
    const proj = this.g.proj();
    if (!proj) return;
    if (!d.moved && Math.abs(e.clientX - d.startX) < COLUMN_DRAG_PX) return;
    d.moved = true;
    const grid = this.g.gridEl;
    const x = e.clientX - grid.getBoundingClientRect().left + grid.scrollLeft - this.g.keyWidth;
    let insert = proj.columns.length;
    for (let c = 0; c < proj.columns.length; c++) {
      if (x < proj.prefix[c]! + proj.columns[c]!.width / 2) {
        insert = c;
        break;
      }
    }
    if (insert !== d.insert) {
      d.insert = insert;
      this.g.schedulePaint();
    }
  }

  /** O botão solto: grava a ordem ou a largura nova. */
  dragEnd(): void {
    const d = this.colDrag;
    if (d) {
      this.colDrag = null;
      const to = d.insert > d.from ? d.insert - 1 : d.insert;
      if (d.moved && to !== d.from) this.moveShown(d.from, to);
      this.g.schedulePaint();
      return;
    }
    const r = this.resize;
    if (!r) return;
    this.resize = null;
    const width = this.g.proj()?.columns.find((c) => c.name === r.column)?.width;
    if (width !== undefined && width !== r.startWidth) this.g.editView((view) => setWidth(view, r.column, width));
  }

  /** A coluna arrastada e onde ela entraria, para o desenho do cabeçalho; null sem arraste em curso. */
  dropMarks(): { from: number; insert: number } | null {
    const d = this.colDrag;
    return d?.moved ? { from: d.from, insert: d.insert } : null;
  }
}
