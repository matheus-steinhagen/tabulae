// O texto do bloco ```tabulae (especificação 7; EMB-01; D-031).
import { test } from "node:test";
import assert from "node:assert/strict";
import { blockFilter, linkAt, parseBlock, splitLink, viewOfSubpath, DEFAULT_LIMIT } from "../src/view/embed.js";

test("lê as linhas e troca this.<propriedade>", () => {
  const r = parseBlock(`source: [[Pasta/Livros]]\nview: Emprestados\n# comentário\nfilter: autor == this.autor\nfilter: ano >= 1960\nfilter: !nota exists\nfilter: titulo contains "a b"\ncolumns: autor, ano\nlimit: 5`);
  assert.ok(r.kind === "ok");
  assert.equal(r.block.source, "Pasta/Livros.csv");
  assert.equal(r.block.view, "Emprestados");
  assert.deepEqual(r.block.columns, ["autor", "ano"]);
  assert.equal(r.block.limit, 5);
  const f = blockFilter(r.block, (p) => (p === "autor" ? ["Ana", "Bia"] : undefined));
  assert.deepEqual(f, {
    kind: "ok",
    filter: { all: [
      { field: "autor", op: "eq", value: "Ana" },
      { field: "ano", op: "gte", value: "1960" },
      { field: "nota", op: "exists", value: false },
      { field: "titulo", op: "contains", value: "a b" },
    ] },
  });
});

test("erros: sem source, linha estranha, filtro que o incisa recusa", () => {
  assert.deepEqual(parseBlock("view: x"), { kind: "error", key: "embed.no_source", values: {} });
  assert.equal(parseBlock("source: A\nqualquer coisa").kind, "error");
  const r = parseBlock("source: A.csv\nfilter: autor > this.autor");
  assert.ok(r.kind === "ok");
  assert.equal(r.block.limit, DEFAULT_LIMIT);
  assert.equal(blockFilter(r.block, () => "Ana").kind, "error");
  assert.deepEqual(blockFilter(r.block, () => "3"), { kind: "ok", filter: { field: "autor", op: "gt", value: "3" } });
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

