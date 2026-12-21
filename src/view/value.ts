/**
 * src/view/value.ts
 *
 * O QUE É
 * Lê um valor (a célula inteira ou um item de lista) como o Bases o
 * desenha: um link do Obsidian ([[alvo]] ou [[alvo|apelido]]) ou um texto.
 *
 * POR QUE EXISTE
 * A lista se desenha como no Bases (DEC-61): cada item separado, pelo tipo
 * dele, e o link clicável; o link vale igual em qualquer valor, de texto ou
 * de lista (DEC-83). A regra de qual texto é link fica aqui, sem DOM,
 * para ser testada; o desenho é de plugin/value.
 *
 * CONTRATO
 * - valueItem(texto) devolve { kind: "link", target, display } quando o
 *   valor inteiro (sem os espaços das pontas) é um [[link]] (display é o apelido, ou o alvo sem o #trecho,
 *   como o Obsidian mostra), ou { kind: "text", text }.
 * - EMPTY_LIST é o que a lista vazia mostra ("—", como o Bases); não é
 *   palavra de idioma.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/value.test.ts
 *
 * REFERÊNCIAS
 * DEC-83. D-059, D-085.
 *
 * NOTAS PARA IA
 * Só o valor inteiro vira link, como numa propriedade das notas (opção A
 * do Stein, DEC-83): um texto com um link no meio fica texto. O ![[embed]] não vira link.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

export type ValueItem = { kind: "link"; target: string; display: string } | { kind: "text"; text: string };

export const EMPTY_LIST = "—";

const LINK = /^\[\[([^\[\]|]+)(?:\|([^\[\]]*))?\]\]$/;

export function valueItem(text: string): ValueItem {
  const m = LINK.exec(text.trim());
  if (!m) return { kind: "text", text };
  const target = m[1]!.trim();
  const alias = m[2]?.trim();
  const display = alias ? alias : target.replace(/#.*$/, "") || target;
  return { kind: "link", target, display };
}
