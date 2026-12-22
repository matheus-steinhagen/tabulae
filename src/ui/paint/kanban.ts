/**
 * src/ui/paint/kanban.ts
 *
 * O QUE É
 * O desenho do kanban (a visualização Kanban do Bases): uma coluna por
 * grupo, com o cabeçalho e as ações dela, e os cartões que aparecem.
 *
 * POR QUE EXISTE
 * A P-34: os desenhos que não são a tabela moram fora da grade (D-090).
 * As ordens (agrupar, mover e esconder a coluna, arrastar o cartão) são da
 * grade, que as passa em KanbanActions.
 *
 * CONTRATO
 * - paintKanban(ctx, actions) desenha só as colunas e os cartões visíveis e
 *   devolve as colunas e a altura do cartão, para o teclado e o arraste;
 *   sem agrupamento, o aviso com o botão de agrupar, e devolve null (D-056).
 * - Os cartões têm a mesma face dos cartões (ui/paint/cards); arrastar só
 *   começa num arquivo que não está travado. A coluna e os cartões dela
 *   levam data-drop (o grupo), onde a grade solta o cartão arrastado.
 * - O leiaute fica guardado por projeção e por forma (ctx.bands, D-075).
 * - Mover e esconder a coluna passam à ordem manual, como no Bases (D-057).
 *
 * DEPENDÊNCIAS
 * Pode importar: data/table, view/cards, ui/locale, ui/paint/cards
 * Não pode importar: data/session, ui/grid, ui/main
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); o leiaute é de view/cards
 * (tests/cards.test.ts).
 *
 * REFERÊNCIAS
 * Especificação, seção 4.2. D-056, D-057, D-075, D-090.
 *
 * NOTAS PARA IA
 * O cabeçalho da coluna fica preso no alto da rolagem (top = a rolagem).
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { setIcon } from "obsidian";
import { rowLabel } from "../../data/table.js";
import { kanbanLayout, KANBAN_CSS, KANBAN_DEFAULTS, type KanbanColumn } from "../../view/cards.js";
import { t } from "../locale.js";
import { cardFace, paintCardFace, type PaintContext } from "./cards.js";

/** As ordens do kanban, que são da grade. */
interface KanbanActions {
  columnWidth: number;
  locked: boolean;
  groupByPick(): void;
  moveColumnGroup(group: number, by: number): void;
  hideColumnGroup(group: number): void;
  dragStart(id: number, from: number): void;
  dragEnd(): void;
}

export interface KanbanGeometry {
  columns: KanbanColumn[];
  cardHeight: number;
}

/**
 * O kanban (a visualização Kanban do Bases, D-056): uma coluna por grupo, com
 * os cartões; sem agrupamento, um aviso com o botão de agrupar.
 */
export function paintKanban(ctx: PaintContext, actions: KanbanActions): KanbanGeometry | null {
  const { table, proj, view, gridEl, spacerEl } = ctx;
  spacerEl.style.width = "100%";
  if (!proj.lines || !view.groupBy) {
    spacerEl.style.height = "100%";
    const box = spacerEl.createDiv({ cls: "tabulae-kanban-placeholder" });
    box.createDiv({ text: t("kanban.needs_group") });
    const b = box.createEl("button", { text: t("command.group_by_pick"), cls: "mod-cta" });
    b.addEventListener("click", () => actions.groupByPick());
    return null;
  }
  const face = cardFace(ctx);
  const width = actions.columnWidth;
  const image = face.imageColumn !== null;
  const aspect = view.imageAspectRatio ?? KANBAN_DEFAULTS.imageAspectRatio;
  // O leiaute fica guardado por projeção e por forma, como as faixas dos cartões: a rolagem só o lê (D-075).
  const layout = ctx.bands(`kanban:${width}:${image}:${aspect}:${face.props.length}`, () => kanbanLayout(proj.lines!, width, image, aspect, 1 + face.props.length));
  spacerEl.style.width = `${layout.width}px`;
  spacerEl.style.height = `${layout.height}px`;
  gridEl.setAttr("aria-rowcount", String(proj.rows.length));
  const top = gridEl.scrollTop;
  const left = gridEl.scrollLeft;
  const step = layout.cardHeight + KANBAN_CSS.gap;
  const body = KANBAN_CSS.pad + KANBAN_CSS.headerHeight;
  const firstVisible = Math.max(0, Math.floor((top - body) / step) - 1);
  const lastVisible = Math.ceil((top + gridEl.clientHeight - body) / step) + 1;
  for (const column of layout.columns) {
    if (column.left + width < left || column.left > left + gridEl.clientWidth) continue;
    const g = proj.groups![column.group]!;
    const col = spacerEl.createDiv({ cls: "tabulae-kanban-column", attr: { "data-drop": String(column.group) } });
    col.style.left = `${column.left}px`;
    col.style.width = `${width}px`;
    col.style.top = `${KANBAN_CSS.pad}px`;
    col.style.height = `${layout.height - 2 * KANBAN_CSS.pad}px`;
    const head = spacerEl.createDiv({ cls: "tabulae-kanban-header" });
    head.style.left = `${column.left}px`;
    head.style.width = `${width}px`;
    head.style.top = `${Math.max(KANBAN_CSS.pad, top)}px`;
    ctx.paintGroupLabel(head.createSpan({ cls: "tabulae-kanban-title" }), g.key);
    head.createSpan({ cls: "tabulae-group-count", text: String(g.size) });
    // Mover e esconder a coluna passam à ordem manual, como no Bases (D-057).
    for (const [icon, label, action] of [
      ["chevron-left", "kanban.move_left", () => actions.moveColumnGroup(column.group, -1)],
      ["chevron-right", "kanban.move_right", () => actions.moveColumnGroup(column.group, 1)],
      ["eye-off", "kanban.hide", () => actions.hideColumnGroup(column.group)],
    ] as [string, string, () => void][]) {
      const b = head.createEl("button", { cls: "tabulae-kanban-action clickable-icon", attr: { "aria-label": t(label), title: t(label) } });
      setIcon(b, icon);
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        action();
      });
    }
    for (let i = Math.max(0, firstVisible); i < Math.min(column.count, lastVisible); i++) {
      const index = column.first + i;
      const row = proj.rows[index]!;
      const card = spacerEl.createDiv({ cls: "tabulae-card tabulae-kanban-card", attr: { "data-card": String(index), "data-drop": String(column.group), role: "button", draggable: String(!actions.locked), "aria-label": rowLabel(table, row) } });
      card.style.top = `${body + i * step}px`;
      card.style.left = `${column.left + KANBAN_CSS.columnPad}px`;
      card.style.width = `${layout.cardWidth}px`;
      card.style.height = `${layout.cardHeight}px`;
      card.addEventListener("dragstart", (e) => {
        e.dataTransfer?.setData("text/plain", rowLabel(table, row));
        if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
        actions.dragStart(table.ids[row]!, column.group);
      });
      card.addEventListener("dragend", () => actions.dragEnd());
      paintCardFace(ctx, card, index, row, face, layout.coverHeight);
    }
  }
  return { columns: layout.columns, cardHeight: layout.cardHeight };
}
