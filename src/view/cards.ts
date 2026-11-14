/**
 * src/view/cards.ts
 *
 * O QUE É
 * A geometria dos cartões e da lista (as visualizações Cards e List do
 * Bases): quantos cartões
 * cabem numa fileira, o tamanho de cada um e as faixas da tela (cabeçalhos
 * dos grupos e fileiras de cartões), para desenhar só o que aparece.
 *
 * POR QUE EXISTE
 * Os cartões seguem a conta do Bases, lida no Obsidian 1.14.5 (DEC-52):
 * cardSize é a largura desejada; cabem max(1, ⌊largura ÷ cardSize⌋) por
 * fileira, que se esticam para encher a largura; a capa tem a altura da
 * largura do cartão vezes imageAspectRatio; depois vêm o título e uma linha
 * por propriedade. A conta fica fora do DOM para ser testada.
 *
 * CONTRATO
 * - CARD_DEFAULTS e CARD_LIMITS: os padrões e os limites das opções do Bases
 *   (cardSize 50 a 800, passo 10, padrão 200; imageAspectRatio 0,25 a 2,5,
 *   passo 0,05, padrão 1).
 * - cardMetrics(largura, opções, linhas) devolve { perRow, cardWidth,
 *   cardHeight, coverHeight }; linhas é o título mais as propriedades.
 * - cardBands(linhas da projeção, quantos, perRow, cardHeight) devolve as
 *   faixas na ordem da tela ({ kind: "group", top, group } ou { kind:
 *   "cards", top, first, count }, first e count em proj.rows), a altura total
 *   e bandOfRow (a faixa de cada item de proj.rows).
 * - listBands(linhas da projeção, quantos, linhasDe) devolve as faixas da
 *   lista: um item por faixa, com height (linhasDe(índice) linhas de texto)
 *   e n (o número do item no grupo, para o marcador numerado),
 *   e os cabeçalhos dos grupos (D-055). LIST_DEFAULTS: os padrões do Bases
 *   (marcador, sem indentar, separador ", ").
 * - kanbanLayout(linhas da projeção agrupada, columnWidth, imagem,
 *   proporção, linhas de texto) devolve as colunas (uma por grupo, com o
 *   primeiro item em proj.rows, quantos e a posição), o tamanho do cartão e o
 *   da tela (D-056). KANBAN_DEFAULTS: columnWidth 280 (200 a 500, passo 10) e
 *   a proporção 0,5, os do Bases.
 * - visibleBands(faixas, início, fim) dá o intervalo [first, last] das faixas
 *   que cruzam a janela, por busca binária.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/cards.test.ts
 *
 * REFERÊNCIAS
 * D-054, D-055, D-056.
 *
 * NOTAS PARA IA
 * As medidas em px (o espaço entre cartões, a margem interna, a altura do
 * título e de cada propriedade) são as do CSS do tabulae; o Bases as lê do
 * CSS dele. Mude as duas coisas juntas.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

export const CARD_DEFAULTS = { cardSize: 200, imageAspectRatio: 1 } as const;
export const CARD_LIMITS = {
  cardSize: { min: 50, max: 800, step: 10 },
  imageAspectRatio: { min: 0.25, max: 2.5, step: 0.05 },
} as const;

/** As medidas do CSS dos cartões (styles.css, .tabulae-card*). */
export const CARD_CSS = { pad: 12, gap: 8, cardPad: 8, titleHeight: 24, propHeight: 24, groupHeight: 36 } as const;

export interface CardOptions {
  cardSize: number;
  image: boolean;
  imageAspectRatio: number;
}

export interface CardMetrics {
  perRow: number;
  cardWidth: number;
  cardHeight: number;
  coverHeight: number;
}

export function cardMetrics(width: number, options: CardOptions, lines: number): CardMetrics {
  const inner = Math.max(0, width - 2 * CARD_CSS.pad);
  const perRow = Math.max(1, Math.floor(inner / options.cardSize));
  const cardWidth = (inner - CARD_CSS.gap * (perRow - 1)) / perRow;
  const coverHeight = options.image ? cardWidth * options.imageAspectRatio : 0;
  let cardHeight = coverHeight;
  if (lines > 0) cardHeight += 2 * CARD_CSS.cardPad + CARD_CSS.titleHeight + (lines - 1) * CARD_CSS.propHeight;
  if (cardHeight === 0) cardHeight = 2 * CARD_CSS.cardPad + CARD_CSS.titleHeight;
  return { perRow, cardWidth, cardHeight, coverHeight };
}

/** Uma faixa da tela: um cabeçalho de grupo, ou uma fileira de itens (na lista, um item, com a altura dele). */
export type Band = { kind: "group"; top: number; group: number } | { kind: "cards"; top: number; first: number; count: number; height?: number; n?: number };

/** O kanban (D-056): a largura da coluna e a proporção padrão da capa são outras que as dos cartões. */
export const KANBAN_DEFAULTS = { columnWidth: 280, imageAspectRatio: 0.5 } as const;
export const KANBAN_LIMITS = { columnWidth: { min: 200, max: 500, step: 10 }, imageAspectRatio: CARD_LIMITS.imageAspectRatio } as const;
export const KANBAN_CSS = { pad: 12, gap: 8, columnPad: 8, headerHeight: 36 } as const;

export interface KanbanColumn {
  group: number;
  /** O primeiro item da coluna em proj.rows e quantos. */
  first: number;
  count: number;
  left: number;
}

/**
 * As colunas do kanban (a visualização Kanban do Bases, D-056): uma por grupo, na
 * ordem dos grupos; o cartão tem a largura da coluna menos a margem interna, e a
 * capa, essa largura vezes a proporção.
 */
export function kanbanLayout(lines: readonly number[], columnWidth: number, image: boolean, imageAspectRatio: number, textLines: number) {
  const columns: KanbanColumn[] = [];
  let first = 0;
  for (const item of lines) {
    if (item < 0) columns.push({ group: -item - 1, first, count: 0, left: KANBAN_CSS.pad + columns.length * (columnWidth + KANBAN_CSS.gap) });
    else {
      columns[columns.length - 1]!.count++;
      first++;
    }
  }
  let start = 0;
  for (const c of columns) {
    c.first = start;
    start += c.count;
  }
  const cardWidth = columnWidth - 2 * KANBAN_CSS.columnPad;
  const coverHeight = image ? cardWidth * imageAspectRatio : 0;
  let cardHeight = coverHeight + (textLines > 0 ? 2 * CARD_CSS.cardPad + CARD_CSS.titleHeight + (textLines - 1) * CARD_CSS.propHeight : 0);
  if (cardHeight === 0) cardHeight = 2 * CARD_CSS.cardPad + CARD_CSS.titleHeight;
  const tallest = Math.max(0, ...columns.map((c) => c.count));
  const height = KANBAN_CSS.pad + KANBAN_CSS.headerHeight + tallest * (cardHeight + KANBAN_CSS.gap) + KANBAN_CSS.pad;
  const width = KANBAN_CSS.pad + columns.length * (columnWidth + KANBAN_CSS.gap) + KANBAN_CSS.pad;
  return { columns, cardWidth, cardHeight, coverHeight, width, height };
}

/** As medidas do CSS da lista (styles.css, .tabulae-list*). */
export const LIST_CSS = { pad: 12, lineHeight: 26, gap: 2 } as const;

/** Os padrões das opções da lista do Bases: marcadores, propriedades indentadas, separador (D-055). */
export const LIST_DEFAULTS = { markers: "bullet", indentProperties: false, separator: ", " } as const;

/**
 * As faixas da lista (a visualização List do Bases, D-055): um item por linha da
 * projeção, com a altura de linesOf(índice) linhas de texto, e os cabeçalhos.
 */
export function listBands(lines: readonly number[] | null, rows: number, linesOf: (index: number) => number): { bands: Band[]; height: number; bandOfRow: number[] } {
  const bands: Band[] = [];
  const bandOfRow: number[] = [];
  let top = LIST_CSS.pad;
  let n = 0;
  const items = lines ?? Array.from({ length: rows }, (_, i) => i);
  for (const item of items) {
    if (item < 0) {
      bands.push({ kind: "group", top, group: -item - 1 });
      top += CARD_CSS.groupHeight;
      n = 0;
      continue;
    }
    const height = Math.max(1, linesOf(item)) * LIST_CSS.lineHeight;
    bandOfRow.push(bands.length);
    bands.push({ kind: "cards", top, first: item, count: 1, height, n: ++n });
    top += height + LIST_CSS.gap;
  }
  return { bands, height: top + LIST_CSS.pad, bandOfRow };
}

export function cardBands(lines: readonly number[] | null, rows: number, perRow: number, cardHeight: number): { bands: Band[]; height: number; bandOfRow: number[] } {
  const bands: Band[] = [];
  const bandOfRow: number[] = [];
  let top = CARD_CSS.pad;
  let run: number[] = [];
  const flush = () => {
    for (let i = 0; i < run.length; i += perRow) {
      const count = Math.min(perRow, run.length - i);
      for (let k = 0; k < count; k++) bandOfRow.push(bands.length);
      bands.push({ kind: "cards", top, first: run[i]!, count });
      top += cardHeight + CARD_CSS.gap;
    }
    run = [];
  };
  const items = lines ?? Array.from({ length: rows }, (_, i) => i);
  for (const item of items) {
    if (item >= 0) {
      run.push(item);
      continue;
    }
    flush();
    bands.push({ kind: "group", top, group: -item - 1 });
    top += CARD_CSS.groupHeight;
  }
  flush();
  return { bands, height: top + CARD_CSS.pad, bandOfRow };
}

export function visibleBands(bands: readonly Band[], from: number, to: number, heightOf: (b: Band) => number): { first: number; last: number } {
  let lo = 0;
  let hi = bands.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (bands[mid]!.top + heightOf(bands[mid]!) < from) lo = mid + 1;
    else hi = mid;
  }
  let last = lo;
  while (last + 1 < bands.length && bands[last + 1]!.top <= to) last++;
  return { first: lo, last: bands.length === 0 ? -1 : last };
}
