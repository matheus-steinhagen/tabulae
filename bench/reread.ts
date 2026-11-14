/**
 * bench/reread.ts
 *
 * O QUE É
 * A medição da releitura (P-21, D-048): em CSVs gerados de 5 mil e 30 mil
 * linhas, o tempo da leitura inteira, o da releitura só do fim depois de uma
 * linha acrescentada, e o da releitura em que o atalho é recusado (uma
 * célula editada acima), pela CsvSession e pelo incisa real (fora do
 * Flatpak).
 *
 * POR QUE EXISTE
 * A P-21 pedia a medição no Celeron antes (PF-07); os números são gerados
 * por script, nunca digitados.
 *
 * CONTRATO
 * - npm run bench:reread [-- --reps=N] grava
 *   bench/results/<cpu>-<data>-reread.json e imprime o resumo.
 *
 * DEPENDÊNCIAS
 * Pode importar: core/csvSession, incisa/manifest (e bench/data, os CSVs)
 * Não pode importar: obsidian
 *
 * TESTES
 * Sem teste automático: é a própria medição. Conferida rodando com --reps=1.
 *
 * REFERÊNCIAS
 * Especificação, seção 1.9. D-048.
 *
 * NOTAS PARA IA
 * O estado do incisa vai para a pasta da medição (XDG_STATE_HOME), nunca para
 * o estado real.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { cpus, homedir } from "node:os";
import { join } from "node:path";
import { CsvSession } from "../src/core/csvSession.js";
import { readManifest } from "../src/incisa/manifest.js";
import { expensesCsv } from "./data.js";

const INCISA = process.env.TABULAE_INCISA ?? join(homedir(), "dev/incisa/.venv/bin/incisa");
const reps = Number(process.argv.find((a) => a.startsWith("--reps="))?.slice(7) ?? 5);
const ROWS = [5000, 30000];

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return Number(s[Math.floor(s.length / 2)]!.toFixed(1));
}

async function measure(rows: number) {
  const dir = mkdtempSync(join(homedir(), ".tabulae-reread-"));
  try {
    const csv = join(dir, "Gastos.csv");
    writeFileSync(csv, expensesCsv(rows));
    const full: number[] = [];
    const tail: number[] = [];
    const fallback: number[] = [];
    for (let i = 0; i < reps; i++) {
      writeFileSync(csv, expensesCsv(rows));
      const session = new CsvSession(csv, { executable: INCISA, env: { ...process.env, XDG_STATE_HOME: join(dir, "state") } });
      const a = await session.load();
      if (a.kind !== "ok") throw new Error(a.code);
      full.push(a.timings.totalMs);
      await session.stateSettled();
      appendFileSync(csv, `extra-${i},casa,1.50,2026-12-31,nota extra\n`);
      const b = await session.load();
      if (b.kind !== "ok" || !b.tail) throw new Error("a releitura não foi só do fim");
      tail.push(b.timings.totalMs);
      await session.stateSettled();
      // Uma célula editada acima: o after recusa, e a releitura é inteira (o custo do atalho que falha).
      writeFileSync(csv, expensesCsv(rows).replace("nota de teste 1\n", "nota mudada\n"));
      const t0 = performance.now();
      const c = await session.load();
      if (c.kind !== "ok" || c.tail) throw new Error("a edição acima não leu tudo");
      fallback.push(performance.now() - t0);
    }
    return { rows, fullMs: median(full), tailMs: median(tail), fallbackMs: median(fallback) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const manifest = await readManifest(INCISA);
const results = [];
for (const rows of ROWS) {
  const r = await measure(rows);
  results.push(r);
  console.log(`${rows} linhas: leitura inteira ${r.fullMs} ms, só o fim ${r.tailMs} ms, atalho recusado + inteira ${r.fallbackMs} ms`);
}
const cpu = (cpus()[0]?.model ?? "cpu").toLowerCase().replace(/\(r\)|\(tm\)|cpu|@.*$/g, "").trim().replace(/[^a-z0-9]+/g, "-");
mkdirSync("bench/results", { recursive: true });
const file = `bench/results/${cpu}-${new Date().toISOString().slice(0, 10)}-reread.json`;
writeFileSync(file, JSON.stringify({ date: new Date().toISOString(), cpu: cpus()[0]?.model, node: process.versions.node, incisa: manifest.ok ? manifest.manifest.version : "desconhecida", reps, mode: "direct", results }, null, 2) + "\n");
console.log(`→ ${file}`);
