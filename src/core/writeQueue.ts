/**
 * src/core/writeQueue.ts
 *
 * O QUE É
 * A fila de gravação por CSV: as gravações de um mesmo arquivo saem uma de
 * cada vez, na ordem em que entraram.
 *
 * POR QUE EXISTE
 * O incisa já serializa (S-17), mas duas gravações seguidas na mesma linha
 * precisam que a segunda use o hash devolvido pela primeira; sem a fila, a
 * segunda seria recusada sem motivo (ARQ-01). As leituras não passam por
 * aqui.
 *
 * CONTRATO
 * - WriteQueue.run(key, task) devolve a promessa da tarefa, que só começa
 *   depois de as anteriores da mesma chave terminarem (com sucesso ou não).
 * - Chaves diferentes não esperam uma pela outra.
 * - A chave sem tarefa pendente sai do mapa: a fila não cresce com os CSVs
 *   já fechados.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian, incisa/transport
 *
 * TESTES
 * tests/writeQueue.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 2.6, D-078.
 *
 * NOTAS PARA IA
 * O limitador global de processos (EMB-02) é outra peça; não o misture com
 * esta fila (ARQ-01, rodada 7).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): uma tarefa que falha não trava a fila. Por quê: a
 *   recusa de uma gravação não pode prender as seguintes. Status: ativa.
 */

export class WriteQueue {
  private tails = new Map<string, Promise<unknown>>();

  run<T>(key: string, task: () => Promise<T>): Promise<T> {
    const result = (this.tails.get(key) ?? Promise.resolve()).then(task);
    // A cauda nunca rejeita: a falha de uma tarefa não trava a seguinte.
    const tail = result.then(
      () => undefined,
      () => undefined,
    ).then(() => {
      if (this.tails.get(key) === tail) this.tails.delete(key);
    });
    this.tails.set(key, tail);
    return result;
  }

  /** Quantas chaves têm tarefa pendente (o teste prova que a fila esvazia). */
  get size(): number {
    return this.tails.size;
  }
}
