// O motor das fórmulas (especificação 6; D-028, D-029).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTable } from "../src/grid/table.js";
import { cellInput, display, footerValue, fullText, sheetFor } from "../src/formula/engine.js";
import { unsupported } from "../src/formula/functions.js";

const texts = { yes: "VERDADEIRO", no: "FALSO" };
const table = buildTable("/x.csv", ["preço", "qtd", "quando", "obs"], [
  { ref: "/x.csv/a", hash: "h1", fields: { preço: "2.5", qtd: "4", quando: "2026-02-28", obs: "TRUE" } },
  { ref: "/x.csv/b", hash: "h2", fields: { preço: "10", qtd: "", quando: "", obs: "=1+1" } },
]);

test("colunas por linha, datas, ciclo, coluna ausente e função fora do subconjunto", () => {
  const f = [
    { name: "total", formula: "[@preço]*[@qtd]" },
    { name: "amanhã", formula: "[@quando]+1" },
    { name: "c1", formula: "[@c2]" },
    { name: "c2", formula: "[@c1]" },
    { name: "x", formula: "[@nada]" },
    { name: "y", formula: "FOO(1)" },
    { name: "texto", formula: "LEN([@obs])" },
  ];
  const s = sheetFor(table, f);
  assert.equal(sheetFor(table, f), s, "uma planilha por leitura");
  const at = (r: number, i: number) => display(s.value(r, i), texts);
  assert.equal(at(0, 0), "10");
  assert.equal(at(1, 0), "0");
  assert.equal(at(0, 1), "2026-03-01");
  assert.equal(at(0, 2), "Err:522");
  assert.equal(at(0, 4), "#REF!");
  assert.equal(at(0, 5), "#NAME?");
  assert.equal(at(0, 6), "4");
  assert.equal(at(1, 6), "4");
  assert.deepEqual(unsupported("FOO(SUM(1))"), ["FOO"]);
});

test("rodapé: SOMA sobre todas as linhas, SUBTOTAL só sobre as mostradas; com a coluna de fórmula (R-05, D-045)", () => {
  assert.equal(display(footerValue(table, [0, 1], "SUM([preço])", [], () => ""), texts), "12.5");
  assert.equal(display(footerValue(table, [1], "SUM([preço])", [], () => ""), texts), "12.5", "a linha escondida conta no SOMA");
  assert.equal(display(footerValue(table, [1], "SUBTOTAL(9;[preço])", [], () => ""), texts), "10");
  assert.equal(display(footerValue(table, [1], "SUM([preço])-SUBTOTAL(9;[preço])", [], () => ""), texts), "2.5");
  assert.equal(display(footerValue(table, [0, 1], "SUM([total])", ["total"], (r) => (r === 0 ? "10" : "0")), texts), "10");
  assert.equal(display(footerValue(table, [], "SUBTOTAL(9;[preço])", [], () => ""), texts), "0");
  assert.equal(display(footerValue(table, [0], "[@preço]", [], () => ""), texts), "#REF!");
});

test("o valor do CSV nunca é interpretado além de número e data", () => {
  assert.equal(cellInput("TRUE"), "'TRUE");
  assert.equal(cellInput("1,5"), "'1,5");
  assert.equal(cellInput("-3.25"), -3.25);
  assert.equal(cellInput(""), null);
});

test("o valor completo, sem o arredondamento da tela (D-043)", () => {
  assert.equal(fullText({ kind: "number", value: 0.1 + 0.2, date: false }), "0.30000000000000004");
  assert.equal(display({ kind: "number", value: 0.1 + 0.2, date: false }, { yes: "V", no: "F" }), "0.3");
  assert.equal(fullText({ kind: "text", value: "a" }), null);
});


test("IMAGE(…) inteira dá a imagem; por dentro de outra conta e no rodapé, #NAME? (D-051)", () => {
  const t = buildTable("/v/D.csv", ["capa", "n"], [
    { ref: "/v/D.csv:2", hash: "a", fields: { capa: "capas/a.jpg", n: "1" } },
    { ref: "/v/D.csv:3", hash: "b", fields: { capa: "", n: "2" } },
  ]);
  const s = sheetFor(t, [
    { name: "img", formula: "IMAGE([@capa])" },
    { name: "url", formula: 'IMAGE("https://x.org/" & [@n] & ".png")' },
    { name: "mix", formula: "IF([@n]>1;IMAGE([@capa]);0)" },
  ]);
  assert.deepEqual(s.value(0, 0), { kind: "image", source: "capas/a.jpg" });
  assert.deepEqual(s.value(1, 0), { kind: "empty" });
  assert.deepEqual(s.value(1, 1), { kind: "image", source: "https://x.org/2.png" });
  assert.deepEqual(s.value(0, 2), { kind: "error", code: "#NAME?" });
  assert.deepEqual(unsupported("IMAGE([@capa])"), []);
  assert.deepEqual(unsupported("SUM(IMAGE([@capa]))"), ["IMAGE"]);
  assert.deepEqual(footerValue(t, [0, 1], "IMAGE([capa])", [], () => ""), { kind: "error", code: "#NAME?" });
});

test("a coluna inteira de outro CSV, por linha e no rodapé; o que não existe é #REF! (DEC-67, D-066)", () => {
  const compras = buildTable("/v/Compras.csv", ["categoria", "valor"], [
    { ref: "/v/Compras.csv:2", hash: "a", fields: { categoria: "mercado", valor: "10" } },
    { ref: "/v/Compras.csv:3", hash: "b", fields: { categoria: "luz", valor: "30" } },
    { ref: "/v/Compras.csv:4", hash: "c", fields: { categoria: "mercado", valor: "5" } },
  ]);
  const cats = buildTable("/v/Cats.csv", ["nome"], [{ ref: "/v/Cats.csv:2", hash: "x", fields: { nome: "mercado" } }]);
  const externals = new Map([["Compras", compras], ["'Sumiu'", null]]);
  const s = sheetFor(cats, [
    { name: "gasto", formula: "SUMIF(Compras[categoria];[@nome];Compras[valor])" },
    { name: "x", formula: "SUM(Compras[nada])" },
    { name: "y", formula: "Compras[@valor]" },
  ], externals);
  assert.equal(display(s.value(0, 0), texts), "15");
  assert.equal(display(s.value(0, 1), texts), "#REF!");
  assert.equal(display(s.value(0, 2), texts), "#REF!", "a célula de outro CSV é para depois (P-04)");
  assert.equal(display(footerValue(cats, [0], "SUM(Compras[valor])+COUNTA([nome])", [], () => "", externals), texts), "46");
  assert.equal(display(footerValue(cats, [], "SUBTOTAL(9;Compras[valor])", [], () => "", externals), texts), "45", "o outro CSV não tem linha escondida");
  assert.equal(display(footerValue(cats, [0], "SUM('Sumiu'[valor])", [], () => "", externals), texts), "#REF!");
});

test("o rodapé com dono fica guardado; o SUBTOTAL depende das linhas mostradas, o SOMA não (D-075)", () => {
  const table = buildTable("/v/T.csv", ["preço"], [
    { ref: "/v/T.csv:2", hash: "h1", fields: { preço: "2.5" } },
    { ref: "/v/T.csv:3", hash: "h2", fields: { preço: "10" } },
  ]);
  const owner = {};
  const sum = footerValue(table, [0, 1], "SUM([preço])", [], () => "", new Map(), owner);
  assert.equal(footerValue(table, [1], "SUM([preço])", [], () => "", new Map(), owner), sum, "o SOMA não se refaz com outras linhas mostradas");
  const sub = footerValue(table, [1], "SUBTOTAL(9;[preço])", [], () => "", new Map(), owner);
  assert.equal(footerValue(table, [1], "SUBTOTAL(9;[preço])", [], () => "", new Map(), owner), sub, "as mesmas linhas, o mesmo resultado guardado");
  assert.equal(display(footerValue(table, [0], "SUBTOTAL(9;[preço])", [], () => "", new Map(), owner), texts), "2.5", "outras linhas mostradas, a conta de novo");
});

