// O roteiro das gravações de fora da sondagem (especificação 2.8, D-013).
// Uso: node scripts/probe-writes.mjs <vault de teste>, com o Livros.csv aberto
// na grade. Cada passo muda uma linha diferente, espera 4 s e anota a hora em
// .tabularium-sondagem-escritas.jsonl, para casar com o .tabularium-sondagem.jsonl.
// Recusa uma pasta que não foi montada pelo npm run vault (nunca a vault real).
// Os passos dependem do Livros.csv original: se ele foi mudado (pela grade, por
// um editor de texto ou por uma rodada anterior), o roteiro recusa e pede
// --reset, que o regrava com os dados inventados de bench/data.ts; reabra o
// Livros.csv na grade depois (reabrir zera os destaques) e rode sem --reset.
// Cada passo confere que a mudança aconteceu; nada falha calado.
import { appendFileSync, existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";

const vault = process.argv[2];
const reset = process.argv.includes("--reset");
if (!vault || !vault.includes("tabularium-vault-") || !existsSync(join(vault, "Leia-me.md"))) {
  console.error("uso: node scripts/probe-writes.mjs <vault de teste montada por npm run vault> [--reset]");
  process.exit(2);
}
const incisa = process.env.TABULARIUM_INCISA ?? join(homedir(), ".local", "bin", "incisa");
const csv = join(vault, "Livros.csv");
const probeData = join(vault, ".obsidian", "plugins", "tabularium-sondagem", "data.json");
const log = join(vault, ".tabularium-sondagem-escritas.jsonl");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const note = (step) => {
  appendFileSync(log, JSON.stringify({ at: new Date().toISOString(), step }) + "\n");
  console.log(new Date().toISOString(), step);
};
// O mesmo estado isolado que o plugin usa na vault de teste (D-015).
const env = { ...process.env, XDG_STATE_HOME: join(vault, ".incisa-state") };
const call = (capability, params) =>
  JSON.parse(execFileSync(incisa, ["--protocol"], { env, input: JSON.stringify({ contract_version: 1, request_id: randomUUID(), caller: { id: "tabularium" }, capability, params }) }).toString());
const replaceText = (from, to) => {
  const text = readFileSync(csv, "utf8");
  if (!text.includes(from)) throw new Error(`o Livros.csv não tem "${from}": rode com --reset`);
  return text.replace(from, to);
};

const dataModule = new URL("../.build/bench/data.js", import.meta.url);
if (!existsSync(dataModule)) {
  console.error("falta .build/bench/data.js: rode npm run vault -- <vault> (ou npm run build:test)");
  process.exit(2);
}
const { booksCsv } = await import(dataModule.href);
if (reset) {
  writeFileSync(csv, booksCsv());
  console.log("Livros.csv restaurado; reabra-o na grade e rode o roteiro sem --reset.");
  process.exit(0);
}
if (readFileSync(csv, "utf8") !== booksCsv()) {
  console.error("o Livros.csv não é o original (foi editado); rode com --reset, reabra-o na grade e rode de novo.");
  process.exit(2);
}

const steps = [
  ["incisa: record.edit no Livro Alfa (ano)", () => {
    const records = call("record.query", { target: { collection: csv } }).data.records;
    const alfa = records.find((r) => r.ref.endsWith("/Livro Alfa"));
    if (!alfa) throw new Error("o Livros.csv não tem o Livro Alfa: rode com --reset");
    const r = call("record.edit", { target: { collection: csv }, ref: alfa.ref, expected_current_hash: alfa.hash, set: { ano: "1966" } });
    if (r.status !== "committed") throw new Error(JSON.stringify(r));
  }],
  ["regravação no lugar: Livro Beta (autor)", () => writeFileSync(csv, replaceText("Autor Dois", "Autor Dois B"))],
  ["troca de arquivo (como o Syncthing): Livro Gama (autor)", () => {
    const tmp = join(vault, ".syncthing.Livros.csv.tmp");
    writeFileSync(tmp, replaceText("Autor Tres", "Autor Tres G"));
    renameSync(tmp, csv);
  }],
  ["troca com trava (como o LibreOffice): Livro Delta (autor)", () => {
    const lock = join(vault, ".~lock.Livros.csv#");
    writeFileSync(lock, "sondagem\n");
    const tmp = join(vault, "lu1234.tmp");
    writeFileSync(tmp, replaceText("Autor Quatro", "Autor Quatro D"));
    renameSync(tmp, csv);
    unlinkSync(lock);
  }],
  ["troca do data.json da sondagem (como o Syncthing)", () => {
    const tmp = probeData + ".tmp";
    writeFileSync(tmp, JSON.stringify({ trocadoEm: new Date().toISOString() }));
    renameSync(tmp, probeData);
  }],
  ["regravação no lugar do data.json da sondagem", () => writeFileSync(probeData, JSON.stringify({ regravadoEm: new Date().toISOString() }))],
];

for (const [step, run] of steps) {
  run();
  note(step);
  await sleep(4000);
}
note("fim");
