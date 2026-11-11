/**
 * src/probe/main.ts
 *
 * O QUE É
 * O plugin de sondagem, descartável (id tabularium-sondagem): registra num
 * arquivo os eventos que o Obsidian entrega, para responder o que só o
 * Obsidian real responde.
 *
 * POR QUE EXISTE
 * A ARQ-04 e a F-05 perguntam: o modify chega quando o incisa, uma
 * regravação no lugar ou uma troca de arquivo (Syncthing, LibreOffice)
 * mudam o CSV? O onExternalSettingsChange chega quando o data.json é
 * trocado? A prévia de página (hover-link) dispara sobre um link de .csv?
 * As respostas viram a fonte F-06, e o plugin é apagado depois (D-013).
 *
 * CONTRATO
 * - Ao carregar, cria .tabularium-sondagem.jsonl na raiz da vault (se não
 *   existir) e grava o próprio data.json, para que exista o que trocar.
 * - Cada evento vira uma linha JSON: { at, source: "probe", event, ... },
 *   com o caminho e o stat (mtime, tamanho) quando há arquivo.
 * - O comando "marcar" grava uma linha "mark" com um número crescente, para
 *   separar os passos do roteiro.
 * - Não registra .csv (convive com o plugin principal).
 *
 * DEPENDÊNCIAS
 * Pode importar: plugin/locale
 * Não pode importar: plugin/main, plugin/gridView
 *
 * TESTES
 * Sem teste automático: é a própria sondagem (aceite da fase 2, item 4).
 *
 * REFERÊNCIAS
 * Especificação, seção 2.8. D-013.
 *
 * NOTAS PARA IA
 * O nome do comando vem do mesmo locale do plugin principal (D-011), mesmo
 * neste plugin descartável.
 * O evento hover-link não está nos tipos do Obsidian; é registrado pelo
 * on(nome) genérico do Workspace.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): o stat é lido do disco no próprio evento. Por quê:
 *   mostra se o Obsidian entrega o evento antes ou depois de o arquivo
 *   terminar de ser trocado. Status: ativa.
 */

import { Plugin, TFile, type TAbstractFile } from "obsidian";
import { t } from "../plugin/locale.js";

const LOG = ".tabularium-sondagem.jsonl";

export default class ProbePlugin extends Plugin {
  private marks = 0;

  async onload(): Promise<void> {
    const adapter = this.app.vault.adapter;
    if (!(await adapter.exists(LOG))) await adapter.write(LOG, "");
    await this.saveData({ savedAt: new Date().toISOString() });
    await this.log("probe.loaded", { obsidian: navigator.userAgent });
    for (const name of ["create", "modify", "delete"] as const) {
      this.registerEvent(this.app.vault.on(name as "modify", (file: TAbstractFile) => void this.logFile(`vault.${name}`, file)));
    }
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => void this.logFile("vault.rename", file, { oldPath })));
    this.registerEvent(this.app.workspace.on("file-open", (file) => void this.log("workspace.file-open", { path: file?.path ?? null })));
    this.registerEvent(
      this.app.workspace.on("hover-link" as "quit", (...args: unknown[]) => {
        const info = (args[0] ?? {}) as Record<string, unknown>;
        void this.log("workspace.hover-link", { source: info.source, linktext: info.linktext, sourcePath: info.sourcePath });
      }),
    );
    this.addCommand({
      id: "mark",
      name: t("probe.mark"),
      callback: () => void this.log("mark", { n: ++this.marks }),
    });
  }

  async onExternalSettingsChange(): Promise<void> {
    await this.log("plugin.onExternalSettingsChange", { data: await this.loadData() });
  }

  private async logFile(event: string, file: TAbstractFile, extra: Record<string, unknown> = {}): Promise<void> {
    if (file.path === LOG) return;
    const stat = file instanceof TFile ? await this.app.vault.adapter.stat(file.path) : null;
    await this.log(event, { path: file.path, mtime: stat?.mtime ?? null, size: stat?.size ?? null, ...extra });
  }

  private async log(event: string, payload: Record<string, unknown>): Promise<void> {
    await this.app.vault.adapter.append(LOG, JSON.stringify({ at: new Date().toISOString(), source: "probe", event, ...payload }) + "\n");
  }
}
