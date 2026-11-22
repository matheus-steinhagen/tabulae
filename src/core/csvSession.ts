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
 * - load() pede só o record.query, que traz as colunas na ordem do arquivo
 *   em data.fields (G-170 do incisa, 1.102.0; D-033); devolve
 *   { kind: "ok", table, changed, timings } (changed: as chaves das linhas
 *   mudadas por outro programa desde a leitura anterior) ou { kind: "error" }.
 *   Pedida durante outra leitura, espera por ela e lê uma vez mais; os
 *   pedidos que chegam enquanto essa espera dividem a mesma (D-037).
 *   A releitura de um arquivo que só cresceu lê só as linhas novas, pelo
 *   after com o prefix_hash do collection.state pedido depois da leitura
 *   anterior (D-048); o resultado traz tail: true. stateSettled() espera
 *   esse pedido (testes e medição).
 * - readTable(call, csv) é uma leitura inteira, sem sessão: { kind: "ok",
 *   table, hash } ou o erro; a sessão lê por ela, e a fórmula que cita outro
 *   CSV também (D-066).
 * - onLoad(ouvinte) registra quem recebe cada resultado de leitura (os
 *   painéis do mesmo CSV, que dividem a sessão, D-037); devolve a função que
 *   desfaz o registro. load() só resolve depois que todos os ouvintes
 *   terminaram.
 * - As gravações devolvem um WriteResult e nunca lançam por causa do incisa
 *   (D-004):
 *   edit(key, column, value) — value texto, lista ou null; null e o texto
 *     vazio esvaziam pelo unset (o set vazio é recusado, D-372 do incisa);
 *     na divergence, mescla (D-020): grava de novo, dá "already", ou devolve
 *     "choose" com o hash atual para writeChosen;
 *   writeChosen(choice) — grava o valor da pessoa com o hash da recusa;
 *   addRow(name, fields) — linha nova (nome num CSV com nome; fields não
 *     vazio num CSV sem nome, D-017);
 *   deleteRow(key), renameRow(key, name), deleteColumn(column);
 *   renameColumn(de, para) pelo collection.field, com expected_fields (D-041);
 *   addRows(linhas) acrescenta várias linhas sem nome numa operação só
 *     (o colar além do fim; items do record.add, D-049);
 *   editBatch(mudanças) grava várias células numa operação só (o lote do
 *     colar e do preencher, D-044);
 *   undoOperation(id) desfaz uma operação do histórico pelo op.undo (D-042);
 *   toda gravação de linha e de coluna leva as colunas lidas
 *   (expected_fields: edit, editBatch, addRow, addRows, deleteRow,
 *   deleteColumn, renameColumn; o record.rename não a aceita); o cabeçalho
 *   trocado por fora volta como refused "fields_changed", com as colunas
 *   atuais em message (D-034, D-076);
 *   undo(), redo() — só as operações do próprio tabulae nesta sessão
 *     (D-018); a recusa do undo traz a operação (op), e revert(op) grava de
 *     volta o valor de antes de uma célula; o undo e o redo confirmados
 *     também trazem a operação (op), para a tela acompanhar a configuração.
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
 * D-018, D-020, D-033, D-034, D-037, D-041, D-042, D-044, D-048, D-049, D-076.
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
 * L-05 (2026-11-12): a edição e o apagar de linha mandam expected_fields
 *   (G-166 do incisa, 1.110.0). Por quê: o hash da linha não protege do
 *   cabeçalho trocado por fora; sem a condição, o set na coluna antiga a
 *   recriava em silêncio (S-10). A coluna de intenção segue possível: a
 *   condição é sobre as colunas de antes da gravação. Status: ativa.
 * L-06 (2026-11-12): a leitura não é mais descartada quando outra começa
 *   depois; a segunda espera a primeira. Por quê: com a sessão dividida
 *   entre painéis (D-037), descartar deixaria um painel sem o resultado e
 *   sem as linhas mudadas que ele trazia. Status: ativa.
 * L-07 (2026-11-14): a releitura lê só o fim quando pode (D-048), e
 *   qualquer dúvida cai na leitura inteira. Por quê: a leitura inteira é
 *   sempre certa; o after é só um atalho, e um atalho errado mostraria uma
 *   tabela que não é a do arquivo. Status: ativa.
 */

import { callIncisa, type CallOptions, type Timings } from "../incisa/transport.js";
import type { IncisaResponse, Params } from "../incisa/envelope.js";
import { resolvePending } from "../incisa/pending.js";
import { appendRows, buildTable, cellSource, listOf, replaceCell, type IncisaRecord, type Table } from "../grid/table.js";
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

/**
 * Uma leitura inteira de um CSV, sem sessão: o record.query e a tabela. A
 * sessão a usa, e a fórmula que cita outro CSV também (DEC-67, D-066).
 */
export async function readTable(
  call: Omit<CallOptions, "effect" | "requestId">,
  csvPath: string,
): Promise<{ kind: "ok"; table: Table; hash: string | null; timings: Timings; buildStart: number } | { kind: "error"; code: string; message: string }> {
  const query = await callIncisa("record.query", { target: { collection: csvPath } }, { ...call, effect: "read" });
  if (query.kind === "transport_error") return { kind: "error", code: query.code, message: query.stderrTail };
  if (query.kind === "unknown_outcome") return { kind: "error", code: query.reason, message: "" };
  if (query.response.status !== "ok") {
    return { kind: "error", code: query.response.error?.code ?? "unexpected_status", message: query.response.error?.message ?? query.response.status };
  }
  const fieldList = query.response.data?.fields;
  if (!Array.isArray(fieldList)) return { kind: "error", code: "bad_output", message: "record.query sem data.fields" };
  const records = (query.response.data?.records ?? []) as IncisaRecord[];
  const buildStart = performance.now();
  const table = buildTable(csvPath, fieldList.map(String), records);
  const fileHash = query.response.data?.hash;
  return { kind: "ok", table, hash: typeof fileHash === "string" ? fileHash : null, timings: query.timings, buildStart };
}

export type LoadResult =
  | { kind: "ok"; table: Table; changed: string[]; timings: { queryMs: number; buildMs: number; totalMs: number; incisa: Timings }; tail?: boolean }
  | { kind: "error"; code: string; message: string };

/** Uma operação do próprio tabulae, para desfazer (D-018). */
export interface OwnOperation {
  operationId: string;
  /** rename_column: key é o nome antigo, column o novo (D-041). */
  action: "edit" | "add" | "delete" | "rename" | "delete_column" | "rename_column" | "batch";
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
  | { kind: "committed"; operationId: string | null; ref: string | null; hash: string | null; totalMs: number; op?: OwnOperation }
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

/** O texto de um valor como o arquivo o tem: a lista em JSON (VAL-04). */
export function valueText(value: unknown): string {
  if (value === undefined || value === null) return "";
  return Array.isArray(value) ? JSON.stringify(value.map((v) => String(v))) : String(value);
}

export class CsvSession {
  table: Table | null = null;
  private running: Promise<LoadResult> | null = null;
  private queued: Promise<LoadResult> | null = null;
  private readonly listeners = new Set<(r: LoadResult) => void | Promise<void>>();
  private ownHashes = new Set<string>();
  private skipNextDiff = false;
  /** O último registro do arquivo lido, com o prefix_hash, para reler só o fim (D-048). */
  private last: { line: number; hash: string; prefix_hash: string } | null = null;
  private fileHash: string | null = null;
  private stateCall: Promise<void> = Promise.resolve();
  /** As operações gravadas por esta sessão, para o histórico marcá-las (GRA-01). */
  readonly ownOperationIds = new Set<string>();
  private undoStack: OwnOperation[] = [];
  private redoStack: { undoOperationId: string; op: OwnOperation }[] = [];

  constructor(
    readonly csvPath: string,
    private readonly call: CallBase,
    private readonly pending: PendingStore | null = null,
  ) {}

  onLoad(listener: (r: LoadResult) => void | Promise<void>): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Uma leitura por vez; a pedida durante outra lê depois dela, e os pedidos seguintes a dividem (D-037). */
  load(): Promise<LoadResult> {
    if (!this.running) return this.start();
    if (!this.queued) {
      this.queued = this.running.then(() => {
        this.queued = null;
        return this.start();
      });
    }
    return this.queued;
  }

  private start(): Promise<LoadResult> {
    const p = this.read().then(async (r) => {
      await Promise.all([...this.listeners].map((l) => l(r)));
      return r;
    });
    const running = p.finally(() => {
      if (this.running === running) this.running = null;
    });
    this.running = running;
    return running;
  }

  /** A sondagem do collection.state depois da última leitura terminou (testes e medição). */
  stateSettled(): Promise<void> {
    return this.stateCall;
  }

  private wrote(): void {
    this.skipNextDiff = true;
    this.last = null;
  }

  /**
   * Toma o last do collection.state, se ele é do mesmo arquivo que a leitura deu
   * (o hash do arquivo inteiro igual); senão, a próxima leitura é inteira (D-048).
   */
  private rememberLast(fileHash: string): void {
    this.last = null;
    this.fileHash = fileHash;
    this.stateCall = callIncisa("collection.state", { target: this.target() }, { ...this.call, effect: "read" }).then((r) => {
      if (r.kind !== "response" || r.response.status !== "ok" || this.fileHash !== fileHash) return;
      const data = r.response.data ?? {};
      const last = data.last as { line?: unknown; hash?: unknown; prefix_hash?: unknown } | null | undefined;
      if (data.hash !== fileHash || !last || typeof last.line !== "number" || typeof last.hash !== "string" || typeof last.prefix_hash !== "string") return;
      this.last = { line: last.line, hash: last.hash, prefix_hash: last.prefix_hash };
    });
  }

  /** Lê só o que veio depois do último registro conhecido; null quando a leitura tem de ser inteira (D-048). */
  private async readTail(): Promise<LoadResult | null> {
    const table = this.table;
    const after = this.last;
    if (!table || !after) return null;
    const start = performance.now();
    const query = await callIncisa("record.query", { target: this.target(), after }, { ...this.call, effect: "read" });
    if (query.kind !== "response" || query.response.status !== "ok") return null;
    const data = query.response.data ?? {};
    if (!Array.isArray(data.fields) || typeof data.hash !== "string") return null;
    const buildStart = performance.now();
    const next = appendRows(table, data.fields.map(String), (data.records ?? []) as IncisaRecord[]);
    if (!next) return null;
    return this.finish(next, data.hash, query.timings, start, buildStart, true);
  }

  private finish(table: Table, fileHash: string | null, timings: Timings, start: number, buildStart: number, tail: boolean): LoadResult {
    const buildMs = performance.now() - buildStart;
    const changed = this.table && !this.skipNextDiff ? changedByOthers(hashMap(this.table), hashMap(table), this.ownHashes) : [];
    this.skipNextDiff = false;
    this.ownHashes = new Set(table.hashes.filter((h) => this.ownHashes.has(h)));
    this.table = table;
    if (fileHash === null) this.last = null;
    else if (!(tail && fileHash === this.fileHash)) this.rememberLast(fileHash);
    return { kind: "ok", table, changed, timings: { queryMs: timings.totalMs, buildMs, totalMs: performance.now() - start, incisa: timings }, tail };
  }

  private async read(): Promise<LoadResult> {
    const tail = await this.readTail();
    if (tail) return tail;
    const start = performance.now();
    const r = await readTable(this.call, this.csvPath);
    if (r.kind === "error") return r;
    return this.finish(r.table, r.hash, r.timings, start, r.buildStart, false);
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

  addRow(name: string | null, fields: Record<string, string | string[]>): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const params: Params = { target: this.target() };
      if (name !== null) params.name = name;
      if (name === null || Object.keys(fields).length > 0) params.fields = fields;
      // Toda gravação leva as colunas lidas (D-076): o cabeçalho trocado por fora recusa, nunca recria a coluna antiga.
      if (this.table) params.expected_fields = this.table.columns;
      const r = await this.write("record.add", params, { key: name ?? "", column: "", text: name ?? Object.values(fields).map(valueText).join(", ") });
      if (r.kind === "committed") {
        if (r.hash) this.ownHashes.add(r.hash);
        this.pushOwn(r, { action: "add", key: name ?? "", column: "", before: null });
      }
      return strip(r);
    });
  }

  /**
   * Acrescenta várias linhas sem nome numa operação só, um desfazer, ou nenhuma
   * (o colar além do fim, D-049; items do record.add, D-379 do incisa), também num
   * CSV com nomes (DEC-56). Cada linha tem ao menos um valor (D-017); o lote leva
   * as colunas lidas.
   */
  addRows(rows: Record<string, string | string[]>[]): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const table = this.table;
      if (!table) return rowGone("");
      const items = rows.map((fields) => ({ fields }));
      const text = rows.map((f) => Object.values(f).map(valueText).join("\t")).join("\n");
      const r = await this.write("record.add", { target: this.target(), items, expected_fields: table.columns }, { key: "", column: "", text });
      if (r.kind === "committed") {
        // A resposta traz só o hash do arquivo; as linhas novas não são "de fora".
        // O last continua valendo: o arquivo só cresceu, e a releitura lê só o fim (D-048).
        this.skipNextDiff = true;
        this.pushOwn(r, { action: "add", key: "", column: "", before: null });
      }
      return strip(r);
    });
  }

  deleteRow(key: string): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const row = this.rowOf(key);
      if (row < 0) return rowGone(key);
      const t = this.table!;
      const r = await this.write("record.delete", { target: this.target(), ref: t.refs[row]!, expected_current_hash: t.hashes[row]!, expected_fields: t.columns }, { key, column: "", text: key });
      if (r.kind === "committed") {
        this.wrote();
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
        this.wrote();
        this.pushOwn(r, { action: "rename", key: name, column: "", before: key });
      }
      return strip(r);
    });
  }

  deleteColumn(column: string): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const params = { target: this.target(), where: [{ field: column, op: "exists", value: true }], all: true, unset: [column], ...(this.table ? { expected_fields: this.table.columns } : {}) };
      const r = await this.write("record.edit", params, { key: "", column, text: column });
      if (r.kind === "committed") {
        this.wrote();
        this.pushOwn(r, { action: "delete_column", key: "", column, before: null });
      }
      return strip(r);
    });
  }

  /**
   * Desfaz uma operação do histórico pelo operation_id (D-042), também de
   * outra sessão ou de antes de fechar a grade; o incisa decide se ela ainda
   * se desfaz (a última do arquivo, ou só as linhas dela, D-366 dele). Sai
   * da pilha do desfazer desta sessão, se estava nela.
   */
  undoOperation(operationId: string): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const r = strip(await this.write("op.undo", { operation_id: operationId }, { key: "", column: "", text: "" }));
      if (r.kind === "committed") {
        this.wrote();
        this.undoStack = this.undoStack.filter((op) => op.operationId !== operationId);
        this.redoStack = [];
      }
      return r;
    });
  }

  /**
   * Grava várias células de várias linhas numa operação só, um desfazer, ou
   * nenhuma (colar e preencher, DEC-17; items do record.edit, G-158 do
   * incisa). Cada linha leva o hash lido; o lote leva as colunas lidas (D-044).
   */
  editBatch(changes: { key: string; column: string; value: CellValue }[]): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      const table = this.table;
      if (!table) return rowGone("");
      const byRow = new Map<string, { set: Record<string, string | string[]>; unset: string[] }>();
      for (const c of changes) {
        if (this.rowOf(c.key) < 0) return rowGone(c.key);
        const row = byRow.get(c.key) ?? { set: {}, unset: [] };
        const value = cleared(c.value);
        if (value === null) row.unset.push(c.column);
        else row.set[c.column] = value;
        byRow.set(c.key, row);
      }
      const items = [...byRow].map(([key, change]) => {
        const row = this.rowOf(key);
        return {
          ref: table.refs[row]!,
          expected_current_hash: table.hashes[row]!,
          ...(Object.keys(change.set).length > 0 ? { set: change.set } : {}),
          ...(change.unset.length > 0 ? { unset: change.unset } : {}),
        };
      });
      const text = changes.map((c) => valueText(c.value)).join("\t");
      const r = await this.write("record.edit", { target: this.target(), items, expected_fields: table.columns }, { key: "", column: "", text });
      if (r.kind === "committed") {
        // A resposta do lote traz só o hash do arquivo: a releitura não marca as linhas do lote como mudadas por fora.
        this.wrote();
        this.pushOwn(r, { action: "batch", key: "", column: "", before: null });
      }
      return strip(r);
    });
  }

  /** Renomeia uma coluna do arquivo pelo collection.field, com as colunas lidas (D-041). */
  renameColumn(from: string, to: string): Promise<WriteResult> {
    return queue.run(this.csvPath, async () => {
      if (!this.table) return rowGone(from, to);
      const params = { target: this.target(), from, to, expected_fields: this.table.columns };
      const r = await this.write("collection.field", params, { key: "", column: from, text: to });
      if (r.kind === "committed") {
        this.wrote();
        this.pushOwn(r, { action: "rename_column", key: from, column: to, before: null });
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
        this.wrote();
        this.redoStack.push({ undoOperationId: r.operationId, op });
        return { ...r, op };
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
        this.wrote();
        this.undoStack.push({ ...entry.op, operationId: r.operationId });
        return { ...r, op: entry.op };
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
  private async editNow(key: string, column: string, given: CellValue, forced: { ref: string; hash: string; before: string } | null): Promise<WriteResult> {
    const value = cleared(given);
    const typed = valueText(value);
    const row = this.rowOf(key);
    if (!this.table || row < 0) return rowGone(key, typed);
    const table = this.table;
    const col = table.columns.indexOf(column);
    const base = col >= 0 ? cellSource(table, row, col) : "";
    let before: CellValue = forced ? (forced.before === "" ? null : forced.before) : col >= 0 ? (listOf(table, row, col) ?? (base === "" ? null : base)) : null;
    const ref = forced?.ref ?? table.refs[row]!;
    // expected_fields: as colunas lidas, na ordem; o cabeçalho trocado por fora
    // recusa a gravação em vez de recriar a coluna antiga (R-03, D-034).
    const change = { expected_fields: table.columns, ...(value === null ? { unset: [column] } : { set: { [column]: value } }) };
    const what = { key, column, text: typed };
    let r = await this.write("record.edit", { target: this.target(), ref, expected_current_hash: forced?.hash ?? table.hashes[row]!, ...change }, what);
    if (r.kind === "refused" && r.code === "divergence" && !forced && r.details) {
      const d = r.details;
      // A ref da divergence é a da linha: CSV/NOME numa linha com nome
      // (G-171 do incisa, 1.101.0; antes vinha pelo número da linha, S-27).
      const sameRow = d.ref === ref;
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
    // A divergence só com a lista de campos é o cabeçalho trocado (expected_fields, D-034).
    if (response.error?.code === "divergence" && Array.isArray(d.fields)) {
      return { kind: "refused", code: "fields_changed", message: d.fields.map(String).join(", "), typed };
    }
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

/** O texto vazio esvazia pelo unset, venha de onde vier: o incisa recusa set com valor vazio (D-372 dele). */
function cleared(value: CellValue): CellValue {
  return value === "" ? null : value;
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
