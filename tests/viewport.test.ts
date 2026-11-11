// A janela visível (especificação 2.5, D-009).
import { test } from "node:test";
import assert from "node:assert/strict";
import { scrollToShow, visibleRange } from "../src/grid/viewport.js";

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
