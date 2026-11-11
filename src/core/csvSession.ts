/**
 * src/core/csvSession.ts
 *
 * O QUE É
 * A sessão de um CSV aberto: lê pelo incisa, guarda a tabela por colunas,
 * grava uma célula pela fila do arquivo e acompanha as gravações sem
 * resposta.
 *
 * POR QUE EXISTE
 * É a ponte entre a grade e o incisa, sem o Obsidian (D-003): a vista só
 * desenha e repassa as teclas; o que lê, grava, descarta resposta velha,
 * marca o que mudou por fora e resolve o "em confirmação" mora aqui, onde o
 * incisa falso testa.
 *
 * CONTRATO
 * - new CsvSession(csvPath, call, pending?) — call são as opções do
 *   transporte (executável, prefixo do Flatpak, ambiente); pending guarda as
 *   gravações sem resposta entre as sessões do Obsidian (ARQ-11).
 * - load() pede collection.fields e record.query juntos; devolve
 *   { kind: "ok", table, changed, timings } (changed são as chaves das
 *   linhas mudadas por outro programa desde a leitura anterior),
 *   { kind: "stale" } quando outra leitura começou depois desta, ou
 *   { kind: "error", code, message }.
 * - edit(key, column, text) grava pela fila do CSV, com a ref e o hash
 *   atuais da linha; devolve committed, refused (com o código do incisa e o
 *   texto digitado), unknown (com o request_id, que fica no pending) ou
 *   error. Nunca lança por causa do incisa (D-004).
 * - resolvePendingWrites() pergunta ao incisa por cada gravação pendente
 *   deste CSV e devolve quantas foram confirmadas, não gravadas e seguem
 *   desconhecidas; as resolvidas saem do pending.
 * - isPending(key, column) diz se a célula está "em confirmação".
 *
 * DEPENDÊNCIAS
 * Pode importar: incisa/transport, incisa/pending, grid/table, core/writeQueue, core/changes
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/csvSession.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seções 2.4, 2.6 e 2.7. D-003, D-004.
 *
 * NOTAS PARA IA
 * A edição procura a linha pela chave na tabela ATUAL, dentro da fila: assim
 * a segunda gravação na mesma linha usa o hash que a primeira devolveu, e
 * uma releitura no meio não deixa a gravação com um hash velho.
 * Os códigos de erro próprios ("spawn_failed", "bad_output", "cancelled",
 * "unexpected_status", "row_gone") viram chaves de locale na vista (ARQ-12).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o hash devolvido por uma gravação própria fica em
 *   ownHashes até a releitura seguinte; a linha com esse hash não conta como
 *   mudada por fora. Por quê: DEC-44 destaca só o que outro programa gravou.
 *   Status: ativa.
 * L-02 (2026-11-11): a gravação com resultado desconhecido entra no pending
 *   antes de a resposta chegar e sai quando chega. Por quê: um Obsidian
 *   fechado no meio deixa o id para o request.status (ARQ-11). Status: ativa.
 */

import { callIncisa, type CallOptions, type Timings } from "../incisa/transport.js";
import { resolvePending } from "../incisa/pending.js";
import { buildTable, type IncisaRecord, type Table } from "../grid/table.js";
import { WriteQueue } from "./writeQueue.js";
import { changedByOthers } from "./changes.js";
import { randomUUID } from "node:crypto";

export type CallBase = Omit<CallOptions, "effect" | "requestId">;

export interface PendingEntry {
  requestId: string;
  csvPath: string;
  key: string;
  column: string;
  text: string;
  at: string;
}

export interface PendingStore {
  load(): PendingEntry[];
  save(entries: PendingEntry[]): void;
}

export type LoadResult =
  | { kind: "ok"; table: Table; changed: string[]; timings: { fieldsMs: number; queryMs: number; buildMs: number; totalMs: number; incisa: Timings } }
  | { kind: "stale" }
  | { kind: "error"; code: string; message: string };

export type EditResult =
  | { kind: "committed"; operationId: string | null; hash: string; totalMs: number }
  | { kind: "refused"; code: string; message: string; typed: string }
  | { kind: "unknown"; requestId: string }
  | { kind: "error"; code: string; message: string };

export interface PendingSummary {
  committed: number;
  notWritten: number;
  unknown: number;
}

const queue = new WriteQueue();

export class CsvSession {
  table: Table | null = null;
  private generation = 0;
  private ownHashes = new Set<string>();

  constructor(
    readonly csvPath: string,
    private readonly call: CallBase,
    private readonly pending: PendingStore | null = null,
  ) {}

  async load(): Promise<LoadResult> {
    const generation = ++this.generation;
    const target = { collection: this.csvPath };
    const start = performance.now();
    const [fields, query] = await Promise.all([
      callIncisa("collection.fields", { target }, { ...this.call, effect: "read" }),
      callIncisa("record.query", { target }, { ...this.call, effect: "read" }),
    ]);
    if (generation !== this.generation) return { kind: "stale" };
    for (const r of [fields, query]) {
      if (r.kind === "transport_error") return { kind: "error", code: r.code, message: r.stderrTail };
      if (r.kind === "unknown_outcome") return { kind: "error", code: r.reason, message: "" };
      if (r.response.status !== "ok") {
        return { kind: "error", code: r.response.error?.code ?? "unexpected_status", message: r.response.error?.message ?? r.response.status };
      }
    }
    if (fields.kind !== "response" || query.kind !== "response") return { kind: "error", code: "unexpected_status", message: "" };
    const names = (fields.response.data?.fields ?? []) as string[];
    const records = (query.response.data?.records ?? []) as IncisaRecord[];
    const buildStart = performance.now();
    const table = buildTable(this.csvPath, names, records);
    const buildMs = performance.now() - buildStart;
    const changed = this.table ? changedByOthers(hashMap(this.table), hashMap(table), this.ownHashes) : [];
    this.ownHashes = new Set(table.hashes.filter((h) => this.ownHashes.has(h)));
    this.table = table;
    return {
      kind: "ok",
      table,
      changed,
      timings: { fieldsMs: fields.timings.totalMs, queryMs: query.timings.totalMs, buildMs, totalMs: performance.now() - start, incisa: query.timings },
    };
  }

  edit(key: string, column: string, text: string): Promise<EditResult> {
    return queue.run(this.csvPath, () => this.editNow(key, column, text));
  }

  isPending(key: string, column: string): boolean {
    return (this.pending?.load() ?? []).some((e) => e.csvPath === this.csvPath && e.key === key && e.column === column);
  }

  async resolvePendingWrites(): Promise<PendingSummary> {
    const summary: PendingSummary = { committed: 0, notWritten: 0, unknown: 0 };
    if (!this.pending) return summary;
    for (const entry of this.pending.load().filter((e) => e.csvPath === this.csvPath)) {
      const result = await resolvePending(entry.requestId, this.call);
      if (result.state === "unknown") {
        summary.unknown++;
        continue;
      }
      if (result.state === "committed") summary.committed++;
      else summary.notWritten++;
      this.forget(entry.requestId);
    }
    return summary;
  }

  private async editNow(key: string, column: string, text: string): Promise<EditResult> {
    const table = this.table;
    const row = table ? table.keys.indexOf(key) : -1;
    if (!table || row < 0) return { kind: "error", code: "row_gone", message: key };
    const requestId = randomUUID();
    this.remember({ requestId, csvPath: this.csvPath, key, column, text, at: new Date().toISOString() });
    const params = { target: { collection: this.csvPath }, ref: table.refs[row]!, expected_current_hash: table.hashes[row]!, set: { [column]: text } };
    const result = await callIncisa("record.edit", params, { ...this.call, effect: "write", requestId });
    if (result.kind === "unknown_outcome") return { kind: "unknown", requestId };
    this.forget(requestId);
    if (result.kind === "transport_error") return { kind: "error", code: result.code, message: result.stderrTail };
    const response = result.response;
    if (response.status === "committed") {
      const data = response.data ?? {};
      // Sem mudança, o incisa confirma sem operation_id e pode não trazer o hash
      // (data.unchanged): a linha segue com o hash que tinha.
      const hash = typeof data.hash === "string" ? data.hash : table.hashes[row]!;
      const ref = typeof data.ref === "string" ? data.ref : table.refs[row]!;
      const col = table.columns.indexOf(column);
      const current = this.table ? this.table.keys.indexOf(key) : -1;
      if (this.table && current >= 0 && col >= 0) {
        this.table.refs[current] = ref;
        this.table.hashes[current] = hash;
        this.table.values[col]![current] = text;
      }
      this.ownHashes.add(hash);
      return { kind: "committed", operationId: response.operationId, hash, totalMs: result.timings.totalMs };
    }
    if (response.status === "refused") {
      return { kind: "refused", code: response.error?.code ?? "unexpected_status", message: response.error?.message ?? "", typed: text };
    }
    return { kind: "error", code: "unexpected_status", message: response.status };
  }

  private remember(entry: PendingEntry): void {
    if (!this.pending) return;
    this.pending.save([...this.pending.load(), entry]);
  }

  private forget(requestId: string): void {
    if (!this.pending) return;
    this.pending.save(this.pending.load().filter((e) => e.requestId !== requestId));
  }
}

function hashMap(table: Table): Map<string, string> {
  const map = new Map<string, string>();
  table.keys.forEach((k, i) => map.set(k, table.hashes[i]!));
  return map;
}
