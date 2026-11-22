/**
 * bench/measure.ts
 *
 * O QUE É
 * A medição do lado dos dados (D-080): em CSVs gerados de 5 mil e 30 mil
 * linhas, o tempo da leitura inteira (decodificar, cortar, montar as
 * colunas), o da releitura só do fim depois de uma linha acrescentada, o da
 * releitura inteira com uma célula mudada acima e o de uma edição gravada
 * (aplicar, escrever o texto inteiro, codificar), pela CsvSession, com o
 * arquivo em memória.
 *
 * POR QUE EXISTE
 * Os números são gerados por script, nunca digitados; o arquivo em memória
 * isola o custo da sessão do custo do disco, que é do Obsidian.
 *
 * CONTRATO
 * - npm run bench [-- --reps=N] grava
 *   bench/results/<cpu>-<data>-session.json e imprime o resumo.
 *
 * DEPENDÊNCIAS
 * Pode importar: data/session (e bench/data, os CSVs)
 * Não pode importar: obsidian
 *
 * TESTES
 * Sem teste automático: é a própria medição. Conferida rodando com --reps=1.
 *
 * REFERÊNCIAS
 * Especificação, seção 1.9. D-048, D-080.
 *
 * NOTAS PARA IA
 * Rode no Celeron, com a máquina parada; o número final é o dela.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { CsvSession, type CsvFile } from "../src/data/session.js";
import { expensesCsv } from "./data.js";

const reps = Number(process.argv.find((a) => a.startsWith("--reps="))?.slice(7) ?? 5);
const ROWS = [5000, 30000];
const encoder = new TextEncoder();

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return Number(s[Math.floor(s.length / 2)]!.toFixed(1));
}

/** O arquivo em memória: o carimbo muda a cada escrita. */
function memory(text: string) {
  let bytes: Uint8Array = encoder.encode(text);
  let version = 1;
  const io: CsvFile = {
    stamp: async () => String(version),
    read: async () => ({ bytes, stamp: String(version) }),
    write: async (next, expected) => {
      if (expected !== String(version)) return "changed";
      bytes = next;
      return String(++version);
    },
  };
  return { io, outside: (next: string) => ((bytes = encoder.encode(next)), version++) };
}

async function timed(run: () => Promise<unknown>): Promise<number> {
  const t0 = performance.now();
  await run();
  return performance.now() - t0;
}

async function measure(rows: number) {
  const text = expensesCsv(rows);
  const r = { full: [] as number[], tail: [] as number[], changed: [] as number[], edit: [] as number[] };
  for (let i = 0; i < reps; i++) {
    const file = memory(text);
    const session = new CsvSession(file.io);
    r.full.push(await timed(() => session.load()));
    file.outside(`${text}extra-${i},casa,1.50,2026-12-31,nota extra\n`);
    r.tail.push(await timed(() => session.load()));
    file.outside(text.replace("nota de teste 1\n", "nota mudada\n"));
    r.changed.push(await timed(() => session.load()));
    const id = session.table!.ids[Math.floor(rows / 2)]!;
    r.edit.push(await timed(() => session.edit(id, "nota", `editada ${i}`)));
  }
  return { rows, fullMs: median(r.full), tailMs: median(r.tail), changedMs: median(r.changed), editMs: median(r.edit) };
}

const results = [];
for (const rows of ROWS) {
  const r = await measure(rows);
  results.push(r);
  console.log(`${rows} linhas: leitura ${r.fullMs} ms, só o fim ${r.tailMs} ms, mudada acima ${r.changedMs} ms, edição gravada ${r.editMs} ms`);
}
const cpu = (cpus()[0]?.model ?? "cpu").toLowerCase().replace(/\(r\)|\(tm\)|cpu|@.*$/g, "").trim().replace(/[^a-z0-9]+/g, "-");
mkdirSync("bench/results", { recursive: true });
const out = `bench/results/${cpu}-${new Date().toISOString().slice(0, 10)}-session.json`;
writeFileSync(out, JSON.stringify({ date: new Date().toISOString(), cpu: cpus()[0]?.model, node: process.versions.node, reps, results }, null, 2) + "\n");
console.log(`→ ${out}`);
