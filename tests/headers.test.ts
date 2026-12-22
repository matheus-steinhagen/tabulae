// O teste de cabeçalhos (CLAUDE.md, "Cabeçalho obrigatório"; especificação
// 1.8): seções na ordem, imports de src/ declarados (os módulos .js; um
// arquivo de dados, como o locale, não é módulo), D-nnn existentes e não
// revogados; o backend (data/) só importa data/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, dirname, normalize } from "node:path";

const ROOT = process.cwd();
const SECTIONS = ["O QUE É", "POR QUE EXISTE", "CONTRATO", "DEPENDÊNCIAS", "TESTES", "REFERÊNCIAS", "NOTAS PARA IA", "DIÁRIO DE DECISÕES"];

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sources(path) : path.endsWith(".ts") ? [path] : [];
  });
}

const decisions = readFileSync(join(ROOT, "docs/decisoes.md"), "utf8");
const decisionStatus = new Map<string, string>();
for (const line of decisions.split("\n")) {
  const m = /^\| (D-\d{3}) \|.*\| ([^|]+) \|$/.exec(line);
  if (m) decisionStatus.set(m[1]!, m[2]!.trim());
}

function moduleName(file: string): string {
  return relative(join(ROOT, "src"), file).replace(/\.ts$/, "");
}

function listAfter(header: string, label: string): string[] {
  const line = header.split("\n").find((l) => l.trim().startsWith(label));
  if (!line) return [];
  const rest = line.trim().slice(label.length).trim();
  if (/^nenhum/i.test(rest)) return [];
  return rest.split(",").map((s) => s.trim()).filter(Boolean);
}

for (const file of sources(join(ROOT, "src"))) {
  const rel = relative(ROOT, file);
  test(`cabeçalho de ${rel}`, () => {
    const text = readFileSync(file, "utf8");
    assert.ok(text.startsWith("/**"), "começa com /**");
    const header = text.slice(0, text.indexOf("*/"));
    const lines = header.split("\n").map((l) => l.replace(/^\s*\/?\*+\s?/, "").trimEnd());
    assert.equal(lines.find((l) => l.trim() !== ""), rel, "a primeira linha é o caminho");
    let last = -1;
    for (const s of SECTIONS) {
      const at = lines.indexOf(s);
      assert.ok(at > last, `seção ${s} presente e na ordem`);
      last = at;
    }
    const body = lines.join("\n");
    assert.ok(/Pode importar:/.test(body) && /Não pode importar:/.test(body), "DEPENDÊNCIAS com as duas listas");
    const allowed = listAfter(body, "Pode importar:");
    const denied = listAfter(body, "Não pode importar:");
    const imports = [...text.matchAll(/from "(\.[^"]+\.js)"/g)].map((m) => moduleName(normalize(join(dirname(file), m[1]!.replace(/\.js$/, ".ts")))));
    for (const imp of imports) {
      assert.ok(allowed.includes(imp), `import ${imp} declarado em Pode importar`);
      assert.ok(!denied.includes(imp), `import ${imp} não está em Não pode importar`);
    }
    if (/from "obsidian"/.test(text)) assert.ok(!denied.includes("obsidian"), "obsidian proibido e importado");
    // A separação (DEC-80): o backend (data/) não conhece a tela nem o Obsidian.
    if (moduleName(file).startsWith("data/")) {
      assert.ok(!/from "obsidian"/.test(text), "data/ não importa obsidian");
      for (const imp of imports) assert.ok(imp.startsWith("data/"), `data/ só importa data/: ${imp}`);
    }
    const refs = body.slice(body.indexOf("REFERÊNCIAS"), body.indexOf("NOTAS PARA IA"));
    for (const id of refs.match(/D-\d{3}/g) ?? []) {
      assert.ok(decisionStatus.has(id), `${id} existe em docs/decisoes.md`);
      assert.ok(!decisionStatus.get(id)!.startsWith("revogada"), `${id} não está revogada`);
    }
  });
}
