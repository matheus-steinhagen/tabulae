/**
 * src/ui/locale.ts
 *
 * O QUE É
 * Os textos da tela do plugin: o locale pt-BR embutido no main.js e as
 * funções t, tn e errorText.
 *
 * POR QUE EXISTE
 * Nenhuma palavra de idioma humano presa ao código (D-011). O esbuild embute
 * o locale/pt-BR.json no pacote; o resto do plugin só usa as chaves.
 *
 * CONTRATO
 * - t(chave, valores) e tn(base, n, valores) traduzem pelo locale.
 * - errorText(code, valores) dá a frase do motivo de uma recusa ou de uma
 *   leitura que falhou (ARQ-12): a chave "error.<code>" (os códigos de
 *   data/: csv.*, file.*, column.*, read_only…); sem ela, "error.fallback",
 *   com o código.
 * - FUNCTIONS: { toCanonical, toLocal }, os nomes das funções de fórmula
 *   (chaves function.<nome canônico em minúsculas>), em maiúsculas, para a
 *   tradução da fórmula (FOR-03).
 *
 * DEPENDÊNCIAS
 * Pode importar: i18n/i18n
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/i18n.test.ts confere as chaves usadas aqui e no resto de src/.
 *
 * REFERÊNCIAS
 * Especificação, seção 2.2, item 8, e 6.3. D-011, D-028.
 *
 * NOTAS PARA IA
 * Um idioma novo é outro arquivo em locale/ e a escolha aqui; nunca uma
 * frase no código. Os nomes pt-BR das funções vieram da tradução do
 * próprio LibreOffice 26.8 (for.mo e sca.mo), para a pessoa digitar o que
 * digita no Calc.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): só pt-BR na fase 2. Por quê: uso pessoal na v1
 *   (DEC-15). Status: ativa.
 */

import messages from "../../locale/pt-BR.json" with { type: "json" };
import { translate, translateCount, type Messages, type Values } from "../i18n/i18n.js";

const MESSAGES: Messages = messages;

export function t(key: string, values?: Values): string {
  return translate(MESSAGES, key, values);
}

export function tn(base: string, n: number, values?: Values): string {
  return translateCount(MESSAGES, base, n, values);
}

export function errorText(code: string, values: Values = {}): string {
  const key = `error.${code}`;
  return key in MESSAGES ? translate(MESSAGES, key, values) : translate(MESSAGES, "error.fallback", { code });
}

/** Os nomes das funções de fórmula no locale e na forma canônica (FOR-03; chaves function.<nome>). */
function functionMaps(): { toCanonical: Map<string, string>; toLocal: Map<string, string> } {
  const toCanonical = new Map<string, string>();
  const toLocal = new Map<string, string>();
  for (const [key, local] of Object.entries(MESSAGES)) {
    if (!key.startsWith("function.")) continue;
    const canonical = key.slice("function.".length).toUpperCase();
    toCanonical.set(local.toUpperCase(), canonical);
    toLocal.set(canonical, local);
  }
  return { toCanonical, toLocal };
}

export const FUNCTIONS = functionMaps();

