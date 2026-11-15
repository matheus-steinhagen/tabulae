/**
 * src/plugin/modals.ts
 *
 * O QUE É
 * As janelas da grade: pedir um texto (o nome de uma linha), confirmar uma
 * operação, escolher um lado na mesclagem, escolher numa lista com busca
 * difusa (visualização, linha, coluna), os menus das colunas e das
 * visualizações (os do Bases), pedir várias linhas de texto, montar uma
 * comparação do filtro, a tela de novo CSV e uma tabela só para ler.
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
 * - pick(app, placeholder, itens, texto) abre o FuzzySuggestModal e devolve
 *   o item escolhido, ou null com Esc (GRD-10, GRA-14).
 * - askLines(app, título, valor inicial, validar) pede um texto de várias
 *   linhas; Ctrl+Enter confirma; validar devolve a mensagem de erro (fica na
 *   janela) ou null.
 * - askComparison(app, coluna, valor inicial) monta { op, value, not } com
 *   os filtros do incisa (o rótulo de cada op vem do locale, filter.op.*).
 * - askNewCsv(app, pasta) devolve { name, named } (o nome sem .csv; "as
 *   linhas têm nome" vem marcado, DEC-40) ou null.
 * - askConvert(app, nome, codificações, prévia) pede a codificação e o nome
 *   do CSV novo e mostra a prévia a cada mudança (prévia(cod, nome) devolve
 *   o texto e a contagem, ou o motivo); devolve { encoding, name } ou null
 *   (D-035).
 * - historyTable(app, título, cabeçalho, linhas, texto do vazio) mostra o
 *   histórico: cada linha com as células, o detalhe (o que mudou) e, quando
 *   há, o botão da ação; devolve o índice da linha cuja ação foi pedida, ou
 *   null (D-042).
 * - editRow(app, título, campos, nome) mostra todos os campos de uma linha,
 *   editáveis (o de leitura só mostra), e o nome quando há (null: sem
 *   nome; editable false: só mostra); devolve { name, values } com o que
 *   está nos campos ao gravar, ou null (DEC-53, D-050).
 * - askGroups(botão, colunas, estado, mudou, rótulo): os grupos (a coluna, a
 *   ordem crescente, decrescente ou manual e, na manual, a lista dos grupos),
 *   como o menu Group do Bases; relê estado() depois de cada mudança (D-057).
 * - tableSettings, cardSettings e listSettings desenham as opções de cada
 *   leiaute num elemento e chamam mudou a cada mudança: a altura das linhas;
 *   o tamanho, a capa, cortar ou caber e a proporção dos cartões (D-054; o
 *   kanban usa as mesmas, com a largura da coluna no lugar do tamanho, D-056);
 *   os marcadores, indentar e o separador da lista (D-055). O seguir
 *   (FollowOption) entra na tabela, nos cartões e na lista, não no kanban (D-061).
 * - askViewConfig(app, painel): "Configurar visualização", como a página do
 *   Bases: o nome, o leiaute, o limite de linhas (D-072) e as opções do
 *   leiaute numa janela só, e o ⋮ com tornar padrão, duplicar e apagar (D-068).
 * - askColumns(botão, estado, mudou, adicionar fórmula): as colunas da visualização, como o menu
 *   Propriedades do Bases (busca, caixa de mostrar, reordenar, ocultar ou
 *   mostrar tudo), aplicadas na hora (D-067). askColumns e askGroups abrem
 *   num menu suspenso preso ao botão da barra, como no Bases: um só por vez,
 *   fechado por Esc, por um clique fora ou por closeDropdown(); openDropdownKey
 *   diz qual está aberto, pela chave data-tabulae-dropdown do botão (D-070).
 * - Os menus têm a forma dos do Bases (D-071): a moldura do menu do Obsidian,
 *   a busca com o ícone (SearchComponent) e a borda embaixo, os itens
 *   compactos (caixa, ícone do tipo, nome; o oculto apagado) e o grupo de
 *   ações com a borda em cima ("Adicionar fórmula", "Ocultar tudo"). Grupo:
 *   o cabeçalho "Agrupar por" e uma linha com a coluna, a ordem (A → Z,
 *   Z → A, Manual) e a lixeira; na manual, a lista dos grupos com a caixa, a
 *   contagem e "Adicionar grupo". O menu das visualizações usa os mesmos itens.
 * - askViewConfig não tem o × de fechar: só o ⋮ (D-070).
 * - askViews(app, estado, ações): as visualizações, como o menu delas no
 *   Bases (busca, ícone do tipo, a aberta marcada, reordenar, a seta para
 *   configurar, adicionar) (D-068).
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
 * Especificação, seções 3.2, 3.5, 4.2 (itens 3, 4, 5 e 8) e 5.2 (itens 1
 * e 4). D-025, D-035, D-042, D-050, D-054, D-055, D-057, D-061, D-067, D-068, D-069, D-070, D-071, D-072.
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

import { ExtraButtonComponent, FuzzySuggestModal, Menu, Modal, SearchComponent, Setting, setIcon, type App } from "obsidian";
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
    const input = m.contentEl.createEl("input", { type: "text", cls: "tabulae-modal-input" });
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

export interface CardOptionValues {
  cardSize: number;
  image: string | null;
  contain: boolean;
  imageAspectRatio: number;
}

type Limits = { cardSize: { min: number; max: number; step: number }; imageAspectRatio: { min: number; max: number; step: number } };

/** As opções dos cartões (as do Bases): cada mudança é aplicada na hora, pelo change (D-054). */
/** O seguir as linhas novas, nas opções da tabela, dos cartões e da lista (D-061). */
export interface FollowOption {
  on: boolean;
  change: (on: boolean) => void;
}

function addFollow(el: HTMLElement, follow: FollowOption | undefined): void {
  if (!follow) return;
  new Setting(el).setName(t("follow.name")).setDesc(t("follow.desc")).addToggle((g) => g.setValue(follow.on).onChange((x) => follow.change(x)));
}

/** As opções da tabela: a altura das linhas e o seguir (D-053, D-061). */
export function tableSettings(el: HTMLElement, heights: { value: string; text: string }[], height: string, change: (height: string) => void, follow: FollowOption): void {
  new Setting(el).setName(t("table.row_height")).addDropdown((d) => {
    for (const h of heights) d.addOption(h.value, h.text);
    d.setValue(height).onChange(change);
  });
  addFollow(el, follow);
}

/** As opções dos cartões e do kanban (as do Bases): cada mudança é aplicada na hora (D-054, D-056). */
export function cardSettings(el: HTMLElement, initial: CardOptionValues, columns: string[], limits: Limits, change: (v: CardOptionValues) => void, sizeLabel?: string, follow?: FollowOption): void {
  const v = { ...initial };
  const apply = () => change({ ...v });
  new Setting(el).setName(sizeLabel ?? t("cards.size")).addSlider((s) =>
    s.setLimits(limits.cardSize.min, limits.cardSize.max, limits.cardSize.step).setValue(v.cardSize).setDynamicTooltip().onChange((x) => ((v.cardSize = x), apply())),
  );
  new Setting(el).setName(t("cards.image")).addDropdown((d) => {
    d.addOption("", t("cards.no_image"));
    for (const c of columns) d.addOption(c, c);
    d.setValue(v.image ?? "").onChange((x) => ((v.image = x === "" ? null : x), apply()));
  });
  new Setting(el).setName(t("cards.fit")).addDropdown((d) =>
    d.addOption("", t("cards.fit_cover")).addOption("contain", t("cards.fit_contain")).setValue(v.contain ? "contain" : "").onChange((x) => ((v.contain = x === "contain"), apply())),
  );
  new Setting(el).setName(t("cards.ratio")).addSlider((s) =>
    s.setLimits(limits.imageAspectRatio.min, limits.imageAspectRatio.max, limits.imageAspectRatio.step).setValue(v.imageAspectRatio).setDynamicTooltip().onChange((x) => ((v.imageAspectRatio = Math.round(x * 100) / 100), apply())),
  );
  addFollow(el, follow);
}

export interface ListOptionValues {
  markers: "bullet" | "number" | "none";
  indentProperties: boolean;
  separator: string;
}

/** As opções da lista (as do Bases): cada mudança é aplicada na hora (D-055). */
export function listSettings(el: HTMLElement, initial: ListOptionValues, change: (v: ListOptionValues) => void, follow?: FollowOption): void {
  const v = { ...initial };
  let separatorSetting: Setting | null = null;
  const apply = () => {
    separatorSetting?.settingEl.toggle(!v.indentProperties);
    change({ ...v });
  };
  new Setting(el).setName(t("list.markers")).addDropdown((d) =>
    d
      .addOption("bullet", t("list.markers_bullet"))
      .addOption("number", t("list.markers_number"))
      .addOption("none", t("list.markers_none"))
      .setValue(v.markers)
      .onChange((x) => ((v.markers = x as ListOptionValues["markers"]), apply())),
  );
  new Setting(el).setName(t("list.indent")).addToggle((g) => g.setValue(v.indentProperties).onChange((x) => ((v.indentProperties = x), apply())));
  separatorSetting = new Setting(el).setName(t("list.separator")).addText((x) => x.setValue(v.separator).onChange((value) => ((v.separator = value), apply())));
  separatorSetting.settingEl.toggle(!v.indentProperties);
  addFollow(el, follow);
}

export interface ViewPanel {
  /** O nome que aparece no campo. */
  name: () => string;
  /** Renomeia; devolve a mensagem de erro, ou null quando aplicou. */
  rename: (to: string) => string | null;
  types: { value: string; text: string }[];
  type: () => string;
  setType: (type: string) => void;
  /** Desenha as opções do tipo atual no elemento. */
  options: (el: HTMLElement) => void;
  /** O limite de linhas (null: todas). */
  limit: () => number | null;
  setLimit: (n: number | null) => void;
  isDefault: () => boolean;
  makeDefault: () => void;
  /** Duplica; quem chama abre a configuração da cópia. */
  duplicate: () => void;
  remove: () => Promise<boolean>;
}

/**
 * Configurar visualização (a página do Bases, D-068): o nome, o leiaute e as
 * opções do leiaute numa janela só; o ⋮ do título tem tornar padrão (marcado
 * na padrão), duplicar e apagar. O nome vale ao sair do campo ou com Enter; as
 * outras mudanças, na hora.
 */
export function askViewConfig(app: App, panel: ViewPanel, selectName = false): Promise<void> {
  return new Promise((resolve) => {
    const m = new Base<void>(app, resolve, undefined);
    // Só o ⋮ no título, como no Bases: clicar fora ou Esc fecha, e o × ficava sob o ⋮.
    m.modalEl.querySelector(".modal-close-button")?.remove();
    m.titleEl.addClass("tabulae-config-title");
    m.titleEl.createSpan({ text: t("views.configure") });
    new ExtraButtonComponent(m.titleEl).setIcon("more-vertical").setTooltip(t("views.more")).onClick(() => {
      const menu = new Menu();
      menu.addItem((i) => i.setTitle(t("views.make_default")).setIcon("layers-2").setChecked(panel.isDefault()).onClick(() => panel.makeDefault()));
      menu.addItem((i) => i.setTitle(t("views.duplicate")).setIcon("files").onClick(() => {
        m.finish(undefined);
        panel.duplicate();
      }));
      menu.addItem((i) => i.setTitle(t("views.delete")).setIcon("trash-2").setWarning(true).onClick(() => void panel.remove().then((gone) => gone && m.finish(undefined))));
      const rect = m.titleEl.getBoundingClientRect();
      menu.showAtPosition({ x: rect.right, y: rect.bottom });
    });
    const error = createDiv({ cls: "tabulae-hint mod-warning" });
    new Setting(m.contentEl).setName(t("views.name")).addText((x) => {
      x.setValue(panel.name());
      const apply = () => {
        const to = x.getValue().trim();
        if (to === panel.name()) return error.setText("");
        const problem = panel.rename(to);
        error.setText(problem ?? "");
      };
      x.inputEl.addEventListener("change", apply);
      x.inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          apply();
        }
      });
      if (selectName) window.setTimeout(() => (x.inputEl.focus(), x.inputEl.select()), 0);
    });
    m.contentEl.appendChild(error);
    const options = createDiv();
    new Setting(m.contentEl).setName(t("views.layout")).addDropdown((d) => {
      for (const o of panel.types) d.addOption(o.value, o.text);
      d.setValue(panel.type()).onChange((v) => {
        panel.setType(v);
        options.empty();
        panel.options(options);
      });
    });
    // O limite vale para todo leiaute: fica logo acima das opções dele (D-072).
    new Setting(m.contentEl).setName(t("limit.name")).setDesc(t("limit.desc")).addText((x) => {
      const current = panel.limit();
      x.setPlaceholder(t("limit.placeholder")).setValue(current === null ? "" : String(current));
      x.inputEl.type = "number";
      x.inputEl.min = "1";
      x.inputEl.addEventListener("change", () => {
        const text = x.getValue().trim();
        if (text === "") return panel.setLimit(null);
        if (/^[1-9]\d*$/.test(text)) {
          x.inputEl.removeClass("mod-error");
          panel.setLimit(Number(text));
        } else x.inputEl.addClass("mod-error");
      });
    });
    m.contentEl.appendChild(options);
    panel.options(options);
    m.open();
  });
}

/**
 * Um menu suspenso preso a um botão, como os da barra do Bases
 * (bases-toolbar-menu-container): abre logo abaixo do botão, cabe na janela, e
 * fecha com Esc, com um clique fora ou com close(). Tem a mesma forma da Base
 * (contentEl, open, finish), para o conteúdo ser o mesmo de uma janela.
 */
class Dropdown {
  readonly titleEl = createDiv();
  readonly el: HTMLElement;
  readonly contentEl: HTMLElement;
  private done = false;
  private readonly outside = (e: MouseEvent) => {
    const target = e.target as Node | null;
    if (target && this.el.contains(target)) return;
    // O botão do menu (mesmo redesenhado) fica com o clique: ele fecha o menu.
    if (target instanceof Element && target.closest(`[data-tabulae-dropdown="${this.key}"]`)) return;
    // Os menus do Obsidian abertos de dentro (um Menu) ficam fora do elemento.
    if (target instanceof HTMLElement && target.closest(".menu")) return;
    this.finish();
  };
  readonly key: string;
  constructor(private readonly anchor: HTMLElement, private readonly resolve: () => void) {
    this.key = anchor.dataset.tabulaeDropdown ?? "";
    this.el = anchor.doc.body.createDiv({ cls: "tabulae-dropdown", attr: { tabindex: "-1" } });
    this.contentEl = this.el.createDiv({ cls: "tabulae-dropdown-content" });
    this.el.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        this.finish();
      }
    });
  }
  open(): void {
    const rect = this.anchor.getBoundingClientRect();
    const win = this.anchor.win;
    const top = rect.bottom + 4;
    this.el.style.top = `${top}px`;
    this.el.style.maxHeight = `${Math.max(160, win.innerHeight - top - 16)}px`;
    const width = this.el.offsetWidth;
    this.el.style.left = `${Math.max(8, Math.min(rect.left, win.innerWidth - width - 8))}px`;
    this.anchor.addClass("is-active");
    if (!this.el.contains(this.anchor.doc.activeElement)) this.el.focus();
    this.anchor.doc.addEventListener("mousedown", this.outside, true);
  }
  finish(): void {
    if (this.done) return;
    this.done = true;
    this.anchor.doc.removeEventListener("mousedown", this.outside, true);
    this.anchor.doc.querySelectorAll(`[data-tabulae-dropdown="${this.key}"]`).forEach((b) => b.removeClass("is-active"));
    this.el.remove();
    this.resolve();
  }
}

/** O menu suspenso aberto por último, um só por vez, como no Bases. */
let openDropdown: Dropdown | null = null;

function dropdown(anchor: HTMLElement, resolve: () => void): Dropdown {
  openDropdown?.finish();
  const d = new Dropdown(anchor, () => {
    if (openDropdown === d) openDropdown = null;
    resolve();
  });
  openDropdown = d;
  return d;
}

/** Fecha o menu suspenso aberto, se há (a grade fechou, o botão foi clicado de novo). */
export function closeDropdown(): boolean {
  if (!openDropdown) return false;
  openDropdown.finish();
  return true;
}

/**
 * A chave (data-tabulae-dropdown do botão) do menu suspenso aberto, ou null:
 * o segundo clique no botão fecha, e o botão redesenhado continua marcado.
 */
export function openDropdownKey(): string | null {
  return openDropdown?.key ?? null;
}

export interface GroupsState {
  property: string | null;
  mode: "ASC" | "DESC" | "MANUAL";
  groups: { key: string; size: number; visible: boolean }[];
}

export type GroupsChange =
  | { kind: "property"; property: string | null }
  | { kind: "mode"; mode: "ASC" | "DESC" | "MANUAL" }
  | { kind: "order"; order: string[] };

/**
 * Os grupos (o menu Group do Bases, D-057): a coluna, a ordem e, na manual, a
 * lista dos grupos com marcar e desmarcar, subir e descer (também Alt+↑ e Alt+↓),
 * mostrar todos, esconder todos e adicionar um grupo vazio. Cada mudança é
 * aplicada na hora; a janela relê o estado depois de cada uma.
 */
export function askGroups(anchor: HTMLElement, columns: string[], state: () => GroupsState, change: (c: GroupsChange) => void, label: (key: string) => string): Promise<void> {
  return new Promise((resolve) => {
    const m = dropdown(anchor, resolve);
    const send = (c: GroupsChange) => {
      change(c);
      render();
    };
    const render = () => {
      m.contentEl.empty();
      const s = state();
      const section = m.contentEl.createDiv({ cls: "tabulae-menu-section" });
      section.createDiv({ cls: "tabulae-menu-section-header", text: t("groups.property") });
      const row = section.createDiv({ cls: "tabulae-groupby-row" });
      const property = row.createEl("select", { cls: "dropdown tabulae-groupby-property" });
      property.createEl("option", { value: "", text: t("groups.placeholder") }).disabled = true;
      for (const c of columns) property.createEl("option", { value: c, text: c });
      property.value = s.property ?? "";
      property.addEventListener("change", () => send({ kind: "property", property: property.value === "" ? null : property.value }));
      const direction = row.createEl("select", { cls: "dropdown tabulae-groupby-direction" });
      for (const mode of ["ASC", "DESC", "MANUAL"] as const) direction.createEl("option", { value: mode, text: t(`groups.${mode.toLowerCase()}`) });
      direction.value = s.mode;
      direction.disabled = s.property === null;
      direction.addEventListener("change", () => send({ kind: "mode", mode: direction.value as GroupsState["mode"] }));
      new ExtraButtonComponent(row).setIcon("trash-2").setTooltip(t("command.clear_group")).setDisabled(s.property === null).onClick(() => send({ kind: "property", property: null }));
      if (s.property === null || s.mode !== "MANUAL") return;
      // A ordem manual (o groupOrder do Bases): a caixa mostra ou esconde, arrastar ou Alt+↑/↓ move.
      const visible = () => s.groups.filter((g) => g.visible).map((g) => g.key);
      const list = m.contentEl.createDiv({ cls: "tabulae-menu-group tabulae-menu-scroll" });
      let dragged: string | null = null;
      const move = (key: string, target: string) => {
        const keys = visible();
        const at = keys.indexOf(key);
        const to = keys.indexOf(target);
        if (at < 0 || to < 0 || at === to) return;
        keys.splice(to, 0, keys.splice(at, 1)[0]!);
        send({ kind: "order", order: keys });
      };
      s.groups.forEach((g, i) => {
        const item = list.createDiv({ cls: "tabulae-menu-item", attr: { tabindex: "0", draggable: String(g.visible) } });
        item.toggleClass("mod-hidden", !g.visible);
        const box = item.createEl("input", { type: "checkbox" });
        box.checked = g.visible;
        box.addEventListener("change", () => send({ kind: "order", order: s.groups.filter((h, j) => (j === i ? box.checked : h.visible)).map((h) => h.key) }));
        setIcon(item.createSpan({ cls: "tabulae-menu-item-icon mod-grab" }), "grip-vertical");
        const info = item.createDiv({ cls: "tabulae-menu-item-info" });
        info.createSpan({ cls: "tabulae-menu-item-name", text: label(g.key) });
        item.createSpan({ cls: "tabulae-menu-item-count", text: String(g.size) });
        if (!g.visible) return;
        item.addEventListener("dragstart", (e) => {
          dragged = g.key;
          e.dataTransfer?.setData("text/plain", g.key);
        });
        item.addEventListener("dragover", (e) => {
          if (dragged !== null) e.preventDefault();
        });
        item.addEventListener("drop", (e) => {
          e.preventDefault();
          if (dragged !== null) move(dragged, g.key);
          dragged = null;
        });
        item.addEventListener("keydown", (e) => {
          if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
          e.preventDefault();
          const keys = visible();
          const target = keys[keys.indexOf(g.key) + (e.key === "ArrowUp" ? -1 : 1)];
          if (target !== undefined) move(g.key, target);
        });
      });
      const add = list.createDiv({ cls: "tabulae-menu-item" });
      setIcon(add.createSpan({ cls: "tabulae-menu-item-icon" }), "plus");
      const input = add.createEl("input", { type: "text", cls: "tabulae-menu-inline-input", attr: { placeholder: t("groups.add") } });
      input.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        const value = input.value.trim();
        if (value === "" || visible().includes(value)) return;
        send({ kind: "order", order: [...visible(), value] });
      });
      const actions = m.contentEl.createDiv({ cls: "tabulae-menu-group mod-actions" });
      const all = s.groups.some((g) => g.visible);
      menuAction(actions, all ? "eye-off" : "eye", all ? t("columns.hide_all") : t("columns.show_all"), () => send({ kind: "order", order: all ? [] : s.groups.map((g) => g.key) }));
    };
    render();
    m.open();
  });
}

/**
 * Uma lista com busca no topo e reordenável, a dos menus do Bases (D-067,
 * D-068): arrastar uma linha para outra, ou Alt+↑ e Alt+↓ na linha focada,
 * leva-a para o lugar da outra na lista inteira (a busca só esconde). paint
 * desenha o conteúdo de cada linha; render() relê items() e redesenha.
 */
function sortableList<T>(
  el: HTMLElement,
  placeholder: string,
  initialSearch: string,
  items: () => T[],
  key: (item: T) => string,
  text: (item: T) => string,
  paint: (row: HTMLElement, item: T) => void,
  move: (key: string, to: number) => void,
): { render: () => void; search: HTMLInputElement; list: HTMLElement } {
  const search = new SearchComponent(el.createDiv({ cls: "tabulae-menu-search" })).setPlaceholder(placeholder).setValue(initialSearch);
  const list = el.createDiv({ cls: "tabulae-menu-group tabulae-menu-scroll" });
  let dragged: string | null = null;
  const render = (focus?: string) => {
    list.empty();
    const all = items();
    const keys = all.map(key);
    const query = search.getValue().trim().toLowerCase();
    const shown = all.filter((item) => query === "" || text(item).toLowerCase().includes(query));
    const moveTo = (from: string, target: string) => {
      const to = keys.indexOf(target);
      if (from === target || to < 0) return;
      move(from, to);
      render(from);
    };
    shown.forEach((item, i) => {
      const k = key(item);
      const row = list.createDiv({ cls: "tabulae-menu-item", attr: { tabindex: "0", draggable: "true" } });
      paint(row, item);
      row.addEventListener("dragstart", (e) => {
        dragged = k;
        e.dataTransfer?.setData("text/plain", k);
        row.addClass("is-dragging");
      });
      row.addEventListener("dragend", () => {
        dragged = null;
        row.removeClass("is-dragging");
      });
      row.addEventListener("dragover", (e) => {
        if (dragged !== null) e.preventDefault();
      });
      row.addEventListener("drop", (e) => {
        e.preventDefault();
        if (dragged !== null) moveTo(dragged, k);
      });
      row.addEventListener("keydown", (e) => {
        if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
        e.preventDefault();
        const neighbour = shown[i + (e.key === "ArrowUp" ? -1 : 1)];
        if (neighbour) moveTo(k, key(neighbour));
      });
      if (k === focus) row.focus();
    });
  };
  search.onChange(() => render());
  return { render: () => render(), search: search.inputEl, list };
}

/** Um item de ação no fim de um menu (o grupo mod-actions do Bases): o ícone e o texto. */
function menuAction(parent: HTMLElement, icon: string, text: string, run: () => void): HTMLElement {
  const item = parent.createDiv({ cls: "tabulae-menu-item tabulae-menu-action", attr: { tabindex: "0" } });
  const info = item.createDiv({ cls: "tabulae-menu-item-info" });
  setIcon(info.createSpan({ cls: "tabulae-menu-item-icon" }), icon);
  info.createSpan({ cls: "tabulae-menu-item-name", text });
  item.addEventListener("click", run);
  item.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      run();
    }
  });
  return item;
}

/** O ícone de cada tipo de coluna no menu Propriedades, como o ícone do tipo da propriedade no Bases. */
const COLUMN_ICONS = { file: "text", intent: "circle-dashed", formula: "square-function" } as const;

export interface ColumnEntry {
  name: string;
  kind: "file" | "intent" | "formula";
  shown: boolean;
}

export type ColumnsChange = { kind: "shown"; name: string; on: boolean } | { kind: "order"; name: string; to: number } | { kind: "all"; on: boolean };

/**
 * As colunas da visualização (o menu Propriedades do Bases, D-067): a busca,
 * cada coluna com a caixa de mostrar, a ordem por arrastar ou Alt+↑/↓, e
 * "Ocultar tudo" ou "Mostrar tudo". Cada mudança é aplicada na hora.
 */
export function askColumns(anchor: HTMLElement, state: () => ColumnEntry[], change: (c: ColumnsChange) => void, addFormula: () => void): Promise<void> {
  return new Promise((resolve) => {
    const m = dropdown(anchor, resolve);
    m.el.addClass("mod-properties");
    const send = (c: ColumnsChange) => {
      change(c);
      list.render();
      paintActions();
    };
    const list = sortableList(m.contentEl, t("columns.search"), "", state, (c) => c.name, (c) => c.name, (row, c) => {
      row.toggleClass("mod-hidden", !c.shown);
      const box = row.createEl("input", { type: "checkbox" });
      box.checked = c.shown;
      box.addEventListener("change", () => send({ kind: "shown", name: c.name, on: box.checked }));
      const info = row.createDiv({ cls: "tabulae-menu-item-info" });
      setIcon(info.createSpan({ cls: "tabulae-menu-item-icon mod-grab", attr: { "aria-label": t(`columns.kind_${c.kind}`) } }), COLUMN_ICONS[c.kind]);
      info.createSpan({ cls: "tabulae-menu-item-name", text: c.name });
      info.addEventListener("click", () => send({ kind: "shown", name: c.name, on: !c.shown }));
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target === row) {
          e.preventDefault();
          send({ kind: "shown", name: c.name, on: !c.shown });
        }
      });
    }, (name, to) => change({ kind: "order", name, to }));
    const actions = m.contentEl.createDiv({ cls: "tabulae-menu-group mod-actions" });
    const paintActions = () => {
      actions.empty();
      menuAction(actions, "square-function", t("columns.add_formula"), () => {
        m.finish();
        addFormula();
      });
      const any = state().some((c) => c.shown);
      menuAction(actions, any ? "eye-off" : "eye", any ? t("columns.hide_all") : t("columns.show_all"), () => send({ kind: "all", on: !any }));
    };
    list.render();
    paintActions();
    m.open();
    list.search.focus();
  });
}

export interface ViewEntry {
  name: string;
  label: string;
  icon: string;
  active: boolean;
}

export interface ViewActions {
  open: (name: string) => void;
  move: (name: string, to: number) => void;
  /** Abre "Configurar visualização" da visualização. */
  configure: (name: string) => void;
  /** Cria a visualização nova; o nome sugerido é o texto da busca. */
  add: (suggested: string) => void;
}

/**
 * As visualizações do CSV (o menu das visualizações do Bases, D-068): a busca,
 * cada uma com o ícone do tipo e a aberta marcada; clicar ou Enter abre,
 * arrastar ou Alt+↑/↓ reordena, a seta (ou →) abre "Configurar visualização";
 * no fim, "Adicionar visualização".
 */
export function askViews(app: App, state: () => ViewEntry[], actions: ViewActions): Promise<void> {
  return new Promise((resolve) => {
    const m = new Base<void>(app, resolve, undefined);
    m.modalEl.addClass("tabulae-menu-modal");
    m.titleEl.setText(t("views.title"));
    const list = sortableList(m.contentEl, t("views.search"), "", state, (v) => v.name, (v) => v.label, (row, v) => {
      row.toggleClass("mod-active", v.active);
      const label = row.createDiv({ cls: "tabulae-menu-item-info" });
      setIcon(label.createSpan({ cls: "tabulae-menu-item-icon mod-grab" }), v.icon);
      label.createSpan({ cls: "tabulae-menu-item-name", text: v.label });
      label.addEventListener("click", () => {
        m.finish(undefined);
        actions.open(v.name);
      });
      const configure = () => {
        m.finish(undefined);
        actions.configure(v.name);
      };
      row.addEventListener("keydown", (e) => {
        if (e.target !== row || e.altKey) return;
        if (e.key === "Enter") {
          e.preventDefault();
          m.finish(undefined);
          actions.open(v.name);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          configure();
        }
      });
      new ExtraButtonComponent(row).setIcon("chevron-right").setTooltip(t("views.configure")).onClick(configure);
    }, (name, to) => actions.move(name, to));
    menuAction(m.contentEl.createDiv({ cls: "tabulae-menu-group mod-actions" }), "plus", t("views.add"), () => {
      const suggested = list.search.value.trim();
      m.finish(undefined);
      actions.add(suggested);
    });
    list.render();
    m.open();
    list.search.focus();
  });
}

export interface RowField {
  name: string;
  value: string;
  readOnly: boolean;
}

/** A janela da linha (DEC-53): todos os campos, editáveis; Ctrl+Enter grava. */
export function editRow(
  app: App,
  title: string,
  fields: RowField[],
  name: { label: string; value: string; editable: boolean } | null,
): Promise<{ name: string | null; values: Record<string, string> } | null> {
  return new Promise((resolve) => {
    const m = new Base<{ name: string | null; values: Record<string, string> } | null>(app, resolve, null);
    m.titleEl.setText(title);
    m.modalEl.addClass("tabulae-row-modal");
    const inputs = new Map<string, HTMLTextAreaElement>();
    let nameInput: HTMLInputElement | null = null;
    const save = () => {
      const values: Record<string, string> = {};
      for (const [k, input] of inputs) values[k] = input.value;
      const n = nameInput ? nameInput.value.trim() : null;
      m.finish({ name: n === "" ? null : n, values });
    };
    const grid = m.contentEl.createDiv({ cls: "tabulae-row-fields" });
    if (name) {
      grid.createEl("label", { text: name.label, cls: "tabulae-row-label" });
      nameInput = grid.createEl("input", { type: "text", cls: "tabulae-row-input" });
      nameInput.value = name.value;
      nameInput.disabled = !name.editable;
    }
    for (const f of fields) {
      const label = grid.createEl("label", { text: f.name, cls: "tabulae-row-label" });
      const input = grid.createEl("textarea", { cls: "tabulae-row-input", attr: { rows: "1" } });
      input.value = f.value;
      input.readOnly = f.readOnly;
      label.htmlFor = input.id = `tabulae-row-${inputs.size + (f.readOnly ? 10000 : 0)}-${Math.random().toString(36).slice(2, 8)}`;
      const fit = () => {
        input.style.height = "auto";
        input.style.height = `${input.scrollHeight}px`;
      };
      input.addEventListener("input", fit);
      window.setTimeout(fit, 0);
      if (!f.readOnly) inputs.set(f.name, input);
    }
    m.contentEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        save();
      }
    });
    new Setting(m.contentEl)
      .addButton((b) => b.setButtonText(t("modal.cancel")).onClick(() => m.finish(null)))
      .addButton((b) => b.setButtonText(t("row.edit_save")).setCta().onClick(save));
    m.open();
    (nameInput && !nameInput.disabled ? nameInput : [...inputs.values()][0])?.focus();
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
    const list = m.contentEl.createDiv({ cls: "tabulae-choice", attr: { role: "radiogroup" } });
    let current = 0;
    const items = options.map((o, i) => {
      const item = list.createDiv({ cls: "tabulae-choice-item", attr: { role: "radio", tabindex: "-1" } });
      item.createDiv({ cls: "tabulae-choice-label", text: o.label });
      item.createDiv({ cls: "tabulae-choice-value", text: o.value });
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
    m.contentEl.createEl("p", { cls: "tabulae-hint", text: t("modal.choice_hint") });
    m.open();
    select(0);
  });
}

class Picker<T> extends FuzzySuggestModal<T> {
  private chosen = false;
  constructor(app: App, private readonly items: T[], private readonly text: (item: T) => string, private readonly resolve: (item: T | null) => void) {
    super(app);
  }
  getItems(): T[] {
    return this.items;
  }
  getItemText(item: T): string {
    return this.text(item);
  }
  onChooseItem(item: T): void {
    this.chosen = true;
    this.resolve(item);
  }
  onClose(): void {
    super.onClose();
    // O onChooseItem chega depois do onClose; espera um quadro antes de dar Esc.
    window.setTimeout(() => {
      if (!this.chosen) this.resolve(null);
    }, 0);
  }
}

export function pick<T>(app: App, placeholder: string, items: T[], text: (item: T) => string): Promise<T | null> {
  return new Promise((resolve) => {
    let done = false;
    const once = (v: T | null) => {
      if (done) return;
      done = true;
      resolve(v);
    };
    const m = new Picker(app, items, text, once);
    m.setPlaceholder(placeholder);
    m.open();
  });
}

export function askLines(app: App, title: string, initial: string, validate: (text: string) => string | null): Promise<string | null> {
  return new Promise((resolve) => {
    const m = new Base<string | null>(app, resolve, null);
    m.titleEl.setText(title);
    const area = m.contentEl.createEl("textarea", { cls: "tabulae-modal-area" });
    area.value = initial;
    const error = m.contentEl.createEl("p", { cls: "tabulae-hint mod-warning" });
    const submit = () => {
      const problem = validate(area.value);
      if (problem === null) m.finish(area.value);
      else error.setText(problem);
    };
    area.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        submit();
      }
    });
    m.contentEl.createEl("p", { cls: "tabulae-hint", text: t("modal.lines_hint") });
    new Setting(m.contentEl)
      .addButton((b) => b.setButtonText(t("modal.cancel")).onClick(() => m.finish(null)))
      .addButton((b) => b.setButtonText(t("modal.apply")).setCta().onClick(submit));
    m.open();
    area.focus();
  });
}

export interface ComparisonInput {
  op: string;
  value: string | boolean;
  not: boolean;
}

export function askComparison(app: App, column: string, ops: readonly string[], initial: string, validate: (c: ComparisonInput) => boolean): Promise<ComparisonInput | null> {
  return new Promise((resolve) => {
    const m = new Base<ComparisonInput | null>(app, resolve, null);
    m.titleEl.setText(t("filter.title", { column }));
    const state: ComparisonInput = { op: "eq", value: initial, not: false };
    let input: HTMLInputElement | null = null;
    const error = m.contentEl.createEl("p", { cls: "tabulae-hint mod-warning" });
    const current = (): ComparisonInput => (state.op === "exists" ? { ...state, value: true } : { ...state, value: input?.value ?? "" });
    const submit = () => {
      const c = current();
      if (validate(c)) m.finish(c);
      else error.setText(t("filter.invalid"));
    };
    new Setting(m.contentEl).setName(t("filter.op")).addDropdown((d) => {
      for (const op of ops) d.addOption(op, t(`filter.op.${op}`));
      d.setValue(state.op).onChange((v) => {
        state.op = v;
        input?.toggleAttribute("disabled", v === "exists");
      });
    });
    new Setting(m.contentEl).setName(t("filter.value")).setDesc(t("filter.value_hint")).addText((x) => {
      input = x.inputEl;
      x.setValue(initial);
      x.inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          submit();
        }
      });
    });
    new Setting(m.contentEl).setName(t("filter.not")).addToggle((x) => x.onChange((v) => (state.not = v)));
    new Setting(m.contentEl)
      .addButton((b) => b.setButtonText(t("modal.cancel")).onClick(() => m.finish(null)))
      .addButton((b) => b.setButtonText(t("modal.apply")).setCta().onClick(submit));
    m.open();
    window.setTimeout(() => input?.focus(), 0);
  });
}

/** A tela de novo CSV (GRD-03): o nome e "as linhas têm nome", marcado (DEC-40). */
export type ConvertPreview = { kind: "ok"; text: string; records: number } | { kind: "failed"; reason: string };

export function askConvert(
  app: App,
  name: string,
  encodings: readonly string[],
  preview: (encoding: string, name: string) => Promise<ConvertPreview>,
): Promise<{ encoding: string; name: string } | null> {
  return new Promise((resolve) => {
    const m = new Base<{ encoding: string; name: string } | null>(app, resolve, null);
    m.titleEl.setText(t("convert.title"));
    m.contentEl.createEl("p", { cls: "tabulae-hint", text: t("convert.hint") });
    let encoding = encodings[0]!;
    let target = t("convert.default_name", { name });
    let asked = 0;
    const status = m.contentEl.createDiv({ cls: "tabulae-hint" });
    const sample = m.contentEl.createEl("pre", { cls: "tabulae-convert-preview" });
    const refresh = async () => {
      const mine = ++asked;
      const p = await preview(encoding, target);
      if (mine !== asked) return;
      status.setText(p.kind === "ok" ? t("convert.preview_count", { count: p.records }) : t("convert.preview_failed", { reason: p.reason }));
      sample.setText(p.kind === "ok" ? p.text.split("\n").slice(0, 12).join("\n") : "");
    };
    new Setting(m.contentEl).setName(t("convert.encoding")).addDropdown((d) => {
      for (const e of encodings) d.addOption(e, e);
      d.setValue(encoding).onChange((v) => {
        encoding = v;
        void refresh();
      });
    });
    new Setting(m.contentEl).setName(t("convert.name")).addText((text) => {
      text.setValue(target).onChange((v) => (target = v.trim()));
    });
    m.contentEl.appendChild(status);
    m.contentEl.appendChild(sample);
    new Setting(m.contentEl)
      .addButton((b) => b.setButtonText(t("modal.cancel")).onClick(() => m.finish(null)))
      .addButton((b) =>
        b
          .setButtonText(t("convert.run"))
          .setCta()
          .onClick(() => {
            if (target !== "") m.finish({ encoding, name: target });
          }),
      );
    m.open();
    void refresh();
  });
}

export function askNewCsv(app: App, folder: string): Promise<{ name: string; named: boolean } | null> {
  return new Promise((resolve) => {
    const m = new Base<{ name: string; named: boolean } | null>(app, resolve, null);
    m.titleEl.setText(t("csv.new_title"));
    m.contentEl.createEl("p", { cls: "tabulae-hint", text: t("csv.new_folder", { folder: folder === "" ? "/" : folder }) });
    let name = "";
    let named = true;
    const submit = () => {
      if (name.trim() !== "") m.finish({ name: name.trim(), named });
    };
    new Setting(m.contentEl).setName(t("csv.new_name")).addText((text) => {
      text.onChange((v) => (name = v));
      text.inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          submit();
        }
      });
      window.setTimeout(() => text.inputEl.focus(), 0);
    });
    new Setting(m.contentEl).setName(t("csv.named")).setDesc(t("csv.named_desc")).addToggle((toggle) => toggle.setValue(true).onChange((v) => (named = v)));
    new Setting(m.contentEl)
      .addButton((b) => b.setButtonText(t("modal.cancel")).onClick(() => m.finish(null)))
      .addButton((b) => b.setButtonText(t("csv.create")).setCta().onClick(submit));
    m.open();
  });
}

/** Uma tabela só para ler, num modal (o histórico, GRA-01). */
export interface HistoryRow {
  cells: string[];
  detail: string;
  action: string | null;
}

export function historyTable(app: App, title: string, header: string[], rows: HistoryRow[], empty: string): Promise<number | null> {
  return new Promise((resolve) => {
    const m = new Base<number | null>(app, resolve, null);
    m.titleEl.setText(title);
    if (rows.length === 0) m.contentEl.createEl("p", { text: empty });
    else {
      const table = m.contentEl.createEl("table", { cls: "tabulae-modal-table" });
      const head = table.createEl("thead").createEl("tr");
      for (const h of [...header, ""]) head.createEl("th", { text: h });
      const body = table.createEl("tbody");
      rows.forEach((row, i) => {
        const tr = body.createEl("tr");
        for (const cell of row.cells) tr.createEl("td", { text: cell });
        tr.createEl("td", { cls: "tabulae-history-detail", text: row.detail });
        const cell = tr.createEl("td");
        if (row.action) cell.createEl("button", { text: row.action }).addEventListener("click", () => m.finish(i));
      });
    }
    m.open();
  });
}

