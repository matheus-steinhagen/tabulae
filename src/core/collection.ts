/**
 * src/core/collection.ts
 *
 * O QUE É
 * As operações do incisa que não pertencem a um CSV aberto: criar um CSV
 * vazio numa pasta, converter um CSV para UTF-8 e ler o histórico de
 * operações de um CSV.
 *
 * POR QUE EXISTE
 * Criar o CSV é do incisa (DEC-12, GRD-03; D-356 dele: record.add numa pasta
 * com o nome NOME.csv); o histórico vem do op.history (GRA-01). Nenhuma das
 * duas precisa da tabela nem da fila de uma sessão. A conversão é o
 * collection.convert (D-370 do incisa): o CSV que não é UTF-8 não abre, e o
 * incisa grava um novo ao lado, na codificação que a pessoa diz (D-035).
 *
 * CONTRATO
 * - createCsv(call, pasta absoluta, nome sem extensão) devolve
 *   { kind: "created", path } ou { kind: "refused" | "error", code, message };
 *   o nome inválido ou repetido é recusado pelo incisa, nunca por regra
 *   própria.
 * - convertCsv(call, csv absoluto, codificação, nome sem extensão, prévia)
 *   devolve { kind: "preview", text, records } com prévia (nada é gravado;
 *   text é o conteúdo do arquivo novo), { kind: "converted", path, records }
 *   sem ela, ou o erro. O arquivo original fica como está; a codificação
 *   nunca é adivinhada (D-370 do incisa).
 * - listConflicts(call, csv absoluto) devolve as cópias de conflito do
 *   Syncthing desse CSV, { copy, diff } (o diff do original para a cópia),
 *   ou o erro; resolveConflict(call, alvo, side) resolve pelo incisa: "keep"
 *   fica com o original e apaga as cópias; "take" com o alvo sendo a cópia
 *   a põe no lugar do original (D-036; D-375 do incisa).
 * - readHistory(call, csv absoluto, limite) devolve as operações, da mais
 *   nova para a mais antiga: { id, caller, operation, at, undoable }, ou o
 *   erro.
 * - readHistory traz também os itens tocados (items: ref e, nas operações
 *   do próprio caller, before e after, G-168 do incisa); itemChanges(entrada)
 *   lista os campos que cada item mudou (D-042).
 *
 * DEPENDÊNCIAS
 * Pode importar: incisa/transport
 * Não pode importar: obsidian, grid/table
 *
 * TESTES
 * tests/collection.test.ts (contra o incisa real)
 *
 * REFERÊNCIAS
 * Especificação, seção 5.2 (itens 1 e 4). D-025, D-035, D-036, D-042.
 *
 * NOTAS PARA IA
 * O op.history traz os valores só das operações do próprio caller (G-168,
 * D-367 do incisa); as dos outros vêm só com o ref.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { callIncisa, type CallOptions } from "../incisa/transport.js";

type Call = Omit<CallOptions, "effect" | "requestId">;

export type Failure = { kind: "refused" | "error"; code: string; message: string };

export interface HistoryItem {
  ref: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
}

export interface HistoryEntry {
  id: string;
  caller: string;
  operation: string;
  at: string;
  undoable: boolean;
  items: HistoryItem[];
}

export interface FieldChange {
  ref: string;
  field: string;
  before: string;
  after: string;
}

/** Os campos que cada item da operação mudou, com o texto de antes e de depois (D-042); vazio sem before/after. */
export function itemChanges(entry: HistoryEntry): FieldChange[] {
  const text = (v: unknown) => (v === undefined || v === null ? "" : Array.isArray(v) ? JSON.stringify(v.map(String)) : String(v));
  return entry.items.flatMap((item) => {
    if (!item.before && !item.after) return [];
    const before = item.before ?? {};
    const after = item.after ?? {};
    const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])];
    return fields.filter((f) => text(before[f]) !== text(after[f])).map((field) => ({ ref: item.ref, field, before: text(before[field]), after: text(after[field]) }));
  });
}

export async function createCsv(call: Call, folder: string, name: string): Promise<{ kind: "created"; path: string } | Failure> {
  const r = await callIncisa("record.add", { target: { collection: folder }, name: `${name}.csv` }, { ...call, effect: "write" });
  if (r.kind === "transport_error") return { kind: "error", code: r.code, message: r.stderrTail };
  if (r.kind === "unknown_outcome") return { kind: "error", code: r.reason, message: "" };
  if (r.response.status === "committed") return { kind: "created", path: String(r.response.data?.ref ?? "") };
  return { kind: "refused", code: r.response.error?.code ?? "unexpected_status", message: r.response.error?.message ?? r.response.status };
}

export async function convertCsv(
  call: Call,
  csvPath: string,
  encoding: string,
  name: string,
  preview: boolean,
): Promise<{ kind: "preview"; text: string; records: number } | { kind: "converted"; path: string; records: number } | Failure> {
  const params = { target: { collection: csvPath }, encoding, name, ...(preview ? { dry_run: true } : {}) };
  const r = await callIncisa("collection.convert", params, { ...call, effect: preview ? "read" : "write" });
  if (r.kind === "transport_error") return { kind: "error", code: r.code, message: r.stderrTail };
  if (r.kind === "unknown_outcome") return { kind: "error", code: r.reason, message: "" };
  const data = r.response.data ?? {};
  const records = typeof data.records === "number" ? data.records : 0;
  if (preview && r.response.status === "ok") return { kind: "preview", text: previewText(String(data.preview ?? "")), records };
  if (!preview && r.response.status === "committed") return { kind: "converted", path: String(data.ref ?? ""), records };
  return { kind: "refused", code: r.response.error?.code ?? "unexpected_status", message: r.response.error?.message ?? r.response.status };
}

/** O conteúdo do arquivo novo, tirado da prévia do incisa (um diff de arquivo novo: as linhas com "+"). */
function previewText(diff: string): string {
  return diff
    .split("\n")
    .filter((l) => l.startsWith("+") && !l.startsWith("+++"))
    .map((l) => l.slice(1))
    .join("\n");
}

export interface Conflict {
  copy: string;
  diff: string;
}

export async function listConflicts(call: Call, csvPath: string): Promise<{ kind: "ok"; conflicts: Conflict[] } | Failure> {
  const r = await callIncisa("conflict.list", { target: { collection: csvPath } }, { ...call, effect: "read" });
  if (r.kind === "transport_error") return { kind: "error", code: r.code, message: r.stderrTail };
  if (r.kind === "unknown_outcome") return { kind: "error", code: r.reason, message: "" };
  if (r.response.status !== "ok") return { kind: "refused", code: r.response.error?.code ?? "unexpected_status", message: r.response.error?.message ?? r.response.status };
  const list = (r.response.data?.conflicts ?? []) as Record<string, unknown>[];
  return { kind: "ok", conflicts: list.map((c) => ({ copy: String(c.copy ?? ""), diff: String(c.diff ?? "") })) };
}

export async function resolveConflict(call: Call, target: string, side: "keep" | "take"): Promise<{ kind: "resolved" } | Failure> {
  const r = await callIncisa("conflict.resolve", { target: { collection: target }, side }, { ...call, effect: "write" });
  if (r.kind === "transport_error") return { kind: "error", code: r.code, message: r.stderrTail };
  if (r.kind === "unknown_outcome") return { kind: "error", code: r.reason, message: "" };
  if (r.response.status === "committed") return { kind: "resolved" };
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
    entries: ops.map((o) => ({
      id: String(o.operation_id ?? ""),
      caller: String(o.caller ?? ""),
      operation: String(o.operation ?? ""),
      at: String(o.at ?? ""),
      undoable: o.undoable === true,
      items: (Array.isArray(o.items) ? (o.items as Record<string, unknown>[]) : []).map((i) => ({
        ref: String(i.ref ?? ""),
        ...(typeof i.before === "object" && i.before !== null ? { before: i.before as Record<string, unknown> } : {}),
        ...(typeof i.after === "object" && i.after !== null ? { after: i.after as Record<string, unknown> } : {}),
      })),
    })),
  };
}
