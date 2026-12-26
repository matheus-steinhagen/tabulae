/**
 * src/ui/gridView.ts
 *
 * O QUE É
 * O painel do Obsidian (EditableFileView) que abre um .csv: monta nele a grade
 * (ui/grid) e lhe passa o arquivo, a visualização pedida e o subcaminho do
 * link.
 *
 * POR QUE EXISTE
 * O painel é o que o Obsidian conhece (o tipo registrado para a extensão
 * csv, o estado da folha, o título da aba); a grade é a mesma do bloco da
 * nota, e por isso mora à parte (DEC-87, D-088).
 *
 * CONTRATO
 * - VIEW_TYPE é o tipo registrado para a extensão csv (ARQ-03).
 * - A visualização de cada painel fica no estado da folha (getState/setState, a
 *   chave "view"); o subpath "#Nome" de um link abre a visualização com esse nome
 *   (F-06). Precedência: o subpath, o estado da folha, a visualização padrão
 *   (a primeira da ordem, D-068).
 * - O título do painel é o nome do arquivo e se edita ali mesmo, como no
 *   Bases (EditableFileView): renomear pelo título renomeia o CSV. A
 *   visualização aberta fica na barra, fora do título (D-097).
 * - grid é a grade do painel: os comandos agem nela; a visualização padrão
 *   vem da configuração do CSV que ela lê (grid.csv()).
 *
 * DEPENDÊNCIAS
 * Pode importar: ui/grid, ui/locale, view/config
 * Não pode importar: data/csv, data/session, ui/main
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); aceite da seção 8.
 *
 * REFERÊNCIAS
 * DEC-87. Especificação, seções 2.4 e 4.2. D-068, D-088, D-097.
 *
 * NOTAS PARA IA
 * Nada de regra da grade aqui: o painel só a monta e repassa.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { EditableFileView, type TFile, type ViewStateResult, type WorkspaceLeaf } from "obsidian";
import { Grid, type GridHost } from "./grid.js";
import { defaultView } from "../view/config.js";
import { t } from "./locale.js";

export const VIEW_TYPE = "tabulae-grid";

export class GridView extends EditableFileView {
  readonly grid: Grid;

  constructor(leaf: WorkspaceLeaf, host: GridHost) {
    super(leaf);
    this.grid = this.addChild(
      new Grid(this.app, this.contentEl, host, { saveState: () => this.app.workspace.requestSaveLayout() }),
    );
  }

  getViewType(): string {
    return VIEW_TYPE;
  }

  getDisplayText(): string {
    return this.file?.basename ?? t("view.empty_title");
  }

  getIcon(): string {
    return "table";
  }

  getState(): Record<string, unknown> {
    return { ...super.getState(), view: this.grid.viewName };
  }

  async setState(state: unknown, result: ViewStateResult): Promise<void> {
    const wanted = typeof (state as { view?: unknown })?.view === "string" ? ((state as { view: string }).view) : null;
    await super.setState(state, result);
    // Sem visualização pedida (abrir o arquivo, link sem #), a padrão: a primeira da ordem (D-068).
    this.grid.openView(wanted ?? defaultView(this.grid.csv()), false);
  }

  setEphemeralState(state: unknown): void {
    super.setEphemeralState(state);
    const subpath = (state as { subpath?: unknown })?.subpath;
    if (typeof subpath === "string" && subpath.startsWith("#")) this.grid.openSubpath(subpath);
  }

  async onLoadFile(file: TFile): Promise<void> {
    await this.grid.open(file);
  }

  async onUnloadFile(_file: TFile): Promise<void> {
    this.grid.close();
  }
}
