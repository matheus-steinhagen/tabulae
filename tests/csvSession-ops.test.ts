// As operações da fase 3 (especificação 3.2, 3.4, 3.5) contra o incisa real,
// numa pasta temporária com dados inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CsvSession } from "../src/core/csvSession.js";
import { REAL_INCISA, realIncisaAvailable } from "./helpers.js";

const skip = realIncisaAvailable() ? false : `incisa ausente em ${REAL_INCISA}`;

async function withCsv(content: string, run: (csv: string, s: CsvSession) => Promise<void>): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "tabulae-ops-"));
  try {
    const csv = join(dir, "Teste.csv");
    writeFileSync(csv, content);
    const s = new CsvSession(csv, { executable: REAL_INCISA, env: { ...process.env, XDG_STATE_HOME: join(dir, "state") } });
    assert.equal((await s.load()).kind, "ok");
    await run(csv, s);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const NAMED = '@document-title,autor,tags\nAlfa,Um,"[""x""]"\nBeta,Dois,\n';
const UNNAMED = "a,b\n1,2\n3,4\n";

test("linha nova com nome, renomear, apagar; desfazer e refazer", { skip }, async () => {
  await withCsv(NAMED, async (csv, s) => {
    assert.equal((await s.addRow("Gama", {})).kind, "committed");
    await s.load();
    assert.deepEqual(s.table!.keys, ["Alfa", "Beta", "Gama"]);
    assert.equal((await s.renameRow("Gama", "Delta")).kind, "committed");
    await s.load();
    assert.deepEqual(s.table!.keys, ["Alfa", "Beta", "Delta"]);
    assert.equal((await s.deleteRow("Beta")).kind, "committed");
    const after = await s.load();
    assert.ok(after.kind === "ok" && after.changed.length === 0, "a própria operação não é destacada");
    assert.deepEqual(s.table!.keys, ["Alfa", "Delta"]);
    assert.equal((await s.undo()).kind, "committed");
    await s.load();
    assert.deepEqual(s.table!.keys, ["Alfa", "Beta", "Delta"]);
    assert.equal((await s.redo()).kind, "committed");
    await s.load();
    assert.deepEqual(s.table!.keys, ["Alfa", "Delta"]);
    assert.equal(s.canRedo(), false);
  });
});

test("linha sem nome nasce com um valor (D-017); sem valor o incisa recusa", { skip }, async () => {
  await withCsv(UNNAMED, async (csv, s) => {
    const empty = await s.addRow(null, {});
    assert.equal(empty.kind, "refused");
    assert.equal((await s.addRow(null, { b: "9" })).kind, "committed");
    assert.equal(readFileSync(csv, "utf8"), "a,b\n1,2\n3,4\n,9\n");
  });
});

test("lista, esvaziar e apagar coluna", { skip }, async () => {
  await withCsv(NAMED, async (csv, s) => {
    assert.equal((await s.edit("Alfa", "tags", ["x", "y"])).kind, "committed");
    assert.match(readFileSync(csv, "utf8"), /Alfa,Um,"\[""x"", ""y""\]"/);
    assert.equal((await s.edit("Alfa", "autor", null)).kind, "committed");
    assert.match(readFileSync(csv, "utf8"), /^Alfa,,/m);
    assert.equal((await s.deleteColumn("tags")).kind, "committed");
    assert.equal(readFileSync(csv, "utf8").split("\n")[0], "@document-title,autor");
    assert.equal((await s.undo()).kind, "committed");
    assert.equal(readFileSync(csv, "utf8").split("\n")[0], "@document-title,autor,tags");
  });
});

test("divergence: outra coluna mudou grava de novo; a mesma pede escolha; o desfazer recusado traz a operação", { skip }, async () => {
  await withCsv(NAMED, async (csv, s) => {
    writeFileSync(csv, readFileSync(csv, "utf8").replace("Alfa,Um", "Alfa,Um por fora"));
    const retried = await s.edit("Alfa", "tags", ["z"]);
    assert.equal(retried.kind, "committed", JSON.stringify(retried));
    assert.match(readFileSync(csv, "utf8"), /Alfa,Um por fora,"\[""z""\]"/);
    writeFileSync(csv, readFileSync(csv, "utf8").replace("Beta,Dois", "Beta,Dois por fora"));
    const chosen = await s.edit("Beta", "autor", "Dois meu");
    assert.equal(chosen.kind, "choose");
    if (chosen.kind !== "choose") return;
    assert.equal(chosen.choice.theirs, "Dois por fora");
    const written = await s.writeChosen(chosen.choice);
    assert.equal(written.kind, "committed", JSON.stringify(written));
    assert.match(readFileSync(csv, "utf8"), /Beta,Dois meu,/);
    writeFileSync(csv, readFileSync(csv, "utf8").replace("Beta,Dois meu", "Beta,Outro"));
    const undone = await s.undo();
    assert.equal(undone.kind, "refused");
    assert.ok(undone.kind === "refused" && undone.op?.action === "edit" && undone.op.before === "Dois por fora");
    await s.load();
    const reverted = await s.revert(undone.kind === "refused" ? undone.op! : (null as never));
    assert.equal(reverted.kind, "committed", JSON.stringify(reverted));
    assert.match(readFileSync(csv, "utf8"), /Beta,Dois por fora,/);
  });
});

test("coluna de intenção: o primeiro valor cria a coluna, numa linha ou na linha nova (DEC-19)", { skip }, async () => {
  await withCsv(NAMED, async (csv, s) => {
    const r = await s.edit("Alfa", "status", "lendo");
    assert.equal(r.kind, "committed", JSON.stringify(r));
    assert.equal(readFileSync(csv, "utf8").split("\n")[0], "@document-title,autor,tags,status");
    await s.load();
    assert.deepEqual(s.table!.columns, ["autor", "tags", "status"]);
    assert.equal((await s.addRow("Gama", { nota: "9" })).kind, "committed");
    assert.equal(readFileSync(csv, "utf8").split("\n")[0], "@document-title,autor,tags,status,nota");
  });
});

test("o texto vazio esvazia pelo unset, também na escolha da mesclagem (D-372 do incisa)", { skip }, async () => {
  await withCsv(NAMED, async (csv, s) => {
    assert.equal((await s.edit("Alfa", "autor", "")).kind, "committed");
    assert.equal(readFileSync(csv, "utf8"), '@document-title,autor,tags\nAlfa,,"[""x""]"\nBeta,Dois,\n');
    writeFileSync(csv, '@document-title,autor,tags\nAlfa,,"[""x""]"\nBeta,Outro,\n');
    const r = await s.edit("Beta", "autor", "Meu");
    assert.equal(r.kind, "choose");
    if (r.kind !== "choose") return;
    assert.equal((await s.writeChosen({ ...r.choice, mine: "" })).kind, "committed");
    // A coluna que fica toda vazia sai do cabeçalho (S-27).
    assert.equal(readFileSync(csv, "utf8"), '@document-title,tags\nAlfa,"[""x""]"\nBeta,\n');
  });
});

test("cabeçalho trocado por fora: a edição e o apagar são recusados, sem recriar a coluna (D-034)", { skip }, async () => {
  await withCsv(NAMED, async (csv, s) => {
    const renamed = '@document-title,escritor,tags\nAlfa,Um,"[""x""]"\nBeta,Dois,\n';
    writeFileSync(csv, renamed);
    const r = await s.edit("Alfa", "autor", "Outro");
    assert.ok(r.kind === "refused" && r.code === "fields_changed" && r.message === "escritor, tags", JSON.stringify(r));
    const d = await s.deleteRow("Beta");
    assert.ok(d.kind === "refused" && d.code === "fields_changed", JSON.stringify(d));
    // Toda gravação leva as colunas lidas (D-076): a linha nova e o apagar da coluna também.
    const a = await s.addRow("Gama", { autor: "Três" });
    assert.ok(a.kind === "refused" && a.code === "fields_changed", JSON.stringify(a));
    const c = await s.deleteColumn("tags");
    assert.ok(c.kind === "refused" && c.code === "fields_changed", JSON.stringify(c));
    assert.equal(readFileSync(csv, "utf8"), renamed);
    await s.load();
    assert.equal((await s.edit("Alfa", "escritor", "Outro")).kind, "committed");
    assert.equal((await s.edit("Alfa", "nova", "v")).kind, "committed", "a coluna de intenção segue possível");
  });
});

test("renomear a coluna pelo collection.field; desfazer traz a operação; o nome de outra coluna é recusado (D-041)", { skip }, async () => {
  await withCsv(NAMED, async (csv, s) => {
    const r = await s.renameColumn("autor", "escritor");
    assert.equal(r.kind, "committed", JSON.stringify(r));
    assert.equal(readFileSync(csv, "utf8"), '@document-title,escritor,tags\nAlfa,Um,"[""x""]"\nBeta,Dois,\n');
    await s.load();
    assert.equal((await s.renameColumn("escritor", "tags")).kind, "refused");
    const u = await s.undo();
    assert.ok(u.kind === "committed" && u.op?.action === "rename_column" && u.op.key === "autor" && u.op.column === "escritor", JSON.stringify(u));
    assert.equal(readFileSync(csv, "utf8"), NAMED);
    const again = await s.redo();
    assert.ok(again.kind === "committed" && again.op?.action === "rename_column");
    assert.match(readFileSync(csv, "utf8"), /^@document-title,escritor,tags/);
  });
});

test("o lote do colar e do preencher: várias linhas numa operação, um desfazer (D-044)", { skip }, async () => {
  await withCsv(NAMED, async (csv, s) => {
    const r = await s.editBatch([
      { key: "Alfa", column: "autor", value: "Novo" },
      { key: "Beta", column: "autor", value: null },
      { key: "Beta", column: "tags", value: ["y", "z"] },
    ]);
    assert.equal(r.kind, "committed", JSON.stringify(r));
    assert.equal(readFileSync(csv, "utf8"), '@document-title,autor,tags\nAlfa,Novo,"[""x""]"\nBeta,,"[""y"", ""z""]"\n');
    const after = await s.load();
    assert.ok(after.kind === "ok" && after.changed.length === 0, "o próprio lote não é destacado");
    assert.equal((await s.undo()).kind, "committed");
    assert.equal(readFileSync(csv, "utf8"), NAMED);
  });
});

test("nome repetido: grava a linha certa pela ref do número (D-047)", { skip }, async () => {
  await withCsv("@document-title,autor\nAlfa,Um\nalfa,Dois\n", async (csv, s) => {
    assert.deepEqual(s.table!.keys, ["#2", "#3"]);
    assert.deepEqual(s.table!.titles, ["Alfa", "alfa"]);
    assert.equal((await s.edit("#3", "autor", "Três")).kind, "committed");
    assert.equal(readFileSync(csv, "utf8"), "@document-title,autor\nAlfa,Um\nalfa,Três\n");
  });
});

test("a releitura lê só o fim quando o arquivo só cresceu; a edição acima lê tudo (D-048)", { skip }, async () => {
  await withCsv("@document-title,a\nAlfa,1\nBeta,2\n", async (csv, s) => {
    await s.stateSettled();
    appendFileSync(csv, "Gama,3\n");
    const r1 = await s.load();
    assert.ok(r1.kind === "ok" && r1.tail === true);
    assert.deepEqual(s.table!.keys, ["Alfa", "Beta", "Gama"]);
    assert.deepEqual(r1.kind === "ok" && r1.changed, ["Gama"]);
    await s.stateSettled();
    writeFileSync(csv, "@document-title,a\nAlfa,9\nBeta,2\nGama,3\nDelta,4\n");
    const r2 = await s.load();
    assert.ok(r2.kind === "ok" && !r2.tail, "a célula editada acima obriga a leitura inteira");
    assert.equal(s.table!.values[0]![0], "9");
    await s.stateSettled();
    appendFileSync(csv, "alfa,5\n");
    const r3 = await s.load();
    assert.ok(r3.kind === "ok" && !r3.tail, "o nome repetido lê tudo");
    assert.deepEqual(s.table!.keys, ["#2", "Beta", "Gama", "Delta", "#6"]);
    await s.stateSettled();
    assert.equal((await s.edit("Beta", "a", "7")).kind, "committed");
    appendFileSync(csv, "Epsilon,8\n");
    const r4 = await s.load();
    assert.ok(r4.kind === "ok" && !r4.tail, "depois da gravação própria, a releitura é inteira");
  });
});

test("as linhas novas do colar: um lote, um desfazer; a releitura lê só o fim (D-049)", { skip }, async () => {
  await withCsv("a,b\n1,2\n", async (csv, s) => {
    await s.stateSettled();
    const r = await s.addRows([{ a: "3", b: "4" }, { b: ["x", "y"] }]);
    assert.equal(r.kind, "committed");
    assert.equal(readFileSync(csv, "utf8"), 'a,b\n1,2\n3,4\n,"[""x"", ""y""]"\n');
    const l = await s.load();
    assert.ok(l.kind === "ok" && l.tail === true && l.changed.length === 0, "as linhas próprias não são de fora");
    assert.deepEqual(s.table!.keys, ["2", "3", "4"]);
    assert.equal((await s.undo()).kind, "committed");
    assert.equal(readFileSync(csv, "utf8"), "a,b\n1,2\n");
  });
});

test("num CSV com nomes, as linhas novas do colar nascem sem nome; a releitura lê só o fim (DEC-56)", { skip }, async () => {
  await withCsv("@document-title,a\nAlfa,1\n", async (csv, s) => {
    await s.stateSettled();
    assert.equal((await s.addRows([{ a: "2" }, { a: "3" }])).kind, "committed");
    assert.equal(readFileSync(csv, "utf8"), "@document-title,a\nAlfa,1\n,2\n,3\n");
    const l = await s.load();
    assert.ok(l.kind === "ok" && l.tail === true);
    assert.deepEqual(s.table!.keys, ["Alfa", "#3", "#4"]);
    assert.equal((await s.renameRow("#3", "Beta")).kind, "committed");
    assert.equal(readFileSync(csv, "utf8"), "@document-title,a\nAlfa,1\nBeta,2\n,3\n");
  });
});

