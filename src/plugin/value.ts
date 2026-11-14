/**
 * src/plugin/value.ts
 *
 * O QUE É
 * Desenha uma lista na tela como o Bases: cada item separado, numa linha
 * só, o link clicável, e "—" na lista vazia.
 *
 * POR QUE EXISTE
 * O tabulae é a cópia do Bases (DEC-52); a lista era o texto corrido
 * "a, b", com o link sem clique (DEC-61). O Obsidian é soberano nos links:
 * o clique abre o alvo pelo openLinkText, a partir do CSV.
 *
 * CONTRATO
 * - renderList(app, el, itens, origem) põe em el os itens (view/value), cada
 *   um num span, separados por ", " para quem copia o texto; o link é um
 *   a.internal-link que abre o alvo (Ctrl/Cmd abre em nova aba) sem passar o
 *   clique para a grade. Lista vazia: "—", apagado.
 *
 * DEPENDÊNCIAS
 * Pode importar: view/value
 * Não pode importar: core/csvSession
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); a regra do link está em
 * tests/value.test.ts.
 *
 * REFERÊNCIAS
 * D-059.
 *
 * NOTAS PARA IA
 * O mousedown no link também para ali: senão a grade começaria uma seleção.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { Keymap, type App } from "obsidian";
import { valueItem, EMPTY_LIST } from "../view/value.js";

export function renderList(app: App, el: HTMLElement, items: readonly string[], origin: string): void {
  const box = el.createSpan({ cls: "tabulae-value-list" });
  if (items.length === 0) {
    box.createSpan({ cls: "tabulae-value-empty", text: EMPTY_LIST });
    return;
  }
  items.forEach((text, i) => {
    if (i > 0) box.createSpan({ cls: "tabulae-value-gap", text: ", " });
    const item = valueItem(text);
    const span = box.createSpan({ cls: "tabulae-value-item" });
    if (item.kind === "text") {
      span.setText(item.text);
      return;
    }
    const a = span.createEl("a", { cls: "internal-link", text: item.display, attr: { href: item.target, "data-href": item.target } });
    a.addEventListener("mousedown", (e) => e.stopPropagation());
    a.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      void app.workspace.openLinkText(item.target, origin, Keymap.isModEvent(e));
    });
  });
}
