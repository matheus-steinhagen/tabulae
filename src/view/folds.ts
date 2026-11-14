/**
 * src/view/folds.ts
 *
 * O QUE É
 * Os grupos recolhidos de cada visualização de um CSV, como o Bases os
 * guarda: no armazenamento local do Obsidian (deste aparelho), por arquivo,
 * um conjunto de valores de grupo por nome de visualização.
 *
 * POR QUE EXISTE
 * O Bases lembra o recolher (saveGroupFolds, lido no Obsidian 1.14.5), mas
 * fora do arquivo .base: recolher é do olhar, não do documento, e não vai
 * para o data.json nem para o Syncthing (D-060).
 *
 * CONTRATO
 * - FOLDS_PREFIX + caminho do CSV é a chave do loadLocalStorage.
 * - readFolds(guardado, visualizações) devolve { nome: [valores] }, só das
 *   visualizações que existem e só com listas de textos; o resto é jogado
 *   fora, como no Bases.
 * - writeFolds(porVisualização) devolve o que gravar, sem as visualizações
 *   sem grupo recolhido, ou null quando não sobra nenhuma (apaga a chave).
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/folds.test.ts
 *
 * REFERÊNCIAS
 * D-060.
 *
 * NOTAS PARA IA
 * O nome da visualização padrão é "" (view/config).
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

export const FOLDS_PREFIX = "tabulae-group-folds:";

export type Folds = Record<string, string[]>;

export function readFolds(stored: unknown, views: readonly string[]): Folds {
  const out: Folds = {};
  if (typeof stored !== "object" || stored === null || Array.isArray(stored)) return out;
  for (const [name, keys] of Object.entries(stored as Record<string, unknown>)) {
    if (views.includes(name) && Array.isArray(keys) && keys.every((k) => typeof k === "string")) out[name] = [...(keys as string[])];
  }
  return out;
}

export function writeFolds(byView: Readonly<Record<string, ReadonlySet<string>>>): Folds | null {
  const out: Folds = {};
  for (const [name, keys] of Object.entries(byView)) if (keys.size > 0) out[name] = [...keys];
  return Object.keys(out).length > 0 ? out : null;
}
