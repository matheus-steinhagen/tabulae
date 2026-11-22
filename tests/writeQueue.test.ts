// A fila de gravação por CSV (especificação 2.6, ARQ-01).
import { test } from "node:test";
import assert from "node:assert/strict";
import { WriteQueue } from "../src/core/writeQueue.js";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("mesma chave em ordem; uma falha não trava a fila", async () => {
  const q = new WriteQueue();
  const log: string[] = [];
  const a = q.run("x", async () => { await sleep(30); log.push("a"); });
  const b = q.run("x", async () => { log.push("b"); throw new Error("recusa"); });
  const c = q.run("x", async () => { log.push("c"); return 3; });
  assert.equal(q.size, 1);
  await a;
  await assert.rejects(b);
  assert.equal(await c, 3);
  assert.deepEqual(log, ["a", "b", "c"]);
  await sleep(0);
  assert.equal(q.size, 0, "a chave sem tarefa sai do mapa");
});

test("chaves diferentes não esperam", async () => {
  const q = new WriteQueue();
  const log: string[] = [];
  const slow = q.run("x", async () => { await sleep(40); log.push("x"); });
  await q.run("y", async () => { log.push("y"); });
  await slow;
  assert.deepEqual(log, ["y", "x"]);
});
