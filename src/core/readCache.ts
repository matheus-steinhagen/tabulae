/**
 * src/core/readCache.ts
 *
 * O QUE É
 * A leitura compartilhada de um CSV para quem só lê (a prévia ao passar o
 * mouse e os blocos embutidos): uma leitura por CSV, reaproveitada por
 * todos, refeita quando o arquivo muda.
 *
 * POR QUE EXISTE
 * A unidade é o CSV, não o bloco (EMB-02, VIS-05): cinco blocos de três CSVs
 * fazem três leituras. A grade tem a sua sessão, porque grava; aqui é só
 * leitura.
 *
 * CONTRATO
 * - new ReadCache(load) — load(caminho) lê e devolve a Table ou lança.
 * - get(caminho) devolve a mesma promessa a todos até invalidate(caminho).
 * - invalidate(caminho) descarta a leitura e avisa os inscritos; a leitura
 *   seguinte só acontece quando alguém pede (um bloco fora da tela não lê).
 * - subscribe(caminho, aviso) devolve a função que cancela a inscrição.
 * - Uma leitura que falhou não fica guardada: o próximo get tenta de novo.
 *
 * DEPENDÊNCIAS
 * Pode importar: grid/table
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/readCache.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seções 5.2 (item 3) e 7. D-026.
 *
 * NOTAS PARA IA
 * O limite de processos ao mesmo tempo é do transporte (ARQ-01); aqui não há
 * outra fila.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import type { Table } from "../grid/table.js";

export class ReadCache {
  private readonly reads = new Map<string, Promise<Table>>();
  private readonly listeners = new Map<string, Set<() => void>>();

  constructor(private readonly load: (path: string) => Promise<Table>) {}

  get(path: string): Promise<Table> {
    let read = this.reads.get(path);
    if (!read) {
      read = this.load(path);
      this.reads.set(path, read);
      read.catch(() => {
        if (this.reads.get(path) === read) this.reads.delete(path);
      });
    }
    return read;
  }

  invalidate(path: string): void {
    this.reads.delete(path);
    for (const fn of [...(this.listeners.get(path) ?? [])]) fn();
  }

  subscribe(path: string, fn: () => void): () => void {
    const set = this.listeners.get(path) ?? new Set();
    set.add(fn);
    this.listeners.set(path, set);
    return () => {
      set.delete(fn);
      if (set.size === 0) this.listeners.delete(path);
    };
  }
}
