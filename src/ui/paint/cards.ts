/**
 * src/ui/paint/cards.ts
 *
 * O QUE É
 * O desenho dos cartões (a visualização Cards do Bases): as fileiras que
 * aparecem na rolagem, a face de cada cartão (as marcas, a capa, o título e
 * as propriedades) e o cabeçalho de grupo dos cartões e da lista. Define o
 * PaintContext, o que a grade dá a todo desenho que não é a tabela.
 *
 * POR QUE EXISTE
 * A P-34: a grade (ui/grid) fica dona do estado, do teclado e da tabela;
 * os desenhos dos outros tipos de visualização moram à parte e só leem o
 * que a grade lhes passa (D-090).
 *
 * CONTRATO
 * - PaintContext: o app, os elementos da grade e do espaçador, a tabela, a
 *   projeção, a visualização, a linha ativa, as linhas mudadas por fora, o
 *   caminho do CSV, o texto mostrado e a imagem de fórmula de uma célula, o
 *   valor da capa, achar uma coluna pelo nome, o rótulo do grupo e as faixas
 *   guardadas por projeção (bands).
 * - paintCards(ctx) desenha só as fileiras visíveis e devolve a geometria
 *   (as faixas, a faixa de cada linha, as medidas), que a grade guarda para o
 *   teclado e a rolagem (D-054).
 * - cardFace(ctx) é o que um cartão mostra, igual nos cartões e no kanban:
 *   o título é a primeira coluna mostrada; as propriedades, as outras; a capa,
 *   a coluna da imagem (D-054, D-056). paintCardFace pinta um cartão já
 *   posicionado; paintBandGroup, o cabeçalho de um grupo (o clique é da grade).
 * - Todo valor passa pelo renderValue ou pelo renderList (D-059, D-085).
 *
 * DEPENDÊNCIAS
 * Pode importar: data/table, view/cards, view/config, view/image, view/project, ui/image, ui/value
 * Não pode importar: data/session, ui/grid, ui/main
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); as medidas e as faixas são de
 * view/cards (tests/cards.test.ts).
 *
 * REFERÊNCIAS
 * Especificação, seção 4.2. D-054, D-056, D-059, D-075, D-085, D-090.
 *
 * NOTAS PARA IA
 * O desenho só lê o que já está calculado (D-075): as faixas vêm de
 * ctx.bands, guardadas pela grade por projeção.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import type { App } from "obsidian";
import { listOf, rowLabel, type Table } from "../../data/table.js";
import { cardBands, cardMetrics, visibleBands, CARD_CSS, CARD_DEFAULTS, type Band, type CardMetrics } from "../../view/cards.js";
import type { ViewConfig } from "../../view/config.js";
import { coverImage, type ImageSource } from "../../view/image.js";
import type { DisplayColumn, Projection } from "../../view/project.js";
import { paintCover, renderImage } from "../image.js";
import { renderList, renderValue } from "../value.js";

export interface BandLayout {
  bands: Band[];
  height: number;
  bandOfRow: number[];
}

/** A geometria dos cartões ou da lista desenhados, para o teclado e a rolagem. */
export interface CardGeometry {
  bands: Band[];
  bandOfRow: number[];
  metrics: CardMetrics;
}

/** O que a grade dá ao desenho dos cartões, da lista e do kanban. */
export interface PaintContext {
  app: App;
  gridEl: HTMLElement;
  spacerEl: HTMLElement;
  table: Table;
  proj: Projection;
  view: ViewConfig;
  activeRow: number;
  changed: ReadonlySet<number>;
  csvPath: string;
  shownText(row: number, column: DisplayColumn): string;
  formulaImage(row: number, formula: number): ImageSource | null;
  coverValue(row: number, column: DisplayColumn): string | string[];
  anyColumn(name: string): DisplayColumn | null;
  paintGroupLabel(el: HTMLElement, key: string): void;
  /** As faixas guardadas por projeção e por forma: a rolagem só as lê (D-075). */
  bands(shape: string, compute: () => BandLayout): BandLayout;
}

export interface CardFace {
  props: DisplayColumn[];
  titleColumn: DisplayColumn | null;
  imageColumn: DisplayColumn | null;
  contain: boolean;
}

/**
 * Os cartões (a visualização Cards do Bases, D-054): a capa, o título (a
 * primeira coluna mostrada) e uma linha por coluna mostrada; só as fileiras
 * que aparecem são desenhadas.
 */
export function paintCards(ctx: PaintContext): CardGeometry {
  const { proj, view, gridEl, spacerEl, table } = ctx;
  const face = cardFace(ctx);
  const { props, imageColumn } = face;
  const metrics = cardMetrics(gridEl.clientWidth, { cardSize: view.cardSize ?? CARD_DEFAULTS.cardSize, image: imageColumn !== null, imageAspectRatio: view.imageAspectRatio ?? CARD_DEFAULTS.imageAspectRatio }, 1 + props.length);
  const { bands, height, bandOfRow } = ctx.bands(`cards:${metrics.perRow}:${metrics.cardHeight}`, () => cardBands(proj.lines, proj.rows.length, metrics.perRow, metrics.cardHeight));
  spacerEl.style.height = `${height}px`;
  spacerEl.style.width = "100%";
  gridEl.setAttr("aria-rowcount", String(proj.rows.length));
  const top = gridEl.scrollTop;
  const heightOf = (b: Band) => (b.kind === "group" ? CARD_CSS.groupHeight : metrics.cardHeight + CARD_CSS.gap);
  const range = visibleBands(bands, top - metrics.cardHeight, top + gridEl.clientHeight + metrics.cardHeight, heightOf);
  for (let b = range.first; b <= range.last; b++) {
    const band = bands[b]!;
    if (band.kind === "group") {
      paintBandGroup(ctx, band.group, band.top);
      continue;
    }
    for (let k = 0; k < band.count; k++) {
      const index = band.first + k;
      const row = proj.rows[index]!;
      const card = spacerEl.createDiv({ cls: "tabulae-card", attr: { "data-card": String(index), role: "button", "aria-label": rowLabel(table, row) } });
      card.style.top = `${band.top}px`;
      card.style.left = `${CARD_CSS.pad + k * (metrics.cardWidth + CARD_CSS.gap)}px`;
      card.style.width = `${metrics.cardWidth}px`;
      card.style.height = `${metrics.cardHeight}px`;
      paintCardFace(ctx, card, index, row, face, metrics.coverHeight);
    }
  }
  return { bands, bandOfRow, metrics };
}

/** O que um cartão mostra, igual nos cartões e no kanban: o título, as propriedades e a coluna da capa (D-054, D-056). */
export function cardFace(ctx: PaintContext): CardFace {
  const { proj, view } = ctx;
  const image = view.image ?? null;
  return {
    props: proj.columns.slice(1),
    titleColumn: proj.columns[0] ?? null,
    imageColumn: image === null ? null : (proj.columns.find((c) => c.name === image) ?? ctx.anyColumn(image)),
    contain: view.imageFit === "contain",
  };
}

/** Pinta o conteúdo de um cartão já posicionado: as marcas, a capa, o título e as propriedades. */
export function paintCardFace(ctx: PaintContext, card: HTMLElement, index: number, row: number, face: CardFace, coverHeight: number): void {
  const { app, table, csvPath } = ctx;
  if (index === ctx.activeRow) card.addClass("is-active");
  if (ctx.changed.has(table.ids[row]!)) card.addClass("is-changed");
  if (face.imageColumn) {
    const cover = card.createDiv({ cls: "tabulae-card-cover" });
    cover.style.height = `${coverHeight}px`;
    const source = coverImage(ctx.coverValue(row, face.imageColumn));
    if (source) paintCover(app, cover, source, csvPath, face.contain);
  }
  const body = card.createDiv({ cls: "tabulae-card-body" });
  const title = body.createDiv({ cls: "tabulae-card-title" });
  if (face.titleColumn) renderValue(app, title, ctx.shownText(row, face.titleColumn), csvPath);
  else title.setText(rowLabel(table, row));
  for (const column of face.props) {
    const line = body.createDiv({ cls: "tabulae-card-prop", attr: { title: column.name } });
    const picture = column.formula >= 0 ? ctx.formulaImage(row, column.formula) : null;
    const items = column.file >= 0 ? listOf(table, row, column.file) : undefined;
    if (picture) renderImage(app, line, picture, "");
    else if (items) renderList(app, line, items, csvPath);
    else renderValue(app, line, ctx.shownText(row, column), csvPath);
  }
}

/** O cabeçalho de um grupo nos cartões e na lista (o clique recolhe ou abre). */
export function paintBandGroup(ctx: PaintContext, group: number, top: number): void {
  const g = ctx.proj.groups![group]!;
  const el = ctx.spacerEl.createDiv({ cls: "tabulae-card-group", attr: { "data-group": String(group), role: "button", "aria-expanded": String(!g.collapsed) } });
  el.style.top = `${top}px`;
  el.createSpan({ cls: "tabulae-group-chevron", text: g.collapsed ? "▸" : "▾" });
  ctx.paintGroupLabel(el.createSpan(), g.key);
  el.createSpan({ cls: "tabulae-group-count", text: String(g.size) });
}
