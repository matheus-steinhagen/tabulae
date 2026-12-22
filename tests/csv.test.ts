// O formato do arquivo (especificação 8.2, D-079): a leitura e a escrita voltam o mesmo texto.
import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeCsv, parseCsv, parseTail, writeCsv, type CsvDoc } from "../src/data/csv.js";

function doc(text: string): CsvDoc {
  const r = parseCsv(text);
  assert.equal(r.kind, "ok", JSON.stringify(r));
  return (r as { doc: CsvDoc }).doc;
}

function roundTrip(text: string): string {
  const d = doc(text);
  const cells = d.header.map((_, c) => d.rows.map((row) => row[c]!));
  return writeCsv(d, d.header, cells, d.rows.length);
}

test("o separador é o que lê todo registro igual, com dois campos ou mais", () => {
  assert.equal(doc("a,b\n1,2\n").separator, ",");
  assert.equal(doc("a;b\n1,5;2\n").separator, ";");
  assert.equal(doc("a\tb\n1;2\t3\n").separator, "\t");
  assert.deepEqual(doc("a;b\n1,5;2\n").rows, [["1,5", "2"]]);
});

test("aspas pela RFC 4180: separador, quebra e aspa dentro do campo", () => {
  const d = doc('nome,obs\n"Silva, Ana","linha 1\nlinha 2"\n"diz ""oi""",\n');
  assert.deepEqual(d.rows, [["Silva, Ana", "linha 1\nlinha 2"], ['diz "oi"', ""]]);
  assert.equal(roundTrip('nome,obs\n"Silva, Ana","linha 1\nlinha 2"\n"diz ""oi""",\n'), 'nome,obs\n"Silva, Ana","linha 1\nlinha 2"\n"diz ""oi""",\n');
});

test("a aspa fora da regra, o CR isolado e o separador que não se decide são erros", () => {
  assert.deepEqual(parseCsv('a,b\n1"x,2\n'), { kind: "error", reason: "csv.quote_inside" });
  assert.equal(parseCsv('a,b\n"1"x,2\n').kind, "error");
  assert.equal(parseCsv("a,b\r1,2\n").kind, "error");
  assert.deepEqual(parseCsv("a,b;c\n1,2;3\n"), { kind: "error", reason: "csv.ambiguous" });
  assert.deepEqual(parseCsv("a,b\n1,2,3\n"), { kind: "error", reason: "csv.inconsistent" });
});

test("uma coluna: vírgula na escrita, e o vazio e os separadores entre aspas", () => {
  const d = doc('nome\nAna\n""\n"a,b"\n');
  assert.equal(d.header.length, 1);
  assert.deepEqual(d.rows, [["Ana"], [""], ["a,b"]]);
  assert.equal(roundTrip('nome\nAna\n""\n"a,b"\n'), 'nome\nAna\n""\n"a,b"\n');
  const base = { bom: false, separator: ",", eol: "\n", end: "\n" } as const;
  assert.equal(writeCsv(base, ["n"], [["", "x;y"]], 2), 'n\n""\n"x;y"\n');
  assert.equal(writeCsv(base, ["a", "b"], [["x;y"], ["z"]], 1), "a,b\nx;y,z\n");
});

test("BOM, CRLF, fim sem quebra e linhas vazias do fim voltam iguais", () => {
  for (const text of ["﻿a,b\r\n1,2\r\n", "a,b\n1,2", "a,b\n1,2\n\n\n", "a,b\n", "", "\n"]) assert.equal(roundTrip(text), text, JSON.stringify(text));
  assert.equal(doc("a,b\r\n1,2\r\n").eol, "\r\n");
});

test("a linha em branco não é registro com duas colunas ou mais", () => {
  const d = doc("a,b\n1,2\n   \n3,4\n");
  assert.deepEqual(d.rows, [["1", "2"], ["3", "4"]]);
  assert.deepEqual(doc("a,b\n1,2\n,\n").rows, [["1", "2"], ["", ""]], "a linha só de separadores é uma linha vazia, não em branco");
});

test("só leitura: nome vazio, nome repetido sem acentos nem maiúsculas, LF e CRLF juntos", () => {
  assert.equal(doc("a,\n1,2\n").readOnly, "csv.empty_column_name");
  assert.equal(doc("Ação,acao\n1,2\n").readOnly, "csv.repeated_column");
  assert.equal(doc("a,b\r\n1,2\n").readOnly, "csv.mixed_breaks");
  assert.equal(doc("a,b\n1,2\n").readOnly, null);
});

test("o fim do arquivo que só cresceu", () => {
  const d = doc("a,b\n1,2\n");
  assert.deepEqual(parseTail(d, "3,4\n5,6\n"), { rows: [["3", "4"], ["5", "6"]], end: "\n" });
  assert.equal(parseTail(d, "3,4,5\n"), null, "outro número de campos: leitura inteira");
  assert.equal(parseTail(d, "3,4\r\n"), null, "outra quebra: leitura inteira");
});

test("UTF-8 com o BOM; outra codificação é null", () => {
  assert.equal(decodeCsv(new Uint8Array([0xef, 0xbb, 0xbf, 0x61])), "﻿a");
  assert.equal(decodeCsv(new Uint8Array([0x61, 0xe7, 0x61])), null);
  assert.equal(decodeCsv(new Uint8Array([0x61])), "a", "o erro anterior não fica no decodificador");
});
