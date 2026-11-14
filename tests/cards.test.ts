import { test } from "node:test";
import assert from "node:assert/strict";
import { cardBands, cardMetrics, kanbanLayout, listBands, visibleBands, CARD_CSS, KANBAN_CSS, LIST_CSS } from "../src/view/cards.js";

test("a conta do Bases: quantos por fileira, a largura esticada, a capa pela proporção (D-054)", () => {
  const m = cardMetrics(2 * CARD_CSS.pad + 650, { cardSize: 200, image: true, imageAspectRatio: 0.5 }, 3);
  assert.equal(m.perRow, 3);
  assert.equal(m.cardWidth, (650 - 2 * CARD_CSS.gap) / 3);
  assert.equal(m.coverHeight, m.cardWidth * 0.5);
  assert.equal(m.cardHeight, m.coverHeight + 2 * CARD_CSS.cardPad + CARD_CSS.titleHeight + 2 * CARD_CSS.propHeight);
  assert.equal(cardMetrics(100, { cardSize: 800, image: false, imageAspectRatio: 1 }, 1).perRow, 1, "ao menos um");
});

test("as faixas com os cabeçalhos dos grupos e a faixa visível", () => {
  const { bands, bandOfRow } = cardBands([-1, 0, 1, 2, -2, 3], 4, 2, 100);
  assert.deepEqual(bands.map((b) => (b.kind === "group" ? `g${b.group}` : `${b.first}+${b.count}`)), ["g0", "0+2", "2+1", "g1", "3+1"]);
  assert.deepEqual(bandOfRow, [1, 1, 2, 4]);
  const h = (b: (typeof bands)[number]) => (b.kind === "group" ? CARD_CSS.groupHeight : 100);
  const v = visibleBands(bands, bands[2]!.top + 10, bands[2]!.top + 20, h);
  assert.deepEqual(v, { first: 2, last: 2 });
});

test("a lista: um item por faixa, a altura pelas linhas, o número recomeça em cada grupo (D-055)", () => {
  const { bands, bandOfRow, height } = listBands([-1, 0, 1, -2, 2], 3, (i) => [1, 3, 2][i]!);
  assert.deepEqual(bands.map((b) => (b.kind === "group" ? `g${b.group}` : `${b.first}:${b.height! / LIST_CSS.lineHeight}#${b.n}`)), ["g0", "0:1#1", "1:3#2", "g1", "2:2#1"]);
  assert.deepEqual(bandOfRow, [1, 2, 4]);
  assert.ok(height > bands[4]!.top);
});

test("o kanban: uma coluna por grupo, o cartão pela largura da coluna, a capa pela proporção (D-056)", () => {
  const k = kanbanLayout([-1, 0, 1, -2, -3, 2], 280, true, 0.5, 2);
  assert.deepEqual(k.columns.map((c) => [c.group, c.first, c.count]), [[0, 0, 2], [1, 2, 0], [2, 2, 1]]);
  assert.equal(k.cardWidth, 280 - 2 * KANBAN_CSS.columnPad);
  assert.equal(k.coverHeight, k.cardWidth * 0.5);
  assert.equal(k.columns[1]!.left - k.columns[0]!.left, 280 + KANBAN_CSS.gap);
  assert.equal(k.height, KANBAN_CSS.pad + KANBAN_CSS.headerHeight + 2 * (k.cardHeight + KANBAN_CSS.gap) + KANBAN_CSS.pad);
});
