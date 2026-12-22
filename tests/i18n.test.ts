// Os textos da tela (especificação 2.2, item 8; D-011): a tradução e a
// conferência de que toda chave usada em src/ existe no locale.
import { SUPPORTED } from "../src/formula/functions.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { translate, translateCount } from "../src/i18n/i18n.js";
import { OPS } from "../src/view/match.js";

const ROOT = process.cwd();
const messages = JSON.parse(readFileSync(join(ROOT, "locale/pt-BR.json"), "utf8")) as Record<string, string>;
/** A chave de reserva das chaves montadas em tempo de execução ("error." + código, ui/locale). */
const DYNAMIC_FALLBACK = "error.fallback";
/** A forma de toda chave: palavras em minúsculas, separadas por ponto. */
const KEY_PATTERN = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/;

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
  assert.ok(DYNAMIC_FALLBACK in messages, DYNAMIC_FALLBACK);
  // Os nomes dos comandos e dos itens de menu da grade, montados dos ids de GRID_ACTIONS (ui/grid, que importa
  // o Obsidian e por isso é lido como texto). Cada entrada tem um (g) =>: o número das duas contas é o mesmo,
  // e nenhum id escapa da expressão.
  const grid = readFileSync(join(ROOT, "src/ui/grid.ts"), "utf8");
  const actions = grid.slice(grid.indexOf("export const GRID_ACTIONS = {"), grid.indexOf("} satisfies Record<string, GridAction>;"));
  const ids = [...actions.matchAll(/^\s*"([\w-]+)": \[/gm)].map((m) => m[1]!.replace(/-/g, "_"));
  assert.ok(ids.length > 0, "GRID_ACTIONS achado em src/ui/grid.ts");
  assert.equal(ids.length, (actions.match(/\(g\) =>/g) ?? []).length, "todo id de GRID_ACTIONS lido");
  for (const id of [...ids, "column_menu"]) assert.ok(`command.${id}` in messages, `command.${id}`);
  for (const op of OPS) assert.ok(`filter.op.${op}` in messages, `filter.op.${op}`);
  for (const name of SUPPORTED) assert.ok(`function.${name.toLowerCase()}` in messages, `function.${name.toLowerCase()} (nome da função no locale)`);
  // Os motivos de um filtro do bloco não entendido (view/expr) e as recusas do bloco (view/embed), montados em tempo de execução.
  for (const m of readFileSync(join(ROOT, "src/view/expr.ts"), "utf8").matchAll(/ExprError\("([a-z_]+)"/g)) assert.ok(`expr.${m[1]}` in messages, `expr.${m[1]}`);
  for (const m of readFileSync(join(ROOT, "src/view/embed.ts"), "utf8").matchAll(/key: "(embed\.[a-z_]+)"/g)) assert.ok(m[1]! in messages, m[1]!);
});
