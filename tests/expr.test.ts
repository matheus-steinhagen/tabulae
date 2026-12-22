// A linguagem dos filtros do Bases (DEC-84, D-086): o texto, os operadores, as funções e a árvore and/or/not;
// o filtro guardado da visualização, como texto (DEC-89, D-093).
import { test } from "node:test";
import assert from "node:assert/strict";
import { addToFilter, cellFilter, columnRef, compileFilter, evaluateText, ExprError, filterColumns, filterSummary, fromText, parseDuration, renameInFilter, testFilter, toText, type ExprHost, type FileInfo, type RowScope, type Value } from "../src/view/expr.js";

const NOW = new Date(2026, 11, 21, 15, 30, 0).getTime();

const note = (path: string, extra: Partial<FileInfo> = {}): FileInfo => ({
  name: path.replace(/^.*\//, ""),
  basename: path.replace(/^.*\//, "").replace(/\.[^.]*$/, ""),
  path,
  folder: path.includes("/") ? path.replace(/\/[^/]*$/, "") : "",
  ext: path.replace(/^.*\./, ""),
  size: 10,
  ctime: NOW,
  mtime: NOW,
  tags: [],
  links: [],
  properties: {},
  ...extra,
});

const FILES: Record<string, FileInfo> = {
  "Pessoas/Ana.md": note("Pessoas/Ana.md", { tags: ["#pessoa/amiga"], links: ["Lugares/Praia.md"] }),
  "Lugares/Praia.md": note("Lugares/Praia.md"),
};

const host: ExprHost = {
  now: () => NOW,
  format: (ms, pattern) => (pattern === "HH:mm:ss" ? new Date(ms).toTimeString().slice(0, 8) : `fmt:${pattern}`),
  relative: () => "há pouco",
  file: (path) => Object.values(FILES).find((f) => f.path === path || f.basename === path.replace(/\.md$/, "")) ?? null,
};

const SELF = note("Diário/2026-12-21.md", { properties: { autor: "[[Ana]]", dia: "2026-12-21", nota: 4 } });

function scope(row: Record<string, string | string[]>, formulas: Record<string, string> = {}): RowScope {
  return {
    column: (name) => {
      if (!(name in row)) return undefined;
      const v = row[name]!;
      return Array.isArray(v) ? v.map((i): Value => fromText(i)) : fromText(v);
    },
    formula: (name) => (name in formulas ? fromText(formulas[name]!) : undefined),
    self: SELF,
    host,
  };
}

const ROW = { Data: "2026-09-15", Tipo: "show", Nota: "8", Quem: "[[Ana]]", Tags: ["rock", "mpb"], Vazio: "", "Título longo": "Noite Boa" };
const ev = (text: string, row: Record<string, string | string[]> = ROW) => evaluateText(text, scope(row, { total: "12" }));

test("comparações como no Bases (looseEquals e a ordem)", () => {
  assert.equal(ev("Data >= \"2026-09-10\""), true, "a data à esquerda lê o texto à direita");
  assert.equal(ev("Data >= date(\"2026-09-20\")"), false);
  assert.equal(ev("Data == \"2026-09-15\""), true);
  assert.equal(ev("Data >= 2026-09-10"), true, "sem aspas é a conta 2007, e a data em milissegundos é maior: como no Bases");
  assert.equal(ev("\"2026-09-10\" <= Data"), false, "o texto à esquerda não é lido como data, como no Bases");
  assert.equal(ev("Data < today()"), true);
  assert.equal(ev("date(\"2026-09-15 20:00\") == Data"), true, "sem a hora de um lado, compara o dia");
  assert.equal(ev("Nota > 5 && Nota <= 8"), true);
  assert.equal(ev("Nota == \"8\""), true, "o == solto: 8 == \"8\"");
  assert.equal(ev("Tipo == \"show\" || Tipo == \"ensaio\""), true);
  assert.equal(ev("Nota && Tipo"), true, "&& dá booleano");
  assert.equal(ev("!(Tipo == \"show\")"), false);
  assert.equal(ev("Tipo != 'ensaio'"), true);
  assert.equal(ev("Vazio == \"\""), false, "null só é igual a null");
  assert.equal(ev("Vazio == null"), true);
  assert.equal(ev("Vazio"), null);
  assert.equal(ev("!Vazio"), null, "o ! de null é null: a linha vazia não passa, como no Bases");
  assert.equal(ev("Vazio.isEmpty()"), true);
  assert.equal(ev("Vazio > 3"), null, "a ordem com null é null");
  assert.equal(ev("[\"rock\"] == \"rock\""), true, "a lista de um item é igual ao item");
  assert.equal(ev("Tags == \"rock\""), false);
  assert.equal(ev("if([], 1, 2)"), 2, "a lista vazia é falsa");
});

test("aritmética, precedência e durações", () => {
  assert.equal(ev("1 + 2 * 3"), 7);
  assert.equal(ev("(1 + 2) * 3"), 9);
  assert.equal(ev("10 % 4 - -1"), 3);
  assert.equal(ev("Tipo + \" ao vivo\""), "show ao vivo");
  assert.equal(toText(ev("date(\"2024-12-01\") + \"1M\" + \"4h\" + \"3m\"")), "2025-01-01 04:03:00");
  assert.equal(ev("Data > today() - \"1 year\""), true);
  assert.equal(ev("8 + \"1\""), "81", "+ com texto junta, como no Bases");
  assert.equal(ev("Nota - 1"), 7);
  assert.equal(ev("Tipo - 1"), null, "a conta que o Bases recusa dá null");
  assert.equal(ev("Data > now() - \"1 week\""), false);
  assert.equal(ev("(today() - Data) > duration(\"90d\")"), true);
  assert.equal(ev("now() + (duration(\"1d\") * 2) > now()"), true);
  assert.deepEqual(parseDuration("2 days 4h"), { t: "duration", months: 0, ms: 2 * 86_400_000 + 4 * 3_600_000 });
  assert.deepEqual(parseDuration("1 month"), { t: "duration", months: 1, ms: 0 });
  assert.equal(parseDuration("1 parsec"), null);
});

test("nomes: coluna solta, note.x, note[\"x\"], formula.x, this e file", () => {
  assert.equal(ev("note.Tipo"), "show");
  assert.equal(ev("note[\"Título longo\"]"), "Noite Boa", "o nome com espaço pelo colchete");
  assert.equal(ev("formula.total"), 12);
  assert.equal(ev("total"), 12, "a coluna de fórmula também pelo nome solto");
  assert.equal(ev("Quem == this.autor"), true, "link com link da nota");
  assert.equal(ev("Quem == \"Ana\""), true, "link com o texto do alvo");
  assert.equal(ev("this.file.name"), "2026-12-21.md");
  assert.equal(ev("this.file.folder"), "Diário");
  assert.equal(ev("Data == this.dia"), false);
  assert.equal(ev("this.nota + 1"), 5);
  assert.equal(ev("file"), null, "a linha do CSV não é arquivo");
  assert.equal(ev("file.name"), null);
  assert.equal(ev("Tipoo"), null, "a coluna que não existe é null, como a propriedade ausente no Bases");
  assert.throws(() => ev("formula.nada"), (e: unknown) => e instanceof ExprError && e.code === "unknown_formula");
});

test("funções globais", () => {
  assert.equal(ev("if(Nota > 5, \"bom\", \"ruim\")"), "bom");
  assert.equal(ev("if(Vazio, \"x\")"), null);
  assert.equal(ev("max(1, 7, 3)"), 7);
  assert.equal(ev("min(1, 7, 3)"), 1);
  assert.equal(ev("number(\"3.4\")"), 3.4);
  assert.equal(ev("number(true)"), 1);
  assert.throws(() => ev("number(\"x\")"), (e: unknown) => e instanceof ExprError && e.code === "bad_number");
  assert.deepEqual(ev("list(\"a\")"), ["a"]);
  assert.equal(ev("escapeHTML(\"<b>\")"), "&#60;b&#62;");
  assert.equal(ev("link(\"Ana\") == Quem"), true);
  assert.equal(ev("file(\"Ana\").path"), "Pessoas/Ana.md");
  assert.equal(ev("today().hour"), 0);
  assert.equal(ev("now().hour"), 15);
  const r = ev("random()");
  assert.ok(typeof r === "number" && r >= 0 && r < 1);
  assert.throws(() => ev("nada(1)"), (e: unknown) => e instanceof ExprError && e.code === "unknown_function");
});

test("métodos de texto, número, lista, data, link, arquivo, objeto e regex", () => {
  assert.equal(ev("Tipo.contains(\"ho\")"), true);
  assert.equal(ev("Tipo.containsAll(\"s\", \"w\")"), true);
  assert.equal(ev("Tipo.containsAny(\"x\", \"w\")"), true);
  assert.equal(ev("Tipo.startsWith(\"sh\") && Tipo.endsWith(\"ow\")"), true);
  assert.equal(ev("\"hello world\".title()"), "Hello World");
  assert.equal(ev("\" a \".trim().length"), 1);
  assert.equal(ev("\"abc\".reverse()"), "cba");
  assert.equal(ev("\"123\".repeat(2)"), "123123");
  assert.equal(ev("\"hello\".slice(1, 4)"), "ell");
  assert.deepEqual(ev("\"a,b,c,d\".split(\",\", 3)"), ["a", "b", "c"]);
  assert.equal(ev("\"a:b:c:d\".replace(/:/, \"-\")"), "a-b:c:d");
  assert.equal(ev("\"a:b:c:d\".replace(/:/g, \"-\")"), "a-b-c-d");
  assert.equal(ev("\"a:b:c:d\".replace(\":\", \"-\")"), "a-b-c-d", "o texto troca todas");
  assert.equal(ev("\"John Smith\".replace(/(\\w+) (\\w+)/, \"$2, $1\")"), "Smith, John");
  assert.equal(ev("\"SHOW\".lower() == Tipo"), true);
  assert.equal(ev("(2.5).round()"), 3);
  assert.equal(ev("(2.3333).round(2)"), 2.33);
  assert.equal(ev("(3.14159).toFixed(2)"), "3.14");
  assert.equal(ev("(-3).abs()"), 3);
  assert.equal(ev("Tags.contains(\"rock\")"), true);
  assert.equal(ev("Tags.containsAll(\"rock\", \"mpb\")"), true);
  assert.equal(ev("Tags.containsAny(\"jazz\")"), false);
  assert.equal(ev("Tags.length"), 2);
  assert.equal(ev("Tags.join(\" e \")"), "rock e mpb");
  assert.deepEqual(ev("[1,2,3,4].filter(value > 2)"), [3, 4]);
  assert.deepEqual(ev("[1,2,3,4].map(value + index)"), [1, 3, 5, 7]);
  assert.equal(ev("[1,2,3].reduce(acc + value, 0)"), 6);
  assert.deepEqual(ev("[1,[2,3]].flat()"), [1, 2, 3]);
  assert.deepEqual(ev("[\"c\", \"a\", \"b\"].sort()"), ["a", "b", "c"]);
  assert.deepEqual(ev("[1,2,2,3].unique()"), [1, 2, 3]);
  assert.deepEqual(ev("[3, null, \"b\", 1, \"a\"].sort()"), [1, 3, "a", "b", null], "o vazio por último, e a ordem não depende da entrada");
  assert.deepEqual(ev("[\"a\", null, 1, \"b\", 3].sort()"), [1, 3, "a", "b", null]);
  assert.deepEqual(ev("[1,2,3,4].slice(1,3).reverse()"), [3, 2]);
  assert.equal(ev("[1,2,3][1]"), 2);
  assert.equal(ev("Data.year == 2026 && Data.month == 9 && Data.day == 15"), true);
  assert.equal(ev("Data.format(\"YYYY\")"), "fmt:YYYY", "o formato é do moment, pelo host");
  assert.equal(ev("now().time()"), "15:30:00");
  assert.equal(ev("now().date() == today()"), true);
  assert.equal(ev("Quem.asFile().hasTag(\"pessoa\")"), true, "a etiqueta aninhada conta");
  assert.equal(ev("Quem.asFile().hasTag(\"amiga\")"), false);
  assert.equal(ev("Quem.linksTo(\"Praia\")"), true);
  assert.equal(ev("Quem.asFile().inFolder(\"Pessoas\")"), true);
  assert.equal(ev("this.file.hasProperty(\"autor\")"), true);
  assert.equal(ev("this.file.asLink() == link(\"Diário/2026-12-21.md\")"), true);
  assert.deepEqual(ev("this.file.properties.keys()"), ["autor", "dia", "nota"]);
  assert.equal(ev("/sh.w/.matches(Tipo)"), true);
  assert.equal(ev("Tipo.isType(\"string\") && Nota.isType(\"number\")"), true);
  assert.equal(ev("(1).isTruthy()"), true);
  assert.equal(ev("(123).toString()"), "123");
  assert.equal(ev("Vazio.isEmpty()"), true, "o método no vazio: isEmpty é verdadeiro");
  assert.equal(ev("Vazio.contains(\"x\")"), null, "os outros dão null");
  assert.throws(() => ev("Tipo.nada()"), (e: unknown) => e instanceof ExprError && e.code === "unknown_method" && e.args.type === "string");
});

test("a árvore do Bases: lista, and, or e not (nenhum vale)", () => {
  const passes = (yaml: unknown, row: Record<string, string | string[]> = ROW) => {
    const c = compileFilter(yaml);
    assert.ok(c.kind === "ok");
    return testFilter(c.filter, scope(row));
  };
  assert.equal(passes("Data >= 2026-09-10"), true);
  assert.equal(passes(["Data >= 2026-09-10", "Tipo == \"ensaio\""]), false, "a lista é E");
  assert.equal(passes({ or: ["Tipo == \"ensaio\"", "Tipo == \"show\""] }), true);
  assert.equal(passes({ and: ["Nota > 5", { or: ["Tipo == \"x\"", "Tags.contains(\"mpb\")"] }] }), true);
  assert.equal(passes({ not: ["Tipo == \"x\"", "Tipo == \"y\""] }), true, "not: nenhum vale");
  assert.equal(passes({ not: ["Tipo == \"x\"", "Tipo == \"show\""] }), false);
  assert.equal(passes({ not: "Tipo == \"show\"" }), false, "o item solto vale como lista de um");
  assert.equal(passes(true), true);
});

test("os erros dizem a expressão e o motivo", () => {
  assert.deepEqual(compileFilter("Data >= "), { kind: "error", statement: "Data >= ", code: "incomplete", args: {} });
  assert.deepEqual(compileFilter({ and: ["Tipo == \"show"] }), { kind: "error", statement: "Tipo == \"show", code: "unclosed_text", args: {} });
  assert.deepEqual(compileFilter({ e: ["x"] }), { kind: "error", statement: "e", code: "bad_group", args: {} });
  assert.deepEqual(compileFilter("Tipo == show show"), { kind: "error", statement: "Tipo == show show", code: "unexpected", args: { text: "show" } });
  const c = compileFilter(["Nota > 1", "Tipo.nada()"]);
  assert.ok(c.kind === "ok");
  assert.throws(() => testFilter(c.filter, scope(ROW)), (e: unknown) => e instanceof ExprError && e.statement === "Tipo.nada()");
});

test("o que o revisor achou: mês curto, zeros, nome de arquivo, herança, limites", () => {
  assert.equal(toText(ev("date(\"2026-01-31\") + \"1M\"")), "2026-02-28", "o dia é cortado no fim do mês");
  assert.equal(toText(ev("date(\"2024-01-31\") + \"1M\"")), "2024-02-29");
  assert.equal(fromText("0800"), "0800", "o zero da frente fica");
  assert.equal(fromText("12345678901234567890"), "12345678901234567890", "o código longo não perde dígito");
  const named: RowScope = { ...scope(ROW), self: note("Diário/2026.md", { properties: {} }) };
  assert.equal(evaluateText("this.file.basename.contains(\"20\")", named), true, "o nome do arquivo é texto");
  assert.equal(evaluateText("this.constructor", named), null, "o que o objeto herda não é propriedade");
  assert.throws(() => ev("__proto__(1)"), (e: unknown) => e instanceof ExprError && e.code === "unknown_function");
  assert.throws(() => ev("\"x\".repeat(1000000)"), (e: unknown) => e instanceof ExprError && e.code === "bad_number");
  assert.throws(() => ev("\"x\".repeat(-1)"), (e: unknown) => e instanceof ExprError && e.code === "bad_number");
  const deep = compileFilter(`${"(".repeat(5000)}1${")".repeat(5000)}`);
  assert.equal(deep.kind === "error" && deep.code, "too_deep");
});

test("o texto da célula pelo tipo da coluna", () => {
  assert.equal(fromText("12", "text"), "12");
  assert.equal(fromText("12"), 12);
  assert.equal(fromText("true", "checkbox"), true);
  assert.deepEqual(fromText("2026-09-10", "date"), { t: "date", ms: new Date(2026, 8, 10).getTime(), time: false });
  assert.equal(fromText("2026-09-10", "text"), "2026-09-10");
  assert.deepEqual(fromText("[[Ana|a Ana]]", "text"), { t: "link", target: "Ana", display: "a Ana" });
  assert.equal(fromText(""), null);
});

test("o filtro da visualização como texto: a célula, a coluna, o E, a barra (D-093)", () => {
  assert.equal(columnRef("Tipo"), "Tipo");
  assert.equal(columnRef("Título longo"), 'note["Título longo"]');
  assert.equal(columnRef("note"), 'note["note"]', "o nome reservado vai entre aspas");
  assert.equal(cellFilter("Tipo", fromText("a \"b\" \\ c")), 'Tipo == "a \\"b\\" \\\\ c"');
  assert.equal(cellFilter("Nota", fromText("8", "number")), "Nota == 8");
  assert.equal(cellFilter("Nota", fromText("8", "text")), 'Nota == "8"', "o número numa coluna de texto é texto");
  assert.equal(cellFilter("Feito", fromText("true", "checkbox")), "Feito == true");
  assert.equal(cellFilter("Vazio", fromText("")), "Vazio == null");
  assert.equal(cellFilter("Tags", ["rock", "mpb"]), 'Tags == ["rock", "mpb"]');
  assert.equal(cellFilter("Quem", fromText("[[Ana]]")), 'Quem == link("Ana")');
  // Cada expressão montada pela célula casa a própria linha.
  for (const [column, text] of [["Tipo", "show"], ["Nota", "8"], ["Título longo", "Noite Boa"], ["Vazio", ""], ["Quem", "[[Ana]]"], ["Data", "2026-09-15"]] as const) {
    assert.equal(ev(cellFilter(column, fromText(text))), true, `${column}`);
  }
  assert.equal(ev(cellFilter("Tags", ["rock", "mpb"])), true);
  assert.equal(addToFilter(null, "a"), "a");
  assert.deepEqual(addToFilter("a", "b"), { and: ["a", "b"] });
  assert.deepEqual(addToFilter({ and: ["a"] }, "b"), { and: ["a", "b"] });
  assert.deepEqual(addToFilter({ or: ["a", "c"] }, "b"), { and: [{ or: ["a", "c"] }, "b"] });
  assert.deepEqual(addToFilter(["a"], "b"), ["a", "b"]);
  assert.equal(filterSummary({ and: ['Tipo == "show"', { or: ["Nota > 5", "!Vazio"] }, { not: ["Tags.isEmpty()"] }] }), 'Tipo == "show" ∧ (Nota > 5 ∨ !Vazio) ∧ ¬(Tags.isEmpty())');
  assert.equal(filterSummary("Nota > 5"), "Nota > 5");
});

test("renomear a coluna reescreve as expressões do filtro, nunca os textos (D-093)", () => {
  const filter = { and: ['Tipo == "Tipo" && Tipo.contains("x")', { or: ['note.Tipo > 1', 'note["Tipo"] != formula.Tipo', "this.Tipo == file.Tipo", "Tipos == 1"] }] };
  assert.deepEqual(renameInFilter(filter, "Tipo", "Gênero"), { and: ['Gênero == "Tipo" && Gênero.contains("x")', { or: ["note.Gênero > 1", 'note["Gênero"] != formula.Tipo', "this.Tipo == file.Tipo", "Tipos == 1"] }] });
  assert.equal(renameInFilter('Tipo == 1 && note.Tipo == 2', "Tipo", "Tipo novo"), 'note["Tipo novo"] == 1 && note["Tipo novo"] == 2', "o nome que não é identificador vai para note[...]");
  assert.equal(renameInFilter('note["a \\"b"] == 1', 'a "b', "c"), 'note["c"] == 1');
  assert.equal(renameInFilter("date(Data) < today()", "date", "x"), "date(Data) < today()", "a função não é coluna");
  assert.deepEqual(filterColumns(filter), ["Tipo", "Tipos"]);
  // O resultado continua sendo um filtro válido.
  assert.equal(compileFilter(renameInFilter(filter, "Tipo", "Tipo novo")).kind, "ok");
});
