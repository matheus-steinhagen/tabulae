/**
 * src/core/collection.ts
 *
 * O QUE É
 * As operações do incisa que não pertencem a um CSV aberto: criar um CSV
 * vazio numa pasta e ler o histórico de operações de um CSV.
 *
 * POR QUE EXISTE
 * Criar o CSV é do incisa (DEC-12, GRD-03; D-356 dele: record.add numa pasta
 * com o nome NOME.csv); o histórico vem do op.history (GRA-01). Nenhuma das
 * duas precisa da tabela nem da fila de uma sessão.
 *
 * CONTRATO
 * - createCsv(call, pasta absoluta, nome sem extensão) devolve
 *   { kind: "created", path } ou { kind: "refused" | "error", code, message };
 *   o nome inválido ou repetido é recusado pelo incisa, nunca por regra
 *   própria.
 * - readHistory(call, csv absoluto, limite) devolve as operações, da mais
 *   nova para a mais antiga: { id, caller, operation, at, undoable }, ou o
 *   erro.
 *
 * DEPENDÊNCIAS
 * Pode importar: incisa/transport
 * Não pode importar: obsidian, grid/table
 *
 * TESTES
 * tests/collection.test.ts (contra o incisa real)
 *
 * REFERÊNCIAS
 * Especificação, seção 5.2 (itens 1 e 4). D-025.
 *
 * NOTAS PARA IA
 * O op.history não traz os valores (S-06): mostra quem, quando e a operação.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { callIncisa, type CallOptions } from "../incisa/transport.js";

type Call = Omit<CallOptions, "effect" | "requestId">;

export type Failure = { kind: "refused" | "error"; code: string; message: string };

export interface HistoryEntry {
  id: string;
  caller: string;
  operation: string;
  at: string;
  undoable: boolean;
}

export async function createCsv(call: Call, folder: string, name: string): Promise<{ kind: "created"; path: string } | Failure> {
  const r = await callIncisa("record.add", { target: { collection: folder }, name: `${name}.csv` }, { ...call, effect: "write" });
  if (r.kind === "transport_error") return { kind: "error", code: r.code, message: r.stderrTail };
  if (r.kind === "unknown_outcome") return { kind: "error", code: r.reason, message: "" };
  if (r.response.status === "committed") return { kind: "created", path: String(r.response.data?.ref ?? "") };
  return { kind: "refused", code: r.response.error?.code ?? "unexpected_status", message: r.response.error?.message ?? r.response.status };
}

export async function readHistory(call: Call, csvPath: string, limit: number): Promise<{ kind: "ok"; entries: HistoryEntry[] } | Failure> {
  const r = await callIncisa("op.history", { target: { collection: csvPath }, limit }, { ...call, effect: "read" });
  if (r.kind === "transport_error") return { kind: "error", code: r.code, message: r.stderrTail };
  if (r.kind === "unknown_outcome") return { kind: "error", code: r.reason, message: "" };
  if (r.response.status !== "ok") return { kind: "refused", code: r.response.error?.code ?? "unexpected_status", message: r.response.error?.message ?? r.response.status };
  const ops = (r.response.data?.operations ?? []) as Record<string, unknown>[];
  return {
    kind: "ok",
    entries: ops.map((o) => ({ id: String(o.operation_id ?? ""), caller: String(o.caller ?? ""), operation: String(o.operation ?? ""), at: String(o.at ?? ""), undoable: o.undoable === true })),
  };
}
