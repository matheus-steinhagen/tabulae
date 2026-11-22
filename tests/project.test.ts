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
  // A coluna de fórmula entra na busca como na busca da barra (D-077).
  const withFormula = project(table, emptyView(), [], ["rótulo"], (row) => `obra-${row}`);
  assert.deepEqual(findNext(table, withFormula, "obra-1", { row: 0, col: 0 }, false, (row) => `obra-${row}`), { row: 1, col: 3 });
});

test("colunas novas e sumidas", () => {
  assert.deepEqual(columnChanges(["a", "b"], ["a", "c"], ["b"]), { added: ["c"], removed: ["b"], removedCited: ["b"] });
  const view = emptyView();
  view.sort = [{ column: "x" }];
  assert.deepEqual(citedColumns(view, ["y"]), ["x", "y"]);
});

test("busca, limite e grupos, como no Bases (D-052)", () => {
  const t = buildTable("/v/D.csv", ["genero", "ano"], [
    { ref: "/v/D.csv/Mar", hash: "1", fields: { genero: "rock", ano: "1994" } },
    { ref: "/v/D.csv/Noite", hash: "2", fields: { genero: "jazz", ano: "2001" } },
    { ref: "/v/D.csv/Trilhos", hash: "3", fields: { genero: "rock", ano: "1997" } },
    { ref: "/v/D.csv/Sem", hash: "4", fields: { genero: "", ano: "1980" } },
    { ref: "/v/D.csv/Serra", hash: "5", fields: { genero: "mpb", ano: "1988" } },
  ]);
  const keys = (rows: number[]) => rows.map((r) => t.keys[r]);
  const view = emptyView();
  view.sort = [{ column: "ano" }];
  assert.deepEqual(keys(project(t, view, [], [], () => "", { search: "ROCK" }).rows), ["Mar", "Trilhos"], "sem maiúsculas");
  assert.deepEqual(keys(project(t, view, [], [], () => "", { search: "serra" }).rows), ["Serra"], "o nome também é buscado");
  view.limit = 3;
  const limited = project(t, view, []);
  assert.deepEqual([keys(limited.rows), limited.matched], [["Sem", "Serra", "Mar"], 5]);
  delete view.limit;
  view.groupBy = { property: "genero", direction: "ASC" };
  const g = project(t, view, []);
  assert.deepEqual(g.groups!.map((x) => [x.key, x.size]), [["jazz", 1], ["mpb", 1], ["rock", 2], ["", 1]], "o grupo sem valor por último");
  assert.deepEqual(keys(g.rows), ["Noite", "Serra", "Mar", "Trilhos", "Sem"], "dentro do grupo, a ordem da visualização");
  assert.deepEqual(g.lines, [-1, 0, -2, 1, -3, 2, 3, -4, 4]);
  assert.deepEqual(g.lineOf, [1, 3, 5, 6, 8]);
  view.groupBy.direction = "DESC";
  const c = project(t, view, [], [], () => "", { collapsed: new Set(["rock"]) });
  assert.deepEqual(c.groups!.map((x) => [x.key, x.collapsed]), [["rock", true], ["mpb", false], ["jazz", false], ["", false]]);
  assert.deepEqual(keys(c.rows), ["Serra", "Noite", "Sem"], "o grupo recolhido sai da navegação");
  assert.equal(c.shown.length, 5, "mas fica no que a visualização mostra (o SUBTOTAL do rodapé)");
  assert.deepEqual(c.groups!.find((x) => x.key === "rock")!.members.map((r) => t.keys[r]), ["Mar", "Trilhos"], "o grupo recolhido guarda as linhas dele (o resumo do grupo)");
  // A ordem manual (o groupOrder do Bases, D-057): os grupos da lista, nessa ordem, também o vazio; o resto some.
  view.groupOrder = ["rock", null, "blues"];
  const m = project(t, view, []);
  assert.deepEqual(m.groups!.map((x) => [x.key, x.size]), [["rock", 2], ["", 1], ["blues", 0]]);
  assert.deepEqual(keys(m.rows), ["Mar", "Trilhos", "Sem"]);
  assert.deepEqual(m.unlisted.map((x) => x.key), ["jazz", "mpb"], "o valor fora da lista fica escondido");
  assert.equal(m.matched, 3);
});
