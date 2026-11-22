/**
 * src/plugin/gridView.ts
 *
 * O QUE É
 * O painel do Obsidian (FileView) que abre um .csv numa grade: desenha só o que se vê,
 * navega pelo teclado, edita células e listas, acrescenta, apaga e renomeia
 * linhas, apaga colunas, desfaz e refaz, e se atualiza quando o arquivo muda.
 * Mostra o CSV pela visualização aberta: colunas em ordem, larguras, escondidas,
 * filtro, ordem das linhas, colunas de intenção, busca e "ir para".
 *
 * POR QUE EXISTE
 * É a apresentação (DEC-18): toda leitura e gravação vai à CsvSession, que
 * fala com o incisa; a projeção da visualização é de view/project, e a
 * configuração, do ConfigStore. Aqui ficam só o DOM, o teclado, os estados
 * da célula, as janelas e os avisos (especificação 2.5 a 2.7, 3 e 4).
 *
 * CONTRATO
 * - VIEW_TYPE é o tipo registrado para a extensão csv (ARQ-03).
 * - A grade é role="grid"; a célula ativa é anunciada por
 *   aria-activedescendant; aria-rowcount e aria-colcount são os mostrados.
 * - A célula ativa é uma posição da tela (linha e coluna da projeção); as
 *   ações traduzem para a linha e a coluna do arquivo.
 * - Tab e Shift+Tab andam entre as células, como no LibreOffice (GRD-01);
 *   sai-se da grade com Ctrl+Tab (trocar de aba) ou pelo mouse. Duplo
 *   clique, Enter e F2 editam.
 * - Uma gravação mostra a célula "em confirmação" até a resposta; uma
 *   recusa mostra a faixa com o motivo e o que foi digitado; um resultado
 *   desconhecido fica "em confirmação" (ARQ-11); a divergence na mesma
 *   coluna abre a escolha (SIN-02).
 * - As ações públicas são as dos comandos; as teclas da grade e os menus
 *   (da célula e do cabeçalho; botão direito, tecla de menu ou Shift+F10)
 *   chamam as mesmas (GRD-01). Ctrl++ insere e Ctrl+- apaga a linha, como
 *   no LibreOffice; Ctrl+G vai para a linha; Ctrl+F busca, F3 e Shift+F3
 *   repetem.
 * - A visualização de cada painel fica no estado da folha (getState/setState, a
 *   chave "view"); o subpath "#Nome" de um link abre a visualização com esse nome
 *   (F-06). Precedência: o subpath, o estado da folha, a visualização padrão.
 * - Toda mudança da visualização vale na hora e é guardada na visualização aberta (D-022).
 * - Uma coluna de intenção (DEC-19) é mostrada vazia; o primeiro valor a
 *   cria no arquivo; a coluna de mesmo nome que aparece no arquivo é
 *   adotada, com aviso (DEC-41). Apagar uma coluna de intenção só a tira da
 *   configuração.
 * - Uma releitura que traz coluna nova ou tira coluna avisa (GRD-11): quantas
 *   linhas têm valor na nova; se a visualização citava a sumida. A sumida
 *   que a configuração cita (a visualização, as fórmulas, o rodapé) abre a
 *   escolha "apontar para outra coluna": trocada em toda a configuração do
 *   CSV, a renomeada primeiro (D-040). A coluna nova fica
 *   destacada no cabeçalho até a próxima releitura.
 * - Com o .~lock do LibreOffice ao lado, a grade fica só para leitura
 *   (GRD-09, D-019).
 * - O evento modify do próprio arquivo agenda uma releitura (300 ms, dobrando
 *   até 2 s, ARQ-04); as linhas mudadas por fora ficam destacadas, e o
 *   plugin mostra o contador na barra de status (DEC-44).
 * - reload(), editCell() e firstPaint() servem também à medição (2.9);
 *   suspendAutoReload desliga a releitura automática.
 * - As colunas de fórmula (D-030) são calculadas uma vez por leitura e por
 *   mudança da configuração (sheetFor); Enter numa delas edita a fórmula,
 *   na forma do locale (D-028); o rodapé da visualização fica preso no pé
 *   da grade: SOMA sobre todas as linhas, SUBTOTAL sobre as mostradas
 *   (D-045).
 * - O CSV vazio (sem colunas nem linhas) mostra o que fazer: Ctrl+= pede o
 *   nome da primeira linha; Tab cria uma coluna de intenção (GRD-03, D-025).
 * - Uma ação cuja capacidade o incisa não anuncia (P-16) avisa e não faz.
 * - paste() (Ctrl+V) cola o texto com tabulações a partir da célula ativa,
 *   e fillSeries() preenche uma série até uma linha; os dois mostram a
 *   prévia de antes e depois e gravam um lote só, com um desfazer (D-044).
 *   A coluna de fórmula =IMAGEM(x) desenha a imagem na célula (D-051).
 *   Agrupar, filtrar pelo texto (a busca da barra) e o limite (D-052): as
 *   linhas da tela são as de proj.lines, com os cabeçalhos dos grupos; a
 *   posição de uma linha de dados vem de lineOfRow. A altura das linhas é a
 *   da visualização (o rowHeight do Bases, D-053).
 *   Com type "cards", a mesma rolagem desenha os cartões (paintCards, D-054):
 *   o clique abre a janela da linha, as setas andam pelos cartões. Com type
 *   "list", os itens da lista (paintList, D-055), pelo mesmo teclado. Com
 *   type "kanban", as colunas por grupo; arrastar um cartão (ou "Mover para a
 *   coluna…") grava o valor do grupo (paintKanban, D-056).
 * - Uma célula de lista, em todo tipo, se desenha como no Bases: cada item
 *   separado, o [[link]] clicável e "—" na lista vazia (plugin/value, D-059).
 * - A fórmula que cita outro CSV (Compras[valor]) recebe a leitura dele pela
 *   leitura compartilhada, e recalcula quando ele muda (externals, D-066).
 * - "Exportar com as fórmulas (.fods)" e "(.xlsx)" gravam o derivado ao lado
 *   do CSV, com as fórmulas em A1 (formula/fods, D-065; formula/xlsx, que
 *   carrega a SheetJS só na hora, D-073).
 * - Seguir (view.follow): a visualização abre no fim e, no fim, acompanha as
 *   linhas novas; rolar para cima ou editar pausa (shouldFollow, D-061).
 * - Os grupos recolhidos ficam no armazenamento local do Obsidian, por CSV e
 *   por visualização, como no Bases; "Recolher ou abrir o grupo" e "Recolher
 *   ou abrir grupos…" fazem pelo teclado o que o clique faz (view/folds, D-060).
 *   "Editar esta linha" abre a janela com todos os campos da linha; grava
 *   as células num lote e o nome pelo record.rename (DEC-53, D-050).
 *   O bloco colado que passa da última linha cria as linhas novas, sem nome
 *   também num CSV com nomes (um lote do record.add, D-049, DEC-56).
 * - showFullValue() mostra o valor calculado completo da célula de fórmula,
 *   sem o arredondamento da tela (VAL-06, D-043).
 * - renameColumn() renomeia a coluna ativa: a do arquivo pelo incisa, as de
 *   fórmula e de intenção só na configuração; a configuração segue o nome
 *   novo antes da releitura, também no desfazer e no refazer (D-041).
 * - Os painéis do mesmo CSV dividem a sessão (host.acquireSession): uma
 *   leitura pedida por um redesenha todos, com as linhas mudadas por fora
 *   em cada um (D-037).
 * - copyMarkdown() copia a visualização como tabela Markdown (D-027);
 *   showHistory() mostra o op.history do arquivo (D-025): nas operações do
 *   tabulae, os campos que mudaram (antes e depois) e "desfazer"; recusado
 *   o desfazer, oferece reverter as células, uma edição comum (D-042).
 * - checkConflicts() pergunta ao incisa pelas cópias de conflito do
 *   Syncthing do CSV (ao abrir e quando um CSV da pasta aparece ou some);
 *   havendo, a barra mostra quantas, e o clique ou resolveConflicts() abre a
 *   escolha: ficar com este arquivo ou com uma cópia, vendo o que ela muda
 *   (D-036).
 * - A leitura recusada com unsupported_document aponta, na faixa, o comando
 *   de conversão para UTF-8 (D-035).
 * - O cabeçalho trocado por fora (fields_changed) relê a tabela; na edição
 *   de uma célula, abre a escolha (D-038): gravar o valor numa coluna de
 *   agora (a renomeada primeiro), numa coluna nova com o nome antigo, ou
 *   deixá-lo na faixa (Esc). Nos outros casos, mostra a faixa (D-034).
 * - O botão Propriedades da barra (columnsMenu) mostra, esconde e reordena
 *   as colunas da visualização, como o do Bases (D-067).
 * - O botão da visualização (viewsMenu) abre o menu das visualizações, como
 *   o do Bases: abrir, reordenar, configurar e adicionar (addView: uma tabela
 *   vazia, aberta já na configuração). Sem visualização pedida, abre a
 *   padrão, a primeira da ordem (D-068).
 * - configureView(nome) é "Configurar visualização": o nome, o leiaute e as
 *   opções do leiaute (layoutOptions) numa janela, e o ⋮ com tornar padrão,
 *   duplicar e apagar. A barra é a do Bases: a visualização e a contagem à
 *   esquerda; Grupos, Propriedades e a busca à direita (D-069). Grupos e
 *   Propriedades abrem menus suspensos presos ao botão; o segundo clique, um
 *   clique fora ou Esc fecham (D-070).
 * - A contagem da barra só informa; o limite de linhas está em "Configurar
 *   visualização"; as colunas escondidas não aparecem na barra (D-072).
 * - Uma ordem tem uma regra só (D-077): toda coluna apagada pede
 *   confirmação; um nome de coluna é um só no CSV (nameTaken); esconder
 *   esconde também a última; Ctrl+F vê o texto da busca da barra; as teclas
 *   comuns (commonKey) valem em todo tipo; nos cartões, na lista e no kanban
 *   de um CSV sem nome, a linha nova é a janela da linha (addRowByWindow).
 * - O texto digitado vira valor pela regra única (typedValue), na célula, na
 *   janela da linha, no colar, no preencher, no reverter e no kanban; o
 *   reverter do histórico é um lote só (D-076).
 * - O desenho só lê o que já está calculado (D-075): o rodapé e os resumos
 *   dos grupos ficam guardados pela planilha; as faixas dos cartões e da
 *   lista, pela projeção; a busca da barra é sempre o mesmo elemento.
 *
 * DEPENDÊNCIAS
 * Pode importar: core/csvSession, view/embed, core/changes, core/collection, core/merge, incisa/envelope, grid/table, grid/fill, grid/viewport, grid/navigation, plugin/locale, plugin/modals, plugin/configStore, plugin/image, plugin/value, plugin/external, core/readCache, view/config, view/folds, view/image, view/cards, view/project, view/match, view/sort, view/markdown, formula/engine, formula/fods, formula/functions, formula/load, formula/syntax, formula/xlsx
 * Não pode importar: incisa/transport
 *
 * TESTES
 * Sem teste automático (DOM do Obsidian); as regras estão nos módulos puros
 * testados (viewport, navigation, changes, merge, csvSession, match, sort,
 * config, project). Aceite das fases 2, 3 e 4.
 *
 * REFERÊNCIAS
 * Especificação, seções 2.4 a 2.7, 3.2 a 3.5, 4.2, 5.2 e 6.2. D-009, D-011,
 * D-017, D-019, D-022, D-023, D-024, D-025, D-027, D-028, D-030, D-032,
 * D-034, D-035, D-036, D-037, D-038, D-040, D-041, D-042, D-043, D-044,
 * D-045, D-047, D-049, D-050, D-051, D-052, D-053, D-054, D-055, D-056, D-057, D-059, D-060, D-061, D-063, D-065, D-066, D-067, D-068, D-069, D-070, D-071, D-072, D-073, D-075, D-076, D-077.
 *
 * NOTAS PARA IA
 * O desenho é refeito inteiro a cada quadro de rolagem (só as células
 * visíveis, umas centenas); não guarde referência a um elemento de célula,
 * guarde a linha e a coluna lógicas.
 * A coluna da chave (nome ou número da linha) é cabeçalho de linha, não
 * navegável; o nome muda pelo comando "renomear a linha".
 * A linha de rascunho (D-017) é a última linha da tela, depois das da
 * projeção; uma linha nova que não passa no filtro some da tela, com aviso.
 * Desfazer o primeiro valor de uma coluna de intenção tira a coluna do
 * arquivo; a intenção já foi adotada e não volta (fica registrado).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): altura de linha 28 px, chave 180 px; a largura das
 *   colunas vem da visualização (padrão 160 px). Por quê: D-009, D-024. Status:
 *   ativa.
 * L-02 (2026-11-11): o valor digitado aparece na célula enquanto a gravação
 *   está em confirmação. Por quê: a pessoa vê o que digitou; o estado diz
 *   que ainda não está no arquivo (ARQ-11). Status: ativa.
 * L-03 (2026-11-11): a célula de lista se edita como o JSON do arquivo; o
 *   texto que não é lista de textos é recusado na faixa, sem gravar. Por
 *   quê: VAL-04 e R-04 (nunca adivinhar). Status: ativa.
 * L-04 (2026-11-11): menu na grade e Ctrl++/Ctrl+-. Por quê: o Stein
 *   procurou a linha nova no Tab e no botão direito; só a paleta não basta.
 *   O menu também abre pelo teclado (nada só no mouse, GRD-01). Grupos:
 *   linha, célula, apagar (linha e coluna juntas, mesmo ícone, pedido do
 *   Stein), desfazer. Status: ativa.
 * L-05 (2026-11-11): o redesenho nunca tira o editor do DOM. Por quê: no
 *   teste do Stein, a rolagem até a linha nova (Gastos-5000) redesenhava,
 *   o blur fechava o editor e gravava uma letra por vez. Status: ativa.
 * L-06 (2026-11-11): duplo clique pela posição lógica, no mousedown. Por
 *   quê: o dblclick do navegador falhava porque o primeiro clique troca os
 *   elementos. Status: ativa.
 * L-07 (2026-11-11): Tab anda entre as células. Por quê: GRD-01 ("Tab e
 *   Enter como lá"); o Stein esperava isso, e o Tab saía para os botões do
 *   Obsidian. Status: ativa.
 * L-08 (2026-11-11): o filtro se monta por coluna (uma comparação, com
 *   "não", somada ao E da visualização) e se edita inteiro em JSON (E, OU, NÃO).
 *   Por quê: o caso comum é uma comparação por vez; a árvore inteira, rara,
 *   tem a forma da configuração (4.4), como a lista se edita em JSON (L-03).
 *   Status: ativa.
 * L-09 (2026-11-11): o menu da célula tem o item "menu da coluna", que abre
 *   o do cabeçalho. Por quê: o caminho de teclado para as ações de coluna
 *   (Shift+F10, depois o item), sem tecla nova nem modo escondido. Status:
 *   ativa.
 */

import { FileSystemAdapter, FileView, Menu, Notice, setIcon, type TFile, type ViewStateResult, type WorkspaceLeaf } from "obsidian";
import { basename, dirname, join } from "node:path";
import { CsvSession, valueText, type CallBase, type CellValue, type LoadResult, type OwnOperation, type WriteResult } from "../core/csvSession.js";
import { nextDelay } from "../core/changes.js";
import { columnChoices } from "../core/merge.js";
import { parseTsv, series } from "../grid/fill.js";
import { cellSource, isList, listOf, parseListText, rowCount, rowKey, typedValue, type Table } from "../grid/table.js";
import { scrollToShow, scrollToShowBy, visibleRange, visibleRangeBy } from "../grid/viewport.js";
import { move, type Cell, type NavKey } from "../grid/navigation.js";
import { errorText, FUNCTIONS, t, tn } from "./locale.js";
import { askColumns, askComparison, askGroups, closeDropdown, openDropdownKey, askViewConfig, askViews, cardSettings, listSettings, tableSettings, type ColumnsChange, type FollowOption, askLines, askText, chooseSide, confirm, editRow, historyTable, pick } from "./modals.js";
import type { FormulaSheet } from "../formula/engine.js";
import { unsupported } from "../formula/functions.js";
import { loadedEngine, loadEngine } from "../formula/load.js";
import { references, toCanonical, toLocalized } from "../formula/syntax.js";
import { markdownTable } from "../view/markdown.js";
import { coverImage, formulaImage, type ImageSource } from "../view/image.js";
import {
  cardBands, cardMetrics, kanbanLayout, listBands, visibleBands, CARD_CSS, CARD_DEFAULTS, CARD_LIMITS, KANBAN_CSS, KANBAN_DEFAULTS, KANBAN_LIMITS, LIST_CSS, LIST_DEFAULTS,
  type Band, type CardMetrics, type KanbanColumn,
} from "../view/cards.js";
import { paintCover, renderImage } from "./image.js";
import { renderList } from "./value.js";
import { readFolds, writeFolds, FOLDS_PREFIX } from "../view/folds.js";
import { viewOfSubpath } from "../view/embed.js";
import { exportFods, type FodsExport } from "../formula/fods.js";
import { citedTables, resolveCsv } from "./external.js";
import type { ReadCache } from "../core/readCache.js";
import { CALLER_ID } from "../incisa/envelope.js";
import { itemChanges, listConflicts, readHistory, resolveConflict, type Conflict, type HistoryEntry } from "../core/collection.js";
import type { ConfigStore } from "./configStore.js";
import {
  addIntent, adoptIntents, csvConfig, deleteView, emptyView, hideColumn, moveColumn, removeFormula, removeIntent, renameColumnInCsv, renameView,
  rowHeightFactor, saveViewAs, addView, columnOrder, defaultView, freeViewName, hideAll, moveView, setColumnOrder, setShown, viewOrder, setCardOptions, setFilter, setFollow, setKanbanOptions, setListOptions, setFooter, setFormula, setGroupBy, setGroupOrder, setRowHeight, setViewType, setLimit as setViewLimit, setSort, setWidth, showAll, viewConfig, viewNames, DEFAULT_WIDTH,
  ROW_HEIGHTS, VIEW_TYPES, type FormulaColumn, type ViewConfig,
} from "../view/config.js";
import { citedColumns, columnChanges, findNext, project, type DisplayColumn, type Projection } from "../view/project.js";
import { filterFields, isComparison, isValidComparison, isValidFilter, OPS, type Comparison, type Filter, type Op } from "../view/match.js";
import type { SortKey } from "../view/sort.js";

export const VIEW_TYPE = "tabulae-grid";

const ROW_H = 28;
/** As listas do locale para a série por extenso (GRD-05, D-063). */
const SERIES_KEYS = ["series.months", "series.months_short", "series.days", "series.days_short"] as const;
/** Quantos pixels do fim ainda contam como "no fim", para o seguir (D-061). */
const FOLLOW_SLACK = 8;
/** O ícone de cada tipo de visualização na barra e no menu (D-068). */
const TYPE_ICONS = { table: "table", cards: "layout-grid", list: "list", kanban: "square-kanban" } as const;
/** O nome da visualização na tela: a sem nome é a "Visualização padrão", como no Bases. */
const viewLabel = (name: string): string => (name === "" ? t("view.unnamed") : name);
/** A espera depois da última tecla da busca, antes de refazer a projeção (D-052). */
const SEARCH_DELAY = 150;
const KEY_W = 180;
const HEADER_H = 30;
const OVERSCAN = 4;
const LOCK_CHECK_MS = 5000;
const DOUBLE_CLICK_MS = 450;
const WIDTH_STEP = 40;
const RESIZE_HANDLE = 6;
const HISTORY_LIMIT = 50;
/** Quantos campos mudados cada linha do histórico mostra antes do "e mais N". */
const HISTORY_DETAIL = 6;
/** Quantas células a prévia do colar e do preencher lista antes do "e mais N" (GRD-04). */
const BATCH_PREVIEW = 40;

interface Change {
  row: number;
  column: string;
  before: string;
  after: string;
}
const LIST_PREVIEW = 3;

export interface GridHost {
  callBase(): CallBase;
  ensureIncisa(): Promise<boolean>;
  changedCountUpdated(view: GridView): void;
  configStore(): ConfigStore;
  viewConfigChanged(source: GridView): void;
  featureAvailable(feature: string): boolean;
  /** A sessão do CSV, dividida entre os painéis que o mostram (D-037); release a devolve. */
  acquireSession(csvPath: string): CsvSession;
  /** A leitura compartilhada dos CSVs que as fórmulas citam (D-066). */
  readCache(): ReadCache;
  absolutePath(file: TFile): string | null;
  columnRenamed(csvPath: string, from: string, to: string): void;
  releaseSession(session: CsvSession): void;
}

interface ExternalEntry {
  path: string | null;
  table: Table | null;
  unsubscribe: () => void;
}

interface Resize {
  column: string;
  startX: number;
  startWidth: number;
}

let viewCounter = 0;

export class GridView extends FileView {
  session: CsvSession | null = null;
  changed = new Set<string>();
  /** Os grupos recolhidos e a busca da barra: valem só nesta tela, como no Bases (D-052). */
  /** Os grupos recolhidos deste CSV, por visualização, guardados como no Bases (D-060). */
  private foldStore: { path: string; byView: Record<string, Set<string>> } | null = null;
  private rowSearch = "";
  /** A altura das linhas da visualização aberta (o rowHeight do Bases, D-053). */
  private rowH = ROW_H;
  /** A ordem manual tirada ao voltar para a automática, para voltar a ela nesta sessão (como o Bases). */
  private removedGroupOrder: (string | null)[] | null = null;
  private readonly groupFooterCache = new Map<number, Map<string, string>>();
  /** A geometria dos cartões desenhados por último, para o teclado e a rolagem (D-054). */
  private cards: { bands: Band[]; bandOfRow: number[]; metrics: CardMetrics } | null = null;
  private dragging: { key: string; from: number } | null = null;
  private bandCache: { proj: Projection; shape: string; layout: { bands: Band[]; height: number; bandOfRow: number[] } } | null = null;
  /** As colunas do kanban desenhadas por último (D-056). */
  private kanban: { columns: KanbanColumn[]; cardHeight: number } | null = null;
  private rowSearchTimer: number | null = null;
  private rowSearchEl!: HTMLInputElement;
  /** O que a barra redesenha, antes e depois da busca (D-069). */
  private barLead!: HTMLElement;
  private barTail!: HTMLElement;
  private conflicts: Conflict[] = [];
  private stopListening: (() => void) | null = null;
  suspendAutoReload = false;
  locked = false;
  viewName = "";
  private readonly uid = `tabulae-${++viewCounter}`;
  private active: Cell = { row: 0, col: 0 };
  private inflight = new Map<string, string>();
  private draft = false;
  private proj: Projection | null = null;
  private prevColumns: string[] | null = null;
  private newColumns = new Set<string>();
  private searchText = "";
  private resize: Resize | null = null;
  private barEl!: HTMLElement;
  private bannerEl!: HTMLElement;
  private searchEl!: HTMLElement;
  private searchInput!: HTMLInputElement;
  private gridEl!: HTMLElement;
  private spacerEl!: HTMLElement;
  private editorEl: HTMLInputElement | null = null;
  /** Os outros CSVs que as fórmulas citam, pelo nome escrito (D-066). */
  private readonly external = new Map<string, ExternalEntry>();
  /** Abrir uma visualização que segue leva ao fim no primeiro desenho com dados (D-061). */
  private followOnOpen = false;
  private frame = 0;
  private reloadTimer: number | null = null;
  private reloadDelay: number | null = null;
  private paintResolvers: (() => void)[] = [];
  private lastClick: (Cell & { at: number }) | null = null;

  constructor(leaf: WorkspaceLeaf, private readonly host: GridHost) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE;
  }

  getDisplayText(): string {
    const name = this.file?.basename ?? t("view.empty_title");
    return this.viewName ? `${name} · ${this.viewName}` : name;
  }

  getIcon(): string {
    return "table";
  }

  getState(): Record<string, unknown> {
    return { ...super.getState(), view: this.viewName };
  }

  async setState(state: unknown, result: ViewStateResult): Promise<void> {
    const wanted = typeof (state as { view?: unknown })?.view === "string" ? ((state as { view: string }).view) : null;
    await super.setState(state, result);
    // Sem visualização pedida (abrir o arquivo, link sem #), a padrão: a primeira da ordem (D-068).
    this.openView(wanted ?? defaultView(this.csv()), false);
  }

  setEphemeralState(state: unknown): void {
    super.setEphemeralState(state);
    const subpath = (state as { subpath?: unknown })?.subpath;
    if (typeof subpath === "string" && subpath.startsWith("#")) {
      const name = viewOfSubpath(subpath);
      if (viewNames(this.csv()).includes(name)) this.openView(name, true);
      else new Notice(t("view.not_found", { name }));
    }
  }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("tabulae-view");
    this.barEl = this.contentEl.createDiv({ cls: "tabulae-bar" });
    // A busca fica sempre no mesmo elemento: redesenhar a barra não lhe tira o foco nem o cursor.
    this.barLead = this.barEl.createDiv({ cls: "tabulae-bar-part" });
    this.rowSearchEl = this.barEl.createEl("input", { cls: "tabulae-bar-search", type: "search", attr: { placeholder: t("bar.row_search"), "aria-label": t("bar.row_search") } });
    this.barTail = this.barEl.createDiv({ cls: "tabulae-bar-part" });
    this.registerDomEvent(this.rowSearchEl, "input", () => {
      const value = this.rowSearchEl.value;
      if (this.rowSearchTimer !== null) window.clearTimeout(this.rowSearchTimer);
      this.rowSearchTimer = window.setTimeout(() => {
        this.rowSearchTimer = null;
        this.rowSearch = value;
        this.refresh();
      }, SEARCH_DELAY);
    });
    this.registerDomEvent(this.rowSearchEl, "keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.rowSearchEl.value = "";
        this.rowSearch = "";
        this.refresh();
        this.gridEl.focus();
      } else if (e.key === "Enter" || e.key === "ArrowDown") {
        e.preventDefault();
        this.gridEl.focus();
      }
    });
    this.searchEl = this.contentEl.createDiv({ cls: "tabulae-search" });
    this.searchInput = this.searchEl.createEl("input", { type: "search", attr: { "aria-label": t("search.label"), placeholder: t("search.placeholder") } });
    this.searchEl.hide();
    this.registerDomEvent(this.searchInput, "keydown", (e) => this.onSearchKey(e));
    this.bannerEl = this.contentEl.createDiv({ cls: "tabulae-banner" });
    this.bannerEl.hide();
    this.gridEl = this.contentEl.createDiv({ cls: "tabulae-grid", attr: { role: "grid", tabindex: "0" } });
    this.spacerEl = this.gridEl.createDiv({ cls: "tabulae-spacer" });
    this.registerDomEvent(this.gridEl, "scroll", () => this.schedulePaint());
    this.registerDomEvent(this.gridEl, "keydown", (e) => this.onKey(e));
    this.registerDomEvent(this.gridEl, "click", (e) => this.onClick(e));
    this.registerDomEvent(this.gridEl, "mousedown", (e) => this.onMouseDown(e));
    this.registerDomEvent(this.gridEl, "dragover", (e) => {
      if (!this.dragging || !(e.target as HTMLElement).closest("[data-drop], .tabulae-kanban-card")) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    });
    this.registerDomEvent(this.gridEl, "drop", (e) => {
      if (!this.dragging) return;
      e.preventDefault();
      const group = this.groupAtX(e.clientX);
      if (group !== null) void this.dropOnGroup(group);
    });
    this.registerDomEvent(this.gridEl, "contextmenu", (e) => {
      e.preventDefault();
      const header = headerAt(e);
      if (header !== null) {
        this.setActive({ row: this.active.row, col: header });
        this.openColumnMenu(e);
        return;
      }
      if (this.cards || this.kanban) {
        const card = (e.target as HTMLElement).closest("[data-card]");
        if (card instanceof HTMLElement) this.setActive({ row: Number(card.dataset.card), col: 0 });
        this.openCardMenu(e);
        return;
      }
      this.onClick(e);
      this.openMenu(e);
    });
    this.registerDomEvent(window, "mousemove", (e) => this.onResizeMove(e));
    this.registerDomEvent(window, "mouseup", () => this.onResizeEnd());
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file === this.file && !this.suspendAutoReload) this.scheduleReload();
      }),
    );
    this.registerInterval(window.setInterval(() => void this.checkLock(), LOCK_CHECK_MS));
    const resize = new ResizeObserver(() => this.schedulePaint());
    resize.observe(this.gridEl);
    this.register(() => resize.disconnect());
  }

  async onLoadFile(file: TFile): Promise<void> {
    this.dropSession();
    this.dropExternals();
    this.proj = null;
    this.prevColumns = null;
    this.newColumns.clear();
    this.changed.clear();
    this.inflight.clear();
    this.draft = false;
    this.locked = false;
    this.active = { row: 0, col: 0 };
    this.followOnOpen = true;
    this.hideBanner();
    if (!(await this.host.ensureIncisa())) {
      this.showBanner(t("banner.incisa_unavailable"));
      return;
    }
    const adapter = this.app.vault.adapter;
    if (!(adapter instanceof FileSystemAdapter)) {
      this.showBanner(t("banner.no_filesystem"));
      return;
    }
    const session = this.host.acquireSession(join(adapter.getBasePath(), file.path));
    this.session = session;
    this.stopListening = session.onLoad((r) => this.applyLoad(session, r));
    const summary = await this.session.resolvePendingWrites();
    if (summary.unknown > 0) this.showBanner(t("banner.still_unknown"));
    await this.reload();
    void this.checkConflicts();
  }

  /** As cópias de conflito do Syncthing deste CSV (conflict.list), mostradas na barra (D-036). */
  async checkConflicts(): Promise<void> {
    const session = this.session;
    if (!session || !this.host.featureAvailable("conflicts")) return;
    const r = await listConflicts(this.host.callBase(), session.csvPath);
    if (session !== this.session) return;
    this.conflicts = r.kind === "ok" ? r.conflicts : [];
    this.updateBar();
  }

  /** Ficar com este arquivo (apaga as cópias) ou com uma cópia, vendo o que cada uma muda (D-036). */
  async resolveConflicts(): Promise<void> {
    if (!this.available("conflicts") || !this.session) return;
    await this.checkConflicts();
    if (this.conflicts.length === 0) {
      new Notice(t("conflict.none"));
      return;
    }
    const session = this.session;
    const conflicts = this.conflicts;
    const choice = await chooseSide(this.app, tn("conflict.title", conflicts.length), [
      { label: tn("conflict.keep", conflicts.length), value: "" },
      ...conflicts.map((c) => ({ label: t("conflict.take", { copy: basename(c.copy) }), value: c.diff.split("\n").slice(2).join("\n") })),
    ]);
    if (choice === null || session !== this.session) return;
    const r = choice === 0 ? await resolveConflict(this.host.callBase(), session.csvPath, "keep") : await resolveConflict(this.host.callBase(), conflicts[choice - 1]!.copy, "take");
    if (r.kind !== "resolved") this.showBanner(t("banner.refused_plain", { reason: errorText(r.code, r.message) }));
    await this.reload();
    await this.checkConflicts();
  }

  async onUnloadFile(_file: TFile): Promise<void> {
    if (this.reloadTimer !== null) window.clearTimeout(this.reloadTimer);
    this.reloadTimer = null;
    this.dropSession();
    this.dropExternals();
    this.proj = null;
    this.changed.clear();
    this.host.changedCountUpdated(this);
  }

  async onClose(): Promise<void> {
    if (openDropdownKey() !== null && this.barEl.querySelector(".is-active[data-tabulae-dropdown]")) closeDropdown();
    if (this.reloadTimer !== null) window.clearTimeout(this.reloadTimer);
    this.dropSession();
    this.dropExternals();
    this.changed.clear();
    this.host.changedCountUpdated(this);
  }

  /** Devolve a sessão dividida e para de ouvir as leituras dela (D-037). */
  private dropSession(): void {
    this.stopListening?.();
    this.stopListening = null;
    if (this.session) this.host.releaseSession(this.session);
    this.session = null;
  }

  /** Lê de novo e redesenha; devolve o resultado da sessão (a medição usa os tempos). */
  async reload(): Promise<LoadResult | null> {
    return this.session ? this.session.load() : null;
  }

  /** Cada leitura da sessão, pedida por este painel ou por outro do mesmo CSV, chega aqui (D-037). */
  private async applyLoad(session: CsvSession, result: LoadResult): Promise<void> {
    if (session !== this.session) return;
    if (result.kind === "error") {
      // O CSV fora do UTF-8 é unsupported_document; a faixa aponta a conversão (D-035).
      const key = result.code === "unsupported_document" ? "banner.read_failed_encoding" : "banner.read_failed";
      this.showBanner(t(key, { reason: errorText(result.code, result.message) }));
      return;
    }
    for (const key of result.changed) this.changed.add(key);
    const table = result.table;
    for (const key of [...this.changed]) if (!table.keys.includes(key)) this.changed.delete(key);
    this.noticeColumns(table);
    this.refresh();
    await this.checkLock();
    this.host.changedCountUpdated(this);
  }

  /** Refaz a projeção pela visualização aberta e redesenha (depois de ler ou de mudar a visualização). */
  refresh(): void {
    const table = this.table();
    if (!viewOrder(this.csv()).includes(this.viewName)) this.viewName = defaultView(this.csv());
    const formulas = this.formulas();
    const engine = formulas.length > 0 ? loadedEngine() : null;
    if (formulas.length > 0 && !engine) void loadEngine().then(() => this.refresh());
    this.sheet = table && engine ? engine.sheetFor(table, formulas, this.externals(formulas.map((f) => f.formula))) : null;
    const view = this.readView();
    const follow = this.shouldFollow(view);
    this.proj = table
      ? project(table, view, this.intents(), formulas.map((f) => f.name), (row, k) => this.formulaText(row, k), { search: this.rowSearch, collapsed: view.type === "kanban" ? new Set() : this.folds() })
      : null;
    this.footerTexts = this.computeFooters(table, view, formulas);
    this.groupFooterCache.clear();
    this.clampActive();
    this.updateBar();
    this.paintNow();
    if (follow && this.proj) {
      this.gridEl.scrollTop = this.gridEl.scrollHeight;
      this.followOnOpen = false;
    }
  }

  /** Resolve depois do próximo desenho completo (medição, 2.9). */
  firstPaint(): Promise<void> {
    return new Promise((resolve) => {
      this.paintResolvers.push(resolve);
      this.schedulePaint();
    });
  }

  clearHighlights(): void {
    this.changed.clear();
    this.newColumns.clear();
    this.host.changedCountUpdated(this);
    this.schedulePaint();
  }

  /** Vai à próxima linha mudada por fora, depois da célula ativa (DEC-44). */
  gotoNextChanged(): void {
    const table = this.table();
    const proj = this.proj;
    if (!table || !proj || this.changed.size === 0) return;
    const rows = proj.rows.map((r, i) => (this.changed.has(table.keys[r]!) ? i : -1)).filter((i) => i >= 0);
    const next = rows.find((r) => r > this.active.row) ?? rows[0];
    if (next === undefined) {
      new Notice(t("view.changed_filtered"));
      return;
    }
    this.setActive({ row: next, col: this.active.col });
    this.gridEl.focus();
  }

  /**
   * Grava uma célula (texto, lista ou null para esvaziar). row é a linha da
   * tabela; -1 é a linha de rascunho, que vira record.add (D-017). Uma coluna
   * que o arquivo ainda não tem (de intenção) nasce com o valor (DEC-19).
   */
  async editCell(row: number, column: string, value: CellValue): Promise<WriteResult | null> {
    const session = this.session;
    const table = session?.table;
    if (!session || !table || !this.writable()) return null;
    const known = table.columns.includes(column);
    const readColumns = [...table.columns];
    if (row < 0) {
      if (value === null || valueText(value) === "") return null;
      const r = await session.addRow(null, { [column]: value });
      if (r.kind === "committed") this.draft = false;
      await this.afterWrite(r, valueText(value));
      this.warnIfFiltered(r);
      return r;
    }
    const key = table.keys[row];
    if (key === undefined) return null;
    if (!known && value === null) return null;
    const id = cellId(key, column);
    this.inflight.set(id, valueText(value));
    this.schedulePaint();
    const result = await session.edit(key, column, value);
    if (result.kind !== "unknown") this.inflight.delete(id);
    if (result.kind === "choose") await this.resolveChoice(result.choice.column, result.choice.theirs, result.choice.mine, () => session.writeChosen(result.choice));
    else if (result.kind === "refused" && result.code === "fields_changed") await this.pointToColumn(key, column, value, readColumns);
    else await this.afterWrite(result, valueText(value), !known);
    return result;
  }

  // ----- ações dos comandos (GRD-01) -----

  async addRow(): Promise<void> {
    if (!this.available("add-row")) return;
    const table = this.table();
    if (!this.session || !table || !this.writable()) return;
    if (!table.named && !this.isEmptyCsv(table) && (this.cards || this.kanban)) {
      // Nos cartões, na lista e no kanban não há linha de rascunho: a linha nova é a janela da linha, vazia (D-077).
      await this.addRowByWindow(table);
      return;
    }
    if (!table.named && !this.isEmptyCsv(table)) {
      this.draft = true;
      this.setActive({ row: this.shownRows(), col: 0 });
      this.showBanner(t("banner.draft_row"));
      return;
    }
    const name = await askText(this.app, t("row.add_title"), "");
    if (name === null) return;
    const r = await this.session.addRow(name, {});
    await this.afterWrite(r, name);
    if (r.kind === "committed") this.focusKey(name);
  }

  /** A linha nova de um CSV sem nome pela janela da linha: os valores preenchidos, num record.add (D-077). */
  private async addRowByWindow(table: Table): Promise<void> {
    if (!this.session) return;
    const fields = table.columns.map((name) => ({ name, value: "", readOnly: false }));
    const answer = await editRow(this.app, t("row.new_title"), fields, null);
    if (!answer) return;
    const values: Record<string, string | string[]> = {};
    for (const column of table.columns) {
      const value = typedValue(answer.values[column] ?? "", false);
      if (value !== null && value !== undefined) values[column] = value;
    }
    if (Object.keys(values).length === 0) {
      this.showBanner(t("row.new_empty"));
      return;
    }
    const r = await this.session.addRow(null, values);
    await this.afterWrite(r, Object.values(values).map(valueText).join("\t"));
    this.warnIfFiltered(r);
  }

  async deleteRow(): Promise<void> {
    if (!this.available("delete-row")) return;
    const table = this.table();
    if (!this.session || !table || !this.writable()) return;
    if (this.isDraftRow(this.active.row)) {
      this.draft = false;
      this.clampActive();
      this.hideBanner();
      this.paintNow();
      return;
    }
    const row = this.tableRow(this.active.row);
    const key = row === undefined ? undefined : table.keys[row];
    if (row === undefined || key === undefined) return;
    const values = table.columns.map((c, i) => `${c}: ${cellSource(table, row, i)}`).filter((l) => !l.endsWith(": "));
    if (!(await confirm(this.app, t("row.delete_title", { key }), values, t("row.delete_action")))) return;
    await this.afterWrite(await this.session.deleteRow(key), key);
  }

  async renameRow(): Promise<void> {
    if (!this.available("rename-row")) return;
    const table = this.table();
    if (!this.session || !table || !this.writable()) return;
    if (!table.named) {
      this.showBanner(t("banner.rename_needs_name"));
      return;
    }
    const row = this.tableRow(this.active.row);
    const key = row === undefined ? undefined : table.keys[row];
    if (key === undefined) return;
    const label = table.titles[row!]!;
    const name = await askText(this.app, t("row.rename_title", { key: label }), label);
    if (name === null || name === label) return;
    const r = await this.session.renameRow(key, name);
    await this.afterWrite(r, name);
    if (r.kind === "committed") this.focusKey(name);
  }

  /**
   * A janela da linha ativa (DEC-53, D-050): todos os campos do arquivo,
   * editáveis, e as fórmulas só para ver. As células mudadas vão num lote do
   * record.edit (um desfazer); o nome mudado, depois, pelo record.rename.
   */
  async editRow(): Promise<void> {
    const table = this.table();
    const proj = this.proj;
    if (!this.session || !table || !proj || !this.writable()) return;
    const row = this.tableRow(this.active.row);
    if (row === undefined) return;
    const key = table.keys[row]!;
    const before = table.columns.map((c, col) => cellSource(table, row, col));
    const formulas = proj.columns.filter((c) => c.formula >= 0).map((c) => ({ name: c.name, value: this.formulaText(row, c.formula), readOnly: true }));
    const fields = [...table.columns.map((c, col) => ({ name: c, value: before[col]!, readOnly: false })), ...formulas];
    const name = table.named ? { label: t("row.edit_name"), value: table.titles[row]!, editable: this.host.featureAvailable("rename-row") } : null;
    const answer = await editRow(this.app, t("row.edit_title", { key: table.titles[row]! }), fields, name);
    if (!answer) return;
    const edits = table.columns
      .map((column, col) => ({ column, before: before[col]!, after: answer.values[column] ?? before[col]!, value: typedValue(answer.values[column] ?? before[col]!, isList(table, row, col)) }))
      .filter((c) => c.after !== c.before);
    const invalid = edits.find((c) => c.value === undefined);
    if (invalid) {
      this.showBanner(t("banner.list_invalid", { typed: invalid.after }));
      return;
    }
    const changes = edits.map((c) => ({ key, column: c.column, value: c.value ?? null }));
    if (changes.length > 0) {
      const r = await this.session.editBatch(changes);
      await this.afterWrite(r, changes.map((c) => valueText(c.value)).join("\t"));
      if (r.kind !== "committed") return;
    }
    const newName = answer.name;
    if (name && name.editable && newName !== null && newName !== name.value) {
      const r = await this.session.renameRow(key, newName);
      await this.afterWrite(r, newName);
      if (r.kind === "committed") this.focusKey(newName);
    }
  }

  /**
   * Renomeia a coluna ativa (D-041): a do arquivo pelo incisa
   * (collection.field); a de fórmula e a de intenção só na configuração. A
   * configuração do CSV acompanha o nome novo antes da releitura.
   */
  async renameColumn(): Promise<void> {
    const table = this.table();
    const column = this.activeColumn();
    if (!this.session || !table || !column || !this.writable()) return;
    const name = (await askText(this.app, t("column.rename_title", { column: column.name }), column.name))?.trim();
    if (!name || name === column.name || this.nameTaken(name)) return;
    if (column.file < 0) {
      this.editCsv((csv) => void renameColumnInCsv(csv, column.name, name));
      return;
    }
    if (!this.available("rename-column")) return;
    const r = await this.session.renameColumn(column.name, name);
    if (r.kind === "committed") this.followRename(column.name, name);
    await this.afterWrite(r, name);
  }

  /** A configuração e a lembrança das colunas deste painel seguem a coluna renomeada pelo tabulae (D-041). */
  private followRename(from: string, to: string): void {
    this.editCsv((csv) => void renameColumnInCsv(csv, from, to));
    // As fórmulas de outros CSVs que citam esta coluna também (G-164, D-066).
    if (this.session) this.host.columnRenamed(this.file!.path, from, to);
    this.prevColumns = this.prevColumns?.map((c) => (c === from ? to : c)) ?? null;
  }

  async deleteColumn(): Promise<void> {
    const table = this.table();
    const column = this.activeColumn();
    if (!this.session || !table || !column || !this.writable()) return;
    // Apagar é apagar (D-077): toda coluna pede a mesma confirmação, a do arquivo, a de fórmula e a de intenção.
    const def = column.formula >= 0 ? this.formulas()[column.formula] : undefined;
    const filled = column.file >= 0 ? table.values[column.file]!.filter((v) => v !== "").length : 0;
    const lines =
      column.file >= 0
        ? [filled === 0 ? t("column.delete_empty") : t("column.delete_filled", { n: filled })]
        : [...(def ? [t("column.delete_formula", { formula: `=${this.localized(def.formula)}` })] : []), t("column.delete_config")];
    if (!(await confirm(this.app, t("column.delete_title", { column: column.name }), lines, t("column.delete_action")))) return;
    if (column.formula >= 0) this.editCsv((csv) => removeFormula(csv, column.name));
    else if (column.file < 0) this.editCsv((csv) => removeIntent(csv, column.name));
    else await this.afterWrite(await this.session.deleteColumn(column.name), column.name);
  }

  async emptyCell(): Promise<void> {
    const row = this.tableRow(this.active.row);
    if (row === undefined || this.cellSourceAt(row, this.activeColumn()) === "") return;
    await this.editCell(row, this.activeColumn()!.name, null);
  }

  async copyAbove(): Promise<void> {
    const table = this.table();
    const column = this.activeColumn();
    if (!table || !column || this.active.row === 0) return;
    const above = this.tableRow(this.active.row - 1);
    if (above === undefined) return;
    const value: CellValue = column.file < 0 ? null : (listOf(table, above, column.file) ?? (table.values[column.file]![above] || null));
    await this.editCell(this.tableRow(this.active.row) ?? -1, column.name, value);
  }

  /**
   * Cola o texto com tabulações da área de transferência a partir da célula
   * ativa, nas linhas e colunas mostradas (GRD-04): prévia de antes e
   * depois, e um lote só ao incisa (D-044).
   */
  async paste(): Promise<void> {
    const table = this.table();
    const proj = this.proj;
    if (!this.session || !table || !proj || !this.writable()) return;
    const text = await navigator.clipboard.readText().catch(() => "");
    const block = parseTsv(text);
    if (block.length === 0) {
      new Notice(t("paste.empty"));
      return;
    }
    const width = Math.max(...block.map((r) => r.length));
    if (this.active.col + width > proj.columns.length) {
      this.showBanner(t("paste.past_right", { n: this.active.col + width - proj.columns.length }));
      return;
    }
    const formula = proj.columns.slice(this.active.col, this.active.col + width).find((c) => c.formula >= 0);
    if (formula) {
      this.showBanner(t("paste.formula", { column: formula.name }));
      return;
    }
    // As linhas além da última mostrada viram linhas novas no fim do arquivo (D-049).
    const inside = Math.max(0, Math.min(block.length, proj.rows.length - this.active.row));
    const extra = block.slice(inside);
    while (extra.length > 0 && extra[extra.length - 1]!.every((v) => v === "")) extra.pop();
    const newRows: Record<string, string | string[]>[] = [];
    for (const cells of extra) {
      const fields: Record<string, string | string[]> = {};
      cells.forEach((v, j) => {
        const value = typedValue(v, false);
        if (value !== null && value !== undefined) fields[proj.columns[this.active.col + j]!.name] = value;
      });
      if (Object.keys(fields).length === 0) {
        this.showBanner(t("paste.empty_row"));
        return;
      }
      newRows.push(fields);
    }
    const changes: Change[] = [];
    for (let i = 0; i < inside; i++) {
      const row = proj.rows[this.active.row + i]!;
      for (let j = 0; j < block[i]!.length; j++) {
        const column = proj.columns[this.active.col + j]!;
        changes.push({ row, column: column.name, before: this.cellSourceAt(row, column), after: block[i]![j]! });
      }
    }
    await this.writeBatch(changes, t("paste.title", { n: block.length * width }), newRows);
  }

  /**
   * Preenche uma série a partir da célula ativa até uma linha (GRD-05,
   * DEC-13): número pelo passo, data por dia ou por dia útil, mês ou dia da
   * semana por extenso (D-063); com prévia, num lote só (D-044).
   */
  async fillSeries(): Promise<void> {
    const table = this.table();
    const proj = this.proj;
    const column = this.activeColumn();
    const start = this.tableRow(this.active.row);
    if (!this.session || !table || !proj || !column || start === undefined || !this.writable()) return;
    if (column.formula >= 0) {
      this.showBanner(t("paste.formula", { column: column.name }));
      return;
    }
    const first = this.cellSourceAt(start, column);
    const names = SERIES_KEYS.map((k) => t(k).split(","));
    if (series(first, "1", 1, false, names) === null) {
      this.showBanner(t("fill.not_series", { value: first }));
      return;
    }
    const step = await askText(this.app, t("fill.step_title", { value: first }), "1");
    if (step === null) return;
    const lastText = await askText(this.app, t("fill.last_title", { min: this.active.row + 2, max: proj.rows.length }), String(proj.rows.length));
    const last = lastText === null ? NaN : Number(lastText);
    if (!Number.isInteger(last) || last <= this.active.row + 1 || last > proj.rows.length) {
      if (lastText !== null) this.showBanner(t("fill.bad_last", { min: this.active.row + 2, max: proj.rows.length }));
      return;
    }
    let weekdays = false;
    if (/^\d{4}-\d{2}-\d{2}$/.test(first)) {
      const unit = await chooseSide(this.app, t("fill.unit_title"), [
        { label: t("fill.days"), value: "" },
        { label: t("fill.weekdays"), value: "" },
      ]);
      if (unit === null) return;
      weekdays = unit === 1;
    }
    const values = series(first, step, last - this.active.row - 1, weekdays, names);
    if (values === null) {
      this.showBanner(t("fill.bad_step", { step }));
      return;
    }
    const changes = values.map((after, k) => {
      const row = proj.rows[this.active.row + 1 + k]!;
      return { row, column: column.name, before: this.cellSourceAt(row, column), after };
    });
    await this.writeBatch(changes, t("fill.title", { n: values.length }));
  }

  /** A prévia de antes e depois e o lote (D-044); as células que não mudam ficam de fora. */
  /**
   * Mostra a prévia e grava: as células mudadas num lote do record.edit e as
   * linhas novas num lote do record.add (D-044, D-049). Com as duas, são duas
   * operações e dois desfazer, porque o incisa não junta editar e acrescentar.
   */
  private async writeBatch(changes: Change[], title: string, newRows: Record<string, string | string[]>[] = []): Promise<void> {
    const table = this.table();
    const session = this.session;
    if (!table || !session) return;
    const real = changes
      .filter((c) => c.before !== c.after)
      .map((c) => ({ ...c, value: typedValue(c.after, isList(table, c.row, table.columns.indexOf(c.column))) }));
    if (real.length === 0 && newRows.length === 0) {
      new Notice(t("paste.nothing"));
      return;
    }
    const invalid = real.find((c) => c.value === undefined);
    if (invalid) {
      this.showBanner(t("banner.list_invalid", { typed: invalid.after }));
      return;
    }
    const lines = real.slice(0, BATCH_PREVIEW).map((c) => t("history.change", { key: table.titles[c.row]!, field: c.column, before: c.before, after: c.after }));
    if (real.length > BATCH_PREVIEW) lines.push(tn("history.more", real.length - BATCH_PREVIEW));
    const shown = Math.max(0, BATCH_PREVIEW - lines.length);
    for (const fields of newRows.slice(0, shown)) lines.push(t("paste.new_row", { values: Object.values(fields).map((v) => (Array.isArray(v) ? v.join(", ") : v)).join(" · ") }));
    if (newRows.length > shown) lines.push(tn("paste.more_new_rows", newRows.length - shown));
    if (real.length > 0 && newRows.length > 0) lines.push(t("paste.two_operations"));
    if (!(await confirm(this.app, title, lines, t("paste.write")))) return;
    if (real.length > 0) {
      const r = await session.editBatch(real.map((c) => ({ key: table.keys[c.row]!, column: c.column, value: c.value ?? null })));
      await this.afterWrite(r, real.map((c) => c.after).join("\t"));
      if (r.kind !== "committed") return;
    }
    if (newRows.length > 0) {
      const r = await session.addRows(newRows);
      await this.afterWrite(r, "");
    }
    this.gridEl.focus();
  }

  /** O valor calculado completo da célula de fórmula, sem o arredondamento da tela (VAL-06, D-043). */
  showFullValue(): void {
    const row = this.tableRow(this.active.row);
    const column = this.activeColumn();
    const engine = loadedEngine();
    if (row === undefined || !column || column.formula < 0 || !this.sheet || !engine) {
      new Notice(t("formula.full_not_formula"));
      return;
    }
    const full = engine.fullText(this.sheet.value(row, column.formula));
    new Notice(full === null ? t("formula.full_same", { value: this.formulaText(row, column.formula) }) : t("formula.full", { value: full }), 0);
  }

  async copyCell(): Promise<void> {
    const row = this.tableRow(this.active.row);
    if (row === undefined) return;
    const column = this.activeColumn();
    await navigator.clipboard.writeText(column && column.formula >= 0 ? this.formulaText(row, column.formula) : this.cellSourceAt(row, column));
  }

  async undo(): Promise<void> {
    if (!this.available("undo")) return;
    if (!this.session || !this.writable()) return;
    const r = await this.session.undo();
    if (r.kind === "refused" && r.op?.action === "edit") {
      await this.offerRevert(r.op, r.code, r.message);
      return;
    }
    if (r.kind === "committed" && r.op?.action === "rename_column") this.followRename(r.op.column, r.op.key);
    await this.afterWrite(r, "");
  }

  async redo(): Promise<void> {
    if (!this.available("redo")) return;
    if (!this.session || !this.writable()) return;
    const r = await this.session.redo();
    if (r.kind === "committed" && r.op?.action === "rename_column") this.followRename(r.op.key, r.op.column);
    await this.afterWrite(r, "");
  }

  // ----- a visualização (especificação 4.2) -----

  /** Abre a visualização pelo nome ("" é a sem nome); fromLink grava a escolha no estado da folha. */
  openView(name: string, fromLink: boolean): void {
    this.followOnOpen = true;
    this.viewName = viewOrder(this.csv()).includes(name) ? name : defaultView(this.csv());
    this.active = { row: 0, col: 0 };
    if (fromLink) this.app.workspace.requestSaveLayout();
    this.refresh();
    (this.leaf as unknown as { updateHeader?: () => void }).updateHeader?.();
  }

  async chooseView(): Promise<void> {
    const names = viewOrder(this.csv());
    const name = await pick(this.app, t("view.pick"), names, viewLabel);
    if (name !== null) this.openView(name, true);
    this.gridEl.focus();
  }

  /**
   * O menu das visualizações (o do Bases, D-068): abrir, reordenar, configurar
   * e adicionar.
   */
  async viewsMenu(): Promise<void> {
    if (!this.file) return;
    const state = () => {
      const csv = this.csv();
      return viewOrder(csv).map((name) => ({ name, label: viewLabel(name), icon: TYPE_ICONS[csv?.views[name]?.type ?? "table"], active: name === this.viewName }));
    };
    await askViews(this.app, state, {
      open: (name) => {
        this.openView(name, true);
        this.gridEl.focus();
      },
      move: (name, to) => this.editCsv((csv) => void moveView(csv, name, to)),
      configure: (name) => void this.configureView(name),
      add: (suggested) => void this.addView(suggested),
    });
  }

  /**
   * Adiciona uma visualização (o "Adicionar visualização" do Bases, D-068): uma
   * tabela vazia no fim, com o nome da busca ou "Visualização padrão" (com o
   * número livre seguinte), aberta e já em "Configurar visualização".
   */
  async addView(suggested: string): Promise<void> {
    if (!this.file) return;
    const name = freeViewName(this.csv(), suggested !== "" ? suggested : t("view.unnamed"));
    this.editCsv((csv) => void addView(csv, name, "table"));
    this.openView(name, true);
    await this.configureView(name, true);
  }

  /**
   * Configurar visualização (a página do Bases, D-068): abre a visualização e,
   * numa janela só, o nome, o leiaute e as opções do leiaute; o ⋮ tem tornar
   * padrão, duplicar (que abre a configuração da cópia) e apagar.
   */
  async configureView(name: string = this.viewName, isNew = false): Promise<void> {
    if (!this.file) return;
    if (name !== this.viewName) this.openView(name, true);
    const types = VIEW_TYPES.map((type) => ({ value: type, text: t(`view_type.${type}`) }));
    await askViewConfig(this.app, {
      name: () => viewLabel(this.viewName),
      rename: (to) => {
        if (viewOrder(this.csv()).includes(to)) return t("view.exists", { name: to });
        const from = this.viewName;
        this.editCsv((csv) => void renameView(csv, from, to));
        this.openView(to, true);
        return null;
      },
      types,
      type: () => this.readView().type ?? "table",
      setType: (type) => {
        this.editView((v) => setViewType(v, type as (typeof VIEW_TYPES)[number]));
        this.setActive({ row: Math.min(this.active.row, Math.max(0, (this.proj?.rows.length ?? 1) - 1)), col: 0 });
      },
      options: (el) => this.layoutOptions(el),
      limit: () => this.readView().limit ?? null,
      setLimit: (n) => this.editView((v) => setViewLimit(v, n)),
      isDefault: () => defaultView(this.csv()) === this.viewName,
      makeDefault: () => this.editCsv((csv) => void moveView(csv, this.viewName, 0)),
      duplicate: () => {
        const from = this.viewName;
        const copy = freeViewName(this.csv(), viewLabel(from));
        this.editCsv((csv) => void saveViewAs(csv, from, copy));
        this.openView(copy, true);
        void this.configureView(copy, true);
      },
      remove: async () => {
        const gone = this.viewName;
        if (viewOrder(this.csv()).length < 2) {
          new Notice(t("view.last_one"));
          return false;
        }
        if (!(await confirm(this.app, t("view.delete_title", { name: viewLabel(gone) }), [t("view.delete_line")], t("view.delete_action")))) return false;
        const at = viewOrder(this.csv()).indexOf(gone);
        this.editCsv((csv) => void deleteView(csv, gone));
        // Como o Bases: abre a anterior da lista (ou a primeira).
        const order = viewOrder(this.csv());
        this.openView(order[Math.max(0, at - 1)] ?? defaultView(this.csv()), true);
        return true;
      },
    }, isNew);
    this.gridEl.focus();
  }

  /** As opções do leiaute aberto, desenhadas na configuração da visualização (D-053 a D-056, D-061). */
  private layoutOptions(el: HTMLElement): void {
    const table = this.table();
    const view = this.readView();
    const columns = table ? [...table.columns, ...this.formulas().map((f) => f.name)] : [];
    if (view.type === "cards") {
      cardSettings(el, {
        cardSize: view.cardSize ?? CARD_DEFAULTS.cardSize,
        image: view.image ?? null,
        contain: view.imageFit === "contain",
        imageAspectRatio: view.imageAspectRatio ?? CARD_DEFAULTS.imageAspectRatio,
      }, columns, CARD_LIMITS, (options) => this.editView((v) => setCardOptions(v, options)), undefined, this.followOption());
    } else if (view.type === "list") {
      listSettings(el, {
        markers: view.markers ?? LIST_DEFAULTS.markers,
        indentProperties: view.indentProperties === true,
        separator: view.separator ?? LIST_DEFAULTS.separator,
      }, (options) => this.editView((v) => setListOptions(v, options)), this.followOption());
    } else if (view.type === "kanban") {
      cardSettings(
        el,
        { cardSize: view.columnWidth ?? KANBAN_DEFAULTS.columnWidth, image: view.image ?? null, contain: view.imageFit === "contain", imageAspectRatio: view.imageAspectRatio ?? KANBAN_DEFAULTS.imageAspectRatio },
        columns,
        { cardSize: KANBAN_LIMITS.columnWidth, imageAspectRatio: KANBAN_LIMITS.imageAspectRatio },
        (o) => this.editView((v) => setKanbanOptions(v, { columnWidth: o.cardSize, image: o.image, contain: o.contain, imageAspectRatio: o.imageAspectRatio })),
        t("kanban.width"),
      );
    } else {
      const heights = ROW_HEIGHTS.map((h) => ({ value: h, text: t(`row_height.${h}`) }));
      tableSettings(el, heights, view.rowHeight ?? "short", (h) => this.editView((v) => setRowHeight(v, h as (typeof ROW_HEIGHTS)[number])), this.followOption());
    }
  }

  /** O botão da barra de um menu suspenso (D-070); sem a barra desenhada, a própria barra. */
  private barButton(key: "columns" | "groups"): HTMLElement {
    return this.barEl.querySelector<HTMLElement>(`[data-tabulae-dropdown="${key}"]`) ?? this.barEl;
  }

  /** O segundo clique no botão (ou o comando de novo) fecha o menu suspenso aberto (D-070). */
  private toggledClosed(key: string): boolean {
    if (openDropdownKey() !== key) return false;
    closeDropdown();
    return true;
  }

  /** O menu Propriedades (o do Bases, D-067): mostrar, esconder e reordenar as colunas. */
  async columnsMenu(): Promise<void> {
    const table = this.table();
    if (!table || this.toggledClosed("columns")) return;
    const formulas = this.formulas().map((f) => f.name);
    const order = () => columnOrder(this.readView(), table.columns, this.intents(), formulas);
    const state = () => {
      const hidden = new Set(this.readView().hidden);
      const intents = new Set(this.intents());
      const fx = new Set(formulas);
      return order().map((name) => ({ name, kind: (fx.has(name) ? "formula" : intents.has(name) ? "intent" : "file") as "file" | "intent" | "formula", shown: !hidden.has(name) }));
    };
    await askColumns(this.barButton("columns"), state, (c: ColumnsChange) => {
      if (c.kind === "shown") this.editView((v) => setShown(v, c.name, c.on));
      else if (c.kind === "all") this.editView((v) => (c.on ? showAll(v) : hideAll(v, order())));
      else {
        const next = order();
        const from = next.indexOf(c.name);
        if (from < 0) return;
        next.splice(c.to, 0, next.splice(from, 1)[0]!);
        this.editView((v) => setColumnOrder(v, next));
      }
    }, () => void this.newFormulaColumn());
    this.gridEl.focus();
  }

  async insertColumn(): Promise<void> {
    const table = this.table();
    if (!table || !this.file || !this.writable()) return;
    const name = (await askText(this.app, t("column.insert_title"), ""))?.trim();
    if (!name) return;
    if (name.startsWith("=")) {
      await this.newFormulaColumn(name.slice(1));
      return;
    }
    if (this.nameTaken(name)) return;
    const shown = this.proj?.columns.map((c) => c.name) ?? [];
    this.editCsv((csv) => addIntent(csv, name));
    this.editView((view) => moveColumn(view, [...shown, name], shown.length, Math.min(this.active.col + 1, shown.length)));
    const col = this.proj?.columns.findIndex((c) => c.name === name) ?? -1;
    if (col >= 0) this.setActive({ row: this.active.row, col });
    new Notice(t("column.intent_created", { column: name }));
  }

  // ----- fórmulas (seção 6) -----

  /** Pede uma fórmula na forma do locale; devolve a canônica, ou null (DEC-26: fora do subconjunto, recusa com o motivo). */
  private askFormula(title: string, initial: string): Promise<string | null> {
    return askLines(this.app, title, initial, (text) => {
      const canonical = toCanonical(text.trim().replace(/^=/, ""), FUNCTIONS.toCanonical);
      if (canonical.trim() === "") return t("formula.empty");
      const outside = unsupported(canonical);
      return outside.length > 0 ? t("formula.unsupported", { names: outside.map((n) => FUNCTIONS.toLocal.get(n) ?? n).join(", ") }) : null;
    }).then((text) => (text === null ? null : toCanonical(text.trim().replace(/^=/, ""), FUNCTIONS.toCanonical)));
  }

  private localized(formula: string): string {
    return toLocalized(formula, FUNCTIONS.toLocal);
  }

  /** Coluna de fórmula nova (FOR-01): a fórmula primeiro, depois o nome. */
  async newFormulaColumn(initial = ""): Promise<void> {
    const table = this.table();
    if (!table || !this.file) return;
    const formula = await this.askFormula(t("formula.new_title"), initial);
    if (formula === null) return;
    const name = (await askText(this.app, t("formula.name_title"), ""))?.trim();
    if (!name || this.nameTaken(name)) return;
    const shown = this.proj?.columns.map((c) => c.name) ?? [];
    this.editCsv((csv) => void setFormula(csv, name, formula, table.columns));
    this.editView((view) => moveColumn(view, [...shown, name], shown.length, Math.min(this.active.col + 1, shown.length)));
    const col = this.proj?.columns.findIndex((c) => c.name === name) ?? -1;
    if (col >= 0) this.setActive({ row: this.active.row, col });
  }

  /** Troca a fórmula da coluna de fórmula ativa. */
  async editFormula(): Promise<void> {
    const column = this.activeColumn();
    const def = column && column.formula >= 0 ? this.formulas()[column.formula] : undefined;
    const table = this.table();
    if (!def || !table) return;
    const formula = await this.askFormula(t("formula.edit_title", { column: def.name }), `=${this.localized(def.formula)}`);
    if (formula !== null) this.editCsv((csv) => setFormula(csv, def.name, formula, table.columns));
  }

  /** O rodapé da coluna ativa, na visualização aberta (FOR-02); vazio o tira. */
  async editFooter(): Promise<void> {
    const column = this.activeColumn();
    if (!column) return;
    const current = this.readView().footer?.[column.name];
    const text = await askLines(this.app, t("footer.title", { column: column.name }), current ? `=${this.localized(current)}` : "", (v) => {
      if (v.trim() === "") return null;
      const outside = unsupported(toCanonical(v.trim().replace(/^=/, ""), FUNCTIONS.toCanonical));
      return outside.length > 0 ? t("formula.unsupported", { names: outside.map((n) => FUNCTIONS.toLocal.get(n) ?? n).join(", ") }) : null;
    });
    if (text === null) return;
    const formula = text.trim() === "" ? null : toCanonical(text.trim().replace(/^=/, ""), FUNCTIONS.toCanonical);
    this.editView((view) => setFooter(view, column.name, formula));
  }

  private formulas(): FormulaColumn[] {
    const table = this.table();
    return (this.csv()?.formulas ?? []).filter((f) => !table || !table.columns.includes(f.name));
  }

  private formulaText(row: number, index: number): string {
    const engine = loadedEngine();
    return this.sheet && engine ? engine.display(this.sheet.value(row, index), { yes: t("formula.true"), no: t("formula.false") }) : "";
  }

  /** A imagem da coluna IMAGEM(…) nesta linha (D-051), ou null. */
  private formulaImage(row: number, index: number): ImageSource | null {
    if (!this.sheet || !loadedEngine()) return null;
    const v = this.sheet.value(row, index);
    return v.kind === "image" ? formulaImage(v.source) : null;
  }

  /**
   * O resumo de um grupo (P-29, D-057): as fórmulas do rodapé, com o SUBTOTAL
   * sobre as linhas do grupo (também recolhido) e o SOMA sobre todas as linhas do
   * arquivo, como no rodapé (DEC-51). Calculado uma vez por projeção.
   */
  private groupFooters(index: number): Map<string, string> {
    const cached = this.groupFooterCache.get(index);
    if (cached) return cached;
    const out = new Map<string, string>();
    const table = this.table();
    const engine = loadedEngine();
    const group = this.proj?.groups?.[index];
    const view = this.readView();
    if (table && engine && group && view.footer) {
      const names = this.formulas().map((f) => f.name);
      for (const [column, formula] of Object.entries(view.footer)) {
        if (!this.footerTexts.has(column)) continue;
        const v = engine.footerValue(table, group.members, formula, names, (r, n) => this.formulaText(r, names.indexOf(n)), this.externals([formula]), this.sheet ?? table);
        out.set(column, engine.display(v, { yes: t("formula.true"), no: t("formula.false") }));
      }
    }
    this.groupFooterCache.set(index, out);
    return out;
  }

  private computeFooters(table: Table | null, view: ViewConfig, formulas: FormulaColumn[]): Map<string, string> {
    const out = new Map<string, string>();
    const engine = loadedEngine();
    if (!table || !this.proj || !view.footer) return out;
    if (!engine) {
      void loadEngine().then(() => this.refresh());
      return out;
    }
    const names = formulas.map((f) => f.name);
    for (const [column, formula] of Object.entries(view.footer)) {
      if (!this.proj.columns.some((c) => c.name === column)) continue;
      const v = engine.footerValue(table, this.proj.shown, formula, names, (r, n) => this.formulaText(r, names.indexOf(n)), this.externals([formula]), this.sheet ?? table);
      out.set(column, engine.display(v, { yes: t("formula.true"), no: t("formula.false") }));
    }
    return out;
  }

  // ----- itens pequenos (seção 5) -----

  /** Copia a visualização aberta como tabela Markdown (GRA-17): o que se vê, na ordem da tela. */
  async copyMarkdown(): Promise<void> {
    const table = this.table();
    const proj = this.proj;
    if (!table || !proj) return;
    const header = [table.named ? t("grid.key_named") : t("grid.key_line"), ...proj.columns.map((c) => c.name)];
    const rows = proj.rows.map((row) => [table.titles[row]!, ...proj.columns.map((c) => this.shownText(table, row, c))]);
    await navigator.clipboard.writeText(markdownTable(header, rows));
    new Notice(tn("copy.done", rows.length, { n: rows.length }));
  }

  /**
   * Exporta com as fórmulas vivas num .fods ao lado do CSV (FOR-05, DEC-68,
   * D-065): os valores na ordem do arquivo, as fórmulas em A1, as linhas fora
   * da visualização escondidas pelo filtro e o rodapé dela.
   */
  async exportFods(): Promise<void> {
    await this.exportTo("fods", async (data) => exportFods(data));
  }

  /** A mesma exportação num .xlsx, pela SheetJS (DEC-32, D-073). */
  async exportXlsx(): Promise<void> {
    await this.exportTo("xlsx", async (data) => {
      const { exportXlsx } = await import("../formula/xlsx.js");
      return exportXlsx(data);
    });
  }

  /** Grava <nome do CSV>.<extensão> ao lado do CSV, confirmando antes de regravar (D-065, D-073). */
  private async exportTo(extension: string, write: (data: FodsExport) => Promise<string | Uint8Array>): Promise<void> {
    const table = this.table();
    const proj = this.proj;
    const file = this.file;
    if (!table || !proj || !file) return;
    const path = `${file.parent && file.parent.path !== "/" ? `${file.parent.path}/` : ""}${file.basename}.${extension}`;
    const existing = this.app.vault.getAbstractFileByPath(path);
    if (existing && !(await confirm(this.app, t("export.title"), [t("export.overwrite", { path })], t("export.overwrite_action")))) return;
    const shown = new Set(proj.shown);
    const n = rowCount(table);
    const rows = Array.from({ length: n }, (_, r) => table.columns.map((_, c) => (listOf(table, r, c)?.join(", ") ?? table.values[c]![r]!)));
    const view = this.readView();
    const cited = [...this.formulas().map((f) => f.formula), ...Object.values(view.footer ?? {})];
    const externals = [...this.externals(cited)].flatMap(([name, t2]) =>
      t2 ? [{ name, header: [...t2.columns], rows: Array.from({ length: rowCount(t2) }, (_, r) => t2.columns.map((_, c) => listOf(t2, r, c)?.join(", ") ?? t2.values[c]![r]!)) }] : [],
    );
    const out = await write({
      name: file.basename,
      ...(table.named ? { titles: { label: t("grid.key_named"), values: [...table.titles] } } : {}),
      header: [...table.columns],
      rows,
      formulas: this.formulas(),
      footers: { ...(view.footer ?? {}) },
      hidden: new Set(Array.from({ length: n }, (_, r) => r).filter((r) => !shown.has(r))),
      externals,
    });
    if (typeof out === "string") await this.app.vault.adapter.write(path, out);
    else await this.app.vault.adapter.writeBinary(path, out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer);
    new Notice(t("export.done", { path }));
  }

  /** O histórico do arquivo pelo op.history (GRA-01): quem, quando, a operação. */
  async showHistory(): Promise<void> {
    if (!this.available("history")) return;
    if (!this.file || !this.session) return;
    const session = this.session;
    const r = await readHistory(this.host.callBase(), session.csvPath, HISTORY_LIMIT);
    if (r.kind !== "ok") {
      new Notice(t("history.failed", { reason: errorText(r.code, r.message) }));
      return;
    }
    const own = session.ownOperationIds;
    const rows = r.entries.map((e) => {
      const changes = itemChanges(e);
      const detail = changes
        .slice(0, HISTORY_DETAIL)
        .map((c) => t("history.change", { key: this.labelOfRef(session.csvPath, c.ref), field: c.field, before: c.before, after: c.after }))
        .join("\n");
      const more = changes.length > HISTORY_DETAIL ? `\n${tn("history.more", changes.length - HISTORY_DETAIL)}` : "";
      return {
        cells: [e.at.replace("T", " "), e.caller, e.operation, [own.has(e.id) ? t("history.own") : "", e.undoable ? t("history.undoable") : ""].filter((x) => x).join(" · ")],
        detail: detail + more,
        // Só as operações do tabulae se desfazem daqui (a autoria do undo, D-018); o incisa decide se ainda dá.
        action: e.caller === CALLER_ID ? t("history.undo") : null,
      };
    });
    const header = [t("history.when"), t("history.who"), t("history.what"), "", t("history.changes")];
    const chosen = await historyTable(this.app, t("history.title", { file: this.file.basename }), header, rows, t("history.empty"));
    if (chosen === null || session !== this.session) return;
    await this.undoFromHistory(r.entries[chosen]!);
  }

  /**
   * Desfaz uma operação do histórico (D-042). Recusado (outra gravação mexeu
   * nas mesmas linhas), oferece reverter as células que ela mudou, uma a uma,
   * pela edição comum, mostrando o valor de agora e o que volta (SIN-05).
   */
  private async undoFromHistory(entry: HistoryEntry): Promise<void> {
    const session = this.session;
    if (!session || !this.writable()) return;
    const r = await session.undoOperation(entry.id);
    if (r.kind !== "refused") {
      await this.afterWrite(r, "");
      return;
    }
    await this.reload();
    const table = session.table;
    const cells = itemChanges(entry)
      .filter((c) => !c.field.startsWith("@"))
      .map((c) => ({ ...c, key: table ? (table.keys[table.refs.indexOf(c.ref)] ?? "") : "" }))
      .filter((c) => c.key !== "");
    if (cells.length === 0 || !table) {
      this.showBanner(t("banner.refused_plain", { reason: errorText(r.code, r.message) }));
      return;
    }
    const current = (key: string, field: string) => {
      const col = table.columns.indexOf(field);
      return col < 0 ? "" : cellSource(table, table.keys.indexOf(key), col);
    };
    const lines = [errorText(r.code, r.message), ...cells.map((c) => t("undo.revert_line", { column: c.field, key: c.key, current: current(c.key, c.field), before: c.before }))];
    if (!(await confirm(this.app, t("undo.refused_title"), lines, t("undo.revert_action")))) return;
    // Reverter é uma gravação como o colar: as células num lote só, com um desfazer (D-076).
    const r2 = await session.editBatch(cells.map((c) => ({ key: c.key, column: c.field, value: typedValue(c.before, false) ?? null })));
    await this.afterWrite(r2, cells.map((c) => c.before).join("\t"));
  }


  private shownText(table: Table, row: number, column: DisplayColumn): string {
    if (column.formula >= 0) return this.formulaText(row, column.formula);
    return column.file < 0 ? "" : table.values[column.file]![row]!;
  }

  private isEmptyCsv(table: Table): boolean {
    return table.columns.length === 0 && rowCount(table) === 0;
  }

  moveColumnBy(delta: number): void {
    const shown = this.proj?.columns.map((c) => c.name) ?? [];
    const to = this.active.col + delta;
    if (to < 0 || to >= shown.length) return;
    this.editView((view) => moveColumn(view, shown, this.active.col, to));
    this.setActive({ row: this.active.row, col: to });
  }

  resizeColumnBy(delta: number): void {
    const column = this.activeColumn();
    if (!column) return;
    this.editView((view) => setWidth(view, column.name, column.width + delta));
  }

  hideColumn(): void {
    const column = this.activeColumn();
    if (column) this.editView((view) => hideColumn(view, column.name));
  }

  showAllColumns(): void {
    this.editView((view) => showAll(view));
  }

  sortBy(desc: boolean, add: boolean): void {
    const column = this.activeColumn();
    if (!column) return;
    const view = this.readView();
    const key: SortKey = desc ? { column: column.name, desc: true } : { column: column.name };
    const rest = add ? view.sort.filter((k) => k.column !== column.name) : [];
    this.editView((v) => setSort(v, [...rest, key]));
  }

  async sortByValues(): Promise<void> {
    const column = this.activeColumn();
    const table = this.table();
    if (!column || !table) return;
    const current = this.readView().sort.find((k) => k.column === column.name)?.values;
    const seen = column.file < 0 ? [] : [...new Set(table.values[column.file]!.filter((v) => v !== ""))].slice(0, 50);
    const text = await askLines(this.app, t("sort.values_title", { column: column.name }), (current ?? seen).join("\n"), (x) =>
      x.split("\n").some((l) => l.trim() !== "") ? null : t("sort.values_empty"),
    );
    if (text === null) return;
    const values = text.split("\n").map((l) => l.trim()).filter((l) => l !== "");
    this.editView((v) => setSort(v, [{ column: column.name, values }]));
  }

  clearSort(): void {
    this.editView((v) => setSort(v, []));
  }

  async filterColumn(byCell: boolean): Promise<void> {
    const column = this.activeColumn();
    const row = this.tableRow(this.active.row);
    if (!column) return;
    const initial = byCell && row !== undefined ? this.cellSourceAt(row, column) : "";
    let input: { op: string; value: string | boolean; not: boolean } | null;
    if (byCell) input = { op: "eq", value: initial, not: false };
    else input = await askComparison(this.app, column.name, OPS, initial, (c) => isValidComparison({ field: column.name, op: c.op, value: c.value }));
    if (input === null) return;
    const comparison: Comparison = { field: column.name, op: input.op as Op, value: input.value };
    const added: Filter = input.not ? { not: comparison } : comparison;
    const current = this.readView().filter;
    const next: Filter = current === null ? added : "all" in current ? { all: [...current.all, added] } : { all: [current, added] };
    this.editView((v) => setFilter(v, next));
    this.active = { row: 0, col: this.active.col };
  }

  async editFilter(): Promise<void> {
    const current = this.readView().filter;
    const text = await askLines(this.app, t("filter.edit_title"), current === null ? "" : JSON.stringify(current, null, 2), (x) => {
      if (x.trim() === "") return null;
      try {
        return isValidFilter(JSON.parse(x)) ? null : t("filter.json_invalid");
      } catch {
        return t("filter.json_invalid");
      }
    });
    if (text === null) return;
    this.editView((v) => setFilter(v, text.trim() === "" ? null : (JSON.parse(text) as Filter)));
  }

  clearFilter(): void {
    this.editView((v) => setFilter(v, null));
  }

  async gotoRow(): Promise<void> {
    const table = this.table();
    const proj = this.proj;
    if (!table || !proj) return;
    const items = proj.rows.map((row, i) => ({ i, text: this.rowLabel(table, row) }));
    const chosen = await pick(this.app, t("goto.row"), items, (x) => x.text);
    if (chosen) this.setActive({ row: chosen.i, col: this.active.col });
    this.gridEl.focus();
  }

  async gotoColumn(): Promise<void> {
    const proj = this.proj;
    if (!proj) return;
    const items = proj.columns.map((c, i) => ({ i, name: c.name }));
    const chosen = await pick(this.app, t("goto.column"), items, (x) => x.name);
    if (chosen) this.setActive({ row: this.active.row, col: chosen.i });
    this.gridEl.focus();
  }

  openSearch(): void {
    this.searchEl.show();
    this.searchInput.value = this.searchText;
    this.searchInput.focus();
    this.searchInput.select();
  }

  findAgain(backward: boolean): void {
    if (this.searchText === "") {
      this.openSearch();
      return;
    }
    const table = this.table();
    if (!table || !this.proj) return;
    const found = findNext(table, this.proj, this.searchText, this.active, backward, (r, k) => this.formulaText(r, k));
    if (found) this.setActive(found);
    else new Notice(t("search.none", { text: this.searchText }));
  }

  // ----- a configuração da visualização -----

  private sheet: FormulaSheet | null = null;
  private footerTexts = new Map<string, string>();

  /** A função depende de uma capacidade que o incisa não anuncia: avisa e não faz (P-16). */
  private available(feature: string): boolean {
    if (this.host.featureAvailable(feature)) return true;
    new Notice(t("incisa.feature_missing", { command: t(`command.${feature.replace(/-/g, "_")}`) }));
    return false;
  }

  private csv() {
    return this.file ? this.host.configStore().config.csvs[this.file.path] : undefined;
  }

  /** Um nome de coluna é um só no CSV: do arquivo, de intenção ou de fórmula; o tomado avisa (D-077). */
  private nameTaken(name: string): boolean {
    const taken = [...(this.table()?.columns ?? []), ...this.intents(), ...this.formulas().map((f) => f.name)].includes(name);
    if (taken) new Notice(t("column.exists", { column: name }));
    return taken;
  }

  private intents(): string[] {
    return this.csv()?.intents ?? [];
  }

  private readView(): ViewConfig {
    return this.csv()?.views[this.viewName] ?? emptyView();
  }

  /** Muda a visualização aberta, grava (D-022) e avisa os outros painéis. */
  private editView(change: (view: ViewConfig) => void): void {
    if (!this.file) return;
    const store = this.host.configStore();
    change(viewConfig(store.config, this.file.path, this.viewName));
    store.changed();
    this.host.viewConfigChanged(this);
    this.refresh();
  }

  /** Muda a configuração do CSV, grava e avisa os outros painéis; redraw: false quando quem chama já vai redesenhar. */
  private editCsv(change: (csv: ReturnType<typeof csvConfig>) => void, redraw = true): void {
    if (!this.file) return;
    const store = this.host.configStore();
    change(csvConfig(store.config, this.file.path));
    store.changed();
    this.host.viewConfigChanged(this);
    if (redraw) this.refresh();
  }

  /** As colunas novas e sumidas desde a leitura anterior (GRD-11), e as intenções adotadas (DEC-41). */
  private noticeColumns(table: Table): void {
    const before = this.prevColumns;
    this.prevColumns = [...table.columns];
    this.newColumns.clear();
    const csv = this.csv();
    if (csv && this.file) {
      const adopted = adoptIntents({ ...csv, intents: [...csv.intents] }, table.columns);
      if (adopted.length > 0) {
        // A leitura que chegou já redesenha (applyLoad).
        this.editCsv((c) => adoptIntents(c, table.columns), false);
        for (const column of adopted) new Notice(t("column.adopted", { column }));
      }
    }
    if (before === null) return;
    const view = this.readView();
    const changes = columnChanges(before, table.columns, citedColumns(view, filterFields(view.filter)));
    for (const column of changes.added) {
      const filled = table.values[table.columns.indexOf(column)]!.filter((v) => v !== "").length;
      this.newColumns.add(column);
      new Notice(t("column.appeared", { column, n: filled }));
    }
    // A coluna sumida que a configuração cita (visualização, fórmulas, rodapé): oferecer a troca (D-040).
    const formulaCited = [...(csv?.formulas ?? []).map((f) => f.formula), ...Object.values(view.footer ?? {})].flatMap((f) => references(f).filter((r) => r.table === undefined).map((r) => r.column));
    for (const column of changes.removed) {
      const cited = changes.removedCited.includes(column) || formulaCited.includes(column);
      new Notice(t(cited ? "column.gone_cited" : "column.gone", { column }));
      if (cited) void this.pointCitations(column, before, table.columns);
    }
  }

  /** Troca a citação de uma coluna sumida por uma coluna de agora, em toda a configuração do CSV (D-040). */
  private async pointCitations(column: string, before: readonly string[], now: readonly string[]): Promise<void> {
    const columns = columnChoices(before, now, column);
    if (columns.length === 0) return;
    const choice = await chooseSide(this.app, t("column.point_title", { column }), [
      ...columns.map((c) => ({ label: t("column.point_to", { column: c }), value: "" })),
      { label: t("column.point_keep"), value: "" },
    ]);
    if (choice === null || choice >= columns.length) return;
    this.editCsv((c) => void renameColumnInCsv(c, column, columns[choice]!));
    new Notice(t("column.pointed", { from: column, to: columns[choice]! }));
  }

  private updateBar(): void {
    this.barLead.empty();
    this.barTail.empty();
    const table = this.table();
    this.rowSearchEl.toggle(table !== null && this.proj !== null);
    if (!table || !this.proj) return;
    let bar = this.barLead;
    // A barra como a do Bases (D-069): à esquerda a visualização (o ícone do
    // tipo, o nome; o botão direito configura) e a contagem; à direita os grupos,
    // as propriedades e a busca. O menu do botão direito da grade é da linha e da coluna.
    const type = this.readView().type ?? "table";
    const name = bar.createEl("button", { cls: "tabulae-bar-view", attr: { "aria-label": t("views.title") } });
    setIcon(name.createSpan({ cls: "tabulae-bar-icon-span" }), TYPE_ICONS[type]);
    name.createSpan({ text: viewLabel(this.viewName) });
    setIcon(name.createSpan({ cls: "tabulae-bar-aux" }), "chevrons-up-down");
    name.addEventListener("click", () => void this.viewsMenu());
    name.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      void this.configureView();
    });
    if (this.conflicts.length > 0) {
      const c = bar.createEl("button", { cls: "tabulae-bar-item tabulae-bar-conflict", text: tn("bar.conflicts", this.conflicts.length), attr: { "aria-label": t("command.conflicts") } });
      c.addEventListener("click", () => void this.resolveConflicts());
    }
    const total = rowCount(table);
    const shown = this.proj.shown.length;
    const matched = this.proj.matched;
    const count = shown < matched ? t("bar.rows_limited", { shown, matched }) : shown === total ? tn("bar.rows", total) : t("bar.rows_filtered", { shown, total });
    // Como no Bases, a contagem só informa; o limite está em "Configurar visualização" (D-072).
    bar.createSpan({ cls: "tabulae-bar-count", text: count });
    const view = this.readView();
    if (view.groupBy) {
      bar.createSpan({ cls: "tabulae-bar-item", text: t("bar.group", { column: view.groupBy.property, dir: view.groupBy.direction === "DESC" ? "↓" : "↑" }) });
      const clear = bar.createEl("button", { cls: "tabulae-bar-clear", text: "×", attr: { "aria-label": t("command.clear_group") } });
      clear.addEventListener("click", () => this.clearGroup());
    }
    bar.createDiv({ cls: "tabulae-bar-spacer" });
    // Grupos e Propriedades abrem menus suspensos presos ao botão (D-070); o botão
    // redesenhado com o menu aberto continua marcado.
    const groups = bar.createEl("button", { cls: "tabulae-bar-labeled", attr: { "aria-label": t("command.groups"), "data-tabulae-dropdown": "groups" } });
    groups.toggleClass("is-active", openDropdownKey() === "groups");
    setIcon(groups.createSpan({ cls: "tabulae-bar-icon-span" }), "group");
    groups.createSpan({ text: t("bar.groups") });
    groups.addEventListener("click", () => void this.groupsDialog());
    const properties = bar.createEl("button", { cls: "tabulae-bar-labeled", attr: { "aria-label": t("columns.title"), "data-tabulae-dropdown": "columns" } });
    properties.toggleClass("is-active", openDropdownKey() === "columns");
    setIcon(properties.createSpan({ cls: "tabulae-bar-icon-span" }), "list");
    properties.createSpan({ text: t("columns.title") });
    properties.addEventListener("click", () => void this.columnsMenu());
    bar = this.barTail;
    if (view.filter !== null) {
      const f = bar.createSpan({ cls: "tabulae-bar-item", text: t("bar.filter", { text: filterSummary(view.filter) }) });
      const clear = bar.createEl("button", { cls: "tabulae-bar-clear", text: "×", attr: { "aria-label": t("command.clear_filter") } });
      clear.addEventListener("click", () => this.clearFilter());
      f.addEventListener("click", () => void this.editFilter());
    }
    if (view.sort.length > 0) {
      bar.createSpan({ cls: "tabulae-bar-item", text: t("bar.sort", { text: view.sort.map((k) => `${k.column} ${k.values ? "≡" : k.desc ? "↓" : "↑"}`).join(", ") }) });
      const clear = bar.createEl("button", { cls: "tabulae-bar-clear", text: "×", attr: { "aria-label": t("command.clear_sort") } });
      clear.addEventListener("click", () => this.clearSort());
    }
  }

  // ----- gravação: o que a tela faz com cada resultado -----

  private async afterWrite(r: WriteResult, typed: string, reloadOnSuccess = true): Promise<void> {
    if (r.kind === "committed" || r.kind === "already") {
      this.hideBanner();
      if (reloadOnSuccess || r.kind === "already") await this.reload();
    } else if (r.kind === "refused" && r.code === "fields_changed") {
      // O cabeçalho mudou por fora: relê para a grade mostrar as colunas de agora (D-034).
      await this.reload();
      this.showBanner(t("banner.refused", { reason: errorText(r.code, r.message), typed: r.typed || typed }));
    } else if (r.kind === "refused") {
      this.showBanner(r.typed || typed ? t("banner.refused", { reason: errorText(r.code, r.message), typed: r.typed || typed }) : t("banner.refused_plain", { reason: errorText(r.code, r.message) }));
    } else if (r.kind === "error") {
      this.showBanner(t("banner.write_failed", { reason: errorText(r.code, r.message), typed: r.typed || typed }));
    } else if (r.kind === "unknown") {
      this.showBanner(t("banner.unknown_outcome"));
    }
    this.schedulePaint();
  }

  /**
   * O cabeçalho mudou por fora e a gravação foi recusada (D-034): relê e
   * oferece gravar o valor numa coluna de agora, numa coluna nova com o nome
   * antigo, ou deixá-lo na faixa, como a escolha das cópias de conflito (D-038).
   */
  private async pointToColumn(key: string, column: string, value: CellValue, before: string[]): Promise<void> {
    const typed = valueText(value);
    await this.reload();
    const session = this.session;
    const table = session?.table;
    const row = table ? table.keys.indexOf(key) : -1;
    if (!session || !table || row < 0) {
      this.showBanner(t("banner.refused", { reason: errorText("row_gone", key), typed }));
      return;
    }
    const columns = columnChoices(before, table.columns, column);
    const current = (c: string) => cellSource(table, row, table.columns.indexOf(c));
    const choice = await chooseSide(this.app, t("fields_changed.title", { column }), [
      ...columns.map((c) => ({ label: t("fields_changed.into", { column: c }), value: t("fields_changed.values", { now: current(c), typed }) })),
      ...(table.columns.includes(column) ? [] : [{ label: t("fields_changed.recreate", { column }), value: typed }]),
    ]);
    if (choice === null || session !== this.session) {
      this.showBanner(t("fields_changed.kept", { column, typed }));
      return;
    }
    const target = choice < columns.length ? columns[choice]! : column;
    const r = await session.edit(key, target, value);
    if (r.kind === "choose") await this.resolveChoice(r.choice.column, r.choice.theirs, r.choice.mine, () => session.writeChosen(r.choice));
    else await this.afterWrite(r, typed);
    this.gridEl.focus();
  }

  /** A escolha da mesclagem (SIN-02): o valor da pessoa ou o do arquivo. */
  private async resolveChoice(column: string, theirs: string, mine: CellValue, writeMine: () => Promise<WriteResult>): Promise<void> {
    const choice = await chooseSide(this.app, t("merge.title", { column }), [
      { label: t("merge.mine"), value: valueText(mine) },
      { label: t("merge.theirs"), value: theirs },
    ]);
    if (choice === 0) await this.afterWrite(await writeMine(), valueText(mine));
    else if (choice === 1) {
      this.hideBanner();
      await this.reload();
    } else this.showBanner(t("merge.kept", { typed: valueText(mine) }));
    this.gridEl.focus();
  }

  /** Recusado o desfazer de uma célula: oferecer reverter ao valor de antes (SIN-05). */
  private async offerRevert(op: OwnOperation, code: string, message: string): Promise<void> {
    const table = this.table();
    const row = table ? table.keys.indexOf(op.key) : -1;
    const col = table ? table.columns.indexOf(op.column) : -1;
    const current = table && row >= 0 && col >= 0 ? cellSource(table, row, col) : "";
    const ok = await confirm(
      this.app,
      t("undo.refused_title"),
      [errorText(code, message), t("undo.revert_line", { column: op.column, key: op.key, current, before: valueText(op.before) })],
      t("undo.revert_action"),
    );
    if (ok && this.session) await this.afterWrite(await this.session.revert(op), valueText(op.before));
    this.gridEl.focus();
  }

  private warnIfFiltered(r: WriteResult): void {
    if (r.kind !== "committed" || !r.ref) return;
    const table = this.table();
    const row = table ? table.refs.indexOf(r.ref) : -1;
    if (row >= 0 && this.proj && !this.proj.rows.includes(row)) new Notice(t("view.row_filtered"));
  }

  /** O rótulo de uma linha pela ref (o histórico): o da tabela, se ela ainda está; senão, o que a ref diz. */
  private labelOfRef(csvPath: string, ref: string): string {
    const table = this.table();
    const row = table ? table.refs.indexOf(ref) : -1;
    return table && row >= 0 ? table.titles[row]! : rowKey(csvPath, ref).key;
  }

  /** Vai à linha pela chave ou, se não há, pelo nome (a linha de nome repetido tem chave #N, D-047). */
  private focusKey(key: string): void {
    const table = this.table();
    const byKey = table ? table.keys.indexOf(key) : -1;
    const row = byKey >= 0 || !table ? byKey : table.titles.indexOf(key);
    const at = row >= 0 && this.proj ? this.proj.rows.indexOf(row) : -1;
    if (at >= 0) this.setActive({ row: at, col: this.active.col });
    else if (row >= 0) new Notice(t("view.row_filtered"));
  }

  private writable(): boolean {
    if (!this.locked) return true;
    this.showBanner(t("banner.locked", { lock: this.lockName() }));
    return false;
  }

  private lockName(): string {
    return this.file ? `.~lock.${basename(this.file.path)}#` : "";
  }

  private async checkLock(): Promise<void> {
    if (!this.file) return;
    const dir = dirname(this.file.path);
    const path = dir === "." ? this.lockName() : `${dir}/${this.lockName()}`;
    const locked = await this.app.vault.adapter.exists(path);
    if (locked === this.locked) return;
    this.locked = locked;
    if (locked) this.showBanner(t("banner.locked", { lock: this.lockName() }));
    else this.hideBanner();
    this.schedulePaint();
  }

  // ----- posições da tela e do arquivo -----

  private table(): Table | null {
    return this.session?.table ?? null;
  }

  /**
   * Os cartões (a visualização Cards do Bases, D-054): a capa, o título (o nome,
   * ou a primeira coluna num CSV sem nome) e uma linha por coluna mostrada; só as
   * fileiras que aparecem são desenhadas.
   */
  private paintCards(table: Table, proj: Projection, view: ViewConfig): void {
    const named = table.named;
    const props = named ? proj.columns : proj.columns.slice(1);
    const titleColumn = named ? null : (proj.columns[0] ?? null);
    const image = view.image ?? null;
    const imageColumn = image === null ? null : (proj.columns.find((c) => c.name === image) ?? this.anyColumn(image));
    const metrics = cardMetrics(this.gridEl.clientWidth, { cardSize: view.cardSize ?? CARD_DEFAULTS.cardSize, image: imageColumn !== null, imageAspectRatio: view.imageAspectRatio ?? CARD_DEFAULTS.imageAspectRatio }, 1 + props.length);
    const { bands, height, bandOfRow } = this.bandsFor(proj, `cards:${metrics.perRow}:${metrics.cardHeight}`, () => cardBands(proj.lines, proj.rows.length, metrics.perRow, metrics.cardHeight));
    this.cards = { bands, bandOfRow, metrics };
    this.spacerEl.style.height = `${height}px`;
    this.spacerEl.style.width = "100%";
    this.gridEl.setAttr("aria-rowcount", String(proj.rows.length));
    const top = this.gridEl.scrollTop;
    const heightOf = (b: Band) => (b.kind === "group" ? CARD_CSS.groupHeight : metrics.cardHeight + CARD_CSS.gap);
    const range = visibleBands(bands, top - metrics.cardHeight, top + this.gridEl.clientHeight + metrics.cardHeight, heightOf);
    for (let b = range.first; b <= range.last; b++) {
      const band = bands[b]!;
      if (band.kind === "group") {
        this.paintBandGroup(proj, band.group, band.top);
        continue;
      }
      for (let k = 0; k < band.count; k++) {
        const index = band.first + k;
        const row = proj.rows[index]!;
        const card = this.spacerEl.createDiv({ cls: "tabulae-card", attr: { "data-card": String(index), role: "button", "aria-label": table.titles[row]! } });
        card.style.top = `${band.top}px`;
        card.style.left = `${CARD_CSS.pad + k * (metrics.cardWidth + CARD_CSS.gap)}px`;
        card.style.width = `${metrics.cardWidth}px`;
        card.style.height = `${metrics.cardHeight}px`;
        if (index === this.active.row) card.addClass("is-active");
        if (this.changed.has(table.keys[row]!)) card.addClass("is-changed");
        if (imageColumn) {
          const cover = card.createDiv({ cls: "tabulae-card-cover" });
          cover.style.height = `${metrics.coverHeight}px`;
          const source = coverImage(this.coverValue(table, row, imageColumn));
          if (source) paintCover(this.app, cover, source, table.csvPath, view.imageFit === "contain");
        }
        const body = card.createDiv({ cls: "tabulae-card-body" });
        body.createDiv({ cls: "tabulae-card-title", text: titleColumn ? this.shownText(table, row, titleColumn) : table.titles[row]! });
        for (const column of props) {
          const line = body.createDiv({ cls: "tabulae-card-prop", attr: { title: column.name } });
          const picture = column.formula >= 0 ? this.formulaImage(row, column.formula) : null;
          const items = column.file >= 0 ? listOf(table, row, column.file) : undefined;
          if (picture) renderImage(this.app, line, picture, "");
          else if (items) renderList(this.app, line, items, table.csvPath);
          else line.setText(this.shownText(table, row, column));
        }
      }
    }
  }

  /**
   * A lista (a visualização List do Bases, D-055): cada linha é um item com o
   * marcador (o traço, o número no grupo, ou nada) e os valores não vazios: o
   * nome e as colunas mostradas, na mesma linha com o separador, ou, com
   * indentProperties, o primeiro valor no item e os outros como subitens.
   */
  private paintList(table: Table, proj: Projection, view: ViewConfig): void {
    const markers = view.markers ?? LIST_DEFAULTS.markers;
    const indent = view.indentProperties === true;
    const separator = view.separator ?? LIST_DEFAULTS.separator;
    const parts = (row: number): { text: string; image: ImageSource | null; column: string; items?: string[] }[] => {
      const out: { text: string; image: ImageSource | null; column: string; items?: string[] }[] = [];
      if (table.named && table.titles[row] !== "") out.push({ text: table.titles[row]!, image: null, column: t("grid.key_named") });
      for (const column of proj.columns) {
        const image = column.formula >= 0 ? this.formulaImage(row, column.formula) : null;
        const text = this.shownText(table, row, column);
        const items = column.file >= 0 ? listOf(table, row, column.file) : undefined;
        if (image || (items ? items.length > 0 : text !== "")) out.push({ text, image, column: column.name, ...(items ? { items } : {}) });
      }
      return out;
    };
    const count = (index: number) => (indent ? parts(proj.rows[index]!).length : 1);
    // Indentada, a altura de cada item depende dos valores dele: conta uma vez por projeção, não a cada quadro.
    const { bands, height, bandOfRow } = this.bandsFor(proj, `list:${indent}`, () => listBands(proj.lines, proj.rows.length, count));
    this.cards = { bands, bandOfRow, metrics: { perRow: 1, cardWidth: 0, cardHeight: LIST_CSS.lineHeight, coverHeight: 0 } };
    this.spacerEl.style.height = `${height}px`;
    this.spacerEl.style.width = "100%";
    this.gridEl.setAttr("aria-rowcount", String(proj.rows.length));
    const top = this.gridEl.scrollTop;
    const heightOf = (b: Band) => (b.kind === "group" ? CARD_CSS.groupHeight : (b.height ?? LIST_CSS.lineHeight) + LIST_CSS.gap);
    const range = visibleBands(bands, top - LIST_CSS.lineHeight, top + this.gridEl.clientHeight + LIST_CSS.lineHeight, heightOf);
    const marker = (el: HTMLElement, n: number) => {
      if (markers === "bullet") el.createSpan({ cls: "tabulae-list-marker", text: "-" });
      else if (markers === "number") el.createSpan({ cls: "tabulae-list-marker", text: `${n}.` });
    };
    for (let b = range.first; b <= range.last; b++) {
      const band = bands[b]!;
      if (band.kind === "group") {
        this.paintBandGroup(proj, band.group, band.top);
        continue;
      }
      const row = proj.rows[band.first]!;
      const item = this.spacerEl.createDiv({ cls: "tabulae-list-item", attr: { "data-card": String(band.first), role: "button", "aria-label": table.titles[row]! } });
      item.style.top = `${band.top}px`;
      item.style.height = `${band.height}px`;
      if (band.first === this.active.row) item.addClass("is-active");
      if (this.changed.has(table.keys[row]!)) item.addClass("is-changed");
      const values = parts(row);
      const put = (el: HTMLElement, p: (typeof values)[number]) => {
        const span = el.createSpan({ cls: "tabulae-list-value", attr: { title: p.column } });
        if (p.image) renderImage(this.app, span, p.image, "");
        else if (p.items) renderList(this.app, span, p.items, table.csvPath);
        else span.setText(p.text);
      };
      const first = item.createDiv({ cls: "tabulae-list-line" });
      marker(first, band.n ?? 1);
      if (indent) {
        if (values[0]) put(first, values[0]);
        for (const p of values.slice(1)) {
          const sub = item.createDiv({ cls: "tabulae-list-line tabulae-list-sub" });
          sub.createSpan({ cls: "tabulae-list-marker", text: "-" });
          put(sub, p);
        }
      } else {
        values.forEach((p, i) => {
          if (i > 0) first.createSpan({ cls: "tabulae-list-separator", text: separator });
          put(first, p);
        });
      }
    }
  }

  /** As faixas dos cartões ou da lista, calculadas uma vez por projeção e por forma (a rolagem só as lê). */
  private bandsFor(proj: Projection, shape: string, compute: () => { bands: Band[]; height: number; bandOfRow: number[] }): { bands: Band[]; height: number; bandOfRow: number[] } {
    const cached = this.bandCache;
    if (cached && cached.proj === proj && cached.shape === shape) return cached.layout;
    const layout = compute();
    this.bandCache = { proj, shape, layout };
    return layout;
  }

  /** O cabeçalho de um grupo nos cartões e na lista (o clique recolhe ou abre). */
  private paintBandGroup(proj: Projection, group: number, top: number): void {
    const g = proj.groups![group]!;
    const el = this.spacerEl.createDiv({ cls: "tabulae-card-group", attr: { "data-group": String(group), role: "button", "aria-expanded": String(!g.collapsed) } });
    el.style.top = `${top}px`;
    el.createSpan({ cls: "tabulae-group-chevron", text: g.collapsed ? "▸" : "▾" });
    el.createSpan({ text: this.groupLabel(g.key) });
    el.createSpan({ cls: "tabulae-group-count", text: String(g.size) });
  }

  /** O seguir nas janelas de opções (D-061): ligar já leva ao fim. */
  private followOption(): FollowOption {
    return {
      on: this.readView().follow === true,
      change: (on) => {
        if (on) this.followOnOpen = true;
        this.editView((v) => setFollow(v, on));
      },
    };
  }

  /**
   * Seguir (DEC-66, D-061): com a visualização seguindo, a grade abre no fim e,
   * enquanto está no fim, acompanha as linhas novas, como um chat; rolar para
   * cima pausa, voltar ao fim retoma, e editar uma célula pausa. A célula
   * ativa nunca muda. No kanban, não há seguir.
   */
  private shouldFollow(view: ViewConfig): boolean {
    if (view.follow !== true || view.type === "kanban" || this.editorEl !== null) return false;
    if (this.followOnOpen) return true;
    const el = this.gridEl;
    return el.scrollHeight - el.clientHeight - el.scrollTop <= FOLLOW_SLACK;
  }

  /** O grupo da coluna do kanban sob a posição x da tela. */
  private groupAtX(clientX: number): number | null {
    if (!this.kanban) return null;
    const x = clientX - this.gridEl.getBoundingClientRect().left + this.gridEl.scrollLeft;
    const width = this.columnWidth();
    const column = this.kanban.columns.find((c) => x >= c.left && x <= c.left + width);
    return column ? column.group : null;
  }

  /**
   * Os outros CSVs que as fórmulas citam (DEC-67, D-066): cada nome achado
   * pela regra de links do Obsidian e lido pela leitura compartilhada; o
   * que muda no outro CSV relê e recalcula. Enquanto lê, ou sem o arquivo,
   * o nome não tem tabela (a fórmula dá #REF!).
   */
  private externals(formulas: readonly string[]): ReadonlyMap<string, Table | null> {
    const out = new Map<string, Table | null>();
    const file = this.file;
    if (!file) return out;
    for (const name of citedTables(formulas)) {
      const target = resolveCsv(this.app, name, file.path);
      const path = target ? this.host.absolutePath(target) : null;
      let entry = this.external.get(name);
      if (!entry || entry.path !== path) {
        entry?.unsubscribe();
        const fresh: ExternalEntry = { path, table: null, unsubscribe: () => {} };
        if (path) {
          const load = () =>
            this.host.readCache().get(path).then(
              (t) => {
                if (this.external.get(name) !== fresh) return;
                fresh.table = t;
                this.refresh();
              },
              () => {},
            );
          fresh.unsubscribe = this.host.readCache().subscribe(path, () => void load());
          void load();
        }
        this.external.set(name, fresh);
        entry = fresh;
      }
      out.set(name, entry.table);
    }
    return out;
  }

  private dropExternals(): void {
    for (const e of this.external.values()) e.unsubscribe();
    this.external.clear();
  }

  private columnWidth(): number {
    return this.readView().columnWidth ?? KANBAN_DEFAULTS.columnWidth;
  }

  /**
   * O kanban (a visualização Kanban do Bases, D-056): uma coluna por grupo, com
   * os cartões; arrastar um cartão para outra coluna grava o valor dela na
   * coluna do agrupamento (um record.edit, com desfazer). Sem agrupamento, um
   * aviso com o botão de agrupar.
   */
  private paintKanban(table: Table, proj: Projection, view: ViewConfig): void {
    this.spacerEl.style.width = "100%";
    if (!proj.lines || !view.groupBy) {
      this.spacerEl.style.height = "100%";
      const box = this.spacerEl.createDiv({ cls: "tabulae-kanban-placeholder" });
      box.createDiv({ text: t("kanban.needs_group") });
      const b = box.createEl("button", { text: t("command.group_by_pick"), cls: "mod-cta" });
      b.addEventListener("click", () => void this.groupByPick());
      return;
    }
    const named = table.named;
    const props = named ? proj.columns : proj.columns.slice(1);
    const titleColumn = named ? null : (proj.columns[0] ?? null);
    const image = view.image ?? null;
    const imageColumn = image === null ? null : (proj.columns.find((c) => c.name === image) ?? this.anyColumn(image));
    const width = view.columnWidth ?? KANBAN_DEFAULTS.columnWidth;
    const layout = kanbanLayout(proj.lines, width, imageColumn !== null, view.imageAspectRatio ?? KANBAN_DEFAULTS.imageAspectRatio, 1 + props.length);
    this.kanban = { columns: layout.columns, cardHeight: layout.cardHeight };
    this.spacerEl.style.width = `${layout.width}px`;
    this.spacerEl.style.height = `${layout.height}px`;
    this.gridEl.setAttr("aria-rowcount", String(proj.rows.length));
    const top = this.gridEl.scrollTop;
    const left = this.gridEl.scrollLeft;
    const step = layout.cardHeight + KANBAN_CSS.gap;
    const body = KANBAN_CSS.pad + KANBAN_CSS.headerHeight;
    const firstVisible = Math.max(0, Math.floor((top - body) / step) - 1);
    const lastVisible = Math.ceil((top + this.gridEl.clientHeight - body) / step) + 1;
    for (const column of layout.columns) {
      if (column.left + width < left || column.left > left + this.gridEl.clientWidth) continue;
      const g = proj.groups![column.group]!;
      const col = this.spacerEl.createDiv({ cls: "tabulae-kanban-column", attr: { "data-drop": String(column.group) } });
      col.style.left = `${column.left}px`;
      col.style.width = `${width}px`;
      col.style.top = `${KANBAN_CSS.pad}px`;
      col.style.height = `${layout.height - 2 * KANBAN_CSS.pad}px`;
      const head = this.spacerEl.createDiv({ cls: "tabulae-kanban-header" });
      head.style.left = `${column.left}px`;
      head.style.width = `${width}px`;
      head.style.top = `${Math.max(KANBAN_CSS.pad, top)}px`;
      head.createSpan({ cls: "tabulae-kanban-title", text: this.groupLabel(g.key) });
      head.createSpan({ cls: "tabulae-group-count", text: String(g.size) });
      // Mover e esconder a coluna passam à ordem manual, como no Bases (D-057).
      for (const [icon, label, action] of [
        ["chevron-left", "kanban.move_left", () => this.moveColumnGroup(column.group, -1)],
        ["chevron-right", "kanban.move_right", () => this.moveColumnGroup(column.group, 1)],
        ["eye-off", "kanban.hide", () => this.hideColumnGroup(column.group)],
      ] as [string, string, () => void][]) {
        const b = head.createEl("button", { cls: "tabulae-kanban-action clickable-icon", attr: { "aria-label": t(label), title: t(label) } });
        setIcon(b, icon);
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          action();
        });
      }
      for (let i = Math.max(0, firstVisible); i < Math.min(column.count, lastVisible); i++) {
        const index = column.first + i;
        const row = proj.rows[index]!;
        const card = this.spacerEl.createDiv({ cls: "tabulae-card tabulae-kanban-card", attr: { "data-card": String(index), role: "button", draggable: String(!this.locked), "aria-label": table.titles[row]! } });
        card.style.top = `${body + i * step}px`;
        card.style.left = `${column.left + KANBAN_CSS.columnPad}px`;
        card.style.width = `${layout.cardWidth}px`;
        card.style.height = `${layout.cardHeight}px`;
        if (index === this.active.row) card.addClass("is-active");
        if (this.changed.has(table.keys[row]!)) card.addClass("is-changed");
        card.addEventListener("dragstart", (e) => {
          e.dataTransfer?.setData("text/plain", table.titles[row]!);
          if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
          this.dragging = { key: table.keys[row]!, from: column.group };
        });
        card.addEventListener("dragend", () => (this.dragging = null));
        if (imageColumn) {
          const cover = card.createDiv({ cls: "tabulae-card-cover" });
          cover.style.height = `${layout.coverHeight}px`;
          const source = coverImage(this.coverValue(table, row, imageColumn));
          if (source) paintCover(this.app, cover, source, table.csvPath, view.imageFit === "contain");
        }
        const inner = card.createDiv({ cls: "tabulae-card-body" });
        inner.createDiv({ cls: "tabulae-card-title", text: titleColumn ? this.shownText(table, row, titleColumn) : table.titles[row]! });
        for (const p of props) {
          const line = inner.createDiv({ cls: "tabulae-card-prop", attr: { title: p.name } });
          const picture = p.formula >= 0 ? this.formulaImage(row, p.formula) : null;
          const items = p.file >= 0 ? listOf(table, row, p.file) : undefined;
          if (picture) renderImage(this.app, line, picture, "");
          else if (items) renderList(this.app, line, items, table.csvPath);
          else line.setText(this.shownText(table, row, p));
        }
      }
    }
  }

  /** Move a coluna do kanban: a ordem de agora vira a ordem manual, com a coluna no lugar novo (D-057). */
  private moveColumnGroup(group: number, by: number): void {
    const keys = (this.proj?.groups ?? []).map((g) => g.key);
    const to = group + by;
    if (to < 0 || to >= keys.length) return;
    keys.splice(to, 0, keys.splice(group, 1)[0]!);
    this.editView((v) => setGroupOrder(v, keys.map((k) => (k === "" ? null : k))));
  }

  /** Esconde a coluna do kanban: a ordem manual fica sem ela (D-057). */
  private hideColumnGroup(group: number): void {
    const keys = (this.proj?.groups ?? []).map((g) => g.key).filter((_, i) => i !== group);
    this.editView((v) => setGroupOrder(v, keys.map((k) => (k === "" ? null : k))));
  }

  /** Solta um cartão numa coluna do kanban: grava o valor do grupo (D-056). */
  private async dropOnGroup(group: number): Promise<void> {
    const drag = this.dragging;
    this.dragging = null;
    if (!drag || drag.from === group) return;
    await this.moveToGroup(drag.key, group);
  }

  /** Grava o valor do grupo na coluna do agrupamento; o grupo sem valor esvazia (D-056). */
  private async moveToGroup(key: string, group: number): Promise<void> {
    const table = this.table();
    const view = this.readView();
    const g = this.proj?.groups?.[group];
    if (!table || !view.groupBy || !g) return;
    const property = view.groupBy.property;
    if (!table.columns.includes(property)) {
      this.showBanner(t("kanban.not_writable", { column: property }));
      return;
    }
    const row = table.keys.indexOf(key);
    if (row < 0) return;
    const value = typedValue(g.key, false) ?? null;
    const r = await this.editCell(row, property, value);
    if (r?.kind === "committed") this.focusKey(key);
  }

  /** "Mover para a coluna…": o arrastar pelo teclado (D-056). */
  async moveToColumn(): Promise<void> {
    const table = this.table();
    const proj = this.proj;
    if (!table || !proj?.groups || !this.kanban) return;
    const row = this.tableRow(this.active.row);
    if (row === undefined) return;
    const items = proj.groups.map((g, i) => ({ i, text: this.groupLabel(g.key) }));
    const picked = await pick(this.app, t("kanban.move_to"), items, (x) => x.text);
    if (picked) await this.moveToGroup(table.keys[row]!, picked.i);
  }

  /** O teclado próprio do kanban: as setas andam na coluna e entre as colunas; Enter abre a janela da linha (D-056). */
  private kanbanKey(e: KeyboardEvent): boolean {
    const k = this.kanban!;
    const row = this.active.row;
    const ci = k.columns.findIndex((c) => row >= c.first && row < c.first + c.count);
    const at = ci < 0 ? 0 : row - k.columns[ci]!.first;
    const goColumn = (to: number) => {
      for (let i = to; i >= 0 && i < k.columns.length; i += to > ci ? 1 : -1) {
        const c = k.columns[i]!;
        if (c.count > 0) return this.setActive({ row: c.first + Math.min(at, c.count - 1), col: 0 });
      }
    };
    const column = k.columns[ci];
    if (e.key === "ArrowDown" && column && at + 1 < column.count) this.setActive({ row: row + 1, col: 0 });
    else if (e.key === "ArrowUp" && column && at > 0) this.setActive({ row: row - 1, col: 0 });
    else if (e.key === "ArrowRight") goColumn(ci + 1);
    else if (e.key === "ArrowLeft") goColumn(ci - 1);
    else if (e.key === "Enter" || e.key === "F2") void this.editRow();
    else return false;
    return true;
  }

  /** Uma coluna que a visualização esconde, para a capa (a capa pode vir de uma coluna escondida, como no Bases). */
  private anyColumn(name: string): DisplayColumn | null {
    const table = this.table();
    if (!table) return null;
    const file = table.columns.indexOf(name);
    const formula = file < 0 ? this.formulas().findIndex((f) => f.name === name) : -1;
    return file < 0 && formula < 0 ? null : { name, file, formula, width: 0 };
  }

  /** O valor da capa: a lista como lista (vale o primeiro item); a coluna de fórmula pelo texto calculado. */
  private coverValue(table: Table, row: number, column: DisplayColumn): string | string[] {
    if (column.formula >= 0) {
      const v = this.sheet?.value(row, column.formula);
      return v?.kind === "image" ? v.source : this.formulaText(row, column.formula);
    }
    return column.file < 0 ? "" : (listOf(table, row, column.file) ?? table.values[column.file]![row]!);
  }

  /** O teclado próprio dos cartões e da lista: as setas andam pelos cartões; Enter abre a janela da linha (D-054). */
  private cardKey(e: KeyboardEvent): boolean {
    const cards = this.cards!;
    const count = this.proj!.rows.length;
    const go = (row: number) => this.setActive({ row: Math.max(0, Math.min(count - 1, row)), col: 0 });
    const row = this.active.row;
    const band = cards.bands[cards.bandOfRow[row] ?? -1];
    const column = band && band.kind === "cards" ? row - band.first : 0;
    const rowIn = (b: number, col: number) => {
      for (let i = b; i >= 0 && i < cards.bands.length; ) {
        const x = cards.bands[i]!;
        if (x.kind === "cards") return x.first + Math.min(col, x.count - 1);
        i += b > (cards.bandOfRow[row] ?? 0) ? 1 : -1;
      }
      return row;
    };
    if (e.key === "ArrowRight") go(row + 1);
    else if (e.key === "ArrowLeft") go(row - 1);
    else if (e.key === "ArrowDown") go(rowIn((cards.bandOfRow[row] ?? 0) + 1, column));
    else if (e.key === "ArrowUp") go(rowIn((cards.bandOfRow[row] ?? 0) - 1, column));
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(count - 1);
    else if (e.key === "Enter" || e.key === "F2") void this.editRow();
    else return false;
    return true;
  }

  /** O menu de um cartão: as ações da linha e da visualização (D-054). */
  private openCardMenu(e: MouseEvent | null): void {
    this.showMenu(new Menu(), e, [
      [
        ["command.edit_row", "file-pen-line", () => this.editRow()],
        ["command.add_row", "plus", () => this.addRow()],
        ["command.rename_row", "pencil", () => this.renameRow()],
      ],
      ...((this.readView().type === "kanban" ? [[["command.move_to_column", "move-horizontal", () => this.moveToColumn()]]] : []) as [string, string, () => unknown][][]),
      [["command.delete_row", "trash-2", () => this.deleteRow()]],
      [
        ["command.undo", "undo-2", () => this.undo()],
        ["command.redo", "redo-2", () => this.redo()],
      ],
    ]);
  }

  /**
   * Os grupos (o menu Group do Bases, D-057): a coluna, a ordem (crescente,
   * decrescente ou manual) e, na manual, quais grupos aparecem e em que ordem.
   */
  async groupsDialog(): Promise<void> {
    const table = this.table();
    if (!table || this.toggledClosed("groups")) return;
    const columns = [...table.columns, ...this.formulas().map((f) => f.name)];
    const state = () => {
      const view = this.readView();
      const proj = this.proj;
      const shown = (proj?.groups ?? []).map((g) => ({ key: g.key, size: g.size, visible: true }));
      const hidden = (proj?.unlisted ?? []).map((g) => ({ key: g.key, size: g.size, visible: false }));
      return {
        property: view.groupBy?.property ?? null,
        mode: (view.groupOrder ? "MANUAL" : (view.groupBy?.direction ?? "ASC")) as "ASC" | "DESC" | "MANUAL",
        groups: view.groupOrder ? [...shown, ...hidden] : shown,
      };
    };
    await askGroups(this.barButton("groups"), columns, state, (change) => {
      if (change.kind === "property") {
        this.clearFolds();
        this.editView((v) => setGroupBy(v, change.property === null ? null : { property: change.property, direction: v.groupBy?.direction ?? "ASC" }));
      } else if (change.kind === "mode") {
        this.editView((v) => {
          if (!v.groupBy) return;
          if (change.mode === "MANUAL") {
            // Como o Bases: a ordem manual começa da lista que havia antes, ou vazia.
            if (!v.groupOrder) setGroupOrder(v, this.removedGroupOrder ?? []);
            this.removedGroupOrder = null;
          } else {
            if (v.groupOrder) this.removedGroupOrder = [...v.groupOrder];
            setGroupOrder(v, null);
            setGroupBy(v, { property: v.groupBy.property, direction: change.mode });
          }
        });
      } else this.editView((v) => setGroupOrder(v, change.order.map((k) => (k === "" ? null : k))));
    }, (key) => this.groupLabel(key));
  }

  /** Agrupa por uma coluna escolhida na lista (nos cartões não há coluna ativa). */
  async groupByPick(): Promise<void> {
    const table = this.table();
    if (!table) return;
    const columns = [...table.columns, ...this.formulas().map((f) => f.name)];
    const picked = await pick(this.app, t("group.pick"), columns, (c) => c);
    if (!picked) return;
    this.clearFolds();
    this.editView((v) => setGroupBy(v, { property: picked, direction: "ASC" }));
  }

  /** O cabeçalho de um grupo (o groupBy do Bases): o valor e quantas linhas; o clique recolhe ou abre (D-052). */
  private paintGroup(proj: Projection, index: number, line: number, left: number, width: number, cRange: { first: number; last: number }): void {
    const group = proj.groups![index]!;
    const el = this.spacerEl.createDiv({ cls: "tabulae-row tabulae-group", attr: { role: "row", "aria-rowindex": String(line + 2), "aria-expanded": String(!group.collapsed) } });
    el.style.top = `${HEADER_H + line * this.rowH}px`;
    el.style.height = `${this.rowH}px`;
    el.style.width = `${KEY_W + width}px`;
    // Com o rodapé, cada grupo mostra o resumo dele nas colunas (P-29, D-057); o rótulo fica na coluna do nome.
    const summary = this.footerTexts.size > 0 ? this.groupFooters(index) : null;
    const label = el.createDiv({ cls: `tabulae-cell tabulae-group-label${summary ? " has-summary" : ""}`, attr: { role: "rowheader", "data-group": String(index) } });
    label.style.left = `${left}px`;
    if (summary) {
      for (let c = cRange.first; c <= cRange.last; c++) {
        const column = proj.columns[c]!;
        const text = summary.get(column.name);
        if (text === undefined) continue;
        const cell = el.createDiv({ cls: "tabulae-cell tabulae-group-summary", attr: { role: "gridcell", "aria-colindex": String(c + 2) } });
        cell.style.left = `${KEY_W + proj.prefix[c]!}px`;
        cell.style.width = `${column.width}px`;
        cell.setText(text);
      }
    }
    label.createSpan({ cls: "tabulae-group-chevron", text: group.collapsed ? "▸" : "▾" });
    label.createSpan({ text: this.groupLabel(group.key) });
    label.createSpan({ cls: "tabulae-group-count", text: String(group.size) });
  }

  /** O valor do grupo como a célula o mostra (a lista em itens, não em JSON); o grupo sem valor, "(sem valor)". */
  private groupLabel(key: string): string {
    if (key === "") return t("group.empty");
    const list = parseListText(key);
    return list ? list.join(", ") : key;
  }

  /** Põe o foco na busca da barra (o Search do Bases: filtra as linhas, D-052). */
  focusRowSearch(): void {
    this.rowSearchEl.focus();
    this.rowSearchEl.select();
  }

  /** Agrupa pela coluna ativa, em ordem crescente, ou inverte a ordem se já agrupa por ela (D-052). */
  groupByColumn(): void {
    const column = this.activeColumn();
    if (!column) return;
    if (this.readView().groupBy?.property !== column.name) this.clearFolds();
    this.editView((view) => {
      const same = view.groupBy?.property === column.name;
      setGroupBy(view, { property: column.name, direction: same && view.groupBy?.direction === "ASC" ? "DESC" : "ASC" });
    });
  }

  clearGroup(): void {
    this.clearFolds();
    this.editView((view) => setGroupBy(view, null));
  }

  /** Recolhe ou abre um grupo; a escolha vale só nesta tela (D-052). */
  toggleGroup(index: number): void {
    const key = this.proj?.groups?.[index]?.key;
    if (key === undefined) return;
    const folds = this.folds();
    if (folds.has(key)) folds.delete(key);
    else folds.add(key);
    this.saveFolds();
    this.refresh();
  }

  /** Os grupos recolhidos da visualização aberta, lidos do armazenamento local na primeira vez (D-060). */
  private folds(): Set<string> {
    const path = this.file?.path ?? "";
    if (this.foldStore?.path !== path) {
      const names = this.file ? viewOrder(this.csv()) : [];
      const stored = readFolds(this.app.loadLocalStorage(FOLDS_PREFIX + path), names);
      this.foldStore = { path, byView: Object.fromEntries(Object.entries(stored).map(([n, keys]) => [n, new Set(keys)])) };
    }
    return (this.foldStore.byView[this.viewName] ??= new Set());
  }

  private saveFolds(): void {
    if (!this.file || !this.foldStore) return;
    this.app.saveLocalStorage(FOLDS_PREFIX + this.file.path, writeFolds(this.foldStore.byView));
  }

  /** Trocar a coluna do agrupamento abre todos os grupos. */
  private clearFolds(): void {
    this.folds().clear();
    this.saveFolds();
  }

  /**
   * Recolhe ou abre o grupo da linha ativa, pelo teclado (P-31, D-060). Ao
   * recolher, a linha ativa passa à primeira linha mostrada depois do grupo
   * (ou à última antes dele).
   */
  toggleActiveGroup(): void {
    const proj = this.proj;
    if (!proj?.lines || !proj.lineOf || this.readView().type === "kanban") return;
    const line = proj.lineOf[this.active.row];
    if (line === undefined) return;
    let g = -1;
    for (let l = line; l >= 0; l--) if (proj.lines[l]! < 0) { g = -proj.lines[l]! - 1; break; }
    if (g < 0) return;
    this.toggleGroup(g);
    this.activateNearGroup(g);
  }

  /** Depois de recolher ou abrir o grupo g: a primeira linha dele, ou a mais perto. */
  private activateNearGroup(g: number): void {
    const lines = this.proj?.lines;
    if (!lines) return;
    const head = lines.indexOf(-(g + 1));
    if (head < 0) return;
    let row = lines.slice(head + 1).find((x) => x >= 0);
    if (row === undefined) row = [...lines.slice(0, head)].reverse().find((x) => x >= 0);
    if (row !== undefined) this.setActive({ row, col: this.active.col });
  }

  /** "Recolher ou abrir grupos…": a lista dos grupos, com recolher e abrir todos (P-31, D-060). */
  async foldGroups(): Promise<void> {
    const proj = this.proj;
    if (!proj?.groups || this.readView().type === "kanban") return;
    type Item = { kind: "all"; collapse: boolean } | { kind: "group"; index: number };
    const items: Item[] = [{ kind: "all", collapse: true }, { kind: "all", collapse: false }, ...proj.groups.map((_, index) => ({ kind: "group" as const, index }))];
    const text = (item: Item) => {
      if (item.kind === "all") return t(item.collapse ? "group.collapse_all" : "group.expand_all");
      const g = proj.groups![item.index]!;
      return `${g.collapsed ? "▸" : "▾"} ${this.groupLabel(g.key)} (${g.size})`;
    };
    const picked = await pick(this.app, t("group.fold_pick"), items, text);
    if (!picked) return;
    if (picked.kind === "group") {
      this.toggleGroup(picked.index);
      this.activateNearGroup(picked.index);
      return;
    }
    const folds = this.folds();
    folds.clear();
    if (picked.collapse) for (const g of proj.groups) folds.add(g.key);
    this.saveFolds();
    this.refresh();
  }

  private shownRows(): number {
    return this.proj?.rows.length ?? 0;
  }

  private totalRows(): number {
    return this.proj ? this.shownRows() + (this.draft ? 1 : 0) : 0;
  }

  /** As linhas da tela: as de dados, os cabeçalhos dos grupos e o rascunho (D-052). */
  private totalLines(): number {
    if (!this.proj) return 0;
    return (this.proj.lines?.length ?? this.proj.rows.length) + (this.draft ? 1 : 0);
  }

  /** A linha da tela de uma posição em proj.rows (o rascunho vem depois da última). */
  private lineOfRow(row: number): number {
    const p = this.proj;
    if (!p || !p.lineOf || !p.lines) return row;
    return row < p.lineOf.length ? p.lineOf[row]! : p.lines.length;
  }

  private isDraftRow(row: number): boolean {
    return this.draft && this.proj !== null && row === this.shownRows();
  }

  /** A linha da tabela na posição da tela; undefined no rascunho ou fora. */
  private tableRow(row: number): number | undefined {
    return this.proj?.rows[row];
  }

  private activeColumn(): DisplayColumn | undefined {
    return this.proj?.columns[this.active.col];
  }

  private cellSourceAt(row: number, column: DisplayColumn | undefined): string {
    const table = this.table();
    if (!table || !column || column.file < 0) return "";
    return cellSource(table, row, column.file);
  }

  private rowLabel(table: Table, row: number): string {
    if (table.named) return table.titles[row]!;
    const preview = table.values.slice(0, LIST_PREVIEW).map((col) => col[row]).filter((v) => v).join(" · ");
    return `${table.titles[row]} — ${preview}`;
  }

  private clampActive(): void {
    const cols = this.proj?.columns.length ?? 0;
    this.active = {
      row: Math.min(this.active.row, Math.max(0, this.totalRows() - 1)),
      col: Math.min(this.active.col, Math.max(0, cols - 1)),
    };
  }

  private scheduleReload(): void {
    if (this.reloadTimer !== null) window.clearTimeout(this.reloadTimer);
    this.reloadDelay = nextDelay(this.reloadDelay);
    this.reloadTimer = window.setTimeout(() => {
      this.reloadTimer = null;
      this.reloadDelay = null;
      void this.reload();
    }, this.reloadDelay);
  }

  private showBanner(text: string): void {
    this.bannerEl.setText(text);
    this.bannerEl.setAttr("role", "alert");
    this.bannerEl.show();
  }

  private hideBanner(): void {
    if (this.locked) {
      this.bannerEl.setText(t("banner.locked", { lock: this.lockName() }));
      return;
    }
    this.bannerEl.hide();
    this.bannerEl.setText("");
  }

  // ----- desenho -----

  private schedulePaint(): void {
    if (this.frame) return;
    this.frame = window.requestAnimationFrame(() => {
      this.frame = 0;
      this.paintNow();
    });
  }

  private paintNow(): void {
    const table = this.table();
    const proj = this.proj;
    // Nunca tirar o editor do DOM: tirar o campo com foco dispara o blur, que
    // fecha a edição e grava o que foi digitado até ali (L-05).
    for (const child of Array.from(this.spacerEl.children)) if (child !== this.editorEl) child.remove();
    this.gridEl.toggleClass("is-locked", this.locked);
    if (!table || !proj) {
      this.flushPaint();
      return;
    }
    const rows = this.totalRows();
    const cols = proj.columns.length;
    const width = proj.prefix[cols]!;
    const view = this.readView();
    this.gridEl.toggleClass("is-cards", view.type === "cards" || view.type === "list" || view.type === "kanban");
    this.kanban = null;
    if (view.type === "kanban") {
      this.cards = null;
      this.paintKanban(table, proj, view);
      this.flushPaint();
      return;
    }
    if (view.type === "cards" || view.type === "list") {
      if (view.type === "cards") this.paintCards(table, proj, view);
      else this.paintList(table, proj, view);
      this.flushPaint();
      return;
    }
    this.cards = null;
    this.gridEl.setAttr("aria-rowcount", String(rows + 1));
    this.gridEl.setAttr("aria-colcount", String(cols + 1));
    this.gridEl.setAttr("aria-readonly", String(this.locked));
    const lineCount = this.totalLines();
    this.rowH = ROW_H * rowHeightFactor(view.rowHeight);
    this.gridEl.toggleClass("is-tall-rows", this.rowH > ROW_H);
    this.spacerEl.style.height = `${HEADER_H + lineCount * this.rowH + (this.footerTexts.size > 0 ? ROW_H : 0)}px`;
    this.spacerEl.style.width = `${KEY_W + width}px`;
    const top = this.gridEl.scrollTop;
    const left = this.gridEl.scrollLeft;
    const rRange = visibleRange(top, Math.max(0, this.gridEl.clientHeight - HEADER_H), this.rowH, lineCount, OVERSCAN);
    const cRange = visibleRangeBy(left, Math.max(0, this.gridEl.clientWidth - KEY_W), proj.prefix, 1);

    const header = this.spacerEl.createDiv({ cls: "tabulae-row tabulae-header", attr: { role: "row", "aria-rowindex": "1" } });
    header.style.top = `${top}px`;
    header.style.width = `${KEY_W + width}px`;
    const corner = header.createDiv({ cls: "tabulae-cell tabulae-key", attr: { role: "columnheader", "aria-colindex": "1" } });
    corner.style.left = `${left}px`;
    corner.setText(table.named ? t("grid.key_named") : t("grid.key_line"));
    for (let c = cRange.first; c <= cRange.last; c++) {
      const column = proj.columns[c]!;
      const sort = view.sort.find((k) => k.column === column.name);
      const h = header.createDiv({
        cls: "tabulae-cell",
        attr: { role: "columnheader", "aria-colindex": String(c + 2), "data-header": String(c), ...(sort && !sort.values ? { "aria-sort": sort.desc ? "descending" : "ascending" } : {}) },
      });
      h.style.left = `${KEY_W + proj.prefix[c]!}px`;
      h.style.width = `${column.width}px`;
      h.setText(column.name + (sort ? (sort.values ? " ≡" : sort.desc ? " ↓" : " ↑") : ""));
      if (column.formula >= 0) {
        h.addClass("is-formula");
        const def = this.formulas()[column.formula];
        h.setAttr("title", t("formula.hint", { formula: def ? this.localized(def.formula) : "" }));
      } else if (column.file < 0) {
        h.addClass("is-intent");
        h.setAttr("title", t("column.intent_hint"));
        h.createSpan({ cls: "tabulae-sr", text: t("column.intent_hint") });
      }
      if (this.newColumns.has(column.name)) {
        h.addClass("is-new");
        h.createSpan({ cls: "tabulae-sr", text: t("column.new_sr") });
      }
      h.createDiv({ cls: "tabulae-resize", attr: { "data-resize": String(c), "aria-hidden": "true" } });
    }

    for (let line = rRange.first; line <= rRange.last; line++) {
      const at = proj.lines ? (line < proj.lines.length ? proj.lines[line]! : this.shownRows()) : line;
      if (at < 0) {
        this.paintGroup(proj, -at - 1, line, left, width, cRange);
        continue;
      }
      const r = at;
      const draft = this.isDraftRow(r);
      const row = draft ? -1 : proj.rows[r]!;
      const key = draft ? "" : table.keys[row]!;
      const rowEl = this.spacerEl.createDiv({ cls: "tabulae-row", attr: { role: "row", "aria-rowindex": String(line + 2) } });
      rowEl.style.top = `${HEADER_H + line * this.rowH}px`;
      if (this.rowH !== ROW_H) rowEl.style.height = `${this.rowH}px`;
      rowEl.style.width = `${KEY_W + width}px`;
      const changed = !draft && this.changed.has(key);
      if (changed) rowEl.addClass("is-changed");
      if (draft) rowEl.addClass("is-draft");
      const keyEl = rowEl.createDiv({ cls: "tabulae-cell tabulae-key", attr: { role: "rowheader", "aria-colindex": "1" } });
      keyEl.style.left = `${left}px`;
      keyEl.setText(draft ? t("grid.draft_key") : table.titles[row]!);
      if (changed) keyEl.createSpan({ cls: "tabulae-sr", text: t("cell.changed_outside") });
      for (let c = cRange.first; c <= cRange.last; c++) {
        const column = proj.columns[c]!;
        const typed = draft ? undefined : this.inflight.get(cellId(key, column.name));
        const pending = typed !== undefined || (!draft && this.session?.isPending(key, column.name) === true);
        const cell = rowEl.createDiv({
          cls: "tabulae-cell",
          attr: { role: "gridcell", "aria-colindex": String(c + 2), id: this.domId(r, c), "data-row": String(r), "data-col": String(c) },
        });
        cell.style.left = `${KEY_W + proj.prefix[c]!}px`;
        cell.style.width = `${column.width}px`;
        if (column.formula >= 0) {
          const image = draft ? null : this.formulaImage(row, column.formula);
          if (image) renderImage(this.app, cell, image, "");
          else cell.setText(draft ? "" : this.formulaText(row, column.formula));
          cell.addClass("is-formula");
        } else {
          const items = draft || typed !== undefined || column.file < 0 ? undefined : listOf(table, row, column.file);
          if (items) renderList(this.app, cell, items, table.csvPath);
          else cell.setText(draft || column.file < 0 ? (typed ?? "") : (typed ?? table.values[column.file]![row]!));
          if (column.file < 0) cell.addClass("is-intent");
        }
        if (r === this.active.row && c === this.active.col) {
          cell.addClass("is-active");
          cell.setAttr("aria-selected", "true");
        }
        if (pending) {
          cell.addClass("is-pending");
          cell.createSpan({ cls: "tabulae-sr", text: t("cell.pending") });
        }
        if (!draft && column.file >= 0 && isList(table, row, column.file)) {
          cell.addClass("is-list");
          cell.createSpan({ cls: "tabulae-sr", text: t("cell.list") });
        }
      }
    }
    if (this.footerTexts.size > 0) {
      const footerTop = top + Math.max(HEADER_H, this.gridEl.clientHeight - ROW_H);
      const footer = this.spacerEl.createDiv({ cls: "tabulae-row tabulae-footer", attr: { role: "row", "aria-rowindex": String(lineCount + 2) } });
      footer.style.top = `${footerTop}px`;
      footer.style.width = `${KEY_W + width}px`;
      const label = footer.createDiv({ cls: "tabulae-cell tabulae-key", attr: { role: "rowheader", "aria-colindex": "1" } });
      label.style.left = `${left}px`;
      label.setText(t("footer.sr"));
      for (let c = cRange.first; c <= cRange.last; c++) {
        const column = proj.columns[c]!;
        const text = this.footerTexts.get(column.name);
        if (text === undefined) continue;
        const cell = footer.createDiv({ cls: "tabulae-cell", attr: { role: "gridcell", "aria-colindex": String(c + 2) } });
        cell.style.left = `${KEY_W + proj.prefix[c]!}px`;
        cell.style.width = `${column.width}px`;
        cell.setText(text);
      }
    }
    if (this.isEmptyCsv(table) && !this.draft) {
      const empty = this.spacerEl.createDiv({ cls: "tabulae-empty" });
      empty.style.top = `${HEADER_H}px`;
      empty.setText(t("grid.empty_csv"));
    }
    const activeVisible = this.active.row >= rRange.first && this.active.row <= rRange.last && this.active.col >= cRange.first && this.active.col <= cRange.last;
    if (rows > 0 && cols > 0 && activeVisible) this.gridEl.setAttr("aria-activedescendant", this.domId(this.active.row, this.active.col));
    else this.gridEl.removeAttribute("aria-activedescendant");
    this.flushPaint();
  }

  private flushPaint(): void {
    const resolvers = this.paintResolvers;
    this.paintResolvers = [];
    for (const resolve of resolvers) resolve();
  }

  private domId(row: number, col: number): string {
    return `${this.uid}-r${row}-c${col}`;
  }

  private setActive(cell: Cell): void {
    this.active = cell;
    if (this.kanban) {
      const k = this.kanban;
      const column = k.columns.find((c) => cell.row >= c.first && cell.row < c.first + c.count);
      if (column) {
        const top = KANBAN_CSS.pad + KANBAN_CSS.headerHeight + (cell.row - column.first) * (k.cardHeight + KANBAN_CSS.gap);
        if (top < this.gridEl.scrollTop + KANBAN_CSS.headerHeight) this.gridEl.scrollTop = Math.max(0, top - KANBAN_CSS.headerHeight - KANBAN_CSS.pad);
        else if (top + k.cardHeight > this.gridEl.scrollTop + this.gridEl.clientHeight) this.gridEl.scrollTop = top + k.cardHeight + KANBAN_CSS.gap - this.gridEl.clientHeight;
        if (column.left < this.gridEl.scrollLeft) this.gridEl.scrollLeft = column.left - KANBAN_CSS.pad;
        else if (column.left + this.columnWidth() > this.gridEl.scrollLeft + this.gridEl.clientWidth) this.gridEl.scrollLeft = column.left + this.columnWidth() + KANBAN_CSS.pad - this.gridEl.clientWidth;
      }
      this.paintNow();
      return;
    }
    if (this.cards) {
      const band = this.cards.bands[this.cards.bandOfRow[cell.row] ?? -1];
      if (band) {
        const top = band.top - CARD_CSS.gap;
        const bottom = band.top + (band.kind === "cards" && band.height !== undefined ? band.height : this.cards.metrics.cardHeight) + CARD_CSS.gap;
        if (top < this.gridEl.scrollTop) this.gridEl.scrollTop = top;
        else if (bottom > this.gridEl.scrollTop + this.gridEl.clientHeight) this.gridEl.scrollTop = bottom - this.gridEl.clientHeight;
      }
      this.paintNow();
      return;
    }
    const prefix = this.proj?.prefix ?? [0];
    this.gridEl.scrollTop = scrollToShow(this.lineOfRow(cell.row), this.gridEl.scrollTop, Math.max(this.rowH, this.gridEl.clientHeight - HEADER_H), this.rowH);
    this.gridEl.scrollLeft = scrollToShowBy(cell.col, this.gridEl.scrollLeft, Math.max(DEFAULT_WIDTH, this.gridEl.clientWidth - KEY_W), prefix);
    this.paintNow();
  }

  // ----- mouse e teclado -----

  private onClick(e: MouseEvent): void {
    const group = (e.target as HTMLElement).closest("[data-group]");
    if (group instanceof HTMLElement) {
      this.toggleGroup(Number(group.dataset.group));
      return;
    }
    const card = (e.target as HTMLElement).closest("[data-card]");
    if (card instanceof HTMLElement) {
      // O clique no cartão abre a janela da linha (DEC-53).
      this.setActive({ row: Number(card.dataset.card), col: 0 });
      this.gridEl.focus();
      void this.editRow();
      return;
    }
    const cell = cellAt(e);
    if (!cell) return;
    this.setActive(cell);
    this.gridEl.focus();
  }

  /**
   * O duplo clique pela posição lógica: o primeiro clique redesenha a grade, e
   * o dblclick do navegador não junta cliques em elementos diferentes (L-06).
   * No cabeçalho, a alça da borda direita começa o arraste da largura.
   */
  private onMouseDown(e: MouseEvent): void {
    if (e.button !== 0 || this.editorEl) return;
    const handle = (e.target as HTMLElement).closest("[data-resize]");
    if (handle instanceof HTMLElement) {
      const column = this.proj?.columns[Number(handle.dataset.resize)];
      if (column) {
        e.preventDefault();
        this.resize = { column: column.name, startX: e.clientX, startWidth: column.width };
      }
      return;
    }
    const cell = cellAt(e);
    if (!cell) return;
    const now = performance.now();
    const last = this.lastClick;
    this.lastClick = { ...cell, at: now };
    if (last && last.row === cell.row && last.col === cell.col && now - last.at < DOUBLE_CLICK_MS) {
      e.preventDefault();
      this.lastClick = null;
      this.setActive(cell);
      this.startEdit(null);
    }
  }

  private onResizeMove(e: MouseEvent): void {
    const r = this.resize;
    if (!r || !this.proj) return;
    const column = this.proj.columns.find((c) => c.name === r.column);
    if (!column) return;
    // Durante o arraste, só a projeção muda; a configuração é gravada no fim.
    column.width = Math.max(RESIZE_HANDLE * 4, r.startWidth + e.clientX - r.startX);
    this.proj.prefix = [0];
    for (const c of this.proj.columns) this.proj.prefix.push(this.proj.prefix[this.proj.prefix.length - 1]! + c.width);
    this.schedulePaint();
  }

  private onResizeEnd(): void {
    const r = this.resize;
    if (!r) return;
    this.resize = null;
    const width = this.proj?.columns.find((c) => c.name === r.column)?.width;
    if (width !== undefined && width !== r.startWidth) this.editView((view) => setWidth(view, r.column, width));
  }

  private onSearchKey(e: KeyboardEvent): void {
    if (e.key === "Enter") {
      this.searchText = this.searchInput.value;
      this.findAgain(e.shiftKey);
    } else if (e.key === "Escape") {
      this.searchEl.hide();
      this.gridEl.focus();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }

  /**
   * O teclado da grade: primeiro o próprio do tipo (a tabela, os cartões e a
   * lista, o kanban), depois o comum, que vale igual em todo tipo (D-077).
   */
  private onKey(e: KeyboardEvent): void {
    if (this.editorEl || !this.table() || !this.proj) return;
    const own = this.kanban ? this.kanbanKey(e) : this.cards ? this.cardKey(e) : this.tableKey(e);
    if (!own && !this.commonKey(e)) return;
    e.preventDefault();
    e.stopPropagation();
  }

  /** As teclas de todo tipo de visualização: as mesmas ações dos comandos (GRD-01, D-077). */
  private commonKey(e: KeyboardEvent): boolean {
    const ctrl = e.ctrlKey || e.metaKey;
    const lower = e.key.toLowerCase();
    if (ctrl && (e.key === "+" || e.key === "=")) void this.addRow();
    else if (ctrl && e.key === "-") void this.deleteRow();
    else if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
      if (this.cards || this.kanban) this.openCardMenu(null);
      else this.openMenu(null);
    } else if (ctrl && lower === "z" && !e.shiftKey) void this.undo();
    else if (ctrl && (lower === "y" || (lower === "z" && e.shiftKey))) void this.redo();
    else if (ctrl && lower === "g") void this.gotoRow();
    else if (ctrl && lower === "f") this.openSearch();
    else if (e.key === "F3") this.findAgain(e.shiftKey);
    else return false;
    return true;
  }

  /** O teclado próprio da tabela: andar, editar a célula, copiar, colar, esvaziar (GRD-01). */
  private tableKey(e: KeyboardEvent): boolean {
    const proj = this.proj!;
    const ctrl = e.ctrlKey || e.metaKey;
    const nav = navKey(e);
    const lower = e.key.toLowerCase();
    if (e.key === "Tab" && proj.columns.length === 0) void this.insertColumn();
    else if (nav) {
      const pageRows = Math.max(1, Math.floor((this.gridEl.clientHeight - HEADER_H) / this.rowH) - 1);
      this.setActive(move(this.active, nav, { rows: this.totalRows(), cols: proj.columns.length, pageRows }));
    } else if (ctrl && lower === "d") void this.copyAbove();
    else if (ctrl && lower === "c") void this.copyCell();
    else if (ctrl && lower === "v") void this.paste();
    else if (e.key === "Delete") void this.emptyCell();
    else if (e.key === "Enter" || e.key === "F2") this.startEdit(null);
    else if (e.key.length === 1 && !ctrl && !e.altKey) this.startEdit(e.key);
    else return false;
    return true;
  }

  private showMenu(menu: Menu, e: MouseEvent | null, groups: [string, string, () => unknown][][]): void {
    groups.forEach((group, i) => {
      if (i > 0) menu.addSeparator();
      for (const [key, icon, action] of group) menu.addItem((item) => item.setTitle(t(key)).setIcon(icon).onClick(() => void action()));
    });
    if (e) menu.showAtMouseEvent(e);
    else {
      const cell = this.gridEl.querySelector(".tabulae-cell.is-active")?.getBoundingClientRect() ?? this.gridEl.getBoundingClientRect();
      menu.showAtPosition({ x: cell.left, y: cell.bottom });
    }
  }

  /** O menu da grade (botão direito, tecla de menu ou Shift+F10): as mesmas ações dos comandos. */
  private openMenu(e: MouseEvent | null): void {
    if (!this.session?.table) return;
    // Grupos: a linha; a célula; a coluna e a visualização (L-09); apagar (linha e
    // coluna juntas, mesmo ícone); desfazer.
    this.showMenu(new Menu(), e, [
      [
        ["command.add_row", "plus", () => this.addRow()],
        ["command.rename_row", "pencil", () => this.renameRow()],
        ["command.edit_row", "file-pen-line", () => this.editRow()],
      ],
      [
        ["command.empty_cell", "eraser", () => this.emptyCell()],
        ["command.copy_cell", "copy", () => this.copyCell()],
        ["command.paste", "clipboard-paste", () => this.paste()],
        ["command.fill_series", "list-ordered", () => this.fillSeries()],
        ...((this.activeColumn()?.formula ?? -1) >= 0 ? [["command.full_value", "binary", () => this.showFullValue()] as [string, string, () => unknown]] : []),
        ["command.copy_above", "arrow-down", () => this.copyAbove()],
        ["command.filter_by_cell", "filter", () => this.filterColumn(true)],
      ],
      [
        ["command.column_menu", "columns-3", () => this.openColumnMenu(null)],
        ["command.insert_column", "between-vertical-start", () => this.insertColumn()],
      ],
      [
        ["command.delete_row", "trash-2", () => this.deleteRow()],
        ["command.rename_column", "pencil", () => this.renameColumn()],
        ["command.delete_column", "trash-2", () => this.deleteColumn()],
      ],
      [
        ["command.undo", "undo-2", () => this.undo()],
        ["command.redo", "redo-2", () => this.redo()],
      ],
    ]);
  }

  /** O menu do cabeçalho (botão direito no cabeçalho, ou pelo menu da célula). */
  private openColumnMenu(e: MouseEvent | null): void {
    if (!this.activeColumn()) return;
    this.showMenu(new Menu(), e, [
      [
        ["command.sort_asc", "arrow-up-narrow-wide", () => this.sortBy(false, false)],
        ["command.sort_desc", "arrow-down-wide-narrow", () => this.sortBy(true, false)],
        ["command.sort_add_asc", "list-plus", () => this.sortBy(false, true)],
        ["command.sort_values", "list-ordered", () => this.sortByValues()],
        ["command.clear_sort", "x", () => this.clearSort()],
      ],
      [
        ["command.filter_column", "filter", () => this.filterColumn(false)],
        ["command.edit_filter", "braces", () => this.editFilter()],
        ["command.clear_filter", "filter-x", () => this.clearFilter()],
      ],
      [["command.group_by", "group", () => this.groupByColumn()]],
      [
        ["command.move_column_left", "arrow-left", () => this.moveColumnBy(-1)],
        ["command.move_column_right", "arrow-right", () => this.moveColumnBy(1)],
        ["command.widen_column", "unfold-horizontal", () => this.resizeColumnBy(WIDTH_STEP)],
        ["command.narrow_column", "fold-horizontal", () => this.resizeColumnBy(-WIDTH_STEP)],
        ["command.hide_column", "eye-off", () => this.hideColumn()],
        ["command.show_all_columns", "eye", () => this.showAllColumns()],
      ],
      [
        ["command.insert_column", "between-vertical-start", () => this.insertColumn()],
        ["command.new_formula_column", "sigma", () => this.newFormulaColumn()],
        ...(this.activeColumn()?.formula ?? -1) >= 0 ? [["command.edit_formula", "function-square", () => this.editFormula()] as [string, string, () => unknown]] : [],
        ["command.edit_footer", "panel-bottom", () => this.editFooter()],
        ["command.rename_column", "pencil", () => this.renameColumn()],
        ["command.delete_column", "trash-2", () => this.deleteColumn()],
      ],
    ]);
  }

  /** Abre o editor na célula ativa; initial substitui o conteúdo (digitar começa a editar). */
  private startEdit(initial: string | null): void {
    const table = this.table();
    const proj = this.proj;
    if (!table || !proj || this.totalRows() === 0 || proj.columns.length === 0 || !this.writable()) return;
    const { row, col } = this.active;
    const draft = this.isDraftRow(row);
    const tableRow = draft ? -1 : proj.rows[row]!;
    const column = proj.columns[col]!;
    if (column.formula >= 0) {
      void this.editFormula();
      return;
    }
    const list = !draft && column.file >= 0 && isList(table, tableRow, column.file);
    const key = draft ? "" : table.keys[tableRow]!;
    const label = draft ? t("grid.draft_key") : table.titles[tableRow]!;
    const current = draft ? "" : (this.inflight.get(cellId(key, column.name)) ?? this.cellSourceAt(tableRow, column));
    const input = createEl("input", { cls: "tabulae-editor", attr: { type: "text", "aria-label": t(list ? "editor.label_list" : "editor.label", { column: column.name, key: label }) } });
    input.value = initial ?? current;
    input.style.top = `${HEADER_H + this.lineOfRow(row) * this.rowH}px`;
    input.style.left = `${KEY_W + proj.prefix[col]!}px`;
    input.style.width = `${column.width}px`;
    this.editorEl = input;
    this.spacerEl.appendChild(input);
    input.focus();
    if (initial === null) input.select();
    else input.setSelectionRange(input.value.length, input.value.length);
    const finish = (commit: boolean, after: NavKey | null): void => {
      if (this.editorEl !== input) return;
      this.editorEl = null;
      input.remove();
      this.gridEl.focus();
      if (commit && input.value !== current) this.commitText(tableRow, column.name, input.value, list);
      if (after) this.setActive(move(this.active, after, { rows: this.totalRows(), cols: proj.columns.length, pageRows: 1 }));
      else this.paintNow();
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") finish(true, "down");
      else if (e.key === "Tab") finish(true, e.shiftKey ? "left" : "right");
      else if (e.key === "Escape") finish(false, null);
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    input.addEventListener("blur", () => finish(true, null));
  }

  /** A célula digitada grava pela regra única do texto digitado (D-076). */
  private commitText(row: number, column: string, text: string, list: boolean): void {
    const value = typedValue(text, list);
    if (value === undefined) this.showBanner(t("banner.list_invalid", { typed: text }));
    else void this.editCell(row, column, value);
  }
}

function filterSummary(filter: Filter): string {
  if ("all" in filter) return filter.all.map(filterSummary).join(" ∧ ");
  if ("any" in filter) return `(${filter.any.map(filterSummary).join(" ∨ ")})`;
  if ("not" in filter) return `¬${filterSummary(filter.not)}`;
  if (isComparison(filter)) return `${filter.field} ${t(`filter.op.${filter.op}`)} ${filter.op === "exists" ? "" : String(filter.value)}`.trim();
  return "";
}

function cellAt(e: MouseEvent): Cell | null {
  const target = (e.target as HTMLElement).closest("[data-row]");
  if (!(target instanceof HTMLElement)) return null;
  return { row: Number(target.dataset.row), col: Number(target.dataset.col) };
}

function headerAt(e: MouseEvent): number | null {
  const target = (e.target as HTMLElement).closest("[data-header]");
  return target instanceof HTMLElement ? Number(target.dataset.header) : null;
}

function cellId(key: string, column: string): string {
  return `${key}\u0000${column}`;
}

function navKey(e: KeyboardEvent): NavKey | null {
  const ctrl = e.ctrlKey || e.metaKey;
  switch (e.key) {
    case "Tab": return e.shiftKey ? "left" : "right";
    case "ArrowUp": return ctrl ? "edgeUp" : "up";
    case "ArrowDown": return ctrl ? "edgeDown" : "down";
    case "ArrowLeft": return ctrl ? "edgeLeft" : "left";
    case "ArrowRight": return ctrl ? "edgeRight" : "right";
    case "Home": return ctrl ? "docStart" : "home";
    case "End": return ctrl ? "docEnd" : "end";
    case "PageUp": return "pageUp";
    case "PageDown": return "pageDown";
    default: return null;
  }
}
