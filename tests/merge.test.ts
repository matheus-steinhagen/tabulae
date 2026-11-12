// A mesclagem de três vias de uma célula (especificação 3.5, SIN-02, D-020).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeCell, columnChoices } from "../src/core/merge.js";

test("outra coluna mudou: grava de novo", () => {
  assert.deepEqual(mergeCell({ base: "a", theirs: "a", mine: "b", sameRow: true }), { kind: "retry" });
});

test("o arquivo já tem o valor digitado", () => {
  assert.deepEqual(mergeCell({ base: "a", theirs: "b", mine: "b", sameRow: true }), { kind: "already" });
});

test("a mesma coluna mudou: a pessoa escolhe", () => {
  assert.deepEqual(mergeCell({ base: "a", theirs: "c", mine: "b", sameRow: true }), { kind: "choose", theirs: "c", mine: "b" });
});

test("ausente é vazio; linha que mudou de lugar não mescla", () => {
  assert.deepEqual(mergeCell({ base: "", theirs: undefined, mine: "x", sameRow: true }), { kind: "retry" });
  assert.deepEqual(mergeCell({ base: "a", theirs: "a", mine: "b", sameRow: false }), { kind: "no_merge", reason: "row_moved" });
});

test("a escolha da coluna: a renomeada na mesma posição primeiro, depois as novas, depois as demais (D-038)", () => {
  assert.deepEqual(columnChoices(["autor", "tags", "ano"], ["escritor", "tags", "ano", "nota"], "autor"), ["escritor", "nota", "tags", "ano"]);
  assert.deepEqual(columnChoices(["autor", "tags"], ["tags"], "autor"), ["tags"], "a coluna sumiu, sem nova");
  assert.deepEqual(columnChoices(["a", "b"], ["b", "x"], "a"), ["x", "b"], "a da mesma posição não é nova");
});

