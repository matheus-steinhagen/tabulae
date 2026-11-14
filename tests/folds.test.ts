// Os grupos recolhidos, guardados como no Bases (D-060).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFolds, writeFolds } from "../src/view/folds.js";

test("lê só as visualizações que existem, com listas de textos", () => {
  assert.deepEqual(readFolds({ "": ["rock"], Lendo: ["a", 1], Velha: ["x"] }, ["", "Lendo"]), { "": ["rock"] });
  assert.deepEqual(readFolds(null, [""]), {});
  assert.deepEqual(readFolds(["rock"], [""]), {});
});

test("grava sem as visualizações vazias; nenhuma, apaga", () => {
  assert.deepEqual(writeFolds({ "": new Set(["rock", ""]), Lendo: new Set() }), { "": ["rock", ""] });
  assert.equal(writeFolds({ "": new Set() }), null);
});
