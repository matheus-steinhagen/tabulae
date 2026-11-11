// A janela visível (especificação 2.5, D-009).
import { test } from "node:test";
import assert from "node:assert/strict";
import { prefixSums, scrollToShow, scrollToShowBy, visibleRange, visibleRangeBy } from "../src/grid/viewport.js";

test("janela no começo, no meio e no fim", () => {
  assert.deepEqual(visibleRange(0, 100, 25, 1000), { first: 0, last: 3 });
  assert.deepEqual(visibleRange(260, 100, 25, 1000, 2), { first: 8, last: 16 });
  assert.deepEqual(visibleRange(24900, 100, 25, 1000, 2), { first: 994, last: 999 });
});

test("grade vazia e grade menor que a área", () => {
  assert.deepEqual(visibleRange(0, 100, 25, 0), { first: 0, last: -1 });
  assert.deepEqual(visibleRange(0, 1000, 25, 3, 5), { first: 0, last: 2 });
});

test("rolar só o necessário para mostrar o item", () => {
  assert.equal(scrollToShow(5, 0, 100, 25), 50);
  assert.equal(scrollToShow(1, 50, 100, 25), 25);
  assert.equal(scrollToShow(3, 0, 100, 25), 0);
});

test("larguras variáveis: o mesmo resultado com larguras iguais (D-024)", () => {
  const prefix = prefixSums(new Array(1000).fill(25));
  for (const [offset, overscan] of [[0, 0], [260, 2], [24900, 2]] as const) {
    assert.deepEqual(visibleRangeBy(offset, 100, prefix, overscan), visibleRange(offset, 100, 25, 1000, overscan));
  }
  assert.deepEqual(visibleRangeBy(0, 100, prefixSums([])), { first: 0, last: -1 });
  assert.equal(scrollToShowBy(5, 0, 100, prefix), scrollToShow(5, 0, 100, 25));
  assert.equal(scrollToShowBy(1, 50, 100, prefix), scrollToShow(1, 50, 100, 25));
});

test("larguras variáveis: colunas largas e estreitas", () => {
  const prefix = prefixSums([100, 300, 50, 50]);
  assert.deepEqual(prefix, [0, 100, 400, 450, 500]);
  assert.deepEqual(visibleRangeBy(150, 100, prefix), { first: 1, last: 1 });
  assert.deepEqual(visibleRangeBy(350, 100, prefix), { first: 1, last: 2 });
  assert.deepEqual(visibleRangeBy(350, 101, prefix), { first: 1, last: 3 });
  assert.equal(scrollToShowBy(3, 0, 200, prefix), 300);
  assert.equal(scrollToShowBy(1, 0, 200, prefix), 100, "mais larga que a área: mostra o começo");
});
