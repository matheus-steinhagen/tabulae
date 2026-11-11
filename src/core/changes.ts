/**
 * src/core/changes.ts
 *
 * O QUE É
 * As linhas que mudaram por fora entre duas leituras, e o atraso da
 * releitura enquanto os eventos continuam chegando.
 *
 * POR QUE EXISTE
 * A linha que outro programa gravou aparece destacada, com o contador na
 * barra de status (DEC-44, GRA-08); as gravações do próprio tabularium não
 * contam. Os eventos seguidos se juntam com um atraso que cresce até um teto
 * (ARQ-04).
 *
 * CONTRATO
 * - changedByOthers(prev, next, ownHashes) devolve as chaves das linhas
 *   novas ou com hash diferente cujo hash novo não é de uma gravação própria.
 *   prev e next mapeiam a chave da linha ao hash.
 * - nextDelay(previous) devolve o próximo atraso: 300 ms no primeiro evento,
 *   o dobro a cada evento seguido, até 2000 ms.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/changes.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 2.7.
 *
 * NOTAS PARA IA
 * Numa linha sem nome, a chave é o número da linha: uma inserção acima
 * desloca as chaves e marca as linhas de baixo como mudadas. É o limite da
 * linha sem nome (PC-07); não tente casar linhas por conteúdo.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): linha que sumiu não conta no contador. Por quê: não há
 *   onde destacá-la; a releitura já a tira da grade. Status: ativa.
 */

export const FIRST_DELAY_MS = 300;
export const MAX_DELAY_MS = 2000;

export function changedByOthers(prev: Map<string, string>, next: Map<string, string>, ownHashes: Set<string>): string[] {
  const changed: string[] = [];
  for (const [key, hash] of next) {
    if (prev.get(key) !== hash && !ownHashes.has(hash)) changed.push(key);
  }
  return changed;
}

export function nextDelay(previous: number | null): number {
  if (previous === null) return FIRST_DELAY_MS;
  return Math.min(MAX_DELAY_MS, previous * 2);
}
