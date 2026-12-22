/**
 * src/data/session.ts
 *
 * O QUE É
 * A sessão de um CSV aberto: lê o arquivo, guarda a tabela, aplica cada
 * ordem (célula, lote, linha, coluna) na memória, grava o arquivo inteiro em
 * seguida e guarda o desfazer e o refazer.
 *
 * POR QUE EXISTE
 * É o lado dos dados (D-080): a tela só desenha e repassa as ordens. Sem
 * Obsidian: o arquivo chega por CsvFile, que o plugin liga à vault e o teste
 * liga à memória.
 *
 * CONTRATO
 * - new CsvSession(arquivo). arquivo.stamp() é o carimbo barato do
 *   arquivo (data e tamanho), read() lê os bytes com o carimbo, e
 *   write(bytes, carimbo esperado) grava só se o arquivo ainda tem esse
 *   carimbo, ou devolve "changed".
 * - load() relê quando o carimbo mudou; o arquivo que só cresceu lê só as
 *   linhas novas (D-048). Devolve { kind: "same" }, { kind: "ok", table,
 *   changed, reread, readOnly } ou { kind: "error", code } (code é chave de
 *   locale: csv.*, file.missing). changed são os ids das linhas que outro
 *   programa mudou ou acrescentou; reread diz que a tabela foi relida inteira
 *   (os ids são outros, e o desfazer recomeça, DEC-63). Uma leitura por vez;
 *   a pedida durante outra lê depois dela, e as seguintes a dividem (D-037).
 * - onLoad(ouvinte) recebe cada tabela nova: a relida e a de cada ordem, logo
 *   depois de aplicada na memória (a tela redesenha sem esperar o disco).
 * - As ordens devolvem Promise<WriteResult> e nunca lançam:
 *   edit(id, coluna, valor), editBatch(mudanças, linhas novas) (as células e
 *   as linhas novas no fim numa ordem só, com um desfazer: o colar),
 *   addRows(linhas) (cada linha é um mapa coluna → valor; a linha vazia
 *   vale), deleteRows(ids),
 *   insertColumn(nome), deleteColumn(nome), renameColumn(de, para),
 *   reorderColumns(ordem) (as mesmas colunas, noutra ordem no arquivo),
 *   undo(), redo(). { kind: "done", ids?, renamed?, reordered? } (reordered:
 *   o desfazer ou refazer mudou a ordem das colunas) ou { kind: "refused",
 *   code, typed }: read_only, row_gone, column.missing, column.exists,
 *   column.name_invalid, nothing_to_undo, nothing_to_redo, file.changed
 *   (o arquivo mudou por fora antes de a gravação sair: a sessão relê, e as
 *   ordens ainda não gravadas se perdem, com o texto digitado em typed) e
 *   file.write_failed.
 * - Gravações seguidas saem numa escrita só: cada ordem espera a anterior, e
 *   a que acha a sua já escrita por outra só confirma.
 * - columnNameProblem(nome, colunas) é a regra do nome de uma coluna nova ou
 *   renomeada: o nome de uma propriedade do Obsidian (lido pelo YAML como uma
 *   chave simples, sem @ no começo) que nenhuma coluna tem, sem acentos nem
 *   maiúsculas (D-082).
 *
 * DEPENDÊNCIAS
 * Pode importar: data/csv, data/table
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/session.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 8.3. D-037, D-048, D-080, D-081, D-082, D-087.
 *
 * NOTAS PARA IA
 * A ordem aplica na memória antes de gravar; a releitura pedida enquanto há
 * ordem sem gravar não lê (a gravação vai achar o carimbo trocado e reler).
 * A gravação própria muda o carimbo: o evento de mudança do Obsidian que ela
 * dispara acha o carimbo igual e não relê.
 * O lote guarda o texto de antes de cada célula no primeiro refazer (o que a
 * ordem aplica), sem mapa das linhas na hora de montar; a linha que sumiu
 * recusa ali, com row_gone. source, values e lists andam juntas (eachCells).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-22): o desfazer guarda funções que refazem e desfazem pela
 *   id da linha, e não cópias da tabela. Por quê: copiar 30 mil linhas a
 *   cada ordem custa memória, e a id acha a linha onde ela estiver.
 *   Status: ativa.
 */

import { decodeCsv, normalize, parseCsv, parseTail, writeCsv, type CsvDoc } from "./csv.js";
import { buildTable, newIds, rowCount, setCell, valueText, type CellValue, type Table } from "./table.js";

export interface CsvFile {
  stamp(): Promise<string | null>;
  read(): Promise<{ bytes: Uint8Array; stamp: string } | null>;
  write(bytes: Uint8Array, expected: string | null): Promise<string | "changed">;
}

export type LoadResult =
  | { kind: "same" }
  | { kind: "ok"; table: Table; changed: number[]; reread: boolean; readOnly: string | null }
  | { kind: "error"; code: string };

export type Renamed = { from: string; to: string };
export type WriteResult = { kind: "done"; ids?: number[]; renamed?: Renamed; reordered?: true } | { kind: "refused"; code: string; typed: string };

interface Step {
  undo(t: Table): boolean;
  redo(t: Table): boolean;
  renamed?: Renamed;
  /** O passo muda a ordem das colunas: quem desfaz ou refaz acerta a visualização (D-087). */
  reordered?: true;
}

const encoder = new TextEncoder();
const refused = (code: string, typed = ""): WriteResult => ({ kind: "refused", code, typed });

/** O nome de uma propriedade que o YAML lê como uma chave simples (a regra do frontmatter, D-082). */
function plainKey(name: string): boolean {
  if (name !== name.trim() || name === "" || /[\r\n\t]/.test(name)) return false;
  if (/^[[\]{}#&*!|>'"%@`,]/.test(name) || /^[-?:](\s|$)/.test(name)) return false;
  return !name.includes(": ") && !name.endsWith(":") && !name.includes(" #");
}

export function columnNameProblem(name: string, columns: readonly string[]): string | null {
  if (!plainKey(name)) return "column.name_invalid";
  const k = normalize(name);
  return columns.some((c) => normalize(c) === k) ? "column.exists" : null;
}

function rowSignature(t: Table, r: number): string {
  let s = "";
  for (const col of t.source) s += col[r]! + "\u0000";
  return s;
}

function sameRow(a: Table, ra: number, b: Table, rb: number): boolean {
  for (let c = 0; c < a.source.length; c++) if (a.source[c]![ra] !== b.source[c]![rb]) return false;
  return true;
}

/**
 * Os ids das linhas de agora que a tabela de antes não tinha (o texto
 * inteiro da linha). O começo e o fim iguais se comparam célula a célula, sem
 * montar texto; só o meio entre eles vai para o conjunto.
 */
function changedRows(old: Table, now: Table): number[] {
  const on = rowCount(old);
  const nn = rowCount(now);
  let top = 0;
  while (top < on && top < nn && sameRow(old, top, now, top)) top++;
  let bottom = 0;
  while (bottom < on - top && bottom < nn - top && sameRow(old, on - 1 - bottom, now, nn - 1 - bottom)) bottom++;
  const before = new Set<string>();
  for (let r = top; r < on - bottom; r++) before.add(rowSignature(old, r));
  const out: number[] = [];
  for (let r = top; r < nn - bottom; r++) if (!before.has(rowSignature(now, r))) out.push(now.ids[r]!);
  return out;
}

type Cells = Pick<Table, "source" | "values" | "lists">;

/** f em cada uma das três listas por coluna (o texto, o mostrado, a lista), com a mesma de o ao lado. */
function eachCells(t: Cells, f: <A>(cols: A[][], other: A[][]) => A[][], o: Cells = t): void {
  t.source = f(t.source, o.source);
  t.values = f(t.values, o.values);
  t.lists = f(t.lists, o.lists);
}

/** Tira as linhas das posições dadas, em ordem crescente, de todas as colunas. */
function removeRows(t: Table, at: readonly number[]): void {
  const drop = new Set(at);
  const keep = (_: unknown, r: number) => !drop.has(r);
  t.ids = t.ids.filter(keep);
  eachCells(t, (a) => a.map((c) => c.filter(keep)));
}

/** Põe linhas de volta nas posições dadas (crescentes), com as ids e os textos guardados. */
function insertRows(t: Table, rows: readonly { at: number; id: number; cells: string[] }[]): void {
  for (const row of rows) {
    // A posição de antes, ou o fim, se a tabela ficou menor.
    const at = Math.min(row.at, t.ids.length);
    t.ids.splice(at, 0, row.id);
    for (let c = 0; c < t.columns.length; c++) {
      t.source[c]!.splice(at, 0, "");
      t.values[c]!.splice(at, 0, "");
      t.lists[c]!.splice(at, 0, undefined);
      setCell(t, at, c, row.cells[c]!);
    }
  }
}

export class CsvSession {
  table: Table | null = null;
  readOnly: string | null = null;
  private doc: CsvDoc | null = null;
  private text = "";
  private stamp: string | null = null;
  private running: Promise<LoadResult> | null = null;
  private queued: Promise<LoadResult> | null = null;
  private readonly listeners = new Set<(r: LoadResult & { kind: "ok" }) => void>();
  private undoStack: Step[] = [];
  private redoStack: Step[] = [];
  private seq = 0;
  private savedSeq = 0;
  private lostSeq = 0;
  private saving: Promise<unknown> = Promise.resolve();

  constructor(private readonly file: CsvFile) {}

  onLoad(listener: (r: LoadResult & { kind: "ok" }) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  load(): Promise<LoadResult> {
    if (!this.running) return this.start();
    this.queued ??= this.running.then(() => {
      this.queued = null;
      return this.start();
    });
    return this.queued;
  }

  private start(): Promise<LoadResult> {
    const running = this.read(false).finally(() => {
      if (this.running === running) this.running = null;
    });
    this.running = running;
    return running;
  }

  private unsaved(): boolean {
    return this.seq > Math.max(this.savedSeq, this.lostSeq);
  }

  private emit(changed: number[], reread: boolean): LoadResult & { kind: "ok" } {
    const r = { kind: "ok" as const, table: this.table!, changed, reread, readOnly: this.readOnly };
    for (const l of this.listeners) l(r);
    return r;
  }

  private async read(force: boolean): Promise<LoadResult> {
    const stamp = await this.file.stamp();
    if (stamp === null) return { kind: "error", code: "file.missing" };
    if (!force && this.table && (stamp === this.stamp || this.unsaved())) return { kind: "same" };
    const got = await this.file.read();
    if (!got) return { kind: "error", code: "file.missing" };
    const text = decodeCsv(got.bytes);
    if (text === null) return { kind: "error", code: "csv.encoding" };
    const old = this.table;
    // O arquivo que só cresceu: lê só o fim (D-048); qualquer dúvida lê tudo.
    if (old && this.doc && this.doc.end === this.doc.eol && text.length > this.text.length && text.startsWith(this.text)) {
      const tail = parseTail(this.doc, text.slice(this.text.length));
      if (tail) {
        const part = buildTable(old.columns, tail.rows);
        const table = { ...old, ids: old.ids.concat(part.ids) };
        eachCells(table, (a, b) => a.map((c, k) => c.concat(b[k]!)), part);
        this.table = table;
        this.doc.end = tail.end;
        this.text = text;
        this.stamp = got.stamp;
        return this.emit(part.ids, false);
      }
    }
    const parsed = parseCsv(text);
    if (parsed.kind === "error") return { kind: "error", code: parsed.reason };
    const doc = parsed.doc;
    const table = buildTable(doc.header, doc.rows);
    doc.rows = [];
    const changed: number[] = [];
    // O que outro programa mudou: as linhas que a tabela de antes não tinha, pelo texto inteiro.
    // Com o cabeçalho trocado, nada se destaca: a troca das colunas tem o aviso dela.
    if (old && old.columns.join("\u0000") === table.columns.join("\u0000")) changed.push(...changedRows(old, table));
    this.doc = doc;
    this.text = text;
    this.stamp = got.stamp;
    this.table = table;
    this.readOnly = doc.readOnly;
    this.undoStack = [];
    this.redoStack = [];
    return this.emit(changed, true);
  }

  // ----- as ordens -----

  /** Aplica um passo novo: na memória, na pilha do desfazer, na tela, e grava. */
  private apply(step: Step, typed: string, extra: { ids?: number[] } = {}): Promise<WriteResult> {
    const t = this.table!;
    if (!step.redo(t)) return Promise.resolve(refused("row_gone", typed));
    this.undoStack.push(step);
    this.redoStack = [];
    return this.commit(typed, { ...extra, ...(step.renamed ? { renamed: step.renamed } : {}) });
  }

  private ready(typed = ""): WriteResult | null {
    if (!this.table || !this.doc) return refused("file.missing", typed);
    if (this.readOnly) return refused("read_only", typed);
    return null;
  }

  private commit(typed: string, done: { ids?: number[]; renamed?: Renamed; reordered?: true }): Promise<WriteResult> {
    const seq = ++this.seq;
    this.table = { ...this.table! };
    this.emit([], false);
    const run = this.saving.then(() => this.flush(seq, typed, done));
    this.saving = run;
    return run;
  }

  private async flush(seq: number, typed: string, done: { ids?: number[]; renamed?: Renamed }): Promise<WriteResult> {
    if (seq <= this.savedSeq) return { kind: "done", ...done };
    if (seq <= this.lostSeq) return refused("file.changed", typed);
    const upTo = this.seq;
    const t = this.table!;
    const text = writeCsv(this.doc!, t.columns, t.source, rowCount(t));
    let stamp: string;
    try {
      stamp = await this.file.write(encoder.encode(text), this.stamp);
    } catch {
      return this.lose("file.write_failed", typed);
    }
    if (stamp === "changed") return this.lose("file.changed", typed);
    this.stamp = stamp;
    this.text = text;
    this.savedSeq = upTo;
    return { kind: "done", ...done };
  }

  /** A gravação que não saiu: as ordens aplicadas até aqui se perdem, e a tabela volta ao arquivo. */
  private async lose(code: string, typed: string): Promise<WriteResult> {
    this.lostSeq = this.seq;
    await this.read(true);
    return refused(code, typed);
  }

  edit(id: number, column: string, value: CellValue): Promise<WriteResult> {
    return this.editBatch([{ id, column, value }]);
  }

  /**
   * Várias células e linhas novas numa ordem só, com um desfazer (o colar, o
   * preencher, a janela da linha, D-044, D-049).
   */
  editBatch(changes: readonly { id: number; column: string; value: CellValue }[], rows: readonly Record<string, CellValue>[] = []): Promise<WriteResult> {
    const typed = [...changes.map((c) => valueText(c.value)), ...rows.flatMap((f) => Object.values(f).map(valueText))].join("\t");
    const blocked = this.ready(typed);
    if (blocked) return Promise.resolve(blocked);
    const t = this.table!;
    // O texto de antes é guardado no primeiro refazer; a linha que sumiu recusa ali (row_gone).
    const cells: { id: number; col: number; before?: string; after: CellValue }[] = [];
    for (const c of changes) {
      const col = t.columns.indexOf(c.column);
      if (col < 0) return Promise.resolve(refused("column.missing", typed));
      cells.push({ id: c.id, col, after: c.value === "" ? null : c.value });
    }
    if (rows.length > 0 && t.columns.length === 0) return Promise.resolve(refused("column.missing", typed));
    if (rows.some((f) => Object.keys(f).some((k) => !t.columns.includes(k)))) return Promise.resolve(refused("column.missing", typed));
    const ids = newIds(rows.length);
    const end = rowCount(t);
    const added = rows.map((f, k) => ({ at: end + k, id: ids[k]!, cells: t.columns.map((c) => valueText(f[c] ?? null)) }));
    const put = (tb: Table, after: boolean): boolean => {
      if (cells.length === 0) return true;
      const now = new Map(tb.ids.map((id, r) => [id, r]));
      if (cells.some((c) => !now.has(c.id))) return false;
      // Todos os textos de antes saem antes de gravar: a mesma célula pode vir duas vezes.
      if (after) for (const c of cells) c.before ??= tb.source[c.col]![now.get(c.id)!]!;
      for (const c of cells) setCell(tb, now.get(c.id)!, c.col, after ? c.after : c.before!);
      return true;
    };
    const set = new Set(ids);
    return this.apply(
      {
        redo: (tb) => put(tb, true) && (insertRows(tb, added), true),
        undo: (tb) => {
          removeRows(tb, tb.ids.flatMap((id, r) => (set.has(id) ? [r] : [])));
          return put(tb, false);
        },
      },
      typed,
      ids.length > 0 ? { ids } : {},
    );
  }

  /** Linhas novas no fim, numa ordem só; a linha vazia vale (D-081). */
  addRows(rows: readonly Record<string, CellValue>[]): Promise<WriteResult> {
    return this.editBatch([], rows);
  }

  deleteRows(ids: readonly number[]): Promise<WriteResult> {
    const blocked = this.ready();
    if (blocked) return Promise.resolve(blocked);
    const t = this.table!;
    const set = new Set(ids);
    const at = t.ids.flatMap((id, r) => (set.has(id) ? [r] : []));
    if (at.length !== set.size) return Promise.resolve(refused("row_gone"));
    const entries = at.map((r) => ({ at: r, id: t.ids[r]!, cells: t.source.map((c) => c[r]!) }));
    return this.apply(
      {
        redo: (tb) => {
          const now = tb.ids.flatMap((id, r) => (set.has(id) ? [r] : []));
          if (now.length !== set.size) return false;
          removeRows(tb, now);
          return true;
        },
        undo: (tb) => (insertRows(tb, entries), true),
      },
      "",
    );
  }

  /** A coluna nova entra no fim do cabeçalho na hora, vazia (DEC-81). */
  insertColumn(name: string): Promise<WriteResult> {
    const blocked = this.ready(name);
    if (blocked) return Promise.resolve(blocked);
    const problem = columnNameProblem(name, this.table!.columns);
    if (problem) return Promise.resolve(refused(problem, name));
    return this.apply(
      {
        redo: (tb) => {
          const n = rowCount(tb);
          tb.columns = [...tb.columns, name];
          tb.source = [...tb.source, new Array<string>(n).fill("")];
          tb.values = [...tb.values, new Array<string>(n).fill("")];
          tb.lists = [...tb.lists, new Array<string[] | undefined>(n)];
          if (this.doc!.end === "") this.doc!.end = this.doc!.eol;
          return true;
        },
        undo: (tb) => dropColumn(tb, tb.columns.indexOf(name)) !== null,
      },
      name,
    );
  }

  deleteColumn(name: string): Promise<WriteResult> {
    const blocked = this.ready(name);
    if (blocked) return Promise.resolve(blocked);
    if (!this.table!.columns.includes(name)) return Promise.resolve(refused("column.missing", name));
    let saved: ReturnType<typeof dropColumn> = null;
    return this.apply(
      {
        redo: (tb) => (saved = dropColumn(tb, tb.columns.indexOf(name))) !== null,
        undo: (tb) => {
          if (!saved) return false;
          const at = saved.at;
          tb.columns = [...tb.columns.slice(0, at), name, ...tb.columns.slice(at)];
          eachCells(tb, (a, b) => [...a.slice(0, at), ...b, ...a.slice(at)], saved);
          return true;
        },
      },
      name,
    );
  }

  renameColumn(from: string, to: string): Promise<WriteResult> {
    const blocked = this.ready(to);
    if (blocked) return Promise.resolve(blocked);
    const t = this.table!;
    if (!t.columns.includes(from)) return Promise.resolve(refused("column.missing", to));
    const problem = columnNameProblem(to, t.columns.filter((c) => c !== from));
    if (problem) return Promise.resolve(refused(problem, to));
    const swap = (a: string, b: string) => (tb: Table) => {
      const k = tb.columns.indexOf(a);
      if (k < 0) return false;
      tb.columns = tb.columns.map((c, i) => (i === k ? b : c));
      return true;
    };
    return this.apply({ redo: swap(from, to), undo: swap(to, from), renamed: { from, to } }, to);
  }

  /** O cabeçalho numa ordem nova, com as mesmas colunas: cada coluna leva as células dela (D-087). */
  reorderColumns(order: readonly string[]): Promise<WriteResult> {
    const blocked = this.ready();
    if (blocked) return Promise.resolve(blocked);
    const before = [...this.table!.columns];
    if (order.length !== before.length || !before.every((c) => order.includes(c))) return Promise.resolve(refused("column.missing"));
    if (order.every((c, i) => c === before[i])) return Promise.resolve({ kind: "done" });
    const to = (target: readonly string[]) => (tb: Table) => {
      const at = target.map((c) => tb.columns.indexOf(c));
      if (at.some((k) => k < 0) || at.length !== tb.columns.length) return false;
      tb.columns = at.map((k) => tb.columns[k]!);
      eachCells(tb, (a) => at.map((k) => a[k]!));
      return true;
    };
    return this.apply({ redo: to([...order]), undo: to(before), reordered: true }, "");
  }

  undo(): Promise<WriteResult> {
    return this.step(this.undoStack, this.redoStack, "undo");
  }

  redo(): Promise<WriteResult> {
    return this.step(this.redoStack, this.undoStack, "redo");
  }

  private step(from: Step[], to: Step[], way: "undo" | "redo"): Promise<WriteResult> {
    const blocked = this.ready();
    if (blocked) return Promise.resolve(blocked);
    const step = from.pop();
    if (!step) return Promise.resolve(refused(way === "undo" ? "nothing_to_undo" : "nothing_to_redo"));
    if (!step[way](this.table!)) return Promise.resolve(refused("row_gone"));
    to.push(step);
    const renamed = step.renamed && (way === "undo" ? { from: step.renamed.to, to: step.renamed.from } : step.renamed);
    return this.commit("", { ...(renamed ? { renamed } : {}), ...(step.reordered ? { reordered: true as const } : {}) });
  }
}

/** Tira a coluna da posição dada; devolve a posição e as células dela (uma coluna em cada lista). */
function dropColumn(t: Table, at: number): (Cells & { at: number }) | null {
  if (at < 0) return null;
  const saved = { at, source: t.source.slice(at, at + 1), values: t.values.slice(at, at + 1), lists: t.lists.slice(at, at + 1) };
  const keep = (_: unknown, k: number) => k !== at;
  t.columns = t.columns.filter(keep);
  eachCells(t, (a) => a.filter(keep));
  return saved;
}
