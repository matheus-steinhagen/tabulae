/**
 * src/plugin/locale.ts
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
 * - errorText(code, message) dá a frase do código de erro (ARQ-12): a chave
 *   "error.<code>" quando existe; senão "error.fallback", com o código e a
 *   mensagem do incisa.
 *
 * DEPENDÊNCIAS
 * Pode importar: i18n/i18n
 * Não pode importar: obsidian, incisa/transport
 *
 * TESTES
 * tests/i18n.test.ts confere as chaves usadas aqui e no resto de src/.
 *
 * REFERÊNCIAS
 * Especificação, seção 2.2, item 8. D-011.
 *
 * NOTAS PARA IA
 * Um idioma novo é outro arquivo em locale/ e a escolha aqui; nunca uma
 * frase no código.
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

export function errorText(code: string, message: string): string {
  const key = `error.${code}`;
  return key in MESSAGES ? translate(MESSAGES, key, { code, message }) : translate(MESSAGES, "error.fallback", { code, message });
}
