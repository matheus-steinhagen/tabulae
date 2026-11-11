// O teclado da grade (especificação 2.5, GRD-01).
import { test } from "node:test";
import assert from "node:assert/strict";
import { move } from "../src/grid/navigation.js";

const dims = { rows: 100, cols: 5, pageRows: 20 };

test("setas param na borda", () => {
  assert.deepEqual(move({ row: 0, col: 0 }, "up", dims), { row: 0, col: 0 });
  assert.deepEqual(move({ row: 0, col: 4 }, "right", dims), { row: 0, col: 4 });
  assert.deepEqual(move({ row: 5, col: 2 }, "down", dims), { row: 6, col: 2 });
});

test("Home, End, cantos e bordas", () => {
  assert.deepEqual(move({ row: 7, col: 3 }, "home", dims), { row: 7, col: 0 });
  assert.deepEqual(move({ row: 7, col: 1 }, "end", dims), { row: 7, col: 4 });
  assert.deepEqual(move({ row: 7, col: 3 }, "docStart", dims), { row: 0, col: 0 });
  assert.deepEqual(move({ row: 7, col: 3 }, "docEnd", dims), { row: 99, col: 4 });
  assert.deepEqual(move({ row: 7, col: 3 }, "edgeDown", dims), { row: 99, col: 3 });
});

test("páginas e grade vazia", () => {
  assert.deepEqual(move({ row: 90, col: 0 }, "pageDown", dims), { row: 99, col: 0 });
  assert.deepEqual(move({ row: 10, col: 0 }, "pageUp", dims), { row: 0, col: 0 });
  assert.deepEqual(move({ row: 0, col: 0 }, "down", { rows: 0, cols: 0, pageRows: 1 }), { row: 0, col: 0 });
});
