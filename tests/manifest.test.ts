import { test } from "node:test";
import assert from "node:assert/strict";
import { checkManifest, fingerprint, parseManifest } from "../src/incisa/manifest.js";

const text = JSON.stringify({ app: "incisa", version: "1.99.0", contract_version: 1, capabilities: [{ id: "record.query", effect: "read" }, { id: "record.edit", effect: "write" }] });

test("lê o manifesto e aponta as capacidades ausentes, na ordem pedida", () => {
  const r = parseManifest(text);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.manifest.version, "1.99.0");
  assert.deepEqual(checkManifest(r.manifest), { contractOk: true, missing: ["request.status", "collection.fields"] });
});

test("outro contrato não passa", () => {
  const r = parseManifest(text.replace('"contract_version":1', '"contract_version":2'));
  assert.ok(r.ok && !checkManifest(r.manifest).contractOk);
});

test("a impressão não depende da ordem das capacidades e muda com a versão", () => {
  const a = parseManifest(text);
  const b = parseManifest(JSON.stringify({ version: "1.99.0", contract_version: 1, capabilities: [{ id: "record.edit", effect: "write" }, { id: "record.query", effect: "read" }] }));
  const c = parseManifest(text.replace("1.99.0", "2.0.0"));
  assert.ok(a.ok && b.ok && c.ok);
  if (a.ok && b.ok && c.ok) {
    assert.equal(fingerprint(a.manifest), fingerprint(b.manifest));
    assert.notEqual(fingerprint(a.manifest), fingerprint(c.manifest));
  }
});

test("saída que não é manifesto", () => {
  assert.deepEqual(parseManifest("oops"), { ok: false, reason: "not_json" });
  assert.deepEqual(parseManifest("{}"), { ok: false, reason: "bad_shape" });
});
