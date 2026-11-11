/**
 * src/plugin/measure.ts
 *
 * O QUE É
 * A medição dentro do Obsidian: reabre o CSV da visualização ativa N vezes e edita
 * uma célula N vezes, medindo à parte o incisa, a montagem das colunas e o
 * desenho; o plugin acrescenta o resultado a .tabulae-medicao.jsonl na
 * vault (uma linha por medição, um CSV por vez).
 *
 * POR QUE EXISTE
 * O Electron não roda como Node (D-007): o custo de ponta a ponta do PF-07
 * (subir o incisa, ler, desenhar, gravar, mostrar o valor relido) só se mede
 * no Obsidian real (especificação 2.9, D-014).
 *
 * CONTRATO
 * - measureView(view, reps) devolve o resultado (estatísticas por etapa);
 *   desliga a releitura automática durante a medição e a religa no fim.
 * - A edição alterna dois valores na primeira célula editável da primeira
 *   linha e, no fim, grava de volta o valor original (fora da conta).
 * - Só deve rodar na vault de teste (D-014); o comando avisa isso no nome.
 * - failureCodes diz o motivo de cada falha (o código do incisa ou o tipo
 *   do resultado).
 * - Se a visualização trocar de arquivo no meio, a medição para e devolve null
 *   (nada é gravado): os números seriam de dois arquivos.
 *
 * DEPENDÊNCIAS
 * Pode importar: plugin/gridView, grid/table
 * Não pode importar: incisa/transport
 *
 * TESTES
 * Sem teste automático: é a própria medição (aceite da fase 2, item 4).
 *
 * REFERÊNCIAS
 * Especificação, seção 2.9. D-014.
 *
 * NOTAS PARA IA
 * "Até mostrar o valor relido" é a gravação mais a releitura e o desenho;
 * a releitura automática pelo modify fica desligada para não medir duas.
 * Os valores gravados ("1", "2") são dados de teste, não texto da tela.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): mediana e p95 como na fase 1. Por quê: comparar com a
 *   S-23 pela mesma régua. Status: ativa.
 * L-03 (2026-11-11): devolver o valor original no fim. Por quê: o Stein viu
 *   a célula ficar com "1" ou "2" depois da medição. Status: ativa.
 * L-02 (2026-11-11): parar quando a visualização troca de arquivo. Por quê: na
 *   primeira rodada do Stein, a de 30 mil linhas leva uns 4 minutos e a
 *   troca de aba no meio fazia medir outro arquivo. Status: ativa.
 */

import type { GridView } from "./gridView.js";
import { isList, rowCount } from "../grid/table.js";

export interface Stats {
  n: number;
  median: number;
  p95: number;
  min: number;
  max: number;
}

export function stats(values: number[]): Stats {
  const s = [...values].sort((a, b) => a - b);
  if (s.length === 0) return { n: 0, median: NaN, p95: NaN, min: NaN, max: NaN };
  const at = (q: number) => s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)]!;
  return { n: s.length, median: at(0.5), p95: at(0.95), min: s[0]!, max: s[s.length - 1]! };
}

export async function measureView(view: GridView, reps: number): Promise<Record<string, unknown> | null> {
  const file = view.file;
  const moved = () => view.file !== file;
  const open = { total: [] as number[], incisa: [] as number[], fields: [] as number[], build: [] as number[], paint: [] as number[] };
  const edit = { write: [] as number[], untilShown: [] as number[] };
  let failures = 0;
  const failureCodes: string[] = [];
  view.suspendAutoReload = true;
  try {
    for (let i = 0; i < reps; i++) {
      if (moved()) return null;
      const start = performance.now();
      const r = await view.reload();
      if (!r || r.kind !== "ok") {
        failures++;
        failureCodes.push(r ? (r.kind === "error" ? r.code : r.kind) : "no_session");
        continue;
      }
      const paintStart = performance.now();
      await view.firstPaint();
      const end = performance.now();
      open.total.push(end - start);
      open.incisa.push(r.timings.queryMs);
      open.fields.push(r.timings.fieldsMs);
      open.build.push(r.timings.buildMs);
      open.paint.push(end - paintStart);
    }
    const table = view.session?.table;
    const col = table ? table.columns.findIndex((_, c) => !isList(table, 0, c)) : -1;
    if (table && rowCount(table) > 0 && col >= 0) {
      const original = table.values[col]![0]!;
      for (let i = 0; i < reps; i++) {
        if (moved()) return null;
        const start = performance.now();
        const e = await view.editCell(0, table.columns[col]!, i % 2 === 0 ? "1" : "2");
        if (!e || e.kind !== "committed") {
          failures++;
          failureCodes.push(!e ? "no_session" : e.kind === "refused" || e.kind === "error" ? `${e.kind}:${e.code}` : e.kind);
          continue;
        }
        edit.write.push(e.totalMs);
        await view.reload();
        await view.firstPaint();
        edit.untilShown.push(performance.now() - start);
      }
      if (!moved()) await view.editCell(0, table.columns[col]!, original);
    }
  } finally {
    view.suspendAutoReload = false;
  }
  if (moved()) return null;
  const s = view.session?.table;
  return {
    date: new Date().toISOString(),
    file: view.file?.path,
    rows: s ? rowCount(s) : 0,
    columns: s ? s.columns.length : 0,
    reps,
    failures,
    failureCodes,
    open: Object.fromEntries(Object.entries(open).map(([k, v]) => [k, stats(v)])),
    edit: Object.fromEntries(Object.entries(edit).map(([k, v]) => [k, stats(v)])),
    userAgent: navigator.userAgent,
  };
}
