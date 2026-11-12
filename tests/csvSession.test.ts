// A sessão de um CSV (especificação 2.4, 2.6, 2.7) contra o incisa falso e,
// quando presente, contra o incisa real numa pasta temporária.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CsvSession, type PendingEntry, type PendingStore } from "../src/core/csvSession.js";
import { FAKE, REAL_INCISA, fakeEnv, realIncisaAvailable } from "./helpers.js";

function memoryStore(): PendingStore & { entries: PendingEntry[] } {
  const s = { entries: [] as PendingEntry[], load: () => s.entries, save: (e: PendingEntry[]) => { s.entries = e; } };
  return s;
}

const P = "/v/Livros.csv";
const records = (autor: string, hash: string) => ({ status: "ok", data: { fields: ["autor"], records: [{ ref: `${P}/Duna`, hash, fields: { autor } }] } });

test("lê pelo incisa falso e monta a tabela", async () => {
  const s = new CsvSession(P, { executable: FAKE, env: fakeEnv({ byCapability: { "record.query": records("Herbert", "h1") } }) });
  const r = await s.load();
  assert.equal(r.kind, "ok");
  if (r.kind === "ok") {
    assert.deepEqual(r.table.keys, ["Duna"]);
    assert.deepEqual(r.changed, []);
  }
});

test("a leitura pedida durante outra lê depois dela; os pedidos seguintes a dividem; os ouvintes recebem cada uma (D-037)", async () => {
  const slow = new CsvSession(P, { executable: FAKE, env: fakeEnv({ delayMs: 150, byCapability: { "record.query": records("A", "h1") } }) });
  const heard: string[] = [];
  const stop = slow.onLoad(async (r) => {
    await new Promise((resolve) => setTimeout(resolve, 10));
    heard.push(r.kind);
  });
  const first = slow.load();
  const second = slow.load();
  const third = slow.load();
  assert.equal(second, third, "o terceiro divide a leitura do segundo");
  assert.equal((await first).kind, "ok");
  assert.equal((await second).kind, "ok");
  assert.deepEqual(heard, ["ok", "ok"], "duas leituras, e load só resolve depois dos ouvintes");
  stop();
  await slow.load();
  assert.equal(heard.length, 2, "o ouvinte saiu");
});

test("recusa devolve o código e o texto digitado; erro de transporte vira código", async () => {
  const store = memoryStore();
  const s = new CsvSession(P, { executable: FAKE, env: fakeEnv({ byCapability: { "record.query": records("A", "h1"), "record.edit": { status: "refused", error: { code: "divergence", message: "m" } } } }) }, store);
  await s.load();
  const r = await s.edit("Duna", "autor", "Lem");
  assert.deepEqual(r, { kind: "refused", code: "divergence", message: "m", typed: "Lem" });
  assert.equal(store.entries.length, 0);
  assert.deepEqual(await s.edit("Sumiu", "autor", "x"), { kind: "error", code: "row_gone", message: "Sumiu", typed: "x" });
});

test("sem resposta: a gravação fica pendente e o request.status a resolve", async () => {
  const store = memoryStore();
  const hang = new CsvSession(P, { executable: FAKE, env: fakeEnv({ byCapability: { "record.query": records("A", "h1") } }) }, store);
  await hang.load();
  const ctrl = new AbortController();
  const editing = new CsvSession(P, { executable: FAKE, signal: ctrl.signal, env: fakeEnv({ delayMs: 5000, response: { status: "committed" } }) }, store);
  editing.table = hang.table;
  const pending = editing.edit("Duna", "autor", "Lem");
  setTimeout(() => ctrl.abort(), 300);
  const r = await pending;
  assert.equal(r.kind, "unknown");
  assert.equal(store.entries.length, 1);
  assert.equal(editing.isPending("Duna", "autor"), true);
  const resolver = new CsvSession(P, { executable: FAKE, env: fakeEnv({ response: { status: "ok", data: { request_status: "committed", operation_id: "op-1" } } }) }, store);
  assert.deepEqual(await resolver.resolvePendingWrites(), { committed: 1, notWritten: 0, unknown: 0 });
  assert.equal(store.entries.length, 0);
});

test("incisa real: edita, a releitura não marca a própria gravação, e marca a de fora", { skip: realIncisaAvailable() ? false : `incisa ausente em ${REAL_INCISA}` }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "tabulae-session-"));
  try {
    const csv = join(dir, "Livros.csv");
    writeFileSync(csv, "@document-title,autor\nDuna,Herbert\nSolaris,Lem\n");
    const env = { ...process.env, XDG_STATE_HOME: join(dir, "state") };
    const s = new CsvSession(csv, { executable: REAL_INCISA, env }, memoryStore());
    const first = await s.load();
    assert.equal(first.kind, "ok");
    const [a, b] = await Promise.all([s.edit("Duna", "autor", "F. Herbert"), s.edit("Duna", "autor", "Frank Herbert")]);
    assert.equal(a.kind, "committed", JSON.stringify(a));
    assert.equal(b.kind, "committed", "a segunda usa o hash da primeira (fila)");
    const again = await s.load();
    assert.ok(again.kind === "ok" && again.changed.length === 0, "a própria gravação não conta");
    writeFileSync(csv, readFileSync(csv, "utf8").replace("Lem", "Stanislaw Lem"));
    const outside = await s.load();
    assert.ok(outside.kind === "ok");
    if (outside.kind === "ok") {
      assert.deepEqual(outside.changed, ["Solaris"]);
      assert.equal(outside.table.values[0]![0], "Frank Herbert");
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("gravação sem mudança (data.unchanged, sem hash) mantém o hash da linha", async () => {
  const s = new CsvSession(P, { executable: FAKE, env: fakeEnv({ byCapability: { "record.query": records("A", "h1"), "record.edit": { status: "committed", data: { unchanged: true, warnings: [] } } } }) });
  await s.load();
  const r = await s.edit("Duna", "autor", "A");
  assert.equal(r.kind, "committed");
  assert.equal(s.table!.hashes[0], "h1");
});
