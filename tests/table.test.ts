// A tabela em memória (especificação 8.3, D-080, D-083).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTable, listOf, listText, newIds, rowCount, rowLabel, setCell, typedValue } from "../src/data/table.js";

test("monta as colunas; a lista JSON de textos é lista, mostrada com vírgulas", () => {
  const t = buildTable(["autor", "tags"], [["Herbert", '["ficcao", "classico"]'], ["Lem", ""]]);
  assert.equal(rowCount(t), 2);
  assert.deepEqual(t.values, [["Herbert", "Lem"], ["ficcao, classico", ""]]);
  assert.deepEqual(listOf(t, 0, 1), ["ficcao", "classico"]);
  assert.equal(listOf(t, 1, 1), undefined);
  assert.equal(t.source[1]![0], '["ficcao", "classico"]', "o texto do arquivo fica como veio");
});

test("ids nunca se repetem, nem entre tabelas", () => {
  const a = buildTable(["x"], [["1"], ["2"]]);
  const b = buildTable(["x"], [["1"]]);
  const ids = [...a.ids, ...b.ids, ...newIds(2)];
  assert.equal(new Set(ids).size, ids.length);
});

test("gravar uma célula: o texto, a lista na forma do arquivo, o vazio", () => {
  const t = buildTable(["tags"], [[""]]);
  setCell(t, 0, 0, ["a", "b"]);
  assert.equal(t.source[0]![0], '["a", "b"]');
  assert.equal(t.values[0]![0], "a, b");
  setCell(t, 0, 0, '["c"]');
  assert.deepEqual(t.lists[0]![0], ["c"], "o texto restaurado volta a ser lista");
  setCell(t, 0, 0, null);
  assert.equal(listOf(t, 0, 0), undefined);
  assert.equal(listText([]), "", "a lista vazia é a célula vazia");
});

test("o rótulo da linha é a primeira coluna, ou o número", () => {
  const t = buildTable(["a"], [["Ana"], [""]]);
  assert.equal(rowLabel(t, 0), "Ana");
  assert.equal(rowLabel(t, 1), "#2");
});

test("o texto digitado vira valor por uma regra só (D-076, D-083)", () => {
  assert.equal(typedValue("", false), null, "o vazio esvazia");
  assert.equal(typedValue("", true), null, "também na célula de lista");
  assert.deepEqual(typedValue('["a","b"]', false), ["a", "b"], "a lista JSON é lista em qualquer célula");
  assert.equal(typedValue("a, b", false), "a, b", "fora da lista, o texto");
  assert.deepEqual(typedValue("a, b", true), ["a, b"], "na lista, outro texto é um item");
  assert.equal(typedValue("[1,2]", false), "[1,2]", "só a lista de textos é lista");
});
