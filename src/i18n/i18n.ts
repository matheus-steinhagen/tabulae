/**
 * src/i18n/i18n.ts
 *
 * O QUE É
 * A tradução dos textos da tela: uma chave e valores viram a frase do
 * arquivo de locale.
 *
 * POR QUE EXISTE
 * Nenhuma palavra de idioma humano presa ao código (CLAUDE.md, regra 7; R-10
 * do Alfred). O código só conhece chaves; as frases ficam em
 * locale/<idioma>.json (D-011).
 *
 * CONTRATO
 * - translate(messages, key, values) troca cada {nome} da frase pelo valor;
 *   uma chave ausente devolve a própria chave (para aparecer e ser corrigida,
 *   nunca uma tela vazia).
 * - translateCount(messages, base, n, values) escolhe "<base>.one" quando
 *   n é 1 e "<base>.other" nos outros casos, com {n} disponível.
 * - KEY_PATTERN é a forma de toda chave: palavras em minúsculas, separadas
 *   por ponto.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/i18n.test.ts (inclui a conferência de que toda chave usada em src/
 * existe no locale)
 *
 * REFERÊNCIAS
 * Especificação, seção 2.2, item 8. D-011.
 *
 * NOTAS PARA IA
 * O teste de chaves procura t("…") e tn("…") no código; uma chave montada
 * em tempo de execução (como "error." + código) precisa de um prefixo
 * listado em DYNAMIC_PREFIXES do teste, e o locale precisa da chave de
 * reserva.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): só duas formas de plural (one, other). Por quê: bastam
 *   ao português e ao inglês; outra língua com mais formas troca esta função,
 *   não as chamadas. Status: ativa.
 */

export type Messages = Readonly<Record<string, string>>;
export type Values = Readonly<Record<string, string | number>>;

export const KEY_PATTERN = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/;

export function translate(messages: Messages, key: string, values: Values = {}): string {
  const template = messages[key];
  if (template === undefined) return key;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));
}

export function translateCount(messages: Messages, base: string, n: number, values: Values = {}): string {
  return translate(messages, `${base}.${n === 1 ? "one" : "other"}`, { ...values, n });
}
