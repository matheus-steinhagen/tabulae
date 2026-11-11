/**
 * src/grid/viewport.ts
 *
 * O QUE É
 * A janela visível da grade: quais linhas e colunas desenhar, dada a
 * rolagem e o tamanho da área.
 *
 * POR QUE EXISTE
 * A grade virtualizada desenha só o que se vê (ARQ-06), nas duas direções
 * (GRD-14). É aritmética pura, testável sem DOM (D-009).
 *
 * CONTRATO
 * - visibleRange(offset, size, itemSize, count, overscan) devolve
 *   { first, last } (inclusivos), dentro de 0..count-1; count 0 dá
 *   { first: 0, last: -1 }.
 * - scrollToShow(index, offset, size, itemSize) devolve a rolagem mínima
 *   para o item caber inteiro.
 * - Larguras variáveis (D-024): prefixSums(sizes) dá as posições (n+1
 *   valores, o último é o total); visibleRangeBy(offset, size, prefix,
 *   overscan) e scrollToShowBy(index, offset, size, prefix) são as mesmas
 *   regras, com busca binária nas posições.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/viewport.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seções 2.5 e 4.2. D-009, D-024.
 *
 * NOTAS PARA IA
 * As linhas seguem de altura fixa; as colunas usam as funções "By" (D-024).
 * Mantenha as duas famílias com o mesmo resultado para tamanhos iguais.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): a margem (overscan) é em itens, não em pixels. Por quê:
 *   o custo de desenhar é por célula. Status: ativa.
 */

export interface Range {
  first: number;
  last: number;
}

export function visibleRange(offset: number, size: number, itemSize: number, count: number, overscan = 0): Range {
  if (count <= 0 || itemSize <= 0) return { first: 0, last: -1 };
  const first = Math.max(0, Math.floor(offset / itemSize) - overscan);
  const last = Math.min(count - 1, Math.ceil((offset + size) / itemSize) - 1 + overscan);
  return { first: Math.min(first, count - 1), last: Math.max(last, Math.min(first, count - 1)) };
}

export function scrollToShow(index: number, offset: number, size: number, itemSize: number): number {
  const start = index * itemSize;
  const end = start + itemSize;
  if (start < offset) return start;
  if (end > offset + size) return Math.max(0, end - size);
  return offset;
}

export function prefixSums(sizes: readonly number[]): number[] {
  const prefix = new Array<number>(sizes.length + 1);
  prefix[0] = 0;
  for (let i = 0; i < sizes.length; i++) prefix[i + 1] = prefix[i]! + sizes[i]!;
  return prefix;
}

/** O índice do item que contém a posição (o último, se passar do fim). */
function indexAt(prefix: readonly number[], position: number): number {
  let lo = 0;
  let hi = prefix.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (prefix[mid]! <= position) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export function visibleRangeBy(offset: number, size: number, prefix: readonly number[], overscan = 0): Range {
  const count = prefix.length - 1;
  if (count <= 0) return { first: 0, last: -1 };
  const first = Math.max(0, indexAt(prefix, offset) - overscan);
  const end = Math.max(offset, offset + size - 1);
  const last = Math.min(count - 1, indexAt(prefix, end) + overscan);
  return { first, last: Math.max(first, last) };
}

export function scrollToShowBy(index: number, offset: number, size: number, prefix: readonly number[]): number {
  const start = prefix[index] ?? 0;
  const end = prefix[index + 1] ?? start;
  if (start < offset) return start;
  if (end > offset + size) return Math.max(0, Math.min(start, end - size));
  return offset;
}
