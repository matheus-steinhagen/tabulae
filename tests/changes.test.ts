// O que mudou por fora e o atraso da releitura (especificação 2.7, DEC-44).
import { test } from "node:test";
import assert from "node:assert/strict";
import { changedByOthers, nextDelay } from "../src/core/changes.js";

test("só conta o que outro programa gravou", () => {
  const prev = new Map([["a", "1"], ["b", "2"], ["c", "3"]]);
  const next = new Map([["a", "1"], ["b", "20"], ["c", "30"], ["d", "4"]]);
  assert.deepEqual(changedByOthers(prev, next, new Set(["30"])), ["b", "d"]);
});

test("o atraso dobra até o teto", () => {
  assert.equal(nextDelay(null), 300);
  assert.equal(nextDelay(300), 600);
  assert.equal(nextDelay(1200), 2000);
  assert.equal(nextDelay(2000), 2000);
});
