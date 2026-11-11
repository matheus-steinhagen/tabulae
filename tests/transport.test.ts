import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { callIncisa } from "../src/incisa/transport.js";
import { FAKE, fakeEnv } from "./helpers.js";

const base = { executable: FAKE, effect: "read" as const };

test("devolve a resposta guardada, com o request_id do pedido e os tempos", async () => {
  const r = await callIncisa("record.query", {}, { ...base, env: fakeEnv({ response: { status: "ok", data: { records: [] } } }) });
  assert.equal(r.kind, "response");
  if (r.kind === "response") {
    assert.equal(r.response.requestId, r.requestId);
    assert.ok(r.timings.totalMs >= r.timings.processMs);
  }
});

test("manda o envelope pela entrada padrão, com o id pedido", async () => {
  const dir = mkdtempSync(join(tmpdir(), "tab-"));
  const log = join(dir, "in.jsonl");
  await callIncisa("record.edit", { a: 1 }, { ...base, effect: "write", requestId: "fixo-1", env: fakeEnv({ recordTo: log, response: { status: "committed", data: {} } }) });
  const sent = JSON.parse(readFileSync(log, "utf8").trim());
  assert.equal(sent.request_id, "fixo-1");
  assert.equal(sent.caller.id, "tabularium");
  assert.deepEqual(sent.params, { a: 1 });
});

test("resposta cortada no meio é bad_output", async () => {
  const r = await callIncisa("record.query", {}, { ...base, env: fakeEnv({ cutAfter: 12, response: { status: "ok", data: { records: [] } } }) });
  assert.equal(r.kind, "transport_error");
  if (r.kind === "transport_error") assert.equal(r.code, "bad_output");
});

test("saída que não é JSON é bad_output, com o código de saída", async () => {
  const r = await callIncisa("record.query", {}, { ...base, env: fakeEnv({ rawStdout: "Traceback", exitCode: 1 }) });
  assert.ok(r.kind === "transport_error" && r.code === "bad_output" && r.exitCode === 1);
});

test("executável inexistente é spawn_failed", async () => {
  const r = await callIncisa("record.query", {}, { executable: "/nao/existe/incisa", effect: "read" });
  assert.ok(r.kind === "transport_error" && r.code === "spawn_failed");
});

test("tempo vencido depois do envelope é unknown_outcome, com o id", async () => {
  const r = await callIncisa("record.edit", {}, { ...base, effect: "write", requestId: "p-1", timeoutMs: 300, env: fakeEnv({ hang: true }) });
  assert.deepEqual([r.kind, r.requestId, r.kind === "unknown_outcome" ? r.reason : ""], ["unknown_outcome", "p-1", "timeout"]);
});

test("atraso dentro do tempo limite chega como resposta", async () => {
  const r = await callIncisa("record.query", {}, { ...base, timeoutMs: 3000, env: fakeEnv({ delayMs: 400, response: { status: "ok", data: {} } }) });
  assert.equal(r.kind, "response");
  assert.ok(r.timings.processMs >= 380);
});

test("cancelar antes de chamar não pede nada; cancelar depois é desconhecido", async () => {
  const early = new AbortController();
  early.abort();
  const a = await callIncisa("record.edit", {}, { ...base, effect: "write", signal: early.signal, env: fakeEnv({ hang: true }) });
  assert.ok(a.kind === "transport_error" && a.code === "cancelled");
  const late = new AbortController();
  setTimeout(() => late.abort(), 300);
  const b = await callIncisa("record.edit", {}, { ...base, effect: "write", signal: late.signal, env: fakeEnv({ hang: true }) });
  assert.ok(b.kind === "unknown_outcome" && b.reason === "cancelled");
});
