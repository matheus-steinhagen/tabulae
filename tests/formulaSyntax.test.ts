// A tradução das fórmulas (especificação 6; FOR-03, FOR-05; D-028).
import { test } from "node:test";
import assert from "node:assert/strict";
import { columnLetters, functionNames, imageInner, ODF, references, renameExternal, renameInside, renameReference, toA1, toCanonical, toLocalized } from "../src/formula/syntax.js";

const local = new Map([["SOMA", "SUM"], ["SE", "IF"], ["CONT.SE", "COUNTIF"]]);
const canon = new Map([...local].map(([a, b]) => [b, a]));

test("locale e canônica, sem tocar no texto entre aspas nem nas referências", () => {
  const pt = 'SE([@nota]>7,5;"SOMA(1,5)";soma([valor]))';
  const en = toCanonical(pt, local);
  assert.equal(en, 'IF([@nota]>7.5;"SOMA(1,5)";SUM([valor]))');
  assert.equal(toLocalized(en, canon), 'SE([@nota]>7,5;"SOMA(1,5)";SOMA([valor]))');
  assert.deepEqual(functionNames(en), ["IF", "SUM"]);
});

test("as formas da referência estruturada", () => {
  assert.deepEqual(references("[@a]+[@[preço unitário]]*SUM([b])+[[c d]]"), [
    { column: "a", row: true },
    { column: "preço unitário", row: true },
    { column: "b", row: false },
    { column: "c d", row: false },
  ]);
});

test("para A1 e para o ODF; coluna ausente é null", () => {
  const col = (n: string) => ["a", "b"].indexOf(n);
  assert.equal(toA1("[@a]*2+SUM([b])", col, 4, 10), "A5*2+SUM(B1:B10)");
  assert.equal(toA1("[@a]+SUM([b])", col, 0, 3, ODF), "[.A1]+SUM([.B1:.B3])");
  assert.equal(toA1("[@x]", col, 0, 3), null);
  assert.equal(columnLetters(27), "AB");
});

test("trocar a coluna de uma referência, na mesma forma; o texto entre aspas e as outras ficam (D-040)", () => {
  assert.equal(renameReference('IF([@autor]="[@autor]";[autor];[@[ano x]])', "autor", "escritor"), 'IF([@escritor]="[@autor]";[escritor];[@[ano x]])');
  assert.equal(renameReference("[@a]+[a]", "a", "nome @ estranho"), "[@[nome @ estranho]]+[[nome @ estranho]]");
});


test("imageInner: só a fórmula inteira IMAGE(…) (D-051)", () => {
  assert.equal(imageInner("IMAGE([@capa])"), "[@capa]");
  assert.equal(imageInner(' image ( "a)" & [@b] ) '), '"a)" & [@b]');
  assert.equal(imageInner("IMAGE([@a])&\"x\""), null);
  assert.equal(imageInner("IF(1;IMAGE([@a]);0)"), null);
  assert.equal(imageInner("IMAGE([@a)b])"), "[@a)b]");
});

test("a referência a outro CSV: o nome simples e entre apóstrofos, e a reescrita (DEC-67, D-066)", () => {
  assert.deepEqual(references("SUM(Compras[valor])+'Minhas compras'[[preço unitário]]+'D''Ana'[x]+[y]"), [
    { column: "valor", row: false, table: "Compras" },
    { column: "preço unitário", row: false, table: "Minhas compras" },
    { column: "x", row: false, table: "D'Ana" },
    { column: "y", row: false },
  ]);
  assert.equal(renameReference("Compras[valor]+[valor]", "valor", "preço"), "Compras[valor]+[preço]", "a coluna do aberto não muda a do outro");
  assert.equal(
    renameExternal("SUM(Compras[valor];'Pasta/Compras'[valor])", (r) => (r.table === "Compras" ? { ...r, table: "Gastos de casa" } : null)),
    "SUM('Gastos de casa'[valor];'Pasta/Compras'[valor])",
  );
  assert.equal(renameExternal("Compras[valor]", (r) => ({ ...r, column: "preço total" })), "Compras[preço total]");
  assert.equal(renameInside("SUBTOTAL(9;Compras[v];[v])", "SUBTOTAL", (c) => c + "!"), "SUBTOTAL(9;Compras[v];[[v!]])");
  assert.equal(toLocalized("SUM(Compras[valor])", new Map([["SUM", "SOMA"]])), "SOMA(Compras[valor])");
});
