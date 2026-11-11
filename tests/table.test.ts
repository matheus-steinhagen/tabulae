// A leitura por colunas (especificação 2.4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTable, cellText, isList, rowCount, rowKey } from "../src/grid/table.js";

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
