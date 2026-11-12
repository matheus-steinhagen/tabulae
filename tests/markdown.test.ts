// Copiar como tabela Markdown (especificação 5.2, item 2; GRA-17).
import { test } from "node:test";
import assert from "node:assert/strict";
import { markdownTable } from "../src/view/markdown.js";

test("cabeçalho, separação e escapes", () => {
  assert.equal(markdownTable(["a", "b|c"], [["1", "x\ny"], ["", "\\"]]), "| a | b\\|c |\n| --- | --- |\n| 1 | x y |\n|  | \\\\ |\n");
});
