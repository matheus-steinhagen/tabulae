/**
 * bench/formulas.ts
 *
 * O QUE É
 * A medição do motor das fórmulas: o tempo de carregar o motor, de calcular
 * as colunas de fórmula de uma leitura, de ler os valores para a tela e de
 * calcular um rodapé, e a memória, com 1 mil, 5 mil e 30 mil linhas.
 *
 * POR QUE EXISTE
 * ARQ-09 pede o tempo e a memória do motor no Celeron com 30 mil linhas;
 * os números são gerados por script, nunca digitados (CLAUDE.md). P-15.
 *
 * CONTRATO
 * - npm run bench:formulas [-- --reps=N]: grava
 *   bench/results/<cpu>-<data>-formulas.json e imprime o resumo.
 * - Os dados são os da medição (expensesCsv), lidos em memória sem o incisa
 *   (o custo da leitura é o da S-23/S-26; aqui só o do motor).
 * - Três colunas de fórmula por linha (conta, SE com texto, ANO de data) e
 *   o rodapé SUM([valor]), sobre todas as linhas.
 *
 * DEPENDÊNCIAS
 * Pode importar: formula/load, formula/engine, grid/table
 * Não pode importar: obsidian
 *
 * TESTES
 * Sem teste: é a medição.
 *
 * REFERÊNCIAS
 * Especificação, seção 6.5. D-029.
 *
 * NOTAS PARA IA
 * Roda com --expose-gc para a memória ser medida depois de uma coleta.
 * Rodar duas vezes na mesma máquina antes de comparar máquinas.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { cpus } from "node:os";
import { mkdirSync, writeFileSync } from "node:fs";
import { buildTable, type IncisaRecord, type Table } from "../src/grid/table.js";
import { expensesCsv } from "./data.js";

const reps = Number(process.argv.find((a) => a.startsWith("--reps="))?.slice(7) ?? 5);
const gc = (globalThis as { gc?: () => void }).gc;
const now = () => performance.now();

function table(rows: number): Table {
  const [header, ...lines] = expensesCsv(rows).trim().split("\n");
  const columns = header!.split(",");
  const records: IncisaRecord[] = lines.map((line, i) => {
    const cells = line.split(",");
    return { ref: `/b/Gastos.csv:${i + 2}`, hash: String(i), fields: Object.fromEntries(columns.map((c, k) => [c, cells[k]!])) };
  });
  return buildTable("/b/Gastos.csv", columns, records);
}

function stats(values: number[]) {
  const s = [...values].sort((a, b) => a - b);
  return { median: Number(s[Math.floor(s.length / 2)]!.toFixed(1)), max: Number(s[s.length - 1]!.toFixed(1)) };
}

const heapMb = () => {
  gc?.();
  return process.memoryUsage().heapUsed / 1048576;
};

const t0 = now();
const { loadEngine } = await import("../src/formula/load.js");
const engine = await loadEngine();
const loadMs = Number((now() - t0).toFixed(1));

const formulas = [
  { name: "dobro", formula: "[@valor]*2" },
  { name: "faixa", formula: 'IF([@valor]>500;"alto";"baixo")' },
  { name: "ano", formula: "YEAR([@data])" },
];
const texts = { yes: "V", no: "F" };
const results = [];
for (const size of [1000, 5000, 30000]) {
  const t = table(size);
  const all = Array.from({ length: size }, (_, i) => i);
  const build: number[] = [];
  const read: number[] = [];
  const footer: number[] = [];
  let memory = 0;
  for (let r = 0; r < reps; r++) {
    const before = heapMb();
    let a = now();
    const sheet = engine.FormulaSheet.build(t, formulas);
    build.push(now() - a);
    memory = Math.max(memory, heapMb() - before);
    a = now();
    for (let row = 0; row < size; row++) for (let k = 0; k < formulas.length; k++) engine.display(sheet.value(row, k), texts);
    read.push(now() - a);
    a = now();
    engine.footerValue(t, all, "SUM([valor])", [], () => "");
    footer.push(now() - a);
    sheet.destroy();
  }
  const row = { rows: size, formulas: formulas.length, buildMs: stats(build), readAllMs: stats(read), footerMs: stats(footer), heapMb: Number(memory.toFixed(1)) };
  results.push(row);
  console.log(`${String(size).padStart(5)} linhas | calcular: mediana ${row.buildMs.median} ms (máx ${row.buildMs.max}) | ler tudo: ${row.readAllMs.median} ms | rodapé: ${row.footerMs.median} ms | memória ~${row.heapMb} MB`);
}

const cpu = (cpus()[0]?.model ?? "cpu").toLowerCase().replace(/\(r\)|\(tm\)|cpu|@.*$/g, "").trim().replace(/[^a-z0-9]+/g, "-");
const date = new Date().toISOString().slice(0, 10);
mkdirSync("bench/results", { recursive: true });
const file = `bench/results/${cpu}-${date}-formulas.json`;
writeFileSync(file, JSON.stringify({ date: new Date().toISOString(), cpu: cpus()[0]?.model, node: process.versions.node, hyperformula: "3.5.0", reps, gc: gc !== undefined, engineLoadMs: loadMs, results }, null, 2) + "\n");
console.log(`carregar o motor: ${loadMs} ms → ${file}`);
