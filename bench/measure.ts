/**
 * bench/measure.ts
 *
 * O QUE É
 * A medição da fase 1: quanto custa abrir (record.query) e editar uma célula
 * (record.edit) pelo incisa, com CSVs gerados de 50, 1 mil, 5 mil e 30 mil
 * linhas, fora e dentro do Flatpak, contra as metas da DEC-42.
 *
 * POR QUE EXISTE
 * O PF-07 é o maior risco medido do diário, e a DEC-42 transformou as metas
 * em números. Os números são gerados por script, nunca digitados (CLAUDE.md).
 *
 * CONTRATO
 * - node .build/bench/measure.js [--reps N] [--sizes 50,1000] [--mode
 *   direct|flatpak|both] [--label texto]
 * - Gera os CSVs numa pasta nova em ~/.cache (o Flatpak do Obsidian só vê a
 *   pasta pessoal) e a apaga no fim; nunca lê um CSV real.
 * - Grava bench/results/<cpu>-<data>-<modo>[-label].json e imprime o resumo.
 * - No modo flatpak, desconta a mediana de um `flatpak run` vazio e marca o
 *   resultado como estimativa (D-007).
 *
 * DEPENDÊNCIAS
 * Pode importar: incisa/transport, incisa/manifest (e bench/data, os CSVs)
 * Não pode importar: obsidian
 *
 * TESTES
 * Sem teste automático: é a própria medição. Conferida rodando com --reps 2.
 *
 * REFERÊNCIAS
 * Especificação, seção 1.9. D-005, D-007.
 *
 * NOTAS PARA IA
 * O flatpak run troca o XDG_STATE_HOME pelo da caixa de areia do Obsidian;
 * por isso a medição passa --env=XDG_STATE_HOME para a pasta da medição,
 * para nunca escrever no estado real.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o CSV de 50 linhas usa as metas de 1 mil. Por quê: a
 *   DEC-42 não tem coluna menor, e 50 linhas é o caso de quem vive pelo
 *   Alfred (rodada 8). Status: ativa.
 */

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { cpus, homedir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import { callIncisa, type CallOptions } from "../src/incisa/transport.js";
import { readManifest } from "../src/incisa/manifest.js";
import { expensesCsv } from "./data.js";

const INCISA = process.env.TABULARIUM_INCISA ?? "/home/steinfer/dev/incisa/.venv/bin/incisa";
const FLATPAK_APP = "md.obsidian.Obsidian";

/** Metas da DEC-42, em milissegundos, pela mediana; o p95 pode ir ao dobro. */
const TARGETS: Record<"open" | "edit", Record<number, number>> = {
  open: { 1000: 1000, 5000: 2000, 30000: 5000 },
  edit: { 1000: 500, 5000: 1000, 30000: 2000 },
};

function targetFor(action: "open" | "edit", size: number): number {
  const table = TARGETS[action];
  const key = [1000, 5000, 30000].find((k) => size <= k) ?? 30000;
  return table[key]!;
}

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1]! : fallback;
}

const reps = Number(arg("reps", "30"));
const sizes = arg("sizes", "50,1000,5000,30000").split(",").map(Number);
const modeArg = arg("mode", "both");
const label = arg("label", "");
const modes = modeArg === "both" ? (["direct", "flatpak"] as const) : ([modeArg] as ("direct" | "flatpak")[]);

function stats(values: number[]) {
  const s = [...values].sort((a, b) => a - b);
  const at = (q: number) => s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)]!;
  return { n: s.length, median: at(0.5), p95: at(0.95), min: s[0]!, max: s[s.length - 1]! };
}

function flatpakBaseline(state: string): number {
  const times: number[] = [];
  for (let i = 0; i < Math.min(reps, 10); i++) {
    const t = performance.now();
    spawnSync("flatpak", ["run", `--env=XDG_STATE_HOME=${state}`, "--command=true", FLATPAK_APP]);
    times.push(performance.now() - t);
  }
  return stats(times).median;
}

async function measure(mode: "direct" | "flatpak") {
  const dir = mkdtempSync(join(homedir(), ".cache", "tabularium-bench-"));
  const state = join(dir, "state");
  mkdirSync(state, { recursive: true });
  const env = { ...process.env, XDG_STATE_HOME: state };
  const base: Omit<CallOptions, "effect"> =
    mode === "direct"
      ? { executable: INCISA, env }
      : { executable: INCISA, env, commandPrefix: ["flatpak", "run", `--env=XDG_STATE_HOME=${state}`, `--command=${INCISA}`, FLATPAK_APP] };
  const baseline = mode === "flatpak" ? flatpakBaseline(state) : 0;
  const results: Record<string, unknown>[] = [];
  try {
    for (const size of sizes) {
      const csv = join(dir, `Gastos-${size}.csv`);
      writeFileSync(csv, expensesCsv(size));
      const target = { collection: csv };
      const open = { total: [] as number[], process: [] as number[], parse: [] as number[] };
      const edit = [] as number[];
      const hashes = new Map<string, string>();
      let failures = 0;
      for (let i = 0; i < reps; i++) {
        const q = await callIncisa("record.query", { target }, { ...base, effect: "read" });
        if (q.kind !== "response" || q.response.status !== "ok") {
          failures++;
          continue;
        }
        open.total.push(q.timings.totalMs - baseline);
        open.process.push(q.timings.processMs - baseline);
        open.parse.push(q.timings.parseMs);
        const records = (q.response.data?.records ?? []) as { ref: string; hash: string }[];
        for (const r of records) hashes.set(r.ref, r.hash);
        const ref = i % 2 === 0 ? `${csv}:2` : `${csv}:${size + 1}`;
        const value = i % 4 < 2 ? "1.00" : "2.00";
        const e = await callIncisa("record.edit", { target, ref, expected_current_hash: hashes.get(ref), set: { valor: value } }, { ...base, effect: "write" });
        if (e.kind !== "response" || e.response.status !== "committed") {
          failures++;
          continue;
        }
        edit.push(e.timings.totalMs - baseline);
      }
      const row = {
        size,
        open: { total: stats(open.total), incisa: stats(open.process), jsonParse: stats(open.parse), targetMs: targetFor("open", size) },
        edit: { total: stats(edit), targetMs: targetFor("edit", size) },
        failures,
      };
      results.push(row);
      const ok = (a: "open" | "edit", s: { median: number; p95: number }, t: number) => (s.median <= t && s.p95 <= 2 * t ? "cumpre" : "NÃO cumpre");
      console.log(
        `[${mode}] ${String(size).padStart(5)} linhas | abrir: mediana ${row.open.total.median.toFixed(0)} ms, p95 ${row.open.total.p95.toFixed(0)} (parse ${row.open.jsonParse.median.toFixed(1)}) meta ${row.open.targetMs} → ${ok("open", row.open.total, row.open.targetMs)} | editar: mediana ${row.edit.total.median.toFixed(0)} ms, p95 ${row.edit.total.p95.toFixed(0)} meta ${row.edit.targetMs} → ${ok("edit", row.edit.total, row.edit.targetMs)} | falhas ${failures}`,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return { mode, baselineMs: baseline, estimate: mode === "flatpak", results };
}

async function main() {
  const manifest = await readManifest(INCISA);
  const cpu = (cpus()[0]?.model ?? "cpu").toLowerCase().replace(/\(r\)|\(tm\)|cpu|@.*$/g, "").trim().replace(/[^a-z0-9]+/g, "-");
  const date = new Date().toISOString().slice(0, 10);
  mkdirSync("bench/results", { recursive: true });
  for (const mode of modes) {
    const run = await measure(mode);
    const out = {
      date: new Date().toISOString(),
      cpu: cpus()[0]?.model,
      node: process.versions.node,
      incisa: manifest.ok ? manifest.manifest.version : "desconhecida",
      reps,
      label,
      benchRssMb: Math.round(process.memoryUsage().rss / 1048576),
      ...run,
    };
    const file = `bench/results/${cpu}-${date}-${mode}${label ? "-" + label : ""}.json`;
    writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
    console.log(`→ ${file}${run.estimate ? ` (estimativa: descontado o flatpak run vazio, ${run.baselineMs.toFixed(0)} ms)` : ""}`);
  }
}

await main();
