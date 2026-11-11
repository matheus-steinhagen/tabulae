/**
 * src/core/merge.ts
 *
 * O QUE É
 * A mesclagem de três vias de uma célula, quando a gravação volta
 * divergence: o valor lido (a base), o atual do arquivo e o digitado.
 *
 * POR QUE EXISTE
 * Outro programa gravou a linha entre a leitura e a gravação (SIN-02). Se
 * mudou outra coluna, o que a pessoa digitou ainda vale e é gravado de novo;
 * se mudou a mesma coluna, a pessoa escolhe; nunca se perde o que foi
 * digitado (D-020).
 *
 * CONTRATO
 * - mergeCell({ base, theirs, mine, sameRow }) devolve:
 *   { kind: "retry" } — a coluna não mudou no arquivo: gravar de novo com o
 *     hash atual;
 *   { kind: "already" } — o arquivo já tem o valor digitado: nada a gravar;
 *   { kind: "choose", theirs, mine } — a mesma coluna mudou para outro valor;
 *   { kind: "no_merge", reason } — a linha não é mais a mesma ("row_moved").
 * - theirs undefined quer dizer ausente no arquivo, igual a vazio (VAL-05).
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian, incisa/transport
 *
 * TESTES
 * tests/merge.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 3.5. D-020.
 *
 * NOTAS PARA IA
 * A gravação da fase 3 toca uma célula só; os "campos tocados" da SIN-02 são
 * essa coluna. Quando houver edição de vários campos de uma vez, a função
 * recebe a lista dos tocados e decide campo a campo.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): sameRow falso (a linha sem nome mudou de lugar, ou a
 *   ref da recusa não é a pedida) não mescla. Por quê: SIN-02, "não mescla
 *   quando a linha sem nome mudou". Status: ativa.
 */

export interface MergeInput {
  base: string;
  theirs: string | undefined;
  mine: string;
  sameRow: boolean;
}

export type MergeResult =
  | { kind: "retry" }
  | { kind: "already" }
  | { kind: "choose"; theirs: string; mine: string }
  | { kind: "no_merge"; reason: "row_moved" };

export function mergeCell(input: MergeInput): MergeResult {
  if (!input.sameRow) return { kind: "no_merge", reason: "row_moved" };
  const theirs = input.theirs ?? "";
  if (theirs === input.mine) return { kind: "already" };
  if (theirs === input.base) return { kind: "retry" };
  return { kind: "choose", theirs, mine: input.mine };
}
