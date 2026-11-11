import { test } from "node:test";
import assert from "node:assert/strict";
import { buildEnvelope, parseResponse } from "../src/incisa/envelope.js";

test("o envelope leva o contrato 1 e o caller tabularium", () => {
  const e = buildEnvelope("record.query", { target: { collection: "/v/A.csv" } }, "id-1");
  assert.deepEqual(e, { contract_version: 1, request_id: "id-1", caller: { id: "tabularium" }, capability: "record.query", params: { target: { collection: "/v/A.csv" } } });
});

test("lê uma resposta committed com o replayed", () => {
  const r = parseResponse(JSON.stringify({ request_id: "x", status: "committed", data: { ref: "a", replayed: true }, error: null }));
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.response.status, "committed");
    assert.equal(r.response.replayed, true);
    assert.equal(r.response.requestId, "x");
  }
});

test("lê uma recusa com o código e os detalhes", () => {
  const r = parseResponse(JSON.stringify({ status: "refused", error: { code: "divergence", message: "m", details: { fields: { a: "1" } } } }));
  assert.ok(r.ok && r.response.error?.code === "divergence" && r.response.error.details.fields);
});

test("texto que não é resposta nunca vira resposta", () => {
  assert.deepEqual(parseResponse("{\"status\": \"ok"), { ok: false, reason: "not_json" });
  assert.deepEqual(parseResponse("[1]"), { ok: false, reason: "not_object" });
  assert.deepEqual(parseResponse("{\"status\": \"talvez\"}"), { ok: false, reason: "bad_status" });
  assert.deepEqual(parseResponse(""), { ok: false, reason: "not_json" });
});
