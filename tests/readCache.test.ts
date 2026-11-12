// A leitura compartilhada (especificação 5.2, item 3, e 7; D-026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ReadCache } from "../src/core/readCache.js";
import { buildTable } from "../src/grid/table.js";

test("uma leitura por CSV, refeita depois de invalidar; a falha não fica guardada", async () => {
  let reads = 0;
  let fail = false;
  const cache = new ReadCache(async (path) => {
    reads++;
    if (fail) throw new Error("x");
    return buildTable(path, [], []);
  });
  await Promise.all([cache.get("/a.csv"), cache.get("/a.csv"), cache.get("/b.csv")]);
  assert.equal(reads, 2);
  let told = 0;
  const stop = cache.subscribe("/a.csv", () => told++);
  cache.invalidate("/a.csv");
  assert.equal(told, 1);
  await cache.get("/a.csv");
  assert.equal(reads, 3);
  stop();
  cache.invalidate("/a.csv");
  assert.equal(told, 1);
  fail = true;
  await assert.rejects(cache.get("/c.csv"));
  fail = false;
  await cache.get("/c.csv");
  assert.equal(reads, 5);
});
