// Camada 2 contra o incisa real (especificação 1.8): pasta de mktemp, dados
// inventados, XDG_STATE_HOME próprio. Sem o incisa, os testes são pulados com
// o motivo, nunca dados como aprovados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { callIncisa } from "../src/incisa/transport.js";
import { ALL_CAPABILITIES, checkManifest, readManifest } from "../src/incisa/manifest.js";
import { resolvePending } from "../src/incisa/pending.js";
import { REAL_INCISA, realIncisaAvailable } from "./helpers.js";

const skip = realIncisaAvailable() ? false : `incisa não encontrado em ${REAL_INCISA}`;

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), "tab-real-"));
  const csv = join(dir, "Itens.csv");
  writeFileSync(csv, "item,qtd\nlapis,1\ncaneta,2\n");
  const env = { ...process.env, XDG_STATE_HOME: join(dir, "state") };
  return { csv, env, opts: { executable: REAL_INCISA, env } };
}

async function rows(csv: string, opts: { executable: string; env: NodeJS.ProcessEnv }) {
  const r = await callIncisa("record.query", { target: { collection: csv } }, { ...opts, effect: "read" });
  assert.equal(r.kind, "response");
  if (r.kind !== "response") throw new Error("sem resposta");
  return r.response.data?.records as { ref: string; hash: string; fields: Record<string, string> }[];
}

test("o manifesto anuncia tudo o que o tabulae usa", { skip }, async () => {
  const m = await readManifest(REAL_INCISA);
  assert.ok(m.ok);
  if (m.ok) assert.deepEqual(checkManifest(m.manifest, ALL_CAPABILITIES), { contractOk: true, missing: [] });
});

test("lê, edita com o hash e recusa o hash velho com os campos atuais (S-03)", { skip }, async () => {
  const { csv, opts } = sandbox();
  const [first] = await rows(csv, opts);
  assert.ok(first);
  const edit = (hash: string, qtd: string) =>
    callIncisa("record.edit", { target: { collection: csv }, ref: first!.ref, expected_current_hash: hash, set: { qtd } }, { ...opts, effect: "write" });
  const ok = await edit(first!.hash, "5");
  assert.ok(ok.kind === "response" && ok.response.status === "committed");
  const stale = await edit(first!.hash, "9");
  assert.ok(stale.kind === "response" && stale.response.status === "refused" && stale.response.error?.code === "divergence");
  assert.match(readFileSync(csv, "utf8"), /lapis,5/);
});

test("o mesmo request_id não grava duas vezes (S-20) e o status diz committed", { skip }, async () => {
  const { csv, opts } = sandbox();
  const [first] = await rows(csv, opts);
  const params = { target: { collection: csv }, ref: first!.ref, expected_current_hash: first!.hash, set: { qtd: "7" } };
  const a = await callIncisa("record.edit", params, { ...opts, effect: "write", requestId: "tab-teste-1" });
  const b = await callIncisa("record.edit", params, { ...opts, effect: "write", requestId: "tab-teste-1" });
  assert.ok(a.kind === "response" && a.response.status === "committed");
  assert.ok(b.kind === "response" && b.response.status === "committed" && b.response.replayed);
  const res = await resolvePending("tab-teste-1", opts);
  assert.equal(res.state, "committed");
});

test("um pedido recusado não fica guardado: not_written (S-22)", { skip }, async () => {
  const { csv, opts } = sandbox();
  const [first] = await rows(csv, opts);
  const r = await callIncisa("record.edit", { target: { collection: csv }, ref: first!.ref, expected_current_hash: "sha256:" + "0".repeat(64), set: { qtd: "3" } }, { ...opts, effect: "write", requestId: "tab-teste-2" });
  assert.ok(r.kind === "response" && r.response.status === "refused");
  assert.deepEqual(await resolvePending("tab-teste-2", opts), { state: "not_written" });
});
