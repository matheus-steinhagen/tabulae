// O motor das fórmulas (especificação 6; D-028, D-029).
import { test } from "node:test";
import assert from "node:assert/strict";
import { tableOf } from "./tables.js";
import { display, footerValue, fullText, sheetFor, withFormulas } from "../src/formula/engine.js";
import { cellInput } from "../src/formula/fods.js";
import { cellSource } from "../src/data/table.js";
import { unsupported } from "../src/formula/functions.js";

const texts = { yes: "VERDADEIRO", no: "FALSO" };
const table = tableOf(["preço", "qtd", "quando", "obs"], [
  { preço: "2.5", qtd: "4", quando: "2026-02-28", obs: "TRUE" },
  { preço: "10", qtd: "", quando: "", obs: "=1+1" },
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

test("a fórmula sem referência vale em toda linha, e a DATA sozinha é data (D-096)", () => {
  const f = [
    { name: "raiz", formula: "SQRT(9)" },
    { name: "dia", formula: "DATE(2026;3;1)" },
    { name: "taxa", formula: "2" },
    { name: "com taxa", formula: "[@preço]*[@taxa]" },
    { name: "soma das taxas", formula: "SUM([taxa])" },
    { name: "capa", formula: 'IMAGE("capa.png")' },
  ];
  const s = sheetFor(table, f);
  for (const r of [0, 1]) {
    assert.equal(display(s.value(r, 0), texts), "3");
    assert.equal(display(s.value(r, 1), texts), "2026-03-01");
    assert.equal(display(s.value(r, 3), texts), r === 0 ? "5" : "20", "a coluna constante citada vale em toda linha");
    assert.equal(display(s.value(r, 4), texts), "4");
    assert.deepEqual(s.value(r, 5), { kind: "image", source: "capa.png" });
  }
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
  const t = tableOf(["capa", "n"], [
    { capa: "capas/a.jpg", n: "1" },
    { capa: "", n: "2" },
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
  const compras = tableOf(["categoria", "valor"], [
    { categoria: "mercado", valor: "10" },
    { categoria: "luz", valor: "30" },
    { categoria: "mercado", valor: "5" },
  ]);
  const cats = tableOf(["nome"], [{ nome: "mercado" }]);
  const externals = new Map([["Compras", compras], ["'Sumiu'", null]]);
  const s = sheetFor(cats, [
    { name: "gasto", formula: "SUMIF(Compras[categoria];[@nome];Compras[valor])" },
    { name: "x", formula: "SUM(Compras[nada])" },
    { name: "y", formula: "Compras[@valor]" },
  ], externals);
  assert.equal(display(s.value(0, 0), texts), "15");
  assert.equal(display(s.value(0, 1), texts), "#REF!");
  assert.equal(display(s.value(0, 2), texts), "#REF!", "a célula avulsa de outro CSV não existe: a busca é pelo PROCX (DEC-91)");
  assert.equal(display(footerValue(cats, [0], "SUM(Compras[valor])+COUNTA([nome])", [], () => "", externals), texts), "46");
  assert.equal(display(footerValue(cats, [], "SUBTOTAL(9;Compras[valor])", [], () => "", externals), texts), "45", "o outro CSV não tem linha escondida");
  assert.equal(display(footerValue(cats, [0], "SUM('Sumiu'[valor])", [], () => "", externals), texts), "#REF!");
});

test("a coluna de fórmula de outro CSV, também a que cita um terceiro; a mesma tabela volta enquanto nada muda (P-04, D-095)", () => {
  const taxas = tableOf(["moeda", "base"], [{ moeda: "USD", base: "5" }, { moeda: "EUR", base: "6" }]);
  const ajuste = tableOf(["fator"], [{ fator: "2" }]);
  // Câmbio.taxa = base × o fator do Ajuste (o terceiro CSV); Gastos cita Câmbio[taxa].
  const cambio = withFormulas(taxas, [{ name: "taxa", formula: "[@base]*SUM(Ajuste[fator])" }], new Map([["Ajuste", ajuste]]));
  assert.deepEqual([...cambio.columns], ["moeda", "base", "taxa"]);
  const gastos = tableOf(["valor"], [{ valor: "3" }]);
  const s = sheetFor(gastos, [{ name: "reais", formula: '[@valor]*XLOOKUP("USD";Câmbio[moeda];Câmbio[taxa])' }], new Map([["Câmbio", cambio]]));
  assert.equal(display(s.value(0, 0), texts), "30");
  assert.equal(display(footerValue(gastos, [0], "SUM(Câmbio[taxa])", [], () => "", new Map([["Câmbio", cambio]])), texts), "22");
  assert.equal(withFormulas(taxas, [{ name: "taxa", formula: "[@base]*SUM(Ajuste[fator])" }], new Map([["Ajuste", ajuste]])), cambio, "nada mudou, a mesma tabela");
  const outra = tableOf(["fator"], [{ fator: "3" }]);
  assert.equal(cellSource(withFormulas(taxas, [{ name: "taxa", formula: "[@base]*SUM(Ajuste[fator])" }], new Map([["Ajuste", outra]])), 0, 2), "15", "o terceiro CSV mudou, a conta de novo");
});

test("o rodapé com dono fica guardado; o SUBTOTAL depende das linhas mostradas, o SOMA não (D-075)", () => {
  const table = tableOf(["preço"], [
    { preço: "2.5" },
    { preço: "10" },
  ]);
  const owner = {};
  const sum = footerValue(table, [0, 1], "SUM([preço])", [], () => "", new Map(), owner);
  assert.equal(footerValue(table, [1], "SUM([preço])", [], () => "", new Map(), owner), sum, "o SOMA não se refaz com outras linhas mostradas");
  const sub = footerValue(table, [1], "SUBTOTAL(9;[preço])", [], () => "", new Map(), owner);
  assert.equal(footerValue(table, [1], "SUBTOTAL(9;[preço])", [], () => "", new Map(), owner), sub, "as mesmas linhas, o mesmo resultado guardado");
  assert.equal(display(footerValue(table, [0], "SUBTOTAL(9;[preço])", [], () => "", new Map(), owner), texts), "2.5", "outras linhas mostradas, a conta de novo");
});

