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
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/viewport.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 2.5. D-009.
 *
 * NOTAS PARA IA
 * Larguras variáveis de coluna trocariam itemSize por uma lista de somas
 * acumuladas; mantenha as duas funções com a mesma assinatura de resultado.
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
