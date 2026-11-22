/**
 * src/view/match.ts
 *
 * O QUE É
 * O filtro da visualização: uma árvore de E, OU e NÃO sobre comparações, avaliada
 * na leitura em memória.
 *
 * POR QUE EXISTE
 * Filtrar é na tela, sobre a tabela já lida (FRO-04). Cada comparação segue a
 * semântica herdada da comparação de propriedades das notas (D-023), agora
 * do próprio tabulae (DEC-80).
 *
 * CONTRATO
 * - A comparação de textos é a de data/csv (normalize: sem acentos nem
 *   maiúsculas), a mesma dos nomes de coluna.
 * - matches(filter, valueOf) diz se a linha casa; valueOf(campo) dá o texto
 *   ou a lista do campo (undefined quando a coluna não existe ou está
 *   vazia).
 * - Comparações: eq e contains no texto normalizado; ne é "nenhum item é
 *   igual"; gt, lt, gte e lte comparam número quando o valor pedido é número
 *   (o campo que não é número não casa) e datas quando o valor pedido é
 *   AAAA-MM-DD ou --MM-DD; exists true é "tem valor", false é "vazio ou
 *   ausente". Numa lista, basta um item.
 * - isValidComparison recusa a ordem com
 *   um valor que não é número nem data, a data num dia que não existe, o
 *   exists sem booleano.
 * - Num E, as comparações de data do mesmo campo valem juntas, num mesmo
 *   item (o período), também o que atravessa a virada do ano em --MM-DD.
 * - isValidFilter(valor) confere a forma vinda da configuração.
 *
 * DEPENDÊNCIAS
 * Pode importar: data/csv
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/match.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seções 4.2 (item 3) e 4.4. D-023.
 *
 * NOTAS PARA IA
 * A ordem compara número ou data, nunca texto: o texto fora de número ou
 * data não casa uma ordem.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o agrupamento das datas do mesmo campo vale dentro de
 *   cada E da árvore. Por quê: um período é um E de duas datas; num OU, cada
 *   comparação vale sozinha. Status: ativa.
 */

import { normalize } from "../data/csv.js";

export type Op = "eq" | "ne" | "contains" | "gt" | "lt" | "gte" | "lte" | "exists";
export const OPS: readonly Op[] = ["eq", "ne", "contains", "gt", "lt", "gte", "lte", "exists"];

export interface Comparison {
  field: string;
  op: Op;
  value: string | boolean;
}

export type Filter = { all: Filter[] } | { any: Filter[] } | { not: Filter } | Comparison;

export type FieldValue = string | string[] | undefined;

const NUMBER = /^-?\d+(\.\d+)?$/;
const MOMENT = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$|^--(\d{2})-(\d{2})$/;
const ORDERING: readonly Op[] = ["gt", "lt", "gte", "lte"];

type Day = { y: number; m: number; d: number };
type MonthDay = { m: number; d: number };

function validDay(y: number, m: number, d: number): boolean {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** A leitura de uma data do campo: o dia (com ou sem hora) ou o mês e o dia. */
function dateOf(text: string): Day | MonthDay | null {
  const f = MOMENT.exec(text);
  if (!f) return null;
  if (f[7] !== undefined) {
    const md = { m: Number(f[7]), d: Number(f[8]) };
    return validDay(2000, md.m, md.d) ? md : null;
  }
  const day = { y: Number(f[1]), m: Number(f[2]), d: Number(f[3]) };
  if (!validDay(day.y, day.m, day.d)) return null;
  if (f[4] !== undefined && (Number(f[4]) > 23 || Number(f[5]) > 59 || Number(f[6] ?? 0) > 59)) return null;
  return day;
}

/** O valor pedido, se é data: AAAA-MM-DD ou --MM-DD (com hora compara como texto). */
function requestedDate(text: string): Day | MonthDay | null {
  const f = MOMENT.exec(text);
  if (!f || f[4] !== undefined) return null;
  return dateOf(text);
}

const isDay = (v: Day | MonthDay): v is Day => "y" in v;
const dayKey = (v: Day) => v.y * 10000 + v.m * 100 + v.d;
const mdKey = (v: MonthDay) => v.m * 100 + v.d;

function ordered(left: number | string, op: Op, right: number | string): boolean {
  switch (op) {
    case "eq": return left === right;
    case "gt": return left > right;
    case "lt": return left < right;
    case "gte": return left >= right;
    default: return left <= right;
  }
}

function isDateComparison(c: Comparison): boolean {
  return (c.op === "eq" || ORDERING.includes(c.op)) && typeof c.value === "string" && requestedDate(c.value) !== null;
}

function compareText(actual: string, op: Op, expected: string): boolean {
  const left = normalize(actual);
  const right = normalize(expected);
  if (op === "eq") return left === right;
  if (op === "contains") return left.includes(right);
  if (!NUMBER.test(expected) || !NUMBER.test(actual)) return false;
  return ordered(Number(actual), op, Number(expected));
}

function monthDaysHold(md: MonthDay, group: [Op, MonthDay][]): boolean {
  const starts = group.filter(([op]) => op === "gt" || op === "gte");
  const ends = group.filter(([op]) => op === "lt" || op === "lte");
  const rest = group.filter(([op]) => op === "eq");
  if (!rest.every(([op, w]) => ordered(mdKey(md), op, mdKey(w)))) return false;
  const after = starts.every(([op, w]) => ordered(mdKey(md), op, mdKey(w)));
  const before = ends.every(([op, w]) => ordered(mdKey(md), op, mdKey(w)));
  const across = starts.some(([, s]) => ends.some(([, e]) => mdKey(s) > mdKey(e)));
  return across ? after || before : after && before;
}

const YEARLY_MARGIN = 8;

/** Se um valor do campo vale para todas as comparações de data do grupo. */
function dateHolds(text: string, group: Comparison[]): boolean {
  const found = dateOf(text.trim());
  if (!found) return false;
  const day = isDay(found) ? found : null;
  const md: MonthDay = day ? { m: day.m, d: day.d } : (found as MonthDay);
  const byDay: [Op, Day][] = [];
  const byMd: [Op, MonthDay][] = [];
  for (const c of group) {
    const wanted = requestedDate(c.value as string)!;
    if (isDay(wanted)) byDay.push([c.op, wanted]);
    else byMd.push([c.op, wanted]);
  }
  if (!monthDaysHold(md, byMd)) return false;
  if (byDay.length === 0) return true;
  if (day) return byDay.every(([op, w]) => ordered(dayKey(day), op, dayKey(w)));
  const years = byDay.map(([, w]) => w.y);
  for (let y = Math.min(...years) - YEARLY_MARGIN; y <= Math.max(...years) + YEARLY_MARGIN; y++) {
    if (!validDay(y, md.m, md.d)) continue;
    const candidate = dayKey({ y, m: md.m, d: md.d });
    if (byDay.every(([op, w]) => ordered(candidate, op, dayKey(w)))) return true;
  }
  return false;
}

function itemsOf(value: FieldValue): string[] {
  if (value === undefined) return [""];
  if (Array.isArray(value)) return value.length === 0 ? [""] : value;
  return [value];
}

function oneHolds(text: string, c: Comparison): boolean {
  if (isDateComparison(c)) return dateHolds(text, [c]);
  return compareText(text, c.op, c.value as string);
}

/** Uma comparação sobre o valor do campo. */
export function holds(value: FieldValue, c: Comparison): boolean {
  if (c.op === "exists") {
    const has = itemsOf(value).some((v) => v !== "");
    return c.value === true || c.value === "true" ? has : !has;
  }
  const items = itemsOf(value);
  if (c.op === "ne") return !items.some((v) => oneHolds(v, { ...c, op: "eq" }));
  return items.some((v) => oneHolds(v, c));
}

function allHold(filters: Filter[], valueOf: (field: string) => FieldValue): boolean {
  const dateGroups = new Map<string, Comparison[]>();
  for (const f of filters) {
    if (isComparison(f) && isDateComparison(f)) {
      const key = normalize(f.field);
      dateGroups.set(key, [...(dateGroups.get(key) ?? []), f]);
    } else if (isComparison(f) ? !holds(valueOf(f.field), f) : !matches(f, valueOf)) return false;
  }
  for (const group of dateGroups.values()) {
    if (!itemsOf(valueOf(group[0]!.field)).some((v) => dateHolds(v, group))) return false;
  }
  return true;
}

export function isComparison(f: Filter): f is Comparison {
  return "field" in f;
}

export function matches(filter: Filter | null, valueOf: (field: string) => FieldValue): boolean {
  if (filter === null) return true;
  if ("all" in filter) return allHold(filter.all, valueOf);
  if ("any" in filter) return filter.any.length === 0 || filter.any.some((f) => matches(f, valueOf));
  if ("not" in filter) return !matches(filter.not, valueOf);
  return allHold([filter], valueOf);
}

/** Os campos que o filtro cita. */
export function filterFields(filter: Filter | null): string[] {
  if (filter === null) return [];
  if ("all" in filter) return filter.all.flatMap(filterFields);
  if ("any" in filter) return filter.any.flatMap(filterFields);
  if ("not" in filter) return filterFields(filter.not);
  return [filter.field];
}

export function isValidFilter(value: unknown): value is Filter {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  if ("all" in v) return Array.isArray(v.all) && v.all.every(isValidFilter);
  if ("any" in v) return Array.isArray(v.any) && v.any.every(isValidFilter);
  if ("not" in v) return isValidFilter(v.not);
  return isValidComparison(v);
}

export function isValidComparison(v: Record<string, unknown>): boolean {
  if (typeof v.field !== "string" || typeof v.op !== "string" || !OPS.includes(v.op as Op)) return false;
  if (v.op === "exists") return typeof v.value === "boolean";
  if (typeof v.value !== "string") return false;
  if (v.op === "contains") return true;
  const f = MOMENT.exec(v.value);
  if (f && f[4] === undefined && requestedDate(v.value) === null) return false;
  if (ORDERING.includes(v.op as Op)) return NUMBER.test(v.value) || requestedDate(v.value) !== null;
  return true;
}
