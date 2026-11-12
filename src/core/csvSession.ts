/**
 * src/core/csvSession.ts
 *
 * O QUE É
 * A sessão de um CSV aberto: lê pelo incisa, guarda a tabela por colunas,
 * grava pela fila do arquivo (células, linhas, colunas), guarda as pilhas do
 * desfazer e do refazer e acompanha as gravações sem resposta.
 *
 * POR QUE EXISTE
 * É a ponte entre a grade e o incisa, sem o Obsidian (D-003): a visualização só
 * desenha e repassa as teclas; o que lê, grava, descarta resposta velha,
 * marca o que mudou por fora, mescla na divergence, desfaz e resolve o "em
 * confirmação" mora aqui, onde o incisa falso e o real testam.
 *
 * CONTRATO
 * - new CsvSession(csvPath, call, pending?) — call são as opções do
 *   transporte; pending guarda as gravações sem resposta entre as sessões
 *   do Obsidian (ARQ-11).
 * - load() pede collection.fields e record.query juntos; devolve
 *   { kind: "ok", table, changed, timings } (changed: as chaves das linhas
 *   mudadas por outro programa desde a leitura anterior), { kind: "stale" }
 *   quando outra leitura começou depois desta, ou { kind: "error" }.
 * - As gravações devolvem um WriteResult e nunca lançam por causa do incisa
 *   (D-004):
 *   edit(key, column, value) — value texto, lista ou null (esvazia, unset);
 *     na divergence, mescla (D-020): grava de novo, dá "already", ou devolve
 *     "choose" com o hash atual para writeChosen;
 *   writeChosen(choice) — grava o valor da pessoa com o hash da recusa;
 *   addRow(name, fields) — linha nova (nome num CSV com nome; fields não
 *     vazio num CSV sem nome, D-017);
 *   deleteRow(key), renameRow(key, name), deleteColumn(column);
 *   undo(), redo() — só as operações do próprio tabulae nesta sessão
 *     (D-018); a recusa do undo traz a operação (op), e revert(op) grava de
 *     volta o valor de antes de uma célula.
 * - canUndo(), canRedo() para os comandos; ownOperationIds, os operation_id
 *   gravados por esta sessão (o histórico os marca, GRA-01).
 * - resolvePendingWrites() pergunta ao incisa por cada gravação pendente
 *   deste CSV; isPending(key, column) diz se a célula está "em confirmação".
 *
 * DEPENDÊNCIAS
 * Pode importar: incisa/transport, incisa/envelope, incisa/pending, grid/table, core/writeQueue, core/changes, core/merge
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/csvSession.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seções 2.4, 2.6, 2.7, 3.2, 3.4 e 3.5. D-003, D-004, D-017,
 * D-018, D-020.
 *
 * NOTAS PARA IA
 * Cada gravação procura a linha pela chave na tabela ATUAL, dentro da fila:
 * a segunda gravação na mesma linha usa o hash que a primeira devolveu, e
 * uma releitura no meio não deixa a gravação com um hash velho.
 * Os códigos de erro próprios ("spawn_failed", "bad_output", "cancelled",
 * "unexpected_status", "row_gone", "nothing_to_undo", "nothing_to_redo")
 * viram chaves de locale na visualização (ARQ-12).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o hash devolvido por uma gravação própria fica em
 *   ownHashes até a releitura seguinte; a linha com esse hash não conta como
 *   mudada por fora. Por quê: DEC-44 destaca só o que outro programa gravou.
 *   Status: ativa.
 * L-02 (2026-11-11): a gravação com resultado desconhecido entra no pending
 *   antes de a resposta chegar e sai quando chega. Por quê: um Obsidian
 *   fechado no meio deixa o id para o request.status (ARQ-11). Status: ativa.
 * L-03 (2026-11-11): apagar linha, renomear, apagar coluna, desfazer e
 *   refazer pulam a comparação da releitura seguinte. Por quê: mudam hashes
 *   ou chaves que a resposta não devolve um a um (numa linha sem nome,
 *   apagar desloca as de baixo), e a própria operação seria destacada como
 *   de fora. Status: ativa.
 * L-04 (2026-11-11): a mesclagem grava de novo uma vez só; uma segunda
 *   divergence vira recusa com o que foi digitado. Por quê: nunca um laço
 *   contra outro programa que grava sem parar. Status: ativa.
 */

import { callIncisa, type CallOptions, type Timings } from "../incisa/transport.js";
import type { IncisaResponse, Params } from "../incisa/envelope.js";
import { resolvePending } from "../incisa/pending.js";
import { buildTable, cellSource, listOf, replaceCell, type IncisaRecord, type Table } from "../grid/table.js";
import { WriteQueue } from "./writeQueue.js";
import { changedByOthers } from "./changes.js";
import { mergeCell } from "./merge.js";
import { randomUUID } from "node:crypto";

export type CallBase = Omit<CallOptions, "effect" | "requestId">;
export type CellValue = string | string[] | null;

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

/** Uma operação do próprio tabulae, para desfazer (D-018). */
export interface OwnOperation {
  operationId: string;
  action: "edit" | "add" | "delete" | "rename" | "delete_column";
  key: string;
  column: string;
  before: CellValue;
}

export interface Choice {
  key: string;
  column: string;
  theirs: string;
  mine: CellValue;
  ref: string;
  currentHash: string;
}

export type WriteResult =
  | { kind: "committed"; operationId: string | null; ref: string | null; hash: string | null; totalMs: number }
  | { kind: "already" }
  | { kind: "choose"; choice: Choice }
  | { kind: "refused"; code: string; message: string; typed: string; op?: OwnOperation }
  | { kind: "unknown"; requestId: string }
  | { kind: "error"; code: string; message: string; typed: string };

export interface PendingSummary {
  committed: number;
  notWritten: number;
  unknown: number;
}

interface DivergenceDetails {
  ref: string;
  currentHash: string;
  fields: Record<string, unknown> | undefined;
}

type RawResult = WriteResult & { details?: DivergenceDetails };

const queue = new WriteQueue();
const TITLE_FIELD = "@document-title";

/** O texto de um valor como o arquivo o tem: a lista em JSON (VAL-04). */
export function valueText(value: unknown): string {
  if (value === undefined || value === null) return "";
  return Array.isArray(value) ? JSON.stringify(value.map((v) => String(v))) : String(value);
}

export class CsvSession {
  table: Table | null = null;
  private generation = 0;
  private ownHashes = new Set<string>();
  private skipNextDiff = false;
  /** As operações gravadas por esta sessão, para o histórico marcá-las (GRA-01). */
  readonly ownOperationIds = new Set<string>();
  private undoStack: OwnOperation[] = [];
  private redoStack: { undoOperationId: string; op: OwnOperation }[] = [];

  constructor(
    readonly csvPath: string,
    private readonly call: CallBase,
    private readonly pending: PendingStore | null = null,
  ) {}

  async load(): Promise<LoadResult> {
    const generation = ++this.generation;
    const target = this.target();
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
    const changed = this.table && !this.skipNextDiff ? changedByOthers(hashMap(this.table), hashMap(table), this.ownHashes) : [];
    this.skipNextDiff = false;
    this.ownHashes = new Set(table.hashes.filter((h) => this.ownHashes.has(h)));
    this.table = table;
    return {
      kind: "ok",
      table,
      changed,
      timings: { fieldsMs: fields.timings.totalMs, queryMs: query.timings.totalMs, buildMs, totalMs: performance.now() - start, incisa: query.timings },
    };
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  edit(key: string, column: string, value: CellValue): Promise<WriteResult> {
    return queue.run(this.csvPath, () => this.editNow(key, column, value, null));
  }

  writeChosen(choice: Choice): Promise<WriteResult> {
    return queue.run(this.csvPath, () => this.editNow(choice.key, choice.column, choice.mine, { ref: choice.ref, hash: choice.currentHash, before: choice.theirs }));
  }

  revert(op: OwnOperation): Promise<WriteResult> {
    return this.edit(op.key, op.column, op.before);
  }

  addRow(name: string | null, fields: Record<string, string>): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const params: Params = { target: this.target() };
      if (name !== null) params.name = name;
      if (name === null || Object.keys(fields).length > 0) params.fields = fields;
      const r = await this.write("record.add", params, { key: name ?? "", column: "", text: name ?? Object.values(fields).join(", ") });
      if (r.kind === "committed") {
        if (r.hash) this.ownHashes.add(r.hash);
        this.pushOwn(r, { action: "add", key: name ?? "", column: "", before: null });
      }
      return strip(r);
    });
  }

  deleteRow(key: string): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const row = this.rowOf(key);
      if (row < 0) return rowGone(key);
      const t = this.table!;
      const r = await this.write("record.delete", { target: this.target(), ref: t.refs[row]!, expected_current_hash: t.hashes[row]! }, { key, column: "", text: key });
      if (r.kind === "committed") {
        this.skipNextDiff = true;
        this.pushOwn(r, { action: "delete", key, column: "", before: null });
      }
      return strip(r);
    });
  }

  renameRow(key: string, name: string): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const row = this.rowOf(key);
      if (row < 0) return rowGone(key, name);
      const t = this.table!;
      const r = await this.write("record.rename", { target: this.target(), ref: t.refs[row]!, name, expected_current_hash: t.hashes[row]! }, { key, column: "", text: name });
      if (r.kind === "committed") {
        this.skipNextDiff = true;
        this.pushOwn(r, { action: "rename", key: name, column: "", before: key });
      }
      return strip(r);
    });
  }

  deleteColumn(column: string): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const params = { target: this.target(), where: [{ field: column, op: "exists", value: true }], all: true, unset: [column] };
      const r = await this.write("record.edit", params, { key: "", column, text: column });
      if (r.kind === "committed") {
        this.skipNextDiff = true;
        this.pushOwn(r, { action: "delete_column", key: "", column, before: null });
      }
      return strip(r);
    });
  }

  undo(): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const op = this.undoStack.pop();
      if (!op) return { kind: "refused", code: "nothing_to_undo", message: "", typed: "" };
      const r = strip(await this.write("op.undo", { operation_id: op.operationId }, { key: op.key, column: op.column, text: "" }));
      if (r.kind === "committed" && r.operationId) {
        this.skipNextDiff = true;
        this.redoStack.push({ undoOperationId: r.operationId, op });
        return r;
      }
      if (r.kind === "refused" || r.kind === "error") this.undoStack.push(op);
      return r.kind === "refused" ? { ...r, op } : r;
    });
  }

  redo(): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const entry = this.redoStack.pop();
      if (!entry) return { kind: "refused", code: "nothing_to_redo", message: "", typed: "" };
      const r = strip(await this.write("op.redo", { operation_id: entry.undoOperationId }, { key: entry.op.key, column: entry.op.column, text: "" }));
      if (r.kind === "committed" && r.operationId) {
        this.skipNextDiff = true;
        this.undoStack.push({ ...entry.op, operationId: r.operationId });
      } else if (r.kind === "refused" || r.kind === "error") this.redoStack.push(entry);
      return r;
    });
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

  private target(): { collection: string } {
    return { collection: this.csvPath };
  }

  private rowOf(key: string): number {
    return this.table ? this.table.keys.indexOf(key) : -1;
  }

  private pushOwn(r: WriteResult, op: Omit<OwnOperation, "operationId">): void {
    if (r.kind !== "committed" || !r.operationId) return;
    this.ownOperationIds.add(r.operationId);
    this.undoStack.push({ ...op, operationId: r.operationId });
    this.redoStack = [];
  }

  /**
   * Grava uma célula; forced traz a ref, o hash e o valor do arquivo de uma
   * escolha da mesclagem (o valor de antes, para desfazer, é o do arquivo, não
   * o da leitura antiga).
   */
  private async editNow(key: string, column: string, value: CellValue, forced: { ref: string; hash: string; before: string } | null): Promise<WriteResult> {
    const typed = valueText(value);
    const row = this.rowOf(key);
    if (!this.table || row < 0) return rowGone(key, typed);
    const table = this.table;
    const col = table.columns.indexOf(column);
    const base = col >= 0 ? cellSource(table, row, col) : "";
    let before: CellValue = forced ? (forced.before === "" ? null : forced.before) : col >= 0 ? (listOf(table, row, col) ?? (base === "" ? null : base)) : null;
    const ref = forced?.ref ?? table.refs[row]!;
    const change = value === null ? { unset: [column] } : { set: { [column]: value } };
    const what = { key, column, text: typed };
    let r = await this.write("record.edit", { target: this.target(), ref, expected_current_hash: forced?.hash ?? table.hashes[row]!, ...change }, what);
    if (r.kind === "refused" && r.code === "divergence" && !forced && r.details) {
      const d = r.details;
      // A divergence dá a ref pela linha (caminho:linha) mesmo numa linha com
      // nome; o nome vem nos fields, em @document-title (S-27).
      const sameRow = table.named ? d.fields?.[TITLE_FIELD] === key : d.ref === ref;
      const merged = mergeCell({ base, theirs: d.fields === undefined ? undefined : valueText(d.fields[column]), mine: typed, sameRow });
      if (merged.kind === "already") return { kind: "already" };
      if (merged.kind === "choose") return { kind: "choose", choice: { key, column, theirs: merged.theirs, mine: value, ref, currentHash: d.currentHash } };
      if (merged.kind === "retry" && d.fields) before = asValue(d.fields[column]);
      if (merged.kind === "retry") r = await this.write("record.edit", { target: this.target(), ref, expected_current_hash: d.currentHash, ...change }, what);
    }
    if (r.kind === "committed") {
      const current = this.rowOf(key);
      const c = this.table ? this.table.columns.indexOf(column) : -1;
      // Sem mudança, o incisa confirma sem operation_id e pode não trazer o hash
      // (data.unchanged): a linha segue com o hash que tinha.
      const hash = r.hash ?? (current >= 0 ? this.table!.hashes[current]! : "");
      if (this.table && current >= 0 && c >= 0) replaceCell(this.table, current, r.ref ?? this.table.refs[current]!, hash, c, value);
      if (hash) this.ownHashes.add(hash);
      this.pushOwn(r, { action: "edit", key, column, before });
    }
    return strip(r);
  }

  /** O envio comum: pending, transporte, e a resposta em WriteResult. */
  private async write(capability: string, params: Params, what: { key: string; column: string; text: string }): Promise<RawResult> {
    const requestId = randomUUID();
    this.remember({ requestId, csvPath: this.csvPath, key: what.key, column: what.column, text: what.text, at: new Date().toISOString() });
    const result = await callIncisa(capability, params, { ...this.call, effect: "write", requestId });
    if (result.kind === "unknown_outcome") return { kind: "unknown", requestId };
    this.forget(requestId);
    if (result.kind === "transport_error") return { kind: "error", code: result.code, message: result.stderrTail, typed: what.text };
    return fromResponse(result.response, result.timings.totalMs, what.text);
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

function fromResponse(response: IncisaResponse, totalMs: number, typed: string): RawResult {
  if (response.status === "committed") {
    const data = response.data ?? {};
    return {
      kind: "committed",
      operationId: response.operationId,
      ref: typeof data.ref === "string" ? data.ref : null,
      hash: typeof data.hash === "string" ? data.hash : null,
      totalMs,
    };
  }
  if (response.status === "refused") {
    const d = response.error?.details ?? {};
    const fields = typeof d.fields === "object" && d.fields !== null && !Array.isArray(d.fields) ? (d.fields as Record<string, unknown>) : undefined;
    const details = typeof d.ref === "string" && typeof d.current_hash === "string" ? { ref: d.ref, currentHash: d.current_hash, fields } : undefined;
    return { kind: "refused", code: response.error?.code ?? "unexpected_status", message: response.error?.message ?? "", typed, ...(details ? { details } : {}) };
  }
  return { kind: "error", code: "unexpected_status", message: response.status, typed };
}

/** Tira os detalhes internos da divergence antes de devolver à grade. */
function strip(r: RawResult): WriteResult {
  if (r.kind !== "refused" || !r.details) return r;
  const { details: _details, ...rest } = r;
  return rest;
}

function asValue(raw: unknown): CellValue {
  if (raw === undefined || raw === null || raw === "") return null;
  return Array.isArray(raw) ? raw.map((v) => String(v)) : String(raw);
}

function rowGone(key: string, typed = ""): WriteResult {
  return { kind: "error", code: "row_gone", message: key, typed };
}

function hashMap(table: Table): Map<string, string> {
  const map = new Map<string, string>();
  table.keys.forEach((k, i) => map.set(k, table.hashes[i]!));
  return map;
}
