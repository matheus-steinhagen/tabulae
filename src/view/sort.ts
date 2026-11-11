/**
 * src/view/sort.ts
 *
 * O QUE É
 * A ordem das linhas da visualização: por uma ou mais colunas, crescente ou
 * decrescente, ou por uma lista de valores.
 *
 * POR QUE EXISTE
 * Ordenar é visualização (DEC-10): a ordem é uma regra lembrada (DEC-30), aplicada
 * na leitura em memória, nunca reescrita no arquivo. Cada chave segue a
 * regra do --sort do incisa (sorted_by), para a grade e o record.query
 * darem a mesma ordem (D-023).
 *
 * CONTRATO
 * - sortRows(rows, keys, valueOf) devolve um array novo com os índices
 *   ordenados; não muda rows.
 * - Uma chave por coluna: os números (a regra ^-?\d+(\.\d+)?$), depois os
 *   textos normalizados, depois os vazios, também na decrescente; empate
 *   pela ordem anterior (estável, da última chave para a primeira).
 * - Uma chave com values ordena pela posição do valor normalizado na lista;
 *   os de fora vêm depois, na ordem anterior; os vazios, no fim. desc
 *   inverte a lista, não os de fora.
 * - Numa célula de lista, a chave é o texto da célula (o JSON), como o
 *   incisa a vê.
 * - isValidSortKey confere a forma vinda da configuração.
 *
 * DEPENDÊNCIAS
 * Pode importar: view/match
 * Não pode importar: obsidian, incisa/transport
 *
 * TESTES
 * tests/sort.test.ts (inclui o teste cruzado com o record.query real)
 *
 * REFERÊNCIAS
 * Especificação, seções 4.2 (item 4) e 4.4. D-023.
 *
 * NOTAS PARA IA
 * A referência é sorted_by em incisa/read.py. A comparação de textos usa
 * < e > dos pontos de código (como o Python), não localeCompare.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): a ordem por lista de valores compara o valor
 *   normalizado. Por quê: "Feito" e "feito" são o mesmo estado, como no
 *   filtro. Status: ativa.
 */

import { normalize } from "./match.js";

export interface SortKey {
  column: string;
  desc?: boolean;
  values?: string[];
}

const NUMBER = /^-?\d+(\.\d+)?$/;

function byCode(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function sortOne(rows: number[], key: SortKey, valueOf: (row: number, column: string) => string): number[] {
  const numbers: [number, number][] = [];
  const texts: [string, number][] = [];
  const empties: number[] = [];
  if (key.values) {
    const order = new Map<string, number>();
    const list = key.desc ? [...key.values].reverse() : key.values;
    list.forEach((v, i) => {
      const n = normalize(v);
      if (!order.has(n)) order.set(n, i);
    });
    const listed: [number, number][] = [];
    const others: number[] = [];
    for (const row of rows) {
      const value = valueOf(row, key.column);
      const at = order.get(normalize(value));
      if (at !== undefined) listed.push([at, row]);
      else if (value === "") empties.push(row);
      else others.push(row);
    }
    listed.sort((a, b) => a[0] - b[0]);
    return [...listed.map(([, r]) => r), ...others, ...empties];
  }
  for (const row of rows) {
    const value = valueOf(row, key.column);
    if (value === "") empties.push(row);
    else if (NUMBER.test(value)) numbers.push([Number(value), row]);
    else texts.push([normalize(value), row]);
  }
  const sign = key.desc ? -1 : 1;
  numbers.sort((a, b) => sign * (a[0] - b[0]));
  texts.sort((a, b) => sign * byCode(a[0], b[0]));
  return [...numbers.map(([, r]) => r), ...texts.map(([, r]) => r), ...empties];
}

export function sortRows(rows: readonly number[], keys: readonly SortKey[], valueOf: (row: number, column: string) => string): number[] {
  let result = [...rows];
  for (let i = keys.length - 1; i >= 0; i--) result = sortOne(result, keys[i]!, valueOf);
  return result;
}

export function isValidSortKey(value: unknown): value is SortKey {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  if (typeof v.column !== "string") return false;
  if (v.desc !== undefined && typeof v.desc !== "boolean") return false;
  if (v.values !== undefined && !(Array.isArray(v.values) && v.values.every((x) => typeof x === "string"))) return false;
  return true;
}
