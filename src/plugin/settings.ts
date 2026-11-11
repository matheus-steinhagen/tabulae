/**
 * src/plugin/settings.ts
 *
 * O QUE É
 * As configurações por máquina (o caminho do incisa) e a tela de
 * configurações do plugin.
 *
 * POR QUE EXISTE
 * O caminho do incisa é da máquina, não da vault: a vault vai a outras
 * máquinas pelo Syncthing com o .obsidian junto (DEC-11, ARQ-02). Por isso
 * fica no armazenamento local do Obsidian, nunca no data.json (D-012).
 *
 * CONTRATO
 * - incisaPath(app) devolve o caminho guardado ou o padrão
 *   ~/.local/bin/incisa; setIncisaPath(app, caminho) guarda (vazio volta ao
 *   padrão).
 * - incisaEnv(vaultBase) devolve o ambiente do incisa: numa vault de teste
 *   (com o marcador TEST_VAULT_MARKER na raiz), XDG_STATE_HOME aponta para
 *   <vault>/.incisa-state, isolado do estado real (D-015); senão, dentro do
 *   Flatpak (FLATPAK_ID presente), para ~/.local/state, o mesmo estado do
 *   incisa do Alfred (D-016); fora dos dois, o ambiente fica como está.
 * - SettingsTab mostra o campo e o botão de diagnóstico, que chama
 *   plugin.diagnose().
 *
 * DEPENDÊNCIAS
 * Pode importar: plugin/locale
 * Não pode importar: grid/table
 *
 * TESTES
 * Sem teste automático (depende do Obsidian); aceite da fase 2, item 3.
 *
 * REFERÊNCIAS
 * Especificação, seção 2.2, item 3. D-012, D-015, D-016.
 *
 * NOTAS PARA IA
 * O plugin roda dentro do Flatpak do Obsidian: o caminho precisa existir lá
 * dentro (a pasta pessoal é visível; /usr é a do runtime do Flatpak).
 * O Flatpak troca o XDG_STATE_HOME por ~/.var/app/<id>/.local/state
 * (sondagem da fase 2); sem a correção do incisaEnv, o histórico e o desfazer
 * do incisa ficariam partidos entre o Obsidian e o Alfred.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): a chave do armazenamento local é "tabularium-incisa-path".
 *   Por quê: o loadLocalStorage já separa por vault. Status: ativa.
 */

import { App, PluginSettingTab, Setting, type Plugin } from "obsidian";
import { homedir } from "node:os";
import { join } from "node:path";
import { existsSync } from "node:fs";
import { t } from "./locale.js";

const KEY = "tabularium-incisa-path";

export function defaultIncisaPath(): string {
  return join(homedir(), ".local", "bin", "incisa");
}

export function incisaPath(app: App): string {
  const stored = app.loadLocalStorage(KEY);
  return typeof stored === "string" && stored.trim() !== "" ? stored : defaultIncisaPath();
}

export function setIncisaPath(app: App, path: string): void {
  app.saveLocalStorage(KEY, path.trim() === "" ? null : path.trim());
}

export const TEST_VAULT_MARKER = ".tabularium-vault-de-teste";

export function incisaEnv(vaultBase: string | null): NodeJS.ProcessEnv {
  if (vaultBase && existsSync(join(vaultBase, TEST_VAULT_MARKER))) return { ...process.env, XDG_STATE_HOME: join(vaultBase, ".incisa-state") };
  if (!process.env.FLATPAK_ID) return process.env;
  return { ...process.env, XDG_STATE_HOME: join(homedir(), ".local", "state") };
}

export interface DiagnosablePlugin extends Plugin {
  diagnose(): Promise<void>;
}

export class SettingsTab extends PluginSettingTab {
  constructor(app: App, private readonly owner: DiagnosablePlugin) {
    super(app, owner);
  }

  display(): void {
    this.containerEl.empty();
    new Setting(this.containerEl)
      .setName(t("settings.incisa_path.name"))
      .setDesc(t("settings.incisa_path.desc", { default: defaultIncisaPath() }))
      .addText((text) =>
        text
          .setPlaceholder(defaultIncisaPath())
          .setValue(incisaPath(this.app) === defaultIncisaPath() ? "" : incisaPath(this.app))
          .onChange((value) => setIncisaPath(this.app, value)),
      )
      .addButton((button) => button.setButtonText(t("settings.diagnose")).onClick(() => void this.owner.diagnose()));
  }
}
