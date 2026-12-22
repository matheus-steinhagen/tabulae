/**
 * src/view/expr.ts
 *
 * O QUE É
 * A linguagem dos filtros do Bases: as expressões (`Data >= date("2026-09-10")`,
 * `Tipo.contains("show")`, `today() - "1 week"`) e a árvore and/or/not que as
 * junta, lidas, conferidas e avaliadas linha a linha; e o filtro guardado
 * na visualização, como texto: montar, juntar, renomear a coluna, resumir.
 *
 * POR QUE EXISTE
 * O bloco ```tabulae e a grade filtram como o Bases (DEC-84, DEC-89): quem
 * já escreve um .base escreve o filtro do mesmo jeito, e há um filtro só. A linguagem é pura, sem DOM e sem
 * o Obsidian; o que só o Obsidian sabe (a data de agora, o formato do moment,
 * achar um arquivo pelo link) chega pelo ExprHost.
 *
 * CONTRATO
 * - compileFilter(valor do YAML) devolve { kind: "ok", filter } ou
 *   { kind: "error", statement, code, args }. O valor é uma expressão (texto,
 *   número ou booleano), uma lista (todas valem, E) ou um objeto com uma só
 *   das chaves and, or, not, cada uma com uma lista (ou um item); not é
 *   "nenhuma vale", como no Bases.
 * - testFilter(filter, escopo) diz se a linha passa; lança ExprError, com a
 *   expressão em statement, quando ela não pode ser avaliada (coluna, função
 *   ou método que não existem, número inválido).
 * - Valores: null, booleano, número, texto, lista, data, duração, link,
 *   expressão regular, arquivo e objeto. A célula vazia é null, e a coluna
 *   que não existe também.
 * - A semântica é a do Bases, lida no código do Obsidian 1.15.1 (D-086):
 *   == é o looseEquals (8 == "8"; a lista de um item é igual ao item; a data
 *   sem hora compara o dia; null só é igual a null); a ordem com null dá
 *   null, e só a data (ou a duração) à esquerda lê o texto à direita; && e
 *   || dão booleano; ! e - de null dão null; + com texto junta; a conta que
 *   o Bases recusa dá null; o verdadeiro de uma lista é não estar vazia.
 * - Operadores, da menor para a maior precedência (a do JavaScript, que o
 *   Bases segue): ||; &&; == !=; < > <= >=; + -; * / %; ! e - unários;
 *   . [] () depois do valor.
 * - Data ± duração (um texto como "1 week", "1M", "4h" ou duration(...)) é
 *   uma data; data − data é uma duração; duração × número só com a duração à
 *   esquerda. As unidades: y, M, w, d, h, m, s, por extenso em inglês no
 *   singular ou plural; M é mês e m é minuto.
 * - Um nome solto é a coluna da linha, ou a coluna de fórmula; note.x e
 *   note["x"] também; formula.x é só a fórmula; this é a nota que tem o
 *   bloco (this.x é a propriedade, this.file o arquivo); file, numa linha de
 *   CSV, é null (a linha não é arquivo).
 * - Não há data sem aspas: 2026-09-10 é a conta 2026 − 9 − 10, como no Bases;
 *   a data é date("2026-09-10"), ou o texto à direita de uma data.
 * - Somar meses corta o dia no fim do mês (31/01 + 1M = 28/02), como o
 *   moment. O texto só vira número quando volta igual ("0800" fica texto).
 *   O nome, o caminho e a pasta de um arquivo são sempre texto.
 * - Limites, porque o filtro vem de uma nota: MAX_DEPTH parênteses,
 *   colchetes e sinais (too_deep); repeat até MAX_TEXT caracteres; só as
 *   funções e as propriedades próprias, nunca as herdadas do JavaScript.
 * - allOf(filtros) junta os que existem com E (o do bloco e o da
 *   visualização).
 * - O filtro guardado (FilterValue, D-093): columnRef(nome) é a coluna numa
 *   expressão (o nome solto, ou note["Nome"] quando não é identificador ou
 *   é reservado); cellFilter(coluna, valor) é Coluna == literal (null,
 *   número e booleano sem aspas, a lista entre colchetes, o link como
 *   link("alvo"), o resto entre aspas, com a barra antes da aspa e da
 *   barra); addToFilter(atual, expressão) junta com E (no fim do and ou da
 *   lista, ou num and novo); filterColumns(valor) são as colunas citadas;
 *   renameInFilter(valor, de, para) troca a coluna em cada expressão;
 *   filterSummary(valor) é a linha da barra (∧, ∨, ¬). Coluna citada é o
 *   nome solto que não é chamada de função nem vem depois de um ponto, e
 *   note.x e note["x"]; o texto entre aspas nunca, nem this.x, formula.x e
 *   file.x.
 *
 * DEPENDÊNCIAS
 * Pode importar: view/value
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/expr.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seções 4.2 e 7. DEC-84, DEC-89. D-085, D-086, D-093.
 *
 * NOTAS PARA IA
 * As funções e os métodos são os da página "Functions" da ajuda do Bases
 * (2026-12-21). Os que só desenham (html, image, icon) ficam de fora: o
 * filtro só decide se a linha entra. Nada de eval nem de Function: o
 * analisador é próprio, e a expressão vem da nota. A data lida de um texto
 * é guardada (até DATE_MEMO textos) e dividida entre as linhas: nunca mude
 * uma DateV, crie outra. O [[link]] de um valor é a regra de view/value
 * (D-085). A renomeação lê o texto com o mesmo tokenize da avaliação
 * (cada pedaço sabe onde começa e acaba): nunca uma expressão regular
 * própria. Dentro de filter(), map() e reduce(), value, index e acc são
 * as variáveis do Bases; uma coluna com um desses nomes é renomeada
 * também ali (o caso raro fica).
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { valueItem } from "./value.js";

export interface FileInfo {
  name: string;
  basename: string;
  path: string;
  folder: string;
  ext: string;
  size: number;
  ctime: number;
  mtime: number;
  tags: string[];
  /** Os caminhos dos arquivos que ele cita, já achados. */
  links: string[];
  properties: Record<string, unknown>;
}

export interface ExprHost {
  now(): number;
  /** A data no formato do moment (o mesmo do Bases). */
  format(ms: number, pattern: string): string;
  relative(ms: number): string;
  /** O arquivo que um caminho ou link acha, como o Obsidian acha um link. */
  file(path: string): FileInfo | null;
}

export interface RowScope {
  /** A coluna da linha: o texto, a lista, null se vazia; undefined se a coluna não existe. */
  column(name: string): Value | undefined;
  formula(name: string): Value | undefined;
  /** A nota que tem o bloco. */
  self: FileInfo | null;
  host: ExprHost;
}

type DateV = { t: "date"; ms: number; time: boolean };
type DurationV = { t: "duration"; months: number; ms: number };
type LinkV = { t: "link"; target: string; display: string };
type RegexV = { t: "regex"; re: RegExp };
type FileV = { t: "file"; info: FileInfo };
type ObjectV = { t: "object"; entries: Record<string, Value> };
export type Value = null | boolean | number | string | Value[] | DateV | DurationV | LinkV | RegexV | FileV | ObjectV;

export class ExprError extends Error {
  /** A expressão do filtro em que o erro aconteceu (testFilter a preenche). */
  statement = "";
  constructor(
    readonly code: string,
    readonly args: Record<string, string> = {},
  ) {
    super(code);
  }
}

// ----- os valores -----

const isObj = (v: Value): v is DateV | DurationV | LinkV | RegexV | FileV | ObjectV => typeof v === "object" && v !== null && !Array.isArray(v);
const isDate = (v: Value): v is DateV => isObj(v) && v.t === "date";
const isDuration = (v: Value): v is DurationV => isObj(v) && v.t === "duration";
const isLink = (v: Value): v is LinkV => isObj(v) && v.t === "link";
const isFile = (v: Value): v is FileV => isObj(v) && v.t === "file";

const MOMENT = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/;
const NUMBER = /^-?\d+(\.\d+)?$/;

/** As datas já lidas (só os textos com a forma de data): a mesma coluna repete as datas; esvaziada acima de DATE_MEMO entradas. A DateV nunca é mudada, então é dividida. */
const DATE_MEMO = 10_000;
const dates = new Map<string, DateV | null>();

/** O texto lido como data: AAAA-MM-DD, com ou sem a hora; null se não é uma data que existe. */
function parseDate(text: string): DateV | null {
  const m = MOMENT.exec(text.trim());
  if (!m) return null;
  let date = dates.get(text);
  if (date !== undefined) return date;
  if (dates.size >= DATE_MEMO) dates.clear();
  date = readDate(m);
  dates.set(text, date);
  return date;
}

function readDate(m: RegExpExecArray): DateV | null {
  const [y, mo, d, h, mi, s] = [m[1], m[2], m[3], m[4] ?? "0", m[5] ?? "0", m[6] ?? "0"].map(Number) as [number, number, number, number, number, number];
  const date = new Date(y, mo - 1, d, h, mi, s);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d || h > 23 || mi > 59 || s > 59) return null;
  return { t: "date", ms: date.getTime(), time: m[4] !== undefined };
}

const UNITS: [RegExp, number, number][] = [
  [/^(y|years?)$/i, 12, 0],
  [/^(M|months?)$/, 1, 0],
  [/^months?$/i, 1, 0],
  [/^(w|weeks?)$/i, 0, 604_800_000],
  [/^(d|days?)$/i, 0, 86_400_000],
  [/^(h|hours?)$/i, 0, 3_600_000],
  [/^(m|minutes?)$/, 0, 60_000],
  [/^minutes?$/i, 0, 60_000],
  [/^(s|seconds?)$/i, 0, 1000],
];

/** "1 week", "1M", "2 days 4h", "-3d": a duração; null se o texto não é uma. */
export function parseDuration(text: string): DurationV | null {
  const parts = text.trim().split(/\s*,\s*|\s+(?=[-+]?\d)/);
  let months = 0;
  let ms = 0;
  for (const part of parts) {
    const m = /^([-+]?\d+(?:\.\d+)?)\s*([A-Za-z]+)$/.exec(part.trim());
    if (!m) return null;
    const unit = UNITS.find(([re]) => re.test(m[2]!));
    if (!unit) return null;
    months += Number(m[1]) * unit[1];
    ms += Number(m[1]) * unit[2];
  }
  return parts.length === 0 ? null : { t: "duration", months, ms };
}

function addDuration(d: DateV, dur: DurationV, sign: 1 | -1): DateV {
  const date = new Date(d.ms);
  if (dur.months !== 0) {
    // 31 de janeiro + 1 mês é 28 (ou 29) de fevereiro, como no moment do Bases, e não 3 de março.
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + sign * dur.months);
    date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
  }
  return { t: "date", ms: date.getTime() + sign * dur.ms, time: d.time || dur.ms % 86_400_000 !== 0 };
}

const durationMs = (d: DurationV) => d.months * 30 * 86_400_000 + d.ms;

/** Um valor vindo do YAML (a propriedade de uma nota) como valor da linguagem. */
function fromYaml(v: unknown): Value {
  if (v === null || v === undefined) return null;
  if (typeof v === "boolean" || typeof v === "number") return v;
  if (typeof v === "string") return fromText(v);
  if (Array.isArray(v)) return v.map(fromYaml);
  if (typeof v === "object") return { t: "object", entries: Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, fromYaml(x)])) };
  return String(v);
}

/** O texto de uma célula, pelo tipo da coluna no Obsidian; sem tipo, pelo que o texto parece. */
export function fromText(text: string, type: string | null = null): Value {
  if (text === "") return null;
  const item = valueItem(text);
  if (item.kind === "link") return { t: "link", target: item.target, display: item.display };
  if (type === "text" || type === "multitext") return text;
  if ((type === null || type === "checkbox") && (text === "true" || text === "false")) return text === "true";
  // Só o número que volta igual ao texto: "0800" e um código de 20 dígitos ficam texto.
  if ((type === null || type === "number") && NUMBER.test(text.trim()) && String(Number(text)) === text.trim()) return Number(text);
  if (type === null || type === "date" || type === "datetime") return parseDate(text) ?? text;
  return text;
}

export function toText(v: Value): string {
  if (v === null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return v.map(toText).join(", ");
  switch (v.t) {
    case "date": {
      const d = new Date(v.ms);
      const p = (n: number) => String(n).padStart(2, "0");
      const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
      return v.time ? `${day} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}` : day;
    }
    case "duration":
      return `${v.months !== 0 ? `${v.months}M ` : ""}${v.ms / 1000}s`.trim();
    case "link":
      return v.display;
    case "regex":
      return String(v.re);
    case "file":
      return v.info.path;
    case "object":
      return JSON.stringify(Object.fromEntries(Object.entries(v.entries).map(([k, x]) => [k, toText(x)])));
  }
}

/** O verdadeiro do Bases: null, falso, 0, NaN, o texto vazio, a lista vazia e o objeto vazio são falsos. */
function truthy(v: Value): boolean {
  if (v === null) return false;
  if (typeof v === "number") return v !== 0 && !Number.isNaN(v);
  if (typeof v === "string" || typeof v === "boolean") return Boolean(v);
  if (Array.isArray(v)) return v.length > 0;
  if (v.t === "object") return Object.keys(v.entries).length > 0;
  return true;
}

/** O mesmo alvo para o Obsidian: o arquivo achado; sem o host, o texto igual. */
function samePlace(a: string, b: string, host: ExprHost | null): boolean {
  if (a === b) return true;
  if (!host) return false;
  const fa = host.file(a);
  const fb = host.file(b);
  return fa !== null && fb !== null && fa.path === fb.path;
}

const isPrimitive = (v: Value): v is string | number | boolean => typeof v === "string" || typeof v === "number" || typeof v === "boolean";

/** O == do Bases (looseEquals): tenta o lado de cá e o de lá. */
function equals(a: Value, b: Value, host: ExprHost | null = null): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  return loose(a, b, host) || loose(b, a, host);
}

function loose(a: Value, b: Value, host: ExprHost | null): boolean {
  if (isPrimitive(a)) return isPrimitive(b) && a == b; // eslint-disable-line eqeqeq -- o == solto do Bases: 8 == "8"
  if (Array.isArray(a)) {
    if (Array.isArray(b)) return a.length === b.length && a.every((x, i) => equals(x, b[i]!, host));
    return a.length === 1 && equals(a[0]!, b, host);
  }
  if (a === null || b === null) return false;
  switch (a.t) {
    case "date": {
      const other = typeof b === "string" ? (parseDate(b) ?? b) : b;
      if (!isDate(other)) return false;
      // Sem a hora de um dos lados, compara o dia.
      if (!a.time || !other.time) return dayOf(a.ms) === dayOf(other.ms);
      return a.ms === other.ms;
    }
    case "duration": {
      const other = typeof b === "string" ? (parseDuration(b) ?? b) : b;
      return isDuration(other) && durationMs(a) === durationMs(other);
    }
    case "link":
      if (isLink(b)) return samePlace(a.target, b.target, host);
      if (isFile(b)) return samePlace(a.target, b.info.path, host);
      return typeof b === "string" && a.target === b;
    case "file":
      return (isFile(b) && a.info.path === b.info.path) || (typeof b === "string" && a.info.path === b);
    case "object":
      return isObj(b) && b.t === "object" && Object.keys(a.entries).length === Object.keys(b.entries).length && Object.keys(a.entries).every((k) => Object.hasOwn(b.entries, k) && equals(a.entries[k]!, b.entries[k]!, host));
    case "regex":
      return isObj(b) && b.t === "regex" && String(a.re) === String(b.re);
  }
}

function dayOf(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** O lado de uma ordem como o Bases o compara: data e duração em milissegundos, número, ou o texto. */
function ordinal(v: Value): number | string {
  if (typeof v === "number") return v;
  if (isDate(v)) return v.ms;
  if (isDuration(v)) return durationMs(v);
  return toText(v);
}

/**
 * <, >, <=, >= do Bases: com null de um lado, null; com uma data (ou duração)
 * à esquerda, o texto à direita é lido como data (ou duração); depois, a
 * comparação do JavaScript.
 */
function compare(op: string, a: Value, b: Value): Value {
  if (a === null || b === null) return null;
  let right = b;
  if (isDate(a) && typeof b === "string") right = parseDate(b) ?? b;
  else if (isDuration(a) && typeof b === "string") right = parseDuration(b) ?? b;
  const x = ordinal(a);
  const y = ordinal(right);
  switch (op) {
    case "<": return x < y;
    case ">": return x > y;
    case "<=": return x <= y;
    default: return x >= y;
  }
}

function asDuration(v: Value): DurationV | null {
  if (isDuration(v)) return v;
  if (typeof v === "string") return parseDuration(v);
  return null;
}

/** As contas do Bases; a conta que o Bases recusa dá null (a linha não passa). */
function arithmetic(op: string, a: Value, b: Value): Value {
  if (typeof a === "number" && typeof b === "number") {
    switch (op) {
      case "+": return a + b;
      case "-": return a - b;
      case "*": return a * b;
      case "/": return a / b;
      default: return a % b;
    }
  }
  if (isDate(a)) {
    const d = typeof b === "string" ? parseDuration(b) : isDuration(b) ? b : null;
    if (d) return op === "+" || op === "-" ? addDuration(a, d, op === "+" ? 1 : -1) : null;
  }
  if (isDuration(a) && typeof b === "number" && (op === "*" || op === "/")) {
    const k = op === "*" ? b : 1 / b;
    return { t: "duration", months: a.months * k, ms: a.ms * k };
  }
  if (isDuration(a) && isDuration(b) && (op === "+" || op === "-")) {
    const sign = op === "+" ? 1 : -1;
    return { t: "duration", months: a.months + sign * b.months, ms: a.ms + sign * b.ms };
  }
  if (op === "+" && Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
  if (op === "+" && (typeof a === "string" || typeof b === "string")) return toText(a) + toText(b);
  if (op === "-" && isDate(a) && isDate(b)) return { t: "duration", months: 0, ms: a.ms - b.ms };
  return null;
}

// ----- a leitura do texto -----

/** Cada pedaço lido guarda onde começa e onde acaba no texto (at, end): a renomeação da coluna troca só o pedaço dela. */
type Token = (
  | { k: "num"; v: number }
  | { k: "str"; v: string }
  | { k: "re"; v: RegExp }
  | { k: "id"; v: string }
  | { k: "op"; v: string }
) & { at: number; end: number };

/** O maior texto que repeat monta, e o máximo de parênteses, colchetes e sinais de um lado só numa expressão: o filtro vem de uma nota, e não pode estourar a pilha nem travar o Obsidian. */
const MAX_TEXT = 100_000;
const MAX_DEPTH = 256;

const OPS = ["==", "!=", ">=", "<=", "&&", "||", ">", "<", "+", "-", "*", "/", "%", "!", "(", ")", "[", "]", ",", "."];

function tokenize(text: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  const operandBefore = () => {
    const last = out[out.length - 1];
    return last !== undefined && (last.k !== "op" || last.v === ")" || last.v === "]");
  };
  while (i < text.length) {
    const c = text[i]!;
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const rest = text.slice(i);
    const num = /^\d+(?:\.\d+)?/.exec(rest);
    if (num) {
      out.push({ k: "num", v: Number(num[0]), at: i, end: i + num[0].length });
      i += num[0].length;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let s = "";
      while (j < text.length && text[j] !== c) {
        if (text[j] === "\\" && j + 1 < text.length) j++;
        s += text[j];
        j++;
      }
      if (j >= text.length) throw new ExprError("unclosed_text");
      out.push({ k: "str", v: s, at: i, end: j + 1 });
      i = j + 1;
      continue;
    }
    if (c === "/" && !operandBefore()) {
      const re = /^\/((?:\\.|[^\\/])+)\/([gimsuy]*)/.exec(rest);
      if (!re) throw new ExprError("bad_regex");
      try {
        out.push({ k: "re", v: new RegExp(re[1]!, re[2]), at: i, end: i + re[0].length });
      } catch {
        throw new ExprError("bad_regex");
      }
      i += re[0].length;
      continue;
    }
    const id = /^[\p{L}_$][\p{L}\p{N}_$]*/u.exec(rest);
    if (id) {
      out.push({ k: "id", v: id[0], at: i, end: i + id[0].length });
      i += id[0].length;
      continue;
    }
    const op = OPS.find((o) => rest.startsWith(o));
    if (!op) throw new ExprError("unexpected", { text: c });
    out.push({ k: "op", v: op, at: i, end: i + op.length });
    i += op.length;
  }
  return out;
}

type Node =
  | { k: "lit"; v: Value }
  | { k: "id"; name: string }
  | { k: "un"; op: string; a: Node }
  | { k: "bin"; op: string; a: Node; b: Node }
  | { k: "mem"; o: Node; name: string }
  | { k: "idx"; o: Node; i: Node }
  | { k: "call"; f: Node; args: Node[] }
  | { k: "list"; items: Node[] };

const LEVELS: string[][] = [["||"], ["&&"], ["==", "!="], ["<", ">", "<=", ">="], ["+", "-"], ["*", "/", "%"]];

function parse(text: string): Node {
  const tokens = tokenize(text);
  let p = 0;
  const peek = () => tokens[p];
  const isOp = (v: string) => peek()?.k === "op" && peek()!.v === v;
  const expect = (v: string) => {
    if (!isOp(v)) throw new ExprError("expected", { text: v });
    p++;
  };
  const level = (n: number): Node => {
    if (n === LEVELS.length) return unary();
    let left = level(n + 1);
    while (peek()?.k === "op" && LEVELS[n]!.includes(peek()!.v as string)) {
      const op = tokens[p++]!.v as string;
      left = { k: "bin", op, a: left, b: level(n + 1) };
    }
    return left;
  };
  let depth = 0;
  const deeper = () => {
    if (++depth > MAX_DEPTH) throw new ExprError("too_deep");
  };
  const unary = (): Node => {
    if (isOp("!") || isOp("-")) {
      deeper();
      const op = tokens[p++]!.v as string;
      return { k: "un", op, a: unary() };
    }
    return postfix(primary());
  };
  const args = (close: string): Node[] => {
    const out: Node[] = [];
    if (isOp(close)) {
      p++;
      return out;
    }
    for (;;) {
      out.push(level(0));
      if (isOp(",")) {
        p++;
        continue;
      }
      expect(close);
      return out;
    }
  };
  const primary = (): Node => {
    const t = tokens[p++];
    if (!t) throw new ExprError("incomplete");
    switch (t.k) {
      case "num":
      case "str":
        return { k: "lit", v: t.v };
      case "re":
        return { k: "lit", v: { t: "regex", re: t.v } };
      case "id":
        if (t.v === "true" || t.v === "false") return { k: "lit", v: t.v === "true" };
        if (t.v === "null") return { k: "lit", v: null };
        return { k: "id", name: t.v };
      case "op":
        deeper();
        if (t.v === "(") {
          const inner = level(0);
          expect(")");
          return inner;
        }
        if (t.v === "[") return { k: "list", items: args("]") };
        throw new ExprError("unexpected", { text: t.v });
    }
  };
  const postfix = (node: Node): Node => {
    for (;;) {
      if (isOp(".")) {
        p++;
        const t = tokens[p++];
        if (!t || t.k !== "id") throw new ExprError("expected_name");
        node = { k: "mem", o: node, name: t.v };
      } else if (isOp("[")) {
        p++;
        const i = level(0);
        expect("]");
        node = { k: "idx", o: node, i };
      } else if (isOp("(")) {
        p++;
        node = { k: "call", f: node, args: args(")") };
      } else return node;
    }
  };
  const node = level(0);
  const extra = tokens[p];
  if (extra) throw new ExprError("unexpected", { text: extra.k === "op" || extra.k === "id" ? extra.v : extra.k === "str" ? `"${extra.v}"` : String(extra.v) });
  return node;
}

// ----- a árvore do filtro -----

export type Filter = { and: Filter[] } | { or: Filter[] } | { not: Filter[] } | { expr: Node; text: string };

type Compiled = { kind: "ok"; filter: Filter } | { kind: "error"; statement: string; code: string; args: Record<string, string> };

export function compileFilter(value: unknown): Compiled {
  try {
    return { kind: "ok", filter: compile(value) };
  } catch (e) {
    if (e instanceof CompileError) return { kind: "error", statement: e.statement, code: e.inner.code, args: e.inner.args };
    throw e;
  }
}

class CompileError extends Error {
  constructor(
    readonly statement: string,
    readonly inner: ExprError,
  ) {
    super(inner.code);
  }
}

function compile(value: unknown): Filter {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    const text = String(value);
    try {
      return { expr: parse(text), text };
    } catch (e) {
      if (e instanceof ExprError) throw new CompileError(text, e);
      throw e;
    }
  }
  if (Array.isArray(value)) return { and: value.map(compile) };
  if (value !== null && typeof value === "object") {
    const keys = Object.keys(value);
    const key = keys[0];
    if (keys.length === 1 && (key === "and" || key === "or" || key === "not")) {
      const items = (value as Record<string, unknown>)[key];
      const list = (Array.isArray(items) ? items : [items]).map(compile);
      return key === "and" ? { and: list } : key === "or" ? { or: list } : { not: list };
    }
    throw new CompileError(keys.join(", "), new ExprError("bad_group"));
  }
  throw new CompileError(String(value), new ExprError("incomplete"));
}

export function testFilter(filter: Filter, scope: RowScope): boolean {
  if ("and" in filter) return filter.and.every((f) => testFilter(f, scope));
  if ("or" in filter) return filter.or.some((f) => testFilter(f, scope));
  if ("not" in filter) return !filter.not.some((f) => testFilter(f, scope));
  try {
    return truthy(evaluate(filter.expr, scope, NO_VARS));
  } catch (e) {
    if (e instanceof ExprError && e.statement === "") e.statement = filter.text;
    throw e;
  }
}

/** Avalia uma expressão solta (o teste e quem mais precisar). */
export function evaluateText(text: string, scope: RowScope): Value {
  return evaluate(parse(text), scope, NO_VARS);
}

/** Os filtros que valem juntos (E), sem os ausentes: o do bloco e o da visualização (D-093); null se nenhum. */
export function allOf(...filters: (Filter | null)[]): Filter | null {
  const list = filters.filter((f): f is Filter => f !== null);
  return list.length === 0 ? null : list.length === 1 ? list[0]! : { and: list };
}

// ----- o filtro guardado, como texto (a visualização, D-093) -----

/** O filtro como o YAML do bloco o escreve: uma expressão, uma lista (E) ou { and | or | not: [...] }; compileFilter o confere. */
export type FilterValue = string | number | boolean | FilterValue[] | { and: FilterValue[] } | { or: FilterValue[] } | { not: FilterValue[] };

const IDENTIFIER = /^[\p{L}_$][\p{L}\p{N}_$]*$/u;
/** Os nomes que não são coluna quando soltos. */
const RESERVED = new Set(["true", "false", "null", "this", "file", "note", "formula"]);

/** Um texto entre aspas, como o tokenize o lê (a barra protege a aspa e a própria barra). */
export function quoteText(text: string): string {
  return `"${text.replace(/[\\"]/g, "\\$&")}"`;
}

/** A coluna numa expressão: o nome solto, ou note["Nome"] quando o nome não é um identificador. */
export function columnRef(name: string): string {
  return IDENTIFIER.test(name) && !RESERVED.has(name) ? name : `note[${quoteText(name)}]`;
}

/** O valor como literal da linguagem: o que a expressão compara com ==. */
function literal(v: Value): string {
  if (v === null || typeof v === "number" || typeof v === "boolean") return String(v);
  if (typeof v === "string") return quoteText(v);
  if (Array.isArray(v)) return `[${v.map(literal).join(", ")}]`;
  if (v.t === "link") return `link(${quoteText(v.target)})`;
  return quoteText(toText(v));
}

/** "Filtrar pela célula": a coluna igual ao valor da célula, já lido pelo tipo da coluna (fromText). */
export function cellFilter(column: string, value: Value): string {
  return `${columnRef(column)} == ${literal(value)}`;
}

type ColumnSpan = { at: number; end: number; name: string; form: "bare" | "member" | "index" };

/**
 * Os pedaços de uma expressão que citam uma coluna: o nome solto (que não
 * é chamada de função nem vem depois de um ponto), note.x e note["x"]. O
 * texto entre aspas nunca é coluna, a não ser dentro de note[...].
 */
function columnSpans(text: string): ColumnSpan[] {
  let tokens: Token[];
  try {
    tokens = tokenize(text);
  } catch {
    return [];
  }
  const isOp = (t: Token | undefined, v: string) => t?.k === "op" && t.v === v;
  const out: ColumnSpan[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (t.k !== "id" || isOp(tokens[i - 1], ".")) continue;
    const [a, b, c] = [tokens[i + 1], tokens[i + 2], tokens[i + 3]];
    if (t.v === "note" && isOp(a, ".") && b?.k === "id") {
      out.push({ at: t.at, end: b.end, name: b.v, form: "member" });
      i += 2;
    } else if (t.v === "note" && isOp(a, "[") && b?.k === "str" && isOp(c, "]")) {
      out.push({ at: t.at, end: c!.end, name: b.v, form: "index" });
      i += 3;
    } else if (!RESERVED.has(t.v) && !isOp(a, "(")) out.push({ at: t.at, end: t.end, name: t.v, form: "bare" });
  }
  return out;
}

/** Aplica fn a cada expressão da árvore, mantendo a forma (lista, and, or, not). */
function mapExpressions(value: unknown, fn: (text: string) => string): unknown {
  if (typeof value === "string") return fn(value);
  if (Array.isArray(value)) return value.map((v) => mapExpressions(v, fn));
  if (value !== null && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapExpressions(v, fn)]));
  return value;
}

/** As colunas que o filtro cita, cada uma uma vez. */
export function filterColumns(value: unknown): string[] {
  const names = new Set<string>();
  mapExpressions(value, (text) => {
    for (const s of columnSpans(text)) names.add(s.name);
    return text;
  });
  return [...names];
}

/** Troca a coluna from pela to em cada expressão do filtro; os textos entre aspas ficam (D-093). */
export function renameInFilter<T>(value: T, from: string, to: string): T {
  return mapExpressions(value, (text) => {
    let out = text;
    for (const s of columnSpans(text).reverse()) {
      if (s.name !== from) continue;
      const ref = s.form === "index" || !IDENTIFIER.test(to) ? `note[${quoteText(to)}]` : s.form === "member" ? `note.${to}` : columnRef(to);
      out = out.slice(0, s.at) + ref + out.slice(s.end);
    }
    return out;
  }) as T;
}

/** Junta uma expressão ao filtro, com E: no fim do and (ou da lista) que já existe, ou num and novo. */
export function addToFilter(current: FilterValue | null, expression: string): FilterValue {
  if (current === null) return expression;
  if (Array.isArray(current)) return [...current, expression];
  if (typeof current === "object" && "and" in current && Array.isArray(current.and)) return { and: [...current.and, expression] };
  return { and: [current, expression] };
}

/** O filtro numa linha, para a barra: as expressões, com ∧ (and), ∨ (or) e ¬ (not); os grupos de dentro entre parênteses. */
export function filterSummary(value: unknown, nested = false): string {
  const join = (items: unknown, sep: string, inner: boolean) => {
    const list = Array.isArray(items) ? items : [items];
    const text = list.map((i) => filterSummary(i, true)).join(sep);
    return inner && list.length > 1 ? `(${text})` : text;
  };
  if (Array.isArray(value)) return join(value, " ∧ ", nested);
  if (value !== null && typeof value === "object") {
    const o = value as Record<string, unknown>;
    if ("and" in o) return join(o.and, " ∧ ", nested);
    if ("or" in o) return join(o.or, " ∨ ", nested);
    if ("not" in o) return `¬(${join(o.not, " ∨ ", false)})`;
  }
  return String(value);
}

// ----- a avaliação -----

type Vars = ReadonlyMap<string, Value>;

/** As variáveis de fora de um filter/map/reduce: nenhuma; a mesma para toda linha, porque nada muda um Vars. */
const NO_VARS: Vars = new Map();

function evaluate(node: Node, scope: RowScope, vars: Vars): Value {
  switch (node.k) {
    case "lit":
      return node.v;
    case "list":
      return node.items.map((n) => evaluate(n, scope, vars));
    case "id":
      return identifier(node.name, scope, vars);
    case "un": {
      const a = evaluate(node.a, scope, vars);
      // Como no Bases: o ! e o - de null dão null; o - só nega número.
      if (a === null) return null;
      if (node.op === "!") return !truthy(a);
      return typeof a === "number" ? -a : null;
    }
    case "bin": {
      // && e || dão verdadeiro ou falso, como no Bases.
      if (node.op === "&&") return truthy(evaluate(node.a, scope, vars)) && truthy(evaluate(node.b, scope, vars));
      if (node.op === "||") return truthy(evaluate(node.a, scope, vars)) || truthy(evaluate(node.b, scope, vars));
      const a = evaluate(node.a, scope, vars);
      const b = evaluate(node.b, scope, vars);
      switch (node.op) {
        case "==": return equals(a, b, scope.host);
        case "!=": return !equals(a, b, scope.host);
        case "<":
        case ">":
        case "<=":
        case ">=":
          return compare(node.op, a, b);
        default: return arithmetic(node.op, a, b);
      }
    }
    case "mem": {
      if (node.o.k === "id" && !vars.has(node.o.name)) {
        if (node.o.name === "note") return column(node.name, scope);
        if (node.o.name === "formula") {
          const f = scope.formula(node.name);
          if (f === undefined) throw new ExprError("unknown_formula", { name: node.name });
          return f;
        }
      }
      return member(evaluate(node.o, scope, vars), node.name);
    }
    case "idx": {
      if (node.o.k === "id" && node.o.name === "note" && !vars.has("note")) return column(toText(evaluate(node.i, scope, vars)), scope);
      const o = evaluate(node.o, scope, vars);
      const i = evaluate(node.i, scope, vars);
      if (Array.isArray(o) && typeof i === "number") return o[i < 0 ? o.length + i : i] ?? null;
      if (typeof o === "string" && typeof i === "number") return o[i] ?? null;
      return member(o, toText(i));
    }
    case "call":
      return call(node, scope, vars);
  }
}

function column(name: string, scope: RowScope): Value {
  // A coluna que não existe é null, como a propriedade ausente no Bases.
  const cell = scope.column(name);
  return cell !== undefined ? cell : (scope.formula(name) ?? null);
}

function identifier(name: string, scope: RowScope, vars: Vars): Value {
  if (vars.has(name)) return vars.get(name)!;
  if (name === "this") return scope.self ? { t: "file", info: scope.self } : null;
  if (name === "file") return null;
  return column(name, scope);
}

const FILE_FIELDS = ["name", "basename", "path", "folder", "ext", "size", "ctime", "mtime", "tags", "links", "properties"] as const;

function member(o: Value, name: string): Value {
  if (o === null) return null;
  if (typeof o === "string" || Array.isArray(o)) {
    if (name === "length") return o.length;
  } else if (isDate(o)) {
    const d = new Date(o.ms);
    const fields: Record<string, number> = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), minute: d.getMinutes(), second: d.getSeconds(), millisecond: d.getMilliseconds() };
    if (name in fields) return fields[name]!;
  } else if (isFile(o)) {
    const info = o.info;
    if (name === "file") return o;
    if ((FILE_FIELDS as readonly string[]).includes(name)) {
      if (name === "ctime" || name === "mtime") return { t: "date", ms: info[name], time: true };
      if (name === "properties") return fromYaml(info.properties);
      if (name === "links") return info.links.map((path) => ({ t: "link", target: path, display: path.replace(/^.*\//, "").replace(/\.md$/i, "") }) as LinkV);
      if (name === "tags") return [...info.tags];
      // O nome do arquivo é texto, mesmo quando parece data ou número.
      return info[name as "name" | "size"];
    }
    return Object.hasOwn(info.properties, name) ? fromYaml(info.properties[name]) : null;
  } else if (isObj(o) && o.t === "object") {
    return Object.hasOwn(o.entries, name) ? o.entries[name]! : null;
  }
  throw new ExprError("unknown_field", { name });
}

function needArgs(name: string, args: readonly unknown[], min: number): void {
  if (args.length < min) throw new ExprError("missing_argument", { name });
}

/** O texto sem os [[ ]] das pontas. */
const unbracketed = (v: Value) => toText(v).replace(/^\[\[|\]\]$/g, "");

/** O caminho do arquivo que um valor aponta (o arquivo, o link ou o texto), achado pelo host. */
const pathOf = (v: Value, host: ExprHost) => (isFile(v) ? v.info.path : host.file(isLink(v) ? v.target : toText(v))?.path);

const GLOBALS: Record<string, (args: Value[], scope: RowScope) => Value> = {
  date: ([s]) => (isDate(s ?? null) ? (s as DateV) : parseDate(toText(s ?? null))),
  duration: ([s]) => {
    const d = asDuration(s ?? null);
    if (!d) throw new ExprError("bad_duration", { text: toText(s ?? null) });
    return d;
  },
  escapeHTML: ([s]) => toText(s ?? null).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`),
  file: ([s], scope) => {
    const v = s ?? null;
    if (isFile(v)) return v;
    const info = scope.host.file(isLink(v) ? v.target : unbracketed(v));
    return info ? { t: "file", info } : null;
  },
  link: ([s, display]) => {
    const target = isFile(s ?? null) ? (s as FileV).info.path : unbracketed(s ?? null);
    return { t: "link", target, display: display === undefined || display === null ? target.replace(/#.*$/, "") : toText(display) };
  },
  list: ([v]) => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]),
  max: (args) => (args.length === 0 ? null : Math.max(...args.map((a) => Number(a)))),
  min: (args) => (args.length === 0 ? null : Math.min(...args.map((a) => Number(a)))),
  now: (_, scope) => ({ t: "date", ms: scope.host.now(), time: true }),
  today: (_, scope) => ({ t: "date", ms: dayOf(scope.host.now()), time: false }),
  number: ([v]) => {
    const x = v ?? null;
    if (typeof x === "number") return x;
    if (typeof x === "boolean") return x ? 1 : 0;
    if (isDate(x)) return x.ms;
    if (typeof x === "string" && x.trim() !== "" && !Number.isNaN(Number(x))) return Number(x);
    throw new ExprError("bad_number", { text: toText(x) });
  },
  random: () => Math.random(),
};

function call(node: { f: Node; args: Node[] }, scope: RowScope, vars: Vars): Value {
  if (node.f.k === "id" && !vars.has(node.f.name)) {
    const name = node.f.name;
    if (name === "if") {
      needArgs("if", node.args, 2);
      return truthy(evaluate(node.args[0]!, scope, vars)) ? evaluate(node.args[1]!, scope, vars) : node.args[2] ? evaluate(node.args[2], scope, vars) : null;
    }
    const fn = Object.hasOwn(GLOBALS, name) ? GLOBALS[name] : undefined;
    if (!fn) throw new ExprError("unknown_function", { name });
    return fn(node.args.map((a) => evaluate(a, scope, vars)), scope);
  }
  if (node.f.k !== "mem") throw new ExprError("not_function");
  const target = evaluate(node.f.o, scope, vars);
  const name = node.f.name;
  if (Array.isArray(target) && (name === "filter" || name === "map" || name === "reduce")) return listLambda(target, name, node.args, scope, vars);
  return method(target, name, node.args.map((a) => evaluate(a, scope, vars)), scope);
}

function listLambda(list: Value[], name: string, args: Node[], scope: RowScope, vars: Vars): Value {
  needArgs(name, args, name === "reduce" ? 2 : 1);
  const body = args[0]!;
  const withVars = (extra: Record<string, Value>) => new Map([...vars, ...Object.entries(extra)]);
  if (name === "filter") return list.filter((value, index) => truthy(evaluate(body, scope, withVars({ value, index }))));
  if (name === "map") return list.map((value, index) => evaluate(body, scope, withVars({ value, index })));
  return list.reduce<Value>((acc, value, index) => evaluate(body, scope, withVars({ value, index, acc })), evaluate(args[1]!, scope, vars));
}

const typeName = (v: Value): string =>
  v === null ? "null" : Array.isArray(v) ? "list" : typeof v === "object" ? v.t : typeof v;

function method(o: Value, name: string, args: Value[], scope: RowScope): Value {
  const a = (i: number) => args[i] ?? null;
  // Os métodos de qualquer valor.
  if (name === "isTruthy") return truthy(o);
  if (name === "isType") return typeName(o) === toText(a(0)).toLowerCase();
  if (name === "toString") return toText(o);
  if (o === null) return name === "isEmpty" ? true : null;
  if (typeof o === "string") {
    const s = o;
    switch (name) {
      case "contains": return s.includes(toText(a(0)));
      case "containsAll": return args.every((x) => s.includes(toText(x)));
      case "containsAny": return args.some((x) => s.includes(toText(x)));
      case "startsWith": return s.startsWith(toText(a(0)));
      case "endsWith": return s.endsWith(toText(a(0)));
      case "isEmpty": return s.length === 0;
      case "lower": return s.toLowerCase();
      case "title": return s.replace(/(^|\s)(\S)/gu, (_, sp: string, c: string) => sp + c.toUpperCase());
      case "trim": return s.trim();
      case "reverse": return [...s].reverse().join("");
      case "repeat": {
        const n = Number(a(0));
        if (!Number.isInteger(n) || n < 0 || s.length * n > MAX_TEXT) throw new ExprError("bad_number", { text: toText(a(0)) });
        return s.repeat(n);
      }
      case "slice": return s.slice(Number(a(0)), args[1] === undefined ? undefined : Number(a(1)));
      case "split": {
        const sep = a(0);
        const parts = s.split(isObj(sep) && sep.t === "regex" ? sep.re : toText(sep));
        return args[1] === undefined ? parts : parts.slice(0, Number(a(1)));
      }
      case "replace": {
        const pattern = a(0);
        return isObj(pattern) && pattern.t === "regex" ? s.replace(pattern.re, toText(a(1))) : s.split(toText(pattern)).join(toText(a(1)));
      }
    }
  } else if (typeof o === "boolean") {
    // O booleano só tem os métodos de qualquer valor, acima.
  } else if (typeof o === "number") {
    switch (name) {
      case "abs": return Math.abs(o);
      case "ceil": return Math.ceil(o);
      case "floor": return Math.floor(o);
      case "isEmpty": return false;
      case "round": {
        const k = 10 ** Number(a(0) ?? 0);
        return Math.round(o * k) / k;
      }
      case "toFixed": return o.toFixed(Number(a(0) ?? 0));
    }
  } else if (Array.isArray(o)) {
    switch (name) {
      case "contains": return o.some((x) => equals(x, a(0), scope.host));
      case "containsAll": return args.every((y) => o.some((x) => equals(x, y, scope.host)));
      case "containsAny": return args.some((y) => o.some((x) => equals(x, y, scope.host)));
      case "isEmpty": return o.length === 0;
      case "join": return o.map(toText).join(toText(a(0)));
      case "flat": return o.flatMap((x) => (Array.isArray(x) ? x : [x]));
      case "reverse": return [...o].reverse();
      case "slice": return o.slice(Number(a(0)), args[1] === undefined ? undefined : Number(a(1)));
      case "sort": {
        // Uma ordem que não depende da entrada: o vazio por último; depois a comparação do Bases; o que ela não ordena, pelo texto.
        const last = (v: Value) => (v === null ? 1 : 0);
        return [...o].sort((x, y) => last(x) - last(y) || (compare("<", x, y) === true ? -1 : compare(">", x, y) === true ? 1 : toText(x).localeCompare(toText(y))));
      }
      case "unique": return o.filter((x, i) => o.findIndex((y) => equals(x, y, scope.host)) === i);
    }
  } else if (o.t === "date") {
    switch (name) {
      case "date": return { t: "date", ms: dayOf(o.ms), time: false };
      case "format": return scope.host.format(o.ms, toText(a(0)));
      case "time": return scope.host.format(o.ms, "HH:mm:ss");
      case "relative": return scope.host.relative(o.ms);
      case "isEmpty": return false;
    }
  } else if (o.t === "link") {
    switch (name) {
      case "asFile": {
        const info = scope.host.file(o.target);
        return info ? { t: "file", info } : null;
      }
      case "linksTo": {
        const info = scope.host.file(o.target);
        const path = pathOf(a(0), scope.host);
        return info !== null && path !== undefined && info.links.includes(path);
      }
      case "isEmpty": return false;
    }
  } else if (o.t === "file") {
    const info = o.info;
    switch (name) {
      case "asLink": return { t: "link", target: info.path, display: args[0] === undefined ? info.basename : toText(a(0)) };
      case "hasTag": {
        const tags = info.tags.map((t) => t.replace(/^#/, "").toLowerCase());
        return args.some((x) => {
          const want = toText(x).replace(/^#/, "").toLowerCase();
          return tags.some((t) => t === want || t.startsWith(`${want}/`));
        });
      }
      case "hasLink": {
        const path = pathOf(a(0), scope.host);
        return path !== undefined && info.links.includes(path);
      }
      case "hasProperty": return Object.prototype.hasOwnProperty.call(info.properties, toText(a(0)));
      case "inFolder": {
        const folder = toText(a(0)).replace(/^\/|\/$/g, "");
        return folder === "" || info.folder === folder || info.folder.startsWith(`${folder}/`);
      }
    }
  } else if (o.t === "object") {
    switch (name) {
      case "isEmpty": return Object.keys(o.entries).length === 0;
      case "keys": return Object.keys(o.entries);
      case "values": return Object.values(o.entries);
    }
  } else if (o.t === "regex") {
    if (name === "matches") {
      o.re.lastIndex = 0;
      return o.re.test(toText(a(0)));
    }
  }
  throw new ExprError("unknown_method", { name, type: typeName(o) });
}
