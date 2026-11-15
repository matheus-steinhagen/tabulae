// A exportação com as fórmulas em .xlsx (FOR-05, DEC-32, D-073): as mesmas
// folhas do .fods, na forma do Excel; lida de volta pela própria SheetJS.
import { test } from "node:test";
import assert from "node:assert/strict";
import { read } from "xlsx";
import { excelFormula, exportXlsx, sheetNames } from "../src/formula/xlsx.js";

test("a fórmula em A1 passa à forma do arquivo do Excel", () => {
  assert.equal(excelFormula("SUMIF(B2:B3;\"a;b\";C2:C3)"), "SUMIF(B2:B3,\"a;b\",C2:C3)", "o ; do texto fica");
  assert.equal(excelFormula("SUBTOTAL(9;B2:B9)+SUBTOTAL(109;B2:B9)"), "SUBTOTAL(109,B2:B9)+SUBTOTAL(109,B2:B9)", "1 a 11 passa a 101 a 111 (D-045)");
  assert.equal(excelFormula("xlookup(A2;'Cat;s'!A2:A3;'Cat;s'!B2:B3)"), "_xlfn.XLOOKUP(A2,'Cat;s'!A2:A3,'Cat;s'!B2:B3)");
});

test("os nomes das folhas como o Excel aceita", () => {
  assert.deepEqual(sheetNames(["Pasta/Compras", "Pasta:Compras", "x".repeat(40)]), ["Pasta_Compras", "Pasta_Compras (2)", "x".repeat(31)]);
});

test("o cabeçalho, os valores, as fórmulas, a linha escondida, o rodapé e o outro CSV", async () => {
  const bytes = await exportXlsx({
    name: "Gastos",
    titles: { label: "Nome", values: ["mercado", "luz"] },
    header: ["valor", "quando"],
    rows: [["10.5", "2026-03-01"], ["=1+1", ""]],
    formulas: [{ name: "dobro", formula: "[@valor]*2" }, { name: "x", formula: "[@nada]" }, { name: "peso", formula: "SUMIF('Pasta/Cats'[nome];[@valor];'Pasta/Cats'[peso])" }],
    footers: { valor: "SUBTOTAL(9;[valor])" },
    hidden: new Set([1]),
    externals: [{ name: "Pasta/Cats", header: ["nome", "peso"], rows: [["a", "3"]] }],
  });
  const book = read(bytes, { cellFormula: true, cellDates: false, cellStyles: true });
  assert.deepEqual(book.SheetNames, ["Gastos", "Pasta_Cats"]);
  const ws = book.Sheets.Gastos!;
  assert.equal(ws.A1?.v, "Nome");
  assert.equal(ws.B2?.v, 10.5);
  assert.equal(ws.C2?.v, 46082, "2026-03-01 como o número de série do Excel");
  assert.equal(ws.B3?.t, "s", "o texto que parece fórmula fica texto");
  assert.equal(ws.D2?.f, "B2*2", "a linha 1 do arquivo é a 2 da planilha, e a coluna A é o nome");
  assert.equal(ws.E2?.v, "#REF!");
  assert.equal(ws.F2?.f, "SUMIF('Pasta_Cats'!A2:A2,B2,'Pasta_Cats'!B2:B2)");
  assert.equal(ws.B4?.f, "SUBTOTAL(109,B2:B3)");
  assert.equal(ws["!rows"]?.[2]?.hidden, true, "a linha fora da visualização vai escondida");
});
