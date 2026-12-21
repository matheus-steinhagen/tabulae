// Os textos da tela (especificação 2.2, item 8; D-011): a tradução e a
// conferência de que toda chave usada em src/ existe no locale.
import { SUPPORTED } from "../src/formula/functions.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { KEY_PATTERN, translate, translateCount } from "../src/i18n/i18n.js";

const ROOT = process.cwd();
const messages = JSON.parse(readFileSync(join(ROOT, "locale/pt-BR.json"), "utf8")) as Record<string, string>;
/** Chaves montadas em tempo de execução: o prefixo e a chave de reserva. */
const DYNAMIC_PREFIXES: Record<string, string> = { "error.": "error.fallback" };
/** As comparações do filtro, montadas de OPS (view/match). */
const FILTER_OPS = ["eq", "ne", "contains", "gt", "lt", "gte", "lte", "exists"];
/** Os nomes dos comandos da grade, montados de uma lista de ids em src/ui/main.ts. */
const GRID_COMMANDS = ["add_row", "delete_row", "delete_column", "empty_cell", "copy_above", "copy_cell", "undo", "redo",
  "choose_view", "views_menu", "configure_view", "columns_menu", "sort_asc", "sort_desc", "sort_add_asc", "sort_values", "clear_sort",
  "filter_column", "filter_by_cell", "edit_filter", "clear_filter", "move_column_left", "move_column_right", "widen_column",
  "narrow_column", "hide_column", "show_all_columns", "insert_column", "goto_row", "goto_column", "search", "find_next", "find_previous",
  "new_formula_column", "edit_formula", "edit_footer", "copy_markdown", "column_type"];

test("troca os valores e devolve a chave ausente", () => {
  const m = { "a.b": "Olá, {nome}; {falta}" };
  assert.equal(translate(m, "a.b", { nome: "x" }), "Olá, x; {falta}");
  assert.equal(translate(m, "a.c"), "a.c");
  assert.equal(translateCount({ "c.one": "{n} linha", "c.other": "{n} linhas" }, "c", 1), "1 linha");
  assert.equal(translateCount({ "c.one": "{n} linha", "c.other": "{n} linhas" }, "c", 3), "3 linhas");
});

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sources(path) : path.endsWith(".ts") ? [path] : [];
  });
}

test("toda chave usada em src/ existe no locale", () => {
  for (const key of Object.keys(messages)) assert.match(key, KEY_PATTERN, `chave bem formada: ${key}`);
  for (const file of sources(join(ROOT, "src"))) {
    const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of text.matchAll(/\bt\("([^"]+)"/g)) assert.ok(m[1]! in messages, `${file}: ${m[1]}`);
    for (const m of text.matchAll(/\btn\("([^"]+)"/g)) {
      assert.ok(`${m[1]}.one` in messages && `${m[1]}.other` in messages, `${file}: ${m[1]} (one e other)`);
    }
  }
  for (const fallback of Object.values(DYNAMIC_PREFIXES)) assert.ok(fallback in messages, fallback);
  for (const id of GRID_COMMANDS) assert.ok(`command.${id}` in messages, `command.${id}`);
  for (const op of FILTER_OPS) assert.ok(`filter.op.${op}` in messages, `filter.op.${op}`);
  for (const name of SUPPORTED) assert.ok(`function.${name.toLowerCase()}` in messages, `function.${name.toLowerCase()} (nome da função no locale)`);
  // Os motivos de um filtro do bloco não entendido (view/expr) e as recusas do bloco (view/embed), montados em tempo de execução.
  for (const m of readFileSync(join(ROOT, "src/view/expr.ts"), "utf8").matchAll(/ExprError\("([a-z_]+)"/g)) assert.ok(`expr.${m[1]}` in messages, `expr.${m[1]}`);
  for (const m of readFileSync(join(ROOT, "src/view/embed.ts"), "utf8").matchAll(/key: "(embed\.[a-z_]+)"/g)) assert.ok(m[1]! in messages, m[1]!);
});
