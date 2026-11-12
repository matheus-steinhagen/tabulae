// Criar um CSV vazio e ler o histórico (especificação 5.2, itens 1 e 4),
// contra o incisa real, numa pasta temporária.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { convertCsv, createCsv, itemChanges, listConflicts, readHistory, resolveConflict } from "../src/core/collection.js";
import { CsvSession } from "../src/core/csvSession.js";
import { REAL_INCISA, realIncisaAvailable } from "./helpers.js";

const skip = realIncisaAvailable() ? false : `incisa ausente em ${REAL_INCISA}`;

test("o CSV nasce vazio, abre, ganha a primeira linha com nome e aparece no histórico", { skip }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "tabulae-col-"));
  try {
    const call = { executable: REAL_INCISA, env: { ...process.env, XDG_STATE_HOME: join(dir, "state") } };
    const r = await createCsv(call, dir, "Novo");
    assert.equal(r.kind, "created", JSON.stringify(r));
    const csv = join(dir, "Novo.csv");
    assert.equal(readFileSync(csv, "utf8"), "");
    assert.equal((await createCsv(call, dir, "novo")).kind, "refused", "o mesmo nome, só por maiúscula");
    const s = new CsvSession(csv, call);
    const loaded = await s.load();
    assert.equal(loaded.kind, "ok", JSON.stringify(loaded));
    assert.deepEqual(s.table!.columns, []);
    assert.equal((await s.addRow("Alfa", {})).kind, "committed");
    const h = await readHistory(call, csv, 10);
    assert.ok(h.kind === "ok");
    assert.deepEqual(h.entries.map((e) => e.operation), ["append-row", "create-collection"]);
    assert.ok(h.entries.every((e) => e.caller === "tabulae"));
    assert.ok(existsSync(csv));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("o CSV fora do UTF-8 não abre; a conversão mostra a prévia, grava o novo ao lado e o original fica (D-035)", { skip }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "tabulae-conv-"));
  try {
    const call = { executable: REAL_INCISA, env: { ...process.env, XDG_STATE_HOME: join(dir, "state") } };
    const csv = join(dir, "Antigo.csv");
    const original = Buffer.from("nome,cidade\nJos\xe9,S\xe3o Paulo\n", "latin1");
    writeFileSync(csv, original);
    const failed = await new CsvSession(csv, call).load();
    assert.ok(failed.kind === "error" && failed.code === "unsupported_document", JSON.stringify(failed));
    const p = await convertCsv(call, csv, "cp1252", "Antigo (UTF-8)", true);
    assert.deepEqual(p, { kind: "preview", text: "nome,cidade\nJosé,São Paulo", records: 1 });
    assert.equal(existsSync(join(dir, "Antigo (UTF-8).csv")), false, "a prévia não grava");
    const r = await convertCsv(call, csv, "cp1252", "Antigo (UTF-8)", false);
    assert.equal(r.kind, "converted", JSON.stringify(r));
    assert.equal(readFileSync(join(dir, "Antigo (UTF-8).csv"), "utf8"), "nome,cidade\nJosé,São Paulo\n");
    assert.deepEqual(readFileSync(csv), original);
    assert.equal((await convertCsv(call, csv, "cp1252", "Antigo (UTF-8)", false)).kind, "refused", "nunca sobrescreve");
    assert.equal((await convertCsv(call, csv, "nao-existe", "Outro", true)).kind, "refused");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("as cópias de conflito: listar com o diff, ficar com a cópia, depois nenhuma (D-036)", { skip }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "tabulae-conf-"));
  try {
    const call = { executable: REAL_INCISA, env: { ...process.env, XDG_STATE_HOME: join(dir, "state") } };
    const csv = join(dir, "C.csv");
    const copy = join(dir, "C.sync-conflict-20261112-101010-ABCDEFG.csv");
    writeFileSync(csv, "a,b\n1,2\n");
    writeFileSync(copy, "a,b\n1,3\n");
    const l = await listConflicts(call, csv);
    assert.ok(l.kind === "ok" && l.conflicts.length === 1 && l.conflicts[0]!.copy === copy && l.conflicts[0]!.diff.includes("+1,3"), JSON.stringify(l));
    assert.equal((await resolveConflict(call, copy, "take")).kind, "resolved");
    assert.equal(readFileSync(csv, "utf8"), "a,b\n1,3\n");
    assert.equal(existsSync(copy), false);
    const after = await listConflicts(call, csv);
    assert.ok(after.kind === "ok" && after.conflicts.length === 0);
    assert.equal((await resolveConflict(call, csv, "keep")).kind, "refused", "sem cópia, not_found");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("os campos que cada item da operação mudou; sem before/after, nada (D-042)", () => {
  const entry = { id: "op", caller: "tabulae", operation: "update-row", at: "", undoable: false, items: [
    { ref: "/v/L.csv/Alfa", before: { "@document-title": "Alfa", autor: "X", tags: ["a"] }, after: { "@document-title": "Alfa", autor: "X2", tags: ["a", "b"] } },
    { ref: "/v/L.csv/Beta" },
  ] };
  assert.deepEqual(itemChanges(entry), [
    { ref: "/v/L.csv/Alfa", field: "autor", before: "X", after: "X2" },
    { ref: "/v/L.csv/Alfa", field: "tags", before: '["a"]', after: '["a","b"]' },
  ]);
});

test("o histórico traz before e after das próprias operações; desfazer uma operação funda volta só as linhas dela (D-042)", { skip }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "tabulae-hist-"));
  try {
    const call = { executable: REAL_INCISA, env: { ...process.env, XDG_STATE_HOME: join(dir, "state") } };
    const csv = join(dir, "N.csv");
    writeFileSync(csv, "@document-title,autor\nAlfa,X\nBeta,Y\n");
    const s = new CsvSession(csv, call);
    await s.load();
    assert.equal((await s.edit("Alfa", "autor", "X2")).kind, "committed");
    await s.load();
    assert.equal((await s.edit("Beta", "autor", "Y2")).kind, "committed");
    const h = await readHistory(call, csv, 10);
    assert.ok(h.kind === "ok");
    const first = h.entries[1]!;
    assert.deepEqual(itemChanges(first).map((c) => [c.field, c.before, c.after]), [["autor", "X", "X2"]]);
    await s.load();
    assert.equal((await s.undoOperation(first.id)).kind, "committed");
    assert.equal(readFileSync(csv, "utf8"), "@document-title,autor\nAlfa,X\nBeta,Y2\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

