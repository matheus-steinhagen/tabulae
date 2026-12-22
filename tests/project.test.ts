// A projeção da visualização (especificação 4.2, itens 2, 3, 4, 7, 8).
import { test } from "node:test";
import assert from "node:assert/strict";
import { tableOf } from "./tables.js";
import { emptyView } from "../src/view/config.js";
import { citedColumns, columnChanges, columnChoices, findNext, project } from "../src/view/project.js";
import { filterWhere } from "../src/view/embed.js";
import { compileFilter, type Filter } from "../src/view/expr.js";

const host = { now: () => 0, format: () => "", relative: () => "", file: () => null };
/** O filtro do Bases montado para a tabela, como a grade o monta (ui/external, rowWhere; D-093). */
const whereOf = (t: typeof table, filter: unknown) => filterWhere((compileFilter(filter) as { filter: Filter }).filter, t, [], () => "", () => null, null, host);

const table = tableOf(["autor", "ano", "tags"], [
  { autor: "Ana", ano: "1965", tags: ["ficção", "classico"] },
  { autor: "Bruno", ano: "1961", tags: [] },
  { autor: "Ângela", ano: "2001" },
]);

test("filtro, ordem e colunas; a coluna que o arquivo não tem sai da tela", () => {
  const view = emptyView();
  view.sort = [{ column: "ano", desc: true }];
  view.hidden = ["tags"];
  view.columns = [{ name: "status", width: 90 }, { name: "autor", width: 100 }];
  const p = project(table, view, [], () => "", { where: whereOf(table, "ano > 1962") });
  assert.deepEqual(p.rows.map((r) => table.values[0]![r]), ["Ângela", "Ana"]);
  // O filtro do Bases compara como o Bases: com acentos e maiúsculas; a lista é lista (DEC-89).
  const rows = (filter: unknown) => project(table, emptyView(), [], () => "", { where: whereOf(table, filter) }).rows;
  assert.deepEqual(rows('autor == "ana"'), [], "maiúsculas contam");
  assert.deepEqual(rows('autor == "Ângela"'), [2]);
  assert.deepEqual(rows({ or: ['tags.contains("classico")', { not: ["ano"] }] }), [0]);
  assert.deepEqual(p.columns.map((c) => [c.name, c.file, c.width]), [["autor", 0, 100], ["ano", 1, 160]]);
  assert.deepEqual(p.prefix, [0, 100, 260]);
});

test("busca sem acentos, dentro das listas, dando a volta e para trás", () => {
  const p = project(table, emptyView());
  assert.deepEqual(findNext(table, p, "angela", { row: 0, col: 0 }), { row: 2, col: 0 });
  assert.deepEqual(findNext(table, p, "ficcao", { row: 2, col: 0 }), { row: 0, col: 2 });
  assert.deepEqual(findNext(table, p, "an", { row: 0, col: 0 }, true), { row: 2, col: 0 });
  assert.equal(findNext(table, p, "zzz", { row: 0, col: 0 }), null);
  // A coluna de fórmula entra na busca como na busca da barra (D-077).
  const withFormula = project(table, emptyView(), ["rótulo"], (row) => `obra-${row}`);
  assert.deepEqual(findNext(table, withFormula, "obra-1", { row: 0, col: 0 }, false, (row) => `obra-${row}`), { row: 1, col: 3 });
});

test("colunas novas e sumidas", () => {
  assert.deepEqual(columnChanges(["a", "b"], ["a", "c"], ["b"]), { added: ["c"], removed: ["b"], removedCited: ["b"] });
  assert.deepEqual(columnChoices(["a", "b", "c"], ["a", "x", "c", "y"], "b"), ["x", "y", "a", "c"], "a do mesmo lugar primeiro (D-040)");
  const view = emptyView();
  view.sort = [{ column: "x" }];
  view.filter = { and: ['y == "x"', 'note["a b"] > 1 && date(z) < today()'] };
  assert.deepEqual(citedColumns(view), ["x", "y", "a b", "z"], "as colunas das expressões do filtro, não os textos nem as funções");
});

test("busca, limite e grupos, como no Bases (D-052)", () => {
  const t = tableOf(["nome", "genero", "ano"], [
    { nome: "Mar", genero: "rock", ano: "1994" },
    { nome: "Noite", genero: "jazz", ano: "2001" },
    { nome: "Trilhos", genero: "rock", ano: "1997" },
    { nome: "Sem", genero: "", ano: "1980" },
    { nome: "Serra", genero: "mpb", ano: "1988" },
  ]);
  const keys = (rows: number[]) => rows.map((r) => t.values[0]![r]);
  const view = emptyView();
  view.sort = [{ column: "ano" }];
  assert.deepEqual(keys(project(t, view, [], () => "", { search: "ROCK" }).rows), ["Mar", "Trilhos"], "sem maiúsculas");
  assert.deepEqual(keys(project(t, view, [], () => "", { search: "serra" }).rows), ["Serra"], "qualquer coluna mostrada é buscada");
  view.limit = 3;
  const limited = project(t, view);
  assert.deepEqual([keys(limited.rows), limited.matched], [["Sem", "Serra", "Mar"], 5]);
  delete view.limit;
  view.groupBy = { property: "genero", direction: "ASC" };
  const g = project(t, view);
  assert.deepEqual(g.groups!.map((x) => [x.key, x.size]), [["jazz", 1], ["mpb", 1], ["rock", 2], ["", 1]], "o grupo sem valor por último");
  assert.deepEqual(keys(g.rows), ["Noite", "Serra", "Mar", "Trilhos", "Sem"], "dentro do grupo, a ordem da visualização");
  assert.deepEqual(g.lines, [-1, 0, -2, 1, -3, 2, 3, -4, 4]);
  assert.deepEqual(g.lineOf, [1, 3, 5, 6, 8]);
  view.groupBy.direction = "DESC";
  const c = project(t, view, [], () => "", { collapsed: new Set(["rock"]) });
  assert.deepEqual(c.groups!.map((x) => [x.key, x.collapsed]), [["rock", true], ["mpb", false], ["jazz", false], ["", false]]);
  assert.deepEqual(keys(c.rows), ["Serra", "Noite", "Sem"], "o grupo recolhido sai da navegação");
  assert.equal(c.shown.length, 5, "mas fica no que a visualização mostra (o SUBTOTAL do rodapé)");
  assert.deepEqual(c.groups!.find((x) => x.key === "rock")!.members.map((r) => t.values[0]![r]), ["Mar", "Trilhos"], "o grupo recolhido guarda as linhas dele (o resumo do grupo)");
  // A ordem manual (o groupOrder do Bases, D-057): os grupos da lista, nessa ordem, também o vazio; o resto some.
  view.groupOrder = ["rock", null, "blues"];
  const m = project(t, view);
  assert.deepEqual(m.groups!.map((x) => [x.key, x.size]), [["rock", 2], ["", 1], ["blues", 0]]);
  assert.deepEqual(keys(m.rows), ["Mar", "Trilhos", "Sem"]);
  assert.deepEqual(m.unlisted.map((x) => x.key), ["jazz", "mpb"], "o valor fora da lista fica escondido");
  assert.equal(m.matched, 3);
});
