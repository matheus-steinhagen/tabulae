import { test } from "node:test";
import assert from "node:assert/strict";
import { capabilityOf, checkManifest, fingerprint, parseManifest, ALL_CAPABILITIES } from "../src/incisa/manifest.js";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const text = JSON.stringify({ app: "incisa", version: "1.99.0", contract_version: 1, capabilities: [{ id: "record.query", effect: "read" }, { id: "record.edit", effect: "write" }] });

test("lê o manifesto e aponta as capacidades ausentes, na ordem pedida", () => {
  const r = parseManifest(text);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.manifest.version, "1.99.0");
  assert.deepEqual(checkManifest(r.manifest), { contractOk: true, missing: ["request.status"] });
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

test("toda capacidade chamada em src/ é conferida no manifesto (P-16)", () => {
  const root = join(import.meta.dirname, "..", "..", "src");
  const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : n.endsWith(".ts") ? [join(dir, n)] : []));
  const called = new Set<string>();
  for (const f of files(root)) {
    const text = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of text.matchAll(/(?:callIncisa\(|this\.write\()"([a-z]+\.[a-z_]+)"/g)) called.add(m[1]!);
    for (const m of text.matchAll(/capability: "([a-z]+\.[a-z_]+)"/g)) called.add(m[1]!);
  }
  assert.ok(called.size >= 8, [...called].join(", "));
  assert.deepEqual([...called].filter((c) => !ALL_CAPABILITIES.includes(c)), []);
  assert.equal(capabilityOf("history"), "op.history");
  assert.equal(capabilityOf("search"), null);
});

