// A leitura por colunas (especificação 2.4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTable, cellText, isList, rowCount, rowKey, typedValue } from "../src/grid/table.js";

const P = "/v/Livros.csv";

test("a chave vem do nome na ref, ou do número da linha", () => {
  assert.deepEqual(rowKey(P, `${P}/Duna`), { named: true, key: "Duna" });
  assert.deepEqual(rowKey(P, `${P}:12`), { named: false, key: "12" });
  assert.deepEqual(rowKey(P, `${P}/A/B`), { named: true, key: "A/B" });
});

test("monta as colunas na ordem do collection.fields", () => {
  const t = buildTable(P, ["autor", "tags"], [
    { ref: `${P}/Duna`, hash: "h1", fields: { tags: ["ficcao", "classico"], autor: "Herbert" } },
    { ref: `${P}/Solaris`, hash: "h2", fields: { autor: "Lem" } },
  ]);
  assert.equal(t.named, true);
  assert.equal(rowCount(t), 2);
  assert.deepEqual(t.keys, ["Duna", "Solaris"]);
  assert.deepEqual(t.values, [["Herbert", "Lem"], ["ficcao, classico", ""]]);
  assert.equal(isList(t, 0, 1), true);
  assert.equal(isList(t, 1, 1), false);
});

test("o texto de uma célula", () => {
  assert.equal(cellText(undefined), "");
  assert.equal(cellText(null), "");
  assert.equal(cellText(3), "3");
  assert.equal(cellText(["a", "b"]), "a, b");
});

test("o nome repetido: a ref vem pelo número, a chave é #N, o rótulo é o nome (D-047)", () => {
  const t = buildTable("/v/R.csv", ["a"], [
    { ref: "/v/R.csv:2", hash: "h1", title: "Alfa", fields: { a: "1" } },
    { ref: "/v/R.csv:3", hash: "h2", title: "alfa", fields: { a: "2" } },
    { ref: "/v/R.csv/Beta", hash: "h3", title: "Beta", fields: { a: "3" } },
  ]);
  assert.equal(t.named, true);
  assert.deepEqual(t.keys, ["#2", "#3", "Beta"]);
  assert.deepEqual(t.titles, ["Alfa", "alfa", "Beta"]);
  const all = buildTable("/v/R.csv", ["a"], [{ ref: "/v/R.csv:2", hash: "h", title: "X", fields: {} }, { ref: "/v/R.csv:3", hash: "h", title: "x", fields: {} }]);
  assert.equal(all.named, true, "todos os nomes repetidos: ainda é um CSV com nome");
  const unnamed = buildTable("/v/U.csv", ["a"], [{ ref: "/v/U.csv:2", hash: "h", title: "", fields: { a: "1" } }]);
  assert.deepEqual([unnamed.named, unnamed.keys, unnamed.titles], [false, ["2"], ["2"]]);
});

test("o texto digitado vira valor por uma regra só (D-076)", () => {
  assert.equal(typedValue("", false), null, "o vazio esvazia");
  assert.equal(typedValue("", true), null, "também na célula de lista");
  assert.deepEqual(typedValue('["a","b"]', false), ["a", "b"], "a lista JSON é lista em qualquer célula");
  assert.equal(typedValue("a, b", false), "a, b", "fora da lista, o texto");
  assert.equal(typedValue("a, b", true), undefined, "na célula de lista, outro texto é recusado");
  assert.equal(typedValue("[1,2]", false), "[1,2]", "só a lista de textos é lista");
});

