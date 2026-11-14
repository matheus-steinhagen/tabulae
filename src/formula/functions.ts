/**
 * src/formula/functions.ts
 *
 * O QUE É
 * O subconjunto declarado de funções das fórmulas (nomes canônicos do
 * ODF) e a conferência de uma fórmula contra ele.
 *
 * POR QUE EXISTE
 * Fora do subconjunto, a fórmula é recusada com o motivo (DEC-26). A
 * conferência acontece ao digitar, antes de o motor ser carregado: por isso
 * fica fora de formula/engine, que só carrega quando há fórmula (D-029).
 *
 * CONTRATO
 * - SUPPORTED: os nomes canônicos aceitos; cada um tem caso na bateria
 *   (tests/formulaOracle.test.ts confere).
 * - unsupported(fórmula canônica) lista, sem repetir, os nomes usados que
 *   estão fora. IMAGE só vale como a fórmula inteira, IMAGE(…) (D-051); não
 *   entra em SUPPORTED nem na bateria: o resultado é uma imagem na tela, não
 *   um valor que o LibreOffice possa conferir.
 *
 * DEPENDÊNCIAS
 * Pode importar: formula/syntax
 * Não pode importar: obsidian, formula/engine
 *
 * TESTES
 * tests/formulaEngine.test.ts, tests/formulaOracle.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 6.3. D-029, D-051, D-064.
 *
 * NOTAS PARA IA
 * Uma função entra aqui só com caso na bateria que passa contra o
 * LibreOffice (npm run oracle), e com o nome no locale (function.*).
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { functionNames, imageInner } from "./syntax.js";

export const SUPPORTED: ReadonlySet<string> = new Set([
  "SUM", "AVERAGE", "MIN", "MAX", "COUNT", "COUNTA", "COUNTBLANK", "ROUND", "ROUNDUP", "ROUNDDOWN", "INT", "ABS", "MOD",
  "POWER", "SQRT", "IF", "IFERROR", "AND", "OR", "NOT", "SUMIF", "COUNTIF", "AVERAGEIF", "SUMPRODUCT",
  "CONCATENATE", "LEFT", "RIGHT", "MID", "LEN", "UPPER", "LOWER", "TRIM", "DATE", "YEAR", "MONTH", "DAY", "WEEKDAY",
  "EDATE", "EOMONTH", "MEDIAN", "ISBLANK", "SUBTOTAL", "XLOOKUP", "MATCH", "INDEX",
]);

/** IMAGE vale só por fora, a fórmula inteira (o image() do Bases, D-051); por dentro de outra conta, é desconhecida. */
export function unsupported(formula: string): string[] {
  const inner = imageInner(formula) ?? formula;
  return [...new Set(functionNames(inner).filter((n) => !SUPPORTED.has(n)))];
}
