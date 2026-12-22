// A sessão de um CSV (especificação 8.3, D-080, D-081): as ordens, o desfazer e o arquivo mudado por fora.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CsvSession, columnNameProblem, type CsvFile } from "../src/data/session.js";

/** Um arquivo em memória; o carimbo muda a cada escrita, como a data do arquivo. */
interface MemoryFile {
  text: string;
  version: number;
  writes: number;
  io: CsvFile;
  outside(text: string): void;
}

function memoryFile(initial: string): MemoryFile {
  const f: MemoryFile = {
    text: initial,
    version: 1,
    writes: 0,
    io: {
      stamp: async () => String(f.version),
      read: async () => ({ bytes: new TextEncoder().encode(f.text), stamp: String(f.version) }),
      write: async (bytes: Uint8Array, expected: string | null) => {
        if (expected !== String(f.version)) return "changed" as const;
        f.text = new TextDecoder().decode(bytes);
        f.version++;
        f.writes++;
        return String(f.version);
      },
    } satisfies CsvFile,
    /** Outro programa grava o arquivo. */
    outside(text: string) {
      f.text = text;
      f.version++;
    },
  };
  return f;
}

async function open(text: string) {
  const file = memoryFile(text);
  const s = new CsvSession(file.io);
  const r = await s.load();
  assert.equal(r.kind, "ok");
  return { file, s };
}

test("editar, a lista na forma do arquivo, e o desfazer e o refazer", async () => {
  const { file, s } = await open('autor,tags\nAna,"[""x"", ""y""]"\nBia,\n');
  const [ana, bia] = s.table!.ids;
  assert.deepEqual(await s.edit(bia!, "tags", ["rock", "mpb"]), { kind: "done" });
  assert.equal(file.text, 'autor,tags\nAna,"[""x"", ""y""]"\nBia,"[""rock"", ""mpb""]"\n', "a célula de Ana volta como estava");
  assert.equal(s.table!.values[1]![1], "rock, mpb");
  await s.edit(ana!, "autor", null);
  assert.equal(file.text, 'autor,tags\n,"[""x"", ""y""]"\nBia,"[""rock"", ""mpb""]"\n');
  await s.undo();
  await s.undo();
  assert.equal(file.text, 'autor,tags\nAna,"[""x"", ""y""]"\nBia,\n');
  await s.redo();
  assert.equal(s.table!.lists[1]![1]?.join(), "rock,mpb");
  assert.deepEqual(await s.redo(), { kind: "done" });
  assert.equal((await s.redo()).kind, "refused");
});

test("ordens seguidas saem numa escrita só, na ordem", async () => {
  const { file, s } = await open("a,b\n1,2\n");
  const id = s.table!.ids[0]!;
  const all = await Promise.all([s.edit(id, "a", "x"), s.edit(id, "b", "y"), s.edit(id, "a", "z")]);
  assert.ok(all.every((r) => r.kind === "done"));
  assert.equal(file.text, "a,b\nz,y\n");
  assert.ok(file.writes <= 2, `escritas: ${file.writes}`);
});

test("linhas: a vazia vale, apagar e desfazer volta no lugar com a mesma id", async () => {
  const { file, s } = await open("a,b\n1,2\n3,4\n");
  const add = await s.addRows([{}, { a: "5" }]);
  assert.ok(add.kind === "done" && add.ids?.length === 2);
  assert.equal(file.text, "a,b\n1,2\n3,4\n,\n5,\n");
  const first = s.table!.ids[0]!;
  await s.deleteRows([first]);
  assert.equal(file.text, "a,b\n3,4\n,\n5,\n");
  await s.undo();
  assert.equal(file.text, "a,b\n1,2\n3,4\n,\n5,\n");
  assert.equal(s.table!.ids[0], first);
  assert.equal((await s.edit(first, "a", "9")).kind, "done");
});

test("a ordem das colunas no arquivo: cada coluna leva as células; desfazer volta (D-087)", async () => {
  const { file, s } = await open("a,b,c\n1,2,3\n4,,\"x,y\"\n");
  assert.deepEqual(await s.reorderColumns(["c", "a", "b"]), { kind: "done" });
  assert.equal(file.text, "c,a,b\n3,1,2\n\"x,y\",4,\n");
  assert.deepEqual(await s.undo(), { kind: "done", reordered: true }, "o desfazer avisa a tela para acertar a visualização");
  assert.equal(file.text, "a,b,c\n1,2,3\n4,,\"x,y\"\n");
  await s.redo();
  assert.equal(file.text, "c,a,b\n3,1,2\n\"x,y\",4,\n");
  const writes = file.writes;
  assert.deepEqual(await s.reorderColumns(["c", "a", "b"]), { kind: "done" }, "a mesma ordem não grava");
  assert.equal(file.writes, writes);
  assert.deepEqual(await s.reorderColumns(["c", "a"]), { kind: "refused", code: "column.missing", typed: "" });
});

test("colunas: a nova entra no cabeçalho vazia; renomear; apagar; desfazer", async () => {
  const { file, s } = await open("a,b\n1,2\n");
  await s.insertColumn("nota");
  assert.equal(file.text, "a,b,nota\n1,2,\n");
  const r = await s.renameColumn("nota", "nota final");
  assert.deepEqual(r, { kind: "done", renamed: { from: "nota", to: "nota final" } });
  await s.deleteColumn("a");
  assert.equal(file.text, "b,nota final\n2,\n");
  await s.undo();
  assert.equal(file.text, "a,b,nota final\n1,2,\n");
  assert.deepEqual(await s.undo(), { kind: "done", renamed: { from: "nota final", to: "nota" } });
  assert.deepEqual(await s.renameColumn("a", "B"), { kind: "refused", code: "column.exists", typed: "B" });
});

test("o nome de coluna é o de uma propriedade do Obsidian", () => {
  assert.equal(columnNameProblem("data de compra", []), null);
  assert.equal(columnNameProblem("Ação", ["acao"]), "column.exists");
  for (const bad of ["", " a", "@nome", "a: b", "fim:", "#x", "[x]", "a #b", "- x"]) assert.equal(columnNameProblem(bad, []), "column.name_invalid", bad);
});

test("o arquivo mudado por fora: a releitura destaca as linhas mudadas e recomeça o desfazer", async () => {
  const { file, s } = await open("a,b\n1,2\n3,4\n");
  await s.edit(s.table!.ids[0]!, "a", "x");
  file.outside("a,b\nx,2\n3,9\n");
  const r = await s.load();
  assert.ok(r.kind === "ok" && r.reread && r.changed.length === 1 && r.changed[0] === s.table!.ids[1], JSON.stringify(r));
  assert.deepEqual(await s.undo(), { kind: "refused", code: "nothing_to_undo", typed: "" });
  assert.deepEqual(await s.load(), { kind: "same" });
});

test("o arquivo que só cresceu lê só o fim; as linhas novas são as destacadas", async () => {
  const { file, s } = await open("a,b\n1,2\n");
  const before = s.table!.ids[0];
  file.outside("a,b\n1,2\n3,4\n");
  const r = await s.load();
  assert.ok(r.kind === "ok" && !r.reread && r.changed.length === 1);
  assert.equal(s.table!.ids[0], before, "a linha antiga guarda a id");
  assert.equal(s.table!.values[0]![1], "3");
});

test("a gravação que acha o arquivo mudado não grava: relê e devolve o texto digitado", async () => {
  const { file, s } = await open("a,b\n1,2\n");
  const id = s.table!.ids[0]!;
  file.outside("a,b\n1,7\n");
  const r = await s.edit(id, "a", "meu");
  assert.deepEqual(r, { kind: "refused", code: "file.changed", typed: "meu" });
  assert.equal(file.text, "a,b\n1,7\n");
  assert.equal(s.table!.values[1]![0], "7");
});

test("só leitura e erro de leitura", async () => {
  const { s } = await open("a,a\n1,2\n");
  assert.equal(s.readOnly, "csv.repeated_column");
  assert.deepEqual(await s.edit(s.table!.ids[0]!, "a", "x"), { kind: "refused", code: "read_only", typed: "x" });
  const bad = new CsvSession(memoryFile('a,b\n"1,2\n').io);
  assert.deepEqual(await bad.load(), { kind: "error", code: "csv.unclosed_quote" });
});

test("o lote: a linha que sumiu recusa sem mudar nada; a mesma célula duas vezes desfaz ao texto de antes", async () => {
  const { file, s } = await open("a,b\n1,2\n3,4\n");
  const [first, second] = s.table!.ids;
  assert.deepEqual(await s.editBatch([{ id: first!, column: "a", value: "x" }, { id: -1, column: "b", value: "y" }]), {
    kind: "refused",
    code: "row_gone",
    typed: "x\ty",
  });
  assert.equal(s.table!.values[0]![0], "1");
  assert.deepEqual(await s.undo(), { kind: "refused", code: "nothing_to_undo", typed: "" });
  await s.editBatch([{ id: second!, column: "a", value: "p" }, { id: second!, column: "a", value: "q" }]);
  assert.equal(file.text, "a,b\n1,2\nq,4\n");
  await s.undo();
  assert.equal(file.text, "a,b\n1,2\n3,4\n");
  await s.redo();
  await s.undo();
  assert.equal(file.text, "a,b\n1,2\n3,4\n");
});
