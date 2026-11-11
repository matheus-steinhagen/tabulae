// O filtro da visualização (especificação 4.2, item 3; D-023): a regra do where do
// incisa, mais OU e NÃO, e o teste cruzado com o record.query real.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { holds, isValidFilter, matches, normalize, type Comparison, type Filter } from "../src/view/match.js";
import { buildTable, type IncisaRecord } from "../src/grid/table.js";
import { fieldValue } from "../src/view/project.js";
import { callIncisa } from "../src/incisa/transport.js";
import { REAL_INCISA, realIncisaAvailable } from "./helpers.js";

const c = (field: string, op: Comparison["op"], value: string | boolean): Comparison => ({ field, op, value });

test("normalização: sem acentos nem maiúsculas", () => {
  assert.equal(normalize("Ação É"), "acao e");
});

test("comparações de texto, número e lista", () => {
  assert.ok(holds("Ficção", c("x", "eq", "ficcao")));
  assert.ok(holds("O Senhor", c("x", "contains", "senh")));
  assert.ok(holds("10", c("x", "gt", "9")), "número, não texto");
  assert.ok(!holds("abc", c("x", "gt", "9")), "não número fica de fora");
  assert.ok(holds(["x", "y"], c("x", "eq", "y")), "numa lista, algum item");
  assert.ok(!holds(["x", "y"], c("x", "ne", "y")), "ne: nenhum item igual");
  assert.ok(holds(undefined, c("x", "exists", false)));
  assert.ok(holds("", c("x", "eq", "")), "eq vazio casa o vazio");
});

test("datas: dia, data com hora, --MM-DD e virada do ano", () => {
  assert.ok(holds("2026-10-31T14:00", c("d", "eq", "2026-10-31")));
  assert.ok(holds("2026-10-31", c("d", "lte", "2026-10-31")));
  assert.ok(holds("1990-10-15", c("d", "gte", "--10-01")));
  const winter: Filter = { all: [c("d", "gte", "--12-20"), c("d", "lte", "--01-10")] };
  assert.ok(matches(winter, () => "2001-01-05"));
  assert.ok(!matches(winter, () => "2001-06-05"));
  const period: Filter = { all: [c("d", "gte", "2026-10-01"), c("d", "lte", "2026-10-31")] };
  assert.ok(!matches(period, () => ["2026-09-01", "2026-11-01"]), "o período vale num mesmo item");
  assert.ok(matches({ any: [c("d", "eq", "2026-09-01"), c("d", "eq", "2026-11-01")] }, () => ["2026-09-01"]));
});

test("E, OU e NÃO; forma vinda da configuração", () => {
  const f: Filter = { any: [c("a", "eq", "1"), { not: c("b", "contains", "x") }] };
  assert.ok(matches(f, (k) => (k === "a" ? "2" : "y")));
  assert.ok(!matches(f, (k) => (k === "a" ? "2" : "xx")));
  assert.ok(matches(null, () => undefined));
  assert.ok(isValidFilter(f));
  assert.ok(!isValidFilter({ field: "a", op: "between", value: "1" }));
  assert.ok(!isValidFilter({ field: "a", op: "exists", value: "sim" }));
  assert.ok(!isValidFilter({ field: "a", op: "gt", value: "f" }), "ordem só com número ou data, como o protocolo");
  assert.ok(!isValidFilter({ field: "a", op: "eq", value: "2026-02-30" }), "data que não existe");
  assert.ok(isValidFilter({ field: "a", op: "lte", value: "--02-29" }));
});

const skip = realIncisaAvailable() ? false : `incisa ausente em ${REAL_INCISA}`;

// Os casos-limite (FRO-04, rodada 7): cada E abaixo vai ao record.query, e o
// resultado tem de ser o mesmo da visualização.
const CSV = [
  "@document-title,genero,ano,nota,tags,quando,aniversario",
  'Alfa,Ficção,1965,9.5,"[""classico"", ""ficcao""]",2026-10-31T14:00,--10-15',
  "Beta,ficcao,1961,8,,2026-10-01,1980-12-25",
  "Gama,Fantasia,2001,abc,,2026-11-01,--01-05",
  'Delta,,1999,10,"[""fantasia""]",nao-data,2000-02-29',
  "Épsilon,ÉPICO,,,,2026-09-30,--06-01",
].join("\n") + "\n";

const CASES: Comparison[][] = [
  [c("genero", "eq", "ficcao")],
  [c("genero", "ne", "ficcao")],
  [c("genero", "contains", "fic")],
  [c("genero", "eq", "")],
  [c("genero", "exists", true)],
  [c("genero", "exists", false)],
  [c("ano", "gt", "1962")],
  [c("ano", "lte", "1999")],
  [c("nota", "gte", "9")],
  [c("tags", "eq", "fantasia")],
  [c("tags", "ne", "classico")],
  [c("tags", "contains", "cla")],
  [c("quando", "eq", "2026-10-31")],
  [c("quando", "gte", "2026-10-01"), c("quando", "lte", "2026-10-31")],
  [c("quando", "lt", "2026-10-15")],
  [c("aniversario", "gte", "--10-01"), c("aniversario", "lte", "--10-31")],
  [c("aniversario", "gte", "--12-20"), c("aniversario", "lte", "--01-10")],
  [c("aniversario", "eq", "--02-29")],
  [c("aniversario", "gte", "2001-01-01"), c("aniversario", "lte", "2004-12-31")],
  [c("genero", "contains", "e"), c("ano", "gt", "1962")],
];

test("teste cruzado: o filtro da visualização e o record.query real dão as mesmas linhas (D-023)", { skip }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "tabulae-match-"));
  try {
    const csv = join(dir, "Livros.csv");
    writeFileSync(csv, CSV);
    const opts = { executable: REAL_INCISA, effect: "read" as const, env: { ...process.env, XDG_STATE_HOME: join(dir, "state") } };
    const all = await callIncisa("record.query", { target: { collection: csv } }, opts);
    const fields = await callIncisa("collection.fields", { target: { collection: csv } }, opts);
    assert.ok(all.kind === "response" && fields.kind === "response");
    const table = buildTable(csv, fields.response.data!.fields as string[], all.response.data!.records as IncisaRecord[]);
    for (const where of CASES) {
      const r = await callIncisa("record.query", { target: { collection: csv }, where }, opts);
      assert.ok(r.kind === "response" && r.response.status === "ok", `incisa aceita ${JSON.stringify(where)}: ${JSON.stringify(r.kind === "response" ? r.response.error : r)}`);
      const expected = (r.response.data!.records as IncisaRecord[]).map((x) => x.ref.slice(csv.length + 1));
      const mine = table.keys.filter((_, row) => matches({ all: where }, (f) => fieldValue(table, row, f)));
      assert.deepEqual(mine, expected, JSON.stringify(where));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
