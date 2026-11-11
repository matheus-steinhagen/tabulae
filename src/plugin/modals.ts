/**
 * src/plugin/modals.ts
 *
 * O QUE É
 * As janelas da grade: pedir um texto (o nome de uma linha), confirmar uma
 * operação e escolher um lado na mesclagem.
 *
 * POR QUE EXISTE
 * Linha nova e renomear pedem um nome; apagar pede confirmação mostrando o
 * que sai (GRD-08); a mesclagem pede a escolha da pessoa (SIN-02). Tudo
 * pelo teclado (GRD-01), com o Modal do Obsidian.
 *
 * CONTRATO
 * - askText(app, título, valor inicial) devolve o texto confirmado com
 *   Enter, ou null com Esc.
 * - confirm(app, título, linhas, rótulo do botão) devolve true com Enter
 *   ou o botão, false com Esc.
 * - chooseSide(app, título, opções) devolve o índice escolhido (setas mudam,
 *   Enter aplica) ou null com Esc.
 * - Uma janela fechada por qualquer caminho resolve a promessa uma vez só.
 *
 * DEPENDÊNCIAS
 * Pode importar: plugin/locale
 * Não pode importar: core/csvSession
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); aceite da fase 3, item 2.
 *
 * REFERÊNCIAS
 * Especificação, seções 3.2 e 3.5.
 *
 * NOTAS PARA IA
 * Os textos chegam prontos do chamador (já traduzidos); aqui só os rótulos
 * comuns (cancelar) vêm do locale.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): na escolha, a opção da pessoa vem marcada primeiro.
 *   Por quê: o que ela digitou é a intenção mais recente; Esc não perde
 *   nada, porque a faixa guarda o texto. Status: ativa.
 */

import { Modal, Setting, type App } from "obsidian";
import { t } from "./locale.js";

class Base<T> extends Modal {
  private done = false;
  constructor(app: App, private readonly resolve: (value: T) => void, private readonly fallback: T) {
    super(app);
  }
  finish(value: T): void {
    if (this.done) return;
    this.done = true;
    this.resolve(value);
    this.close();
  }
  onClose(): void {
    this.contentEl.empty();
    if (!this.done) {
      this.done = true;
      this.resolve(this.fallback);
    }
  }
}

export function askText(app: App, title: string, initial: string): Promise<string | null> {
  return new Promise((resolve) => {
    const m = new Base<string | null>(app, resolve, null);
    m.titleEl.setText(title);
    const input = m.contentEl.createEl("input", { type: "text", cls: "tabularium-modal-input" });
    input.value = initial;
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && input.value.trim() !== "") {
        e.preventDefault();
        m.finish(input.value.trim());
      }
    });
    m.open();
    input.focus();
    input.select();
  });
}

export function confirm(app: App, title: string, lines: string[], action: string): Promise<boolean> {
  return new Promise((resolve) => {
    const m = new Base<boolean>(app, resolve, false);
    m.titleEl.setText(title);
    for (const line of lines) m.contentEl.createEl("p", { text: line });
    new Setting(m.contentEl)
      .addButton((b) => b.setButtonText(t("modal.cancel")).onClick(() => m.finish(false)))
      .addButton((b) => {
        b.setButtonText(action).setCta().onClick(() => m.finish(true));
        window.setTimeout(() => b.buttonEl.focus(), 0);
      });
    m.open();
  });
}

export function chooseSide(app: App, title: string, options: { label: string; value: string }[]): Promise<number | null> {
  return new Promise((resolve) => {
    const m = new Base<number | null>(app, resolve, null);
    m.titleEl.setText(title);
    const list = m.contentEl.createDiv({ cls: "tabularium-choice", attr: { role: "radiogroup" } });
    let current = 0;
    const items = options.map((o, i) => {
      const item = list.createDiv({ cls: "tabularium-choice-item", attr: { role: "radio", tabindex: "-1" } });
      item.createDiv({ cls: "tabularium-choice-label", text: o.label });
      item.createDiv({ cls: "tabularium-choice-value", text: o.value });
      item.addEventListener("click", () => m.finish(i));
      return item;
    });
    const select = (i: number) => {
      current = (i + items.length) % items.length;
      items.forEach((el, k) => {
        el.toggleClass("is-selected", k === current);
        el.setAttr("aria-checked", String(k === current));
      });
      items[current]!.focus();
    };
    list.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") select(current + 1);
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") select(current - 1);
      else if (e.key === "Enter") m.finish(current);
      else return;
      e.preventDefault();
    });
    m.contentEl.createEl("p", { cls: "tabularium-hint", text: t("modal.choice_hint") });
    m.open();
    select(0);
  });
}
