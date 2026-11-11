// A ordem da visualização (especificação 4.2, item 4; D-023): a regra do --sort do
// incisa, a lista de valores e o teste cruzado com o record.query real.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sortRows, isValidSortKey, type SortKey } from "../src/view/sort.js";
import { buildTable, type IncisaRecord } from "../src/grid/table.js";
import { sortText } from "../src/view/project.js";
import { callIncisa } from "../src/incisa/transport.js";
import { REAL_INCISA, realIncisaAvailable } from "./helpers.js";

const VALUES = ["b", "10", "", "Á", "2", "a", "-1"];
const by = (keys: SortKey[], values = VALUES) => sortRows(values.map((_, i) => i), keys, (row) => values[row]!).map((i) => values[i]);

test("números, depois textos normalizados, vazios no fim", () => {
  assert.deepEqual(by([{ column: "x" }]), ["-1", "2", "10", "Á", "a", "b", ""]);
  assert.deepEqual(by([{ column: "x", desc: true }]), ["10", "2", "-1", "b", "Á", "a", ""]);
});

test("lista de valores: os de fora depois, vazios no fim", () => {
  const values = ["feito", "", "outro", "A fazer", "fazendo", "feito"];
  assert.deepEqual(by([{ column: "s", values: ["a fazer", "fazendo", "feito"] }], values), ["A fazer", "fazendo", "feito", "feito", "outro", ""]);
  assert.deepEqual(by([{ column: "s", values: ["a fazer", "fazendo", "feito"], desc: true }], values), ["feito", "feito", "fazendo", "A fazer", "outro", ""]);
});

test("forma vinda da configuração", () => {
  assert.ok(isValidSortKey({ column: "a", desc: true }));
  assert.ok(!isValidSortKey({ column: "a", values: [1] }));
  assert.ok(!isValidSortKey({ col: "a" }));
});

const skip = realIncisaAvailable() ? false : `incisa ausente em ${REAL_INCISA}`;

const CSV = [
  "@document-title,genero,ano,nota",
  "Alfa,Ficção,1965,9.5",
  "Beta,ficcao,1961,8",
  "Gama,Fantasia,2001,abc",
  "Delta,,1999,10",
  "Épsilon,ÉPICO,1965,",
  "Zeta,épico,,-2",
].join("\n") + "\n";

const CASES: SortKey[][] = [
  [{ column: "genero" }],
  [{ column: "genero", desc: true }],
  [{ column: "ano" }, { column: "genero", desc: true }],
  [{ column: "nota", desc: true }],
  [{ column: "ano", desc: true }, { column: "nota" }],
];

test("teste cruzado: a ordem da visualização e o sort do record.query real (D-023)", { skip }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "tabulae-sort-"));
  try {
    const csv = join(dir, "Livros.csv");
    writeFileSync(csv, CSV);
    const opts = { executable: REAL_INCISA, effect: "read" as const, env: { ...process.env, XDG_STATE_HOME: join(dir, "state") } };
    const all = await callIncisa("record.query", { target: { collection: csv } }, opts);
    const fields = await callIncisa("collection.fields", { target: { collection: csv } }, opts);
    assert.ok(all.kind === "response" && fields.kind === "response");
    const table = buildTable(csv, fields.response.data!.fields as string[], all.response.data!.records as IncisaRecord[]);
    for (const keys of CASES) {
      const sort = keys.map((k) => (k.desc ? `-${k.column}` : k.column));
      const r = await callIncisa("record.query", { target: { collection: csv }, sort }, opts);
      assert.ok(r.kind === "response" && r.response.status === "ok", JSON.stringify(sort));
      const expected = (r.response.data!.records as IncisaRecord[]).map((x) => x.ref.slice(csv.length + 1));
      const mine = sortRows(table.keys.map((_, i) => i), keys, (row, column) => sortText(table, row, column)).map((i) => table.keys[i]);
      assert.deepEqual(mine, expected, JSON.stringify(sort));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
