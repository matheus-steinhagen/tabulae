// O valor (célula ou item de lista) como o Bases o desenha (DEC-61, DEC-83, D-059, D-085).
import { test } from "node:test";
import assert from "node:assert/strict";
import { valueItem } from "../src/view/value.js";

test("o item inteiro [[link]] vira link; o resto fica texto", () => {
  assert.deepEqual(valueItem("[[Ana]]"), { kind: "link", target: "Ana", display: "Ana" });
  assert.deepEqual(valueItem("[[pessoas/Ana|a Ana]]"), { kind: "link", target: "pessoas/Ana", display: "a Ana" });
  assert.deepEqual(valueItem("[[Ana#Contato]]"), { kind: "link", target: "Ana#Contato", display: "Ana" });
  assert.deepEqual(valueItem("veja [[Ana]]"), { kind: "text", text: "veja [[Ana]]" });
  assert.deepEqual(valueItem("![[capa.png]]"), { kind: "text", text: "![[capa.png]]" });
  assert.deepEqual(valueItem("rock"), { kind: "text", text: "rock" });
  assert.deepEqual(valueItem("  [[Ana]] "), { kind: "link", target: "Ana", display: "Ana" });
  assert.deepEqual(valueItem("[[Ana]] e [[Bia]]"), { kind: "text", text: "[[Ana]] e [[Bia]]" });
});
