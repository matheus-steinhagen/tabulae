// A configuração da vault (especificação 4.2, itens 1, 2, 5, 6; 4.4; D-021,
// D-022; VIS-06): validação com quarentena, mudanças e os exemplos.
import { test } from "node:test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import {
  csvConfig, deleteView, displayColumns, emptyConfig, emptyView, hideColumn,
  moveColumn, parseConfig, renameColumnInCsv, rowHeightFactor, setCardOptions, setFollow, setGroupBy, setGroupOrder, setKanbanOptions, setListOptions, setRowHeight, setViewType, renameCsv, renameView, saveViewAs, serialize, setWidth, showAll, viewConfig, viewNames, widthOf, SCHEMA,
  addView, columnOrder, defaultView, freeViewName, hideAll, moveView, setColumnOrder, setShown, viewOrder,
} from "../src/view/config.js";
import type { FilterValue } from "../src/view/expr.js";

/** O exemplo da versão 1 (VIS-06), feito pelas mesmas funções do plugin. */
function exampleConfig(): Record<string, unknown> {
  const config = emptyConfig();
  const books = csvConfig(config, "Pasta/Livros.csv");
  const main = viewConfig(config, "Pasta/Livros.csv", "");
  moveColumn(main, displayColumns(main, ["autor", "ano", "tags", "status"]), 1, 0);
  setWidth(main, "autor", 220);
  hideColumn(main, "tags");
  main.sort = [{ column: "ano", desc: true }];
  saveViewAs(books, "", "Lendo");
  const reading = viewConfig(config, "Pasta/Livros.csv", "Lendo");
  reading.sort = [{ column: "status", values: ["lendo", "a ler", "lido"] }];
  reading.filter = { and: ['status != "lido"', { or: ["ano >= 1960", { not: ['tags.contains("classico")'] }] }] };
  return serialize(config);
}

/** O exemplo inválido (VIS-06): uma visualização e as fórmulas estragadas, uma visualização boa. */
function invalidExample(): Record<string, unknown> {
  const good = exampleConfig() as { csvs: Record<string, { views: Record<string, unknown> }> };
  const books = good.csvs["Pasta/Livros.csv"]!;
  return {
    schema: SCHEMA,
    csvs: {
      "Pasta/Livros.csv": { formulas: "status", views: { ...books.views, Quebrada: { columns: "autor", filter: "ano >=" } } },
      "Gastos.csv": 7,
    },
  };
}

test("o exemplo da versão 1 é válido e volta igual", () => {
  const example = exampleConfig();
  const parsed = parseConfig(example);
  assert.deepEqual(parsed.problems, []);
  assert.deepEqual(serialize(parsed.config), example);
  const books = parsed.config.csvs["Pasta/Livros.csv"]!;
  assert.deepEqual(viewNames(books), ["Lendo"]);
  assert.deepEqual(displayColumns(books.views[""]!, ["autor", "ano", "tags", "status", "nota"]), ["ano", "autor", "status", "nota"], "a coluna que a visualização não cita vem depois");
});

test("o exemplo inválido abre sem as entradas estragadas, e elas voltam ao arquivo", () => {
  const parsed = parseConfig(invalidExample());
  assert.equal(parsed.newer, false);
  assert.deepEqual(parsed.problems.sort(), ["Gastos.csv", "Pasta/Livros.csv (formulas)", "Pasta/Livros.csv#Quebrada"]);
  const books = parsed.config.csvs["Pasta/Livros.csv"]!;
  assert.deepEqual(viewNames(books), ["Lendo"]);
  const again = parseConfig(serialize(parsed.config));
  assert.equal(again.config.quarantine.length, 3, "a quarentena é regravada");
});

test("schema mais novo não é lido nem gravado; lixo vira quarentena", () => {
  assert.equal(parseConfig({ schema: SCHEMA + 1, csvs: {} }).newer, true);
  assert.equal(parseConfig({ schema: SCHEMA, formulaSyntax: 2, csvs: {} }).newer, true, "fórmulas de um analisador mais novo (D-062)");
  assert.equal(parseConfig({ schema: SCHEMA, formulaSyntax: 1, csvs: {} }).newer, false);
  assert.deepEqual(parseConfig(null).problems, []);
  assert.equal(parseConfig("lixo").config.quarantine.length, 1);
});

test("ordem, largura, escondidas e intenções", () => {
  const view = emptyView();
  const file = ["a", "b", "c"];
  moveColumn(view, displayColumns(view, file, ["x"]), 3, 0);
  assert.deepEqual(displayColumns(view, file, ["x"]), ["x", "a", "b", "c"]);
  setWidth(view, "b", 10);
  assert.equal(widthOf(view, "b"), 40, "largura mínima");
  hideColumn(view, "a");
  assert.deepEqual(displayColumns(view, file, ["x"]), ["x", "b", "c"]);
  showAll(view);
  assert.deepEqual(displayColumns(view, ["c", "a"], []), ["a", "c"], "coluna sumida sai da tela");
});

test("visualizações com nome e CSV renomeado", () => {
  const config = parseConfig(null).config;
  viewConfig(config, "a.csv", "").hidden.push("z");
  const csv = csvConfig(config, "a.csv");
  assert.ok(saveViewAs(csv, "", "Uma"));
  assert.deepEqual(csv.views.Uma!.hidden, ["z"]);
  assert.ok(!saveViewAs(csv, "", "Uma"));
  assert.ok(renameView(csv, "Uma", "Duas"));

  assert.ok(deleteView(csv, "Duas"));
  assert.ok(renameCsv(config, "a.csv", "b.csv"));
  assert.ok(config.csvs["b.csv"] && !config.csvs["a.csv"]);
});

// VIS-06: os exemplos do repositório são os gerados pelo código; para
// regravá-los depois de mudar o esquema: npm run examples.
test("os exemplos do data.json no repositório são os gerados pelo código", () => {
  const files: [string, Record<string, unknown>][] = [["data-v1.json", exampleConfig()], ["data-v1-invalido.json", invalidExample()]];
  for (const [name, value] of files) {
    const path = join(process.cwd(), "docs/exemplos", name);
    const text = JSON.stringify(value, null, 2) + "\n";
    if (process.env.UPDATE_EXAMPLES === "1") writeFileSync(path, text);
    assert.equal(readFileSync(path, "utf8"), text, `${name} desatualizado: rode npm run examples`);
  }
});

test("o filtro é o do Bases; o formato antigo, ou a expressão não entendida, vai para a quarentena, sem conversão (D-093)", () => {
  const view = (filter: unknown) => ({ schema: SCHEMA, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter } } } }, quarantine: [] });
  const ok = parseConfig(view({ or: ['Status == "feito"', { not: ["valor > 10"] }] }));
  assert.deepEqual(ok.problems, []);
  assert.deepEqual(ok.config.csvs["D.csv"]!.views[""]!.filter, { or: ['Status == "feito"', { not: ["valor > 10"] }] });
  for (const old of [{ field: "status", op: "eq", value: "feito" }, { all: [{ field: "ano", op: "gte", value: "1960" }] }, "status ==", { and: "x", or: "y" }]) {
    const bad = parseConfig(view(old));
    assert.deepEqual(bad.problems, ["D.csv"], JSON.stringify(old));
    assert.equal(bad.config.quarantine.length, 1);
  }
});

test("trocar uma coluna em toda a configuração do CSV: visualizações, filtro, rodapé, fórmulas (D-040)", () => {
  const csv = {
    formulas: [{ name: "dobro", formula: "[@autor]&[@ano]*2" }],
    views: {
      "": { columns: [{ name: "autor", width: 200 }, { name: "ano" }], hidden: ["autor"], sort: [{ column: "autor", desc: true }], filter: { and: ['autor == "autor"', { not: ["!ano"] }] } as FilterValue | null, footer: { autor: "COUNTA([autor])" } },
      Outra: { columns: [], hidden: [], sort: [], filter: null },
    },
  };
  assert.equal(renameColumnInCsv(csv, "autor", "escritor"), true);
  const v = csv.views[""];
  assert.deepEqual(v.columns, [{ name: "escritor", width: 200 }, { name: "ano" }]);
  assert.deepEqual(v.hidden, ["escritor"]);
  assert.deepEqual(v.sort, [{ column: "escritor", desc: true }]);
  assert.deepEqual(v.filter, { and: ['escritor == "autor"', { not: ["!ano"] }] }, "o texto entre aspas fica (D-093)");
  assert.deepEqual(v.footer, { escritor: "COUNTA([escritor])" });
  assert.equal(csv.formulas[0]!.formula, "[@escritor]&[@ano]*2");
  assert.equal(renameColumnInCsv(csv, "autor", "outro"), false, "nada cita mais a antiga");
});

test("o agrupamento e o limite com os nomes do Bases; o renomear acompanha (D-052)", () => {
  const raw = { schema: SCHEMA, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter: null, groupBy: { property: "genero", direction: "DESC" }, limit: 10 } } } }, quarantine: [] };
  const parsed = parseConfig(raw);
  assert.deepEqual(parsed.problems, []);
  const view = viewConfig(parsed.config, "D.csv", "");
  assert.deepEqual([view.groupBy, view.limit], [{ property: "genero", direction: "DESC" }, 10]);
  const csv = parsed.config.csvs["D.csv"]!;
  assert.ok(renameColumnInCsv(csv, "genero", "estilo"));
  assert.equal(csv.views[""]!.groupBy!.property, "estilo");
  const bad = parseConfig({ ...raw, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter: null, limit: 0 } } } } });
  assert.equal(bad.config.csvs["D.csv"]?.views[""], undefined, "o limite inválido põe a visualização de quarentena");
  assert.equal(bad.problems.length, 1);
});


test("a altura das linhas do Bases: baixa sem a chave, 2×, 4×, 8× (D-053)", () => {
  const view = emptyView();
  assert.equal(rowHeightFactor(view.rowHeight), 1);
  setRowHeight(view, "tall");
  assert.deepEqual([view.rowHeight, rowHeightFactor(view.rowHeight)], ["tall", 4]);
  setRowHeight(view, "short");
  assert.equal("rowHeight" in view, false);
  const bad = parseConfig({ schema: SCHEMA, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter: null, rowHeight: "huge" } } } }, quarantine: [] });
  assert.equal(bad.problems.length, 1);
});

test("o tipo e as opções dos cartões com os nomes do Bases; o padrão não é gravado (D-054)", () => {
  const view = emptyView();
  setViewType(view, "cards");
  setCardOptions(view, { cardSize: 200, image: "capa", contain: true, imageAspectRatio: 1 });
  assert.deepEqual([view.type, view.cardSize, view.image, view.imageFit, view.imageAspectRatio], ["cards", undefined, "capa", "contain", undefined]);
  setViewType(view, "table");
  assert.equal("type" in view, false);
  const ok = parseConfig({ schema: SCHEMA, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter: null, type: "cards", cardSize: 300, image: "capa", imageAspectRatio: 0.5 } } } }, quarantine: [] });
  assert.deepEqual(ok.problems, []);
  const csv = ok.config.csvs["D.csv"]!;
  renameColumnInCsv(csv, "capa", "foto");
  assert.equal(csv.views[""]!.image, "foto");
  const bad = parseConfig({ schema: SCHEMA, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter: null, cardSize: 900 } } } }, quarantine: [] });
  assert.equal(bad.problems.length, 1);
});

test("as opções da lista com os nomes e os padrões do Bases (D-055)", () => {
  const view = emptyView();
  setListOptions(view, { markers: "bullet", indentProperties: false, separator: ", " });
  assert.deepEqual([view.markers, view.indentProperties, view.separator], [undefined, undefined, undefined]);
  setListOptions(view, { markers: "number", indentProperties: true, separator: " · " });
  assert.deepEqual([view.markers, view.indentProperties, view.separator], ["number", true, " · "]);
  const bad = parseConfig({ schema: SCHEMA, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter: null, markers: "star" } } } }, quarantine: [] });
  assert.equal(bad.problems.length, 1);
});

test("as opções do kanban: coluna de 280 e proporção 0,5 são o padrão do Bases (D-056)", () => {
  const view = emptyView();
  setKanbanOptions(view, { columnWidth: 280, image: null, contain: false, imageAspectRatio: 0.5 });
  assert.deepEqual([view.columnWidth, view.image, view.imageAspectRatio], [undefined, undefined, undefined]);
  setKanbanOptions(view, { columnWidth: 320, image: "capa", contain: false, imageAspectRatio: 1 });
  assert.deepEqual([view.columnWidth, view.image, view.imageAspectRatio], [320, "capa", 1]);
  const bad = parseConfig({ schema: SCHEMA, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter: null, type: "kanban", columnWidth: 100 } } } }, quarantine: [] });
  assert.equal(bad.problems.length, 1);
});

test("a ordem manual dos grupos, como o Bases: desagrupar apaga, trocar a coluna esvazia (D-057)", () => {
  const view = emptyView();
  setGroupOrder(view, ["a"]);
  assert.equal(view.groupOrder, undefined, "sem agrupamento não há ordem manual");
  setGroupBy(view, { property: "estado", direction: "ASC" });
  setGroupOrder(view, ["ouvido", null]);
  assert.deepEqual(view.groupOrder, ["ouvido", null]);
  setGroupBy(view, { property: "estado", direction: "DESC" });
  assert.deepEqual(view.groupOrder, ["ouvido", null], "a mesma coluna guarda a ordem");
  setGroupBy(view, { property: "genero", direction: "ASC" });
  assert.deepEqual(view.groupOrder, [], "outra coluna esvazia a ordem");
  setGroupBy(view, null);
  assert.equal(view.groupOrder, undefined);
  const bad = parseConfig({ schema: SCHEMA, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter: null, groupBy: { property: "x", direction: "ASC" }, groupOrder: [1] } } } }, quarantine: [] });
  assert.equal(bad.problems.length, 1);
});

test("o seguir: ligado é follow: true, desligado sai a chave; outro valor é recusado (D-061)", () => {
  const view = emptyView();
  setFollow(view, true);
  assert.equal(view.follow, true);
  setFollow(view, false);
  assert.equal("follow" in view, false);
  const bad = parseConfig({ schema: SCHEMA, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter: null, follow: "sim" } } } }, quarantine: [] });
  assert.equal(bad.problems.length, 1);
  const good = parseConfig({ schema: SCHEMA, csvs: { "D.csv": { views: { "": { columns: [], hidden: [], sort: [], filter: null, follow: true } } } }, quarantine: [] });
  assert.equal(good.config.csvs["D.csv"]!.views[""]!.follow, true);
});

test("a ordem das visualizações: a gravada, a padrão é a primeira, renomear mantém a posição (D-068)", () => {
  const config = parseConfig(null).config;
  const csv = csvConfig(config, "a.csv");
  csv.views["Zeta"] = emptyView();
  csv.views["2024"] = emptyView();
  assert.deepEqual(viewOrder(csv), ["", "2024", "Zeta"], "sem ordem gravada: a sem nome, depois as outras em ordem alfabética");
  assert.ok(addView(csv, "Alfa", "kanban"));
  assert.equal(csv.views.Alfa!.type, "kanban");
  assert.deepEqual(viewOrder(csv), ["", "2024", "Zeta", "Alfa"], "a nova vai para o fim");
  assert.ok(!addView(csv, "Alfa", "table"), "nome repetido");
  assert.ok(!addView(csv, " ", "table"), "nome vazio");
  assert.ok(moveView(csv, "Alfa", 0));
  assert.equal(defaultView(csv), "Alfa");
  assert.ok(renameView(csv, "Alfa", "Beta"));
  assert.deepEqual(viewOrder(csv), ["Beta", "", "2024", "Zeta"]);
  assert.ok(saveViewAs(csv, "Beta", "Gama"));
  assert.deepEqual(viewNames(csv), ["Beta", "2024", "Zeta", "Gama"]);
  assert.ok(deleteView(csv, "Beta"));
  assert.equal(defaultView(csv), "", "apagada a padrão, a seguinte vira a padrão");
  assert.equal(freeViewName(csv, "Zeta"), "Zeta 2");
  assert.equal(freeViewName(csv, "Nova"), "Nova");
  const again = parseConfig(serialize(config)).config.csvs["a.csv"]!;
  assert.deepEqual(viewOrder(again), viewOrder(csv), "a ordem volta do arquivo");
  const broken = parseConfig({ schema: SCHEMA, csvs: { "b.csv": { outra: ["x"], views: {}, order: "x" } } });
  assert.deepEqual(broken.problems, ["b.csv (order)"], "a chave desconhecida é ignorada");
});

test("as colunas do menu Propriedades: ordem com as escondidas, mostrar, esconder todas (D-067)", () => {
  const view = emptyView();
  const file = ["a", "b", "c"];
  setShown(view, "b", false);
  assert.deepEqual(columnOrder(view, file, ["i", "f"]), ["a", "b", "c", "i", "f"]);
  assert.deepEqual(displayColumns(view, file, ["i", "f"]), ["a", "c", "i", "f"]);
  setColumnOrder(view, ["f", "b", "a", "c", "i"]);
  assert.deepEqual(columnOrder(view, file, ["i", "f"]), ["f", "b", "a", "c", "i"], "a escondida guarda o lugar");
  setShown(view, "b", true);
  assert.deepEqual(view.hidden, []);
  hideAll(view, columnOrder(view, file, ["i", "f"]));
  assert.deepEqual(displayColumns(view, file, ["i", "f"]), []);
});

test("a sem nome se renomeia e se apaga; a última não se apaga (D-068)", () => {
  const csv = csvConfig(parseConfig(null).config, "a.csv");
  assert.deepEqual(viewOrder(csv), [""]);
  assert.ok(!deleteView(csv, ""), "a última que sobra não se apaga");
  assert.ok(renameView(csv, "", "Tabela"));
  assert.deepEqual(viewOrder(csv), ["Tabela"]);
  assert.ok(addView(csv, "Outra", "list"));
  assert.ok(renameView(csv, "Tabela", "Livros"));
  assert.deepEqual(viewOrder(csv), ["Livros", "Outra"], "renomear mantém o lugar");
  assert.ok(deleteView(csv, "Livros"));
  assert.deepEqual(viewOrder(csv), ["Outra"], "a sem nome não volta");
  assert.ok(!renameView(csv, "Outra", "Outra"), "nome repetido");
});
