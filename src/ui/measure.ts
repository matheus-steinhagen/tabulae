/**
 * src/ui/measure.ts
 *
 * O QUE É
 * A medição dentro do Obsidian: lê o CSV da visualização ativa N vezes (do
 * disco até a tabela montada), desenha N vezes e edita uma célula N vezes,
 * até gravada e até desenhada; o plugin acrescenta o resultado a
 * .tabulae-medicao.jsonl na vault (uma linha por medição, um CSV por vez).
 *
 * POR QUE EXISTE
 * O custo de ponta a ponta (ler, desenhar, gravar) só se mede no Obsidian
 * real, no desktop e no celular (especificação 2.9, D-014).
 *
 * CONTRATO
 * - measureView(app, view, reps) devolve o resultado (estatísticas por
 *   etapa); desliga a releitura automática durante a medição e a religa no
 *   fim.
 * - A leitura usa uma sessão nova, só para medir: a da grade não relê o
 *   arquivo que não mudou.
 * - A edição alterna dois valores na primeira célula que não é lista da
 *   primeira linha e, no fim, grava de volta o valor original (fora da conta).
 * - Só deve rodar na vault de teste (D-014); o comando avisa isso no nome.
 * - failureCodes diz o motivo de cada falha (a chave do motivo).
 * - Se a visualização trocar de arquivo no meio, a medição para e devolve null
 *   (nada é gravado): os números seriam de dois arquivos.
 *
 * DEPENDÊNCIAS
 * Pode importar: ui/gridView, ui/files, data/session, data/table
 * Não pode importar: ui/main
 *
 * TESTES
 * Sem teste automático: é a própria medição (aceite da fase 2, item 4).
 *
 * REFERÊNCIAS
 * Especificação, seção 2.9. D-014, D-080.
 *
 * NOTAS PARA IA
 * A sessão aplica a edição na memória e desenha antes de gravar: "até
 * desenhada" é o que a pessoa sente; "gravada" inclui escrever o arquivo.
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

import type { App } from "obsidian";
import type { GridView } from "./gridView.js";
import { vaultFile } from "./files.js";
import { CsvSession } from "../data/session.js";
import { isList, rowCount } from "../data/table.js";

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

export async function measureView(app: App, view: GridView, reps: number): Promise<Record<string, unknown> | null> {
  const file = view.file;
  if (!file) return null;
  const moved = () => view.file !== file;
  const open = { read: [] as number[], paint: [] as number[] };
  const edit = { shown: [] as number[], written: [] as number[] };
  const failureCodes: string[] = [];
  view.suspendAutoReload = true;
  try {
    for (let i = 0; i < reps; i++) {
      if (moved()) return null;
      const start = performance.now();
      const r = await new CsvSession(vaultFile(app, file)).load();
      if (r.kind === "error") {
        failureCodes.push(r.code);
        continue;
      }
      open.read.push(performance.now() - start);
      const paintStart = performance.now();
      view.refresh();
      await view.firstPaint();
      open.paint.push(performance.now() - paintStart);
    }
    const table = view.session?.table;
    const col = table ? table.columns.findIndex((_, c) => !isList(table, 0, c)) : -1;
    if (table && rowCount(table) > 0 && col >= 0) {
      const original = table.source[col]![0]!;
      for (let i = 0; i < reps; i++) {
        if (moved()) return null;
        const start = performance.now();
        const pending = view.editCell(0, table.columns[col]!, i % 2 === 0 ? "1" : "2");
        await view.firstPaint();
        edit.shown.push(performance.now() - start);
        const e = await pending;
        if (e?.kind !== "done") {
          failureCodes.push(e ? e.code : "no_session");
          continue;
        }
        edit.written.push(performance.now() - start);
      }
      if (!moved()) await view.editCell(0, table.columns[col]!, original || null);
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
    failures: failureCodes.length,
    failureCodes,
    open: Object.fromEntries(Object.entries(open).map(([k, v]) => [k, stats(v)])),
    edit: Object.fromEntries(Object.entries(edit).map(([k, v]) => [k, stats(v)])),
    userAgent: navigator.userAgent,
  };
}
