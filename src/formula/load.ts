/**
 * src/formula/load.ts
 *
 * O QUE É
 * A carga preguiçosa do motor das fórmulas: o módulo formula/engine (com o
 * HyperFormula) só é executado na primeira vez que um CSV com fórmula é
 * mostrado.
 *
 * POR QUE EXISTE
 * Executar o HyperFormula custa cerca de 127 ms no Celeron (sondagem de
 * 2026-11-11, require do módulo empacotado, três vezes); nada pesado ao
 * carregar o plugin (ARQ-10). O esbuild transforma o import() dinâmico,
 * num pacote só, numa inicialização adiada do módulo.
 *
 * CONTRATO
 * - loadEngine() devolve a promessa do módulo, a mesma para todos.
 * - loadedEngine() devolve o módulo se já carregou, ou null.
 *
 * DEPENDÊNCIAS
 * Pode importar: formula/engine
 * Não pode importar: obsidian
 *
 * TESTES
 * Coberto pelos testes do motor; a carga adiada é conferida no pacote
 * (aceite da fase 6).
 *
 * REFERÊNCIAS
 * Especificação, seção 6.2. D-029.
 *
 * NOTAS PARA IA
 * Ninguém fora deste arquivo importa formula/engine em valor (só em tipo),
 * senão o motor volta a ser executado ao carregar o plugin.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

export type Engine = typeof import("./engine.js");

let loading: Promise<Engine> | null = null;
let loaded: Engine | null = null;

export function loadEngine(): Promise<Engine> {
  loading ??= import("./engine.js").then((m) => (loaded = m));
  return loading;
}

export function loadedEngine(): Engine | null {
  return loaded;
}
