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
 * - pending(key) diz quantas tarefas da chave ainda não terminaram.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian, incisa/transport
 *
 * TESTES
 * tests/writeQueue.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 2.6.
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
  private counts = new Map<string, number>();

  run<T>(key: string, task: () => Promise<T>): Promise<T> {
    const previous = this.tails.get(key) ?? Promise.resolve();
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
    const result = previous.catch(() => undefined).then(task);
    const tail = result.catch(() => undefined).finally(() => {
      const left = (this.counts.get(key) ?? 1) - 1;
      if (left <= 0) {
        this.counts.delete(key);
        if (this.tails.get(key) === tail) this.tails.delete(key);
      } else this.counts.set(key, left);
    });
    this.tails.set(key, tail);
    return result;
  }

  pending(key: string): number {
    return this.counts.get(key) ?? 0;
  }
}
