/**
 * src/ui/value.ts
 *
 * O QUE É
 * Desenha um valor na tela: o [[link]] clicável, em qualquer valor (a
 * célula de texto, a de lista, a fórmula, o título do cartão, o grupo, o
 * bloco embutido), e a lista como o Bases: cada item separado, numa linha
 * só, e "—" na lista vazia.
 *
 * POR QUE EXISTE
 * O tabulae é a cópia do Bases (DEC-52); a lista era o texto corrido
 * "a, b", com o link sem clique (DEC-61). O Obsidian é soberano nos links:
 * o clique abre o alvo pelo openLinkText, a partir do CSV. O link vale do
 * mesmo jeito em qualquer lugar onde um valor aparece (DEC-83).
 *
 * CONTRATO
 * - renderValue(app, el, texto, origem) acrescenta a el o valor (view/value):
 *   o valor inteiro [[alvo]] ou [[alvo|apelido]] é um a.internal-link que
 *   abre o alvo (Ctrl/Cmd abre em nova aba) sem passar o clique para a
 *   grade, com is-unresolved quando o alvo não existe na vault (apagado,
 *   como o Obsidian o desenha); o resto é texto. É o único desenho de link
 *   de valor do plugin (D-085).
 * - renderList(app, el, itens, origem) põe em el os itens, cada um num span
 *   pelo renderValue, separados por ", " para quem copia o texto. Lista
 *   vazia: "—", apagado.
 *
 * DEPENDÊNCIAS
 * Pode importar: view/value
 * Não pode importar: data/session
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); a regra do link está em
 * tests/value.test.ts.
 *
 * REFERÊNCIAS
 * DEC-83. D-059, D-085.
 *
 * NOTAS PARA IA
 * O mousedown no link também para ali: senão a grade começaria uma seleção.
 * O link não tem href, só data-href: o alvo vem da célula, e um href como
 * "javascript:…" seria seguido pelo clique do meio, fora do openLinkText.
 * Quem pinta de novo quando uma nota nasce, some ou muda de nome é o
 * plugin (ui/main), para o apagado acompanhar a vault.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { Keymap, parseLinktext, type App } from "obsidian";
import { valueItem, EMPTY_LIST } from "../view/value.js";

/** Um valor (a célula ou o item de lista): o link quando ele é o valor inteiro, senão o texto. */
export function renderValue(app: App, el: HTMLElement, text: string, origin: string): void {
  const item = valueItem(text);
  if (item.kind === "text") {
    el.appendText(item.text);
    return;
  }
  const exists = app.metadataCache.getFirstLinkpathDest(parseLinktext(item.target).path || origin, origin) !== null;
  const a = el.createEl("a", { cls: `internal-link tabulae-link${exists ? "" : " is-unresolved"}`, text: item.display, attr: { "data-href": item.target } });
  a.addEventListener("mousedown", (e) => e.stopPropagation());
  a.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    void app.workspace.openLinkText(item.target, origin, Keymap.isModEvent(e));
  });
}

export function renderList(app: App, el: HTMLElement, items: readonly string[], origin: string): void {
  const box = el.createSpan({ cls: "tabulae-value-list" });
  if (items.length === 0) {
    box.createSpan({ cls: "tabulae-value-empty", text: EMPTY_LIST });
    return;
  }
  items.forEach((text, i) => {
    if (i > 0) box.createSpan({ cls: "tabulae-value-gap", text: ", " });
    renderValue(app, box.createSpan({ cls: "tabulae-value-item" }), text, origin);
  });
}
