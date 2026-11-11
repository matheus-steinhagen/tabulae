// A projeção da visualização (especificação 4.2, itens 2, 3, 4, 7, 8).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTable } from "../src/grid/table.js";
import { emptyView } from "../src/view/config.js";
import { citedColumns, columnChanges, findNext, project } from "../src/view/project.js";

const table = buildTable("/v/L.csv", ["autor", "ano", "tags"], [
  { ref: "/v/L.csv/Alfa", hash: "h1", fields: { autor: "Ana", ano: "1965", tags: ["ficção", "classico"] } },
  { ref: "/v/L.csv/Beta", hash: "h2", fields: { autor: "Bruno", ano: "1961", tags: [] } },
  { ref: "/v/L.csv/Gama", hash: "h3", fields: { autor: "Ângela", ano: "2001" } },
]);

test("filtro, ordem e colunas com intenção", () => {
  const view = emptyView();
  view.filter = { field: "ano", op: "gt", value: "1962" };
  view.sort = [{ column: "ano", desc: true }];
  view.hidden = ["tags"];
  view.columns = [{ name: "status", width: 100 }];
  const p = project(table, view, ["status"]);
  assert.deepEqual(p.rows.map((r) => table.keys[r]), ["Gama", "Alfa"]);
  assert.deepEqual(p.columns.map((c) => [c.name, c.file, c.width]), [["status", -1, 100], ["autor", 0, 160], ["ano", 1, 160]]);
  assert.deepEqual(p.prefix, [0, 100, 260, 420]);
});

test("filtro pelo nome da linha", () => {
  const view = emptyView();
  view.filter = { field: "@document-title", op: "contains", value: "et" };
  assert.deepEqual(project(table, view, []).rows, [1]);
});

test("busca sem acentos, dentro das listas, dando a volta e para trás", () => {
  const p = project(table, emptyView(), []);
  assert.deepEqual(findNext(table, p, "angela", { row: 0, col: 0 }), { row: 2, col: 0 });
  assert.deepEqual(findNext(table, p, "ficcao", { row: 2, col: 0 }), { row: 0, col: 2 });
  assert.deepEqual(findNext(table, p, "an", { row: 0, col: 0 }, true), { row: 2, col: 0 });
  assert.equal(findNext(table, p, "zzz", { row: 0, col: 0 }), null);
});

test("colunas novas e sumidas", () => {
  assert.deepEqual(columnChanges(["a", "b"], ["a", "c"], ["b"]), { added: ["c"], removed: ["b"], removedCited: ["b"] });
  const view = emptyView();
  view.sort = [{ column: "x" }];
  assert.deepEqual(citedColumns(view, ["y"]), ["x", "y"]);
});
