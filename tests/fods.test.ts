// A exportação com as fórmulas em .fods (FOR-05, DEC-68, D-065).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cellInput, exportFods } from "../src/formula/fods.js";

test("o cabeçalho, os valores na ordem do arquivo, as fórmulas em A1 e o rodapé", () => {
  const doc = exportFods({
    name: "Gastos",
    titles: { label: "Nome", values: ["mercado", "luz"] },
    header: ["valor", "quando"],
    rows: [["10.5", "2026-03-01"], ["20", ""]],
    formulas: [{ name: "dobro", formula: "[@valor]*2" }, { name: "x", formula: "[@nada]" }, { name: "capa", formula: "IMAGE([@quando])" }],
    footers: { valor: "SUBTOTAL(9;[valor])", dobro: "SUM([dobro])" },
    hidden: new Set([1]),
  });
  assert.match(doc, /<text:p>Nome<\/text:p>.*<text:p>valor<\/text:p>.*<text:p>dobro<\/text:p>/);
  assert.match(doc, /office:value="10.5"/);
  assert.match(doc, /office:date-value="2026-03-01"/);
  assert.match(doc, /of:=\[\.B2\]\*2/, "a linha 1 do arquivo é a 2 da planilha, e a coluna A é o nome");
  assert.match(doc, /<table:table-row table:visibility="filter">/, "a linha fora da visualização vai escondida pelo filtro");
  assert.match(doc, /<text:p>#REF!<\/text:p>/);
  assert.match(doc, /of:=\[\.C2\]/, "IMAGE(x) vai como x");
  assert.match(doc, /of:=SUBTOTAL\(9;\[\.B2:\.B3\]\)/);
  assert.match(doc, /of:=SUM\(\[\.D2:\.D3\]\)/);
});

test("o valor do CSV entra como número, data ou texto, nunca interpretado", () => {
  assert.equal(cellInput("3"), 3);
  assert.equal(cellInput("2026-01-02"), "2026-01-02");
  assert.equal(cellInput("=1+1"), "'=1+1");
  assert.equal(cellInput(""), null);
});

test("o outro CSV citado vai numa folha a mais, e a fórmula aponta para ela (DEC-67, D-066)", () => {
  const doc = exportFods({
    name: "Cats",
    header: ["nome"],
    rows: [["mercado"]],
    formulas: [{ name: "gasto", formula: "SUMIF(Compras[categoria];[@nome];Compras[valor])" }],
    footers: {},
    hidden: new Set(),
    externals: [{ name: "Compras", header: ["categoria", "valor"], rows: [["mercado", "10"], ["luz", "3"]] }],
  });
  assert.match(doc, /<table:table table:name="Compras">/);
  assert.match(doc, /of:=SUMIF\(\['Compras'\.A2:\.A3\];\[\.A2\];\['Compras'\.B2:\.B3\]\)/);
});
