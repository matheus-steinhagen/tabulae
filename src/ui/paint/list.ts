/**
 * src/ui/paint/list.ts
 *
 * O QUE É
 * O desenho da lista (a visualização List do Bases): cada linha é um item
 * com o marcador e os valores não vazios das colunas mostradas.
 *
 * POR QUE EXISTE
 * A P-34: os desenhos que não são a tabela moram fora da grade (D-090).
 *
 * CONTRATO
 * - paintList(ctx) desenha só os itens visíveis e devolve a geometria, como
 *   os cartões, com uma coluna só (D-055).
 * - O marcador é o traço, o número no grupo, ou nada; sem indentProperties,
 *   os valores ficam na mesma linha com o separador; com ela, o primeiro
 *   valor no item e os outros como subitens.
 *
 * DEPENDÊNCIAS
 * Pode importar: data/table, view/cards, view/image, ui/image, ui/value, ui/paint/cards
 * Não pode importar: data/session, ui/grid, ui/main
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); as faixas são de view/cards
 * (tests/cards.test.ts).
 *
 * REFERÊNCIAS
 * Especificação, seção 4.2. D-055, D-059, D-075, D-085, D-090.
 *
 * NOTAS PARA IA
 * Indentada, a altura de cada item depende dos valores dele: as faixas são
 * contadas uma vez por projeção (ctx.bands), não a cada quadro.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { listOf, rowLabel } from "../../data/table.js";
import { listBands, visibleBands, CARD_CSS, LIST_CSS, LIST_DEFAULTS, type Band } from "../../view/cards.js";
import type { ImageSource } from "../../view/image.js";
import { renderImage } from "../image.js";
import { renderList, renderValue } from "../value.js";
import { paintBandGroup, type CardGeometry, type PaintContext } from "./cards.js";

interface Part {
  text: string;
  image: ImageSource | null;
  column: string;
  items?: string[];
}

/** A lista (a visualização List do Bases, D-055). */
export function paintList(ctx: PaintContext): CardGeometry {
  const { app, table, proj, view, gridEl, spacerEl, csvPath } = ctx;
  const markers = view.markers ?? LIST_DEFAULTS.markers;
  const indent = view.indentProperties === true;
  const separator = view.separator ?? LIST_DEFAULTS.separator;
  const parts = (row: number): Part[] => {
    const out: Part[] = [];
    for (const column of proj.columns) {
      const image = column.formula >= 0 ? ctx.formulaImage(row, column.formula) : null;
      const text = ctx.shownText(row, column);
      const items = column.file >= 0 ? listOf(table, row, column.file) : undefined;
      if (image || (items ? items.length > 0 : text !== "")) out.push({ text, image, column: column.name, ...(items ? { items } : {}) });
    }
    return out;
  };
  const count = (index: number) => (indent ? parts(proj.rows[index]!).length : 1);
  const { bands, height, bandOfRow } = ctx.bands(`list:${indent}`, () => listBands(proj.lines, proj.rows.length, count));
  spacerEl.style.height = `${height}px`;
  spacerEl.style.width = "100%";
  gridEl.setAttr("aria-rowcount", String(proj.rows.length));
  const top = gridEl.scrollTop;
  const heightOf = (b: Band) => (b.kind === "group" ? CARD_CSS.groupHeight : (b.height ?? LIST_CSS.lineHeight) + LIST_CSS.gap);
  const range = visibleBands(bands, top - LIST_CSS.lineHeight, top + gridEl.clientHeight + LIST_CSS.lineHeight, heightOf);
  const marker = (el: HTMLElement, n: number) => {
    if (markers === "bullet") el.createSpan({ cls: "tabulae-list-marker", text: "-" });
    else if (markers === "number") el.createSpan({ cls: "tabulae-list-marker", text: `${n}.` });
  };
  const put = (el: HTMLElement, p: Part) => {
    const span = el.createSpan({ cls: "tabulae-list-value", attr: { title: p.column } });
    if (p.image) renderImage(app, span, p.image, "");
    else if (p.items) renderList(app, span, p.items, csvPath);
    else renderValue(app, span, p.text, csvPath);
  };
  for (let b = range.first; b <= range.last; b++) {
    const band = bands[b]!;
    if (band.kind === "group") {
      paintBandGroup(ctx, band.group, band.top);
      continue;
    }
    const row = proj.rows[band.first]!;
    const item = spacerEl.createDiv({ cls: "tabulae-list-item", attr: { "data-card": String(band.first), role: "button", "aria-label": rowLabel(table, row) } });
    item.style.top = `${band.top}px`;
    item.style.height = `${band.height}px`;
    if (band.first === ctx.activeRow) item.addClass("is-active");
    if (ctx.changed.has(table.ids[row]!)) item.addClass("is-changed");
    const values = parts(row);
    const first = item.createDiv({ cls: "tabulae-list-line" });
    marker(first, band.n ?? 1);
    if (indent) {
      if (values[0]) put(first, values[0]);
      for (const p of values.slice(1)) {
        const sub = item.createDiv({ cls: "tabulae-list-line tabulae-list-sub" });
        sub.createSpan({ cls: "tabulae-list-marker", text: "-" });
        put(sub, p);
      }
    } else {
      values.forEach((p, i) => {
        if (i > 0) first.createSpan({ cls: "tabulae-list-separator", text: separator });
        put(first, p);
      });
    }
  }
  return { bands, bandOfRow, metrics: { perRow: 1, cardWidth: 0, cardHeight: LIST_CSS.lineHeight, coverHeight: 0 } };
}
