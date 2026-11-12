// Criar um CSV vazio e ler o histórico (especificação 5.2, itens 1 e 4),
// contra o incisa real, numa pasta temporária.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCsv, readHistory } from "../src/core/collection.js";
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
