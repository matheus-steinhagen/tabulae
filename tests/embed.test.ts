// O bloco ```tabulae (especificação 7; EMB-01; D-031; DEC-84, D-086).
import { test } from "node:test";
import assert from "node:assert/strict";
import { filterWhere, linkAt, readBlock, splitLink, untab, viewOfSubpath } from "../src/view/embed.js";
import { ExprError, type ExprHost } from "../src/view/expr.js";
import { tableOf } from "./tables.js";

const host: ExprHost = { now: () => new Date(2026, 11, 21).getTime(), format: () => "", relative: () => "", file: () => null };

test("lê as chaves do YAML; o filters é o do Bases", () => {
  const r = readBlock({ source: [["Pasta/Livros"]], view: "Emprestados", filters: { and: ["ano >= 1960", { or: ["autor == \"Ana\"", "autor == \"Bia\""] }] }, columns: "autor, ano", limit: 5 });
  assert.ok(r.kind === "ok");
  assert.equal(r.block.source, "Pasta/Livros.csv", "o [[link]] sem aspas que o YAML lê como lista");
  assert.equal(r.block.view, "Emprestados");
  assert.deepEqual(r.block.columns, ["autor", "ano"]);
  assert.equal(r.block.limit, 5);
  const table = tableOf(["autor", "ano"], [{ autor: "Ana", ano: "1970" }, { autor: "Bia", ano: "1950" }, { autor: "Caio", ano: "1990" }]);
  const where = filterWhere(r.block.filters!, table, [], () => "", () => null, null, host);
  assert.deepEqual([0, 1, 2].filter(where), [0]);
  const listed = readBlock({ source: "Livros.csv", columns: ["autor", "ano"] });
  assert.ok(listed.kind === "ok");
  assert.deepEqual(listed.block.columns, ["autor", "ano"], "columns também em lista");
  assert.equal(listed.block.limit, null, "sem limit, vale o da visualização (D-088)");
  assert.equal(listed.block.filters, null);
});

test("o recuo com tab ou espaço não separável vira espaço; o do meio da linha fica", () => {
  assert.equal(untab("filters:\n\u00a0\u00a0and:\n\u00a0\u00a0\u00a0\u00a0- a == \"x\u00a0y\""), "filters:\n  and:\n    - a == \"x\u00a0y\"");
  assert.equal(untab("filters:\n\tand:\n\t\t- a == \"x\ty\"\n  \t- b"), "filters:\n  and:\n    - a == \"x\ty\"\n    - b");
});

test("a coluna de fórmula e o tipo da coluna entram no filtro", () => {
  const table = tableOf(["dia"], [{ dia: "2026-09-15" }, { dia: "2026-08-01" }]);
  const r = readBlock({ source: "X", filters: ["dia >= \"2026-09-01\"", "dobro > 3"] });
  assert.ok(r.kind === "ok");
  const where = filterWhere(r.block.filters!, table, ["dobro"], (row) => String((row + 2) * 2), (c) => (c === "dia" ? "date" : null), null, host);
  assert.deepEqual([0, 1].filter(where), [0]);
  const missing = readBlock({ source: "X", filters: "nada == 1" });
  assert.ok(missing.kind === "ok");
  const none = filterWhere(missing.block.filters!, table, [], () => "", () => null, null, host);
  assert.equal(none(0), false, "a coluna que não existe é null, como no Bases");
  const wrong = readBlock({ source: "X", filters: "dia.nada()" });
  assert.ok(wrong.kind === "ok");
  const bad = filterWhere(wrong.block.filters!, table, [], () => "", () => "date", null, host);
  assert.throws(() => bad(0), (e: unknown) => e instanceof ExprError && e.code === "unknown_method");
});

test("erros: sem source, chave que não existe, valor estranho, filtro não entendido", () => {
  assert.deepEqual(readBlock({ view: "x" }), { kind: "error", key: "embed.no_source", values: {} });
  assert.deepEqual(readBlock(null), { kind: "error", key: "embed.no_source", values: {} });
  assert.deepEqual(readBlock({ source: "A", filter: "x == 1" }), { kind: "error", key: "embed.bad_key", values: { key: "filter", keys: "source, view, filters, columns, limit" } });
  assert.deepEqual(readBlock({ source: "A", limit: "muitos" }), { kind: "error", key: "embed.bad_value", values: { key: "limit" } });
  assert.deepEqual(readBlock({ source: "A", filters: { or: ["x =="] } }), {
    kind: "error",
    key: "embed.bad_filter",
    values: { filter: "x ==" },
    reason: { key: "expr.incomplete", values: {} },
  });
});

test("o link sob o cursor, com o subcaminho (D-039)", () => {
  const at = (line: number, a: number, b: number) => ({ start: { line, col: a }, end: { line, col: b } });
  const links = [
    { link: "Notas/Ideia", position: at(0, 0, 15) },
    { link: "Livros.csv#Lendo", position: at(2, 4, 26) },
  ];
  assert.deepEqual(linkAt(links, 2, 10), { path: "Livros.csv", subpath: "Lendo" });
  assert.deepEqual(linkAt(links, 2, 26), { path: "Livros.csv", subpath: "Lendo" }, "o cursor logo depois do ]] ainda vale");
  assert.deepEqual(linkAt(links, 0, 3), { path: "Notas/Ideia", subpath: "" });
  assert.equal(linkAt(links, 2, 2), null);
  assert.equal(linkAt(links, 1, 5), null);
});

test("o link separa o caminho e a visualização por uma regra só (D-077)", () => {
  assert.deepEqual(splitLink("Livros.csv#Lendo%20agora"), { path: "Livros.csv", subpath: "Lendo agora" });
  assert.deepEqual(splitLink("Livros.csv"), { path: "Livros.csv", subpath: "" });
  assert.equal(viewOfSubpath("#Lendo"), "Lendo");
  assert.equal(viewOfSubpath("#100%"), "100%", "o texto que não decodifica fica como está");
});

