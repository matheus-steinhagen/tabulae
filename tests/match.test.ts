// O filtro da visualização (especificação 4.2, item 3; D-023): as comparações, E, OU e NÃO.
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize } from "../src/data/csv.js";
import { holds, isValidFilter, matches, type Comparison, type Filter } from "../src/view/match.js";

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
