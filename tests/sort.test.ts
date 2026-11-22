// A ordem da visualização (especificação 4.2, item 4; D-023): números, textos e a lista de valores.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sortRows, isValidSortKey, type SortKey } from "../src/view/sort.js";

const VALUES = ["b", "10", "", "Á", "2", "a", "-1"];
const by = (keys: SortKey[], values = VALUES) => sortRows(values.map((_, i) => i), keys, (row) => values[row]!).map((i) => values[i]);

test("números, depois textos normalizados, vazios no fim", () => {
  assert.deepEqual(by([{ column: "x" }]), ["-1", "2", "10", "Á", "a", "b", ""]);
  assert.deepEqual(by([{ column: "x", desc: true }]), ["10", "2", "-1", "b", "Á", "a", ""]);
});

test("lista de valores: os de fora depois, vazios no fim", () => {
  const values = ["feito", "", "outro", "A fazer", "fazendo", "feito"];
  assert.deepEqual(by([{ column: "s", values: ["a fazer", "fazendo", "feito"] }], values), ["A fazer", "fazendo", "feito", "feito", "outro", ""]);
  assert.deepEqual(by([{ column: "s", values: ["a fazer", "fazendo", "feito"], desc: true }], values), ["feito", "feito", "fazendo", "A fazer", "outro", ""]);
});

test("forma vinda da configuração", () => {
  assert.ok(isValidSortKey({ column: "a", desc: true }));
  assert.ok(!isValidSortKey({ column: "a", values: [1] }));
  assert.ok(!isValidSortKey({ col: "a" }));
});
