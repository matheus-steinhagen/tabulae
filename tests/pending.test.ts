import { test } from "node:test";
import assert from "node:assert/strict";
import { resolvePending } from "../src/incisa/pending.js";
import { FAKE, fakeEnv } from "./helpers.js";

// 5 s para as respostas (o Celeron, com os testes em paralelo, passa de 500 ms
// para subir o Node); 500 ms só para o caso que trava de propósito.
const ask = (script: Record<string, unknown>, timeoutMs = 5000) => resolvePending("id-9", { executable: FAKE, env: fakeEnv(script), timeoutMs });

test("committed traz o operation_id", async () => {
  assert.deepEqual(await ask({ response: { status: "ok", data: { request_status: "committed", operation_id: "op-1" } } }), { state: "committed", operationId: "op-1" });
});

test("not_found é não gravou, nunca recusado", async () => {
  assert.deepEqual(await ask({ response: { status: "ok", data: { request_status: "not_found" } } }), { state: "not_written" });
});

test("unknown e falha de transporte continuam pendentes", async () => {
  assert.deepEqual(await ask({ response: { status: "ok", data: { request_status: "unknown" } } }), { state: "unknown" });
  assert.deepEqual(await ask({ hang: true }, 500), { state: "unknown" });
  assert.deepEqual(await ask({ rawStdout: "x" }), { state: "unknown" });
});
