/**
 * src/plugin/configStore.ts
 *
 * O QUE É
 * A configuração da vault no disco: lê o data.json do plugin, grava as
 * mudanças depois de 500 ms sem mudança nova, confere antes de gravar se o
 * arquivo mudou por fora ou se o Syncthing deixou uma cópia de conflito, e
 * relê quando o Obsidian avisa que o arquivo mudou.
 *
 * POR QUE EXISTE
 * A configuração viaja pelo Syncthing (DEC-11); "o último vence" apagaria a
 * mudança da outra máquina sem a pessoa ver (VIS-04, D-021). As regras da
 * forma ficam em view/config; aqui ficam o disco e as escolhas da pessoa.
 *
 * CONTRATO
 * - load() lê e valida; as entradas de quarentena viram um aviso (R-01).
 * - changed() agenda a gravação; flush() grava já (ao descarregar).
 * - Antes de gravar: se o texto do arquivo não é o que foi lido ou gravado
 *   por último, ou se há um data.sync-conflict-*.json na pasta do plugin,
 *   nada é gravado e a pessoa escolhe: ficar com a sua configuração, ficar
 *   com a do arquivo (ou da cópia), ou resolver à mão (nada muda; a escolha
 *   volta na próxima mudança). A cópia descartada vai para a lixeira da
 *   vault (.trash), nunca é apagada.
 * - Um schema mais novo (outra máquina com versão nova) trava a gravação,
 *   com aviso.
 * - externalChange() relê, se o texto mudou e não há mudança local à
 *   espera; com mudança à espera, a gravação seguinte cai na conferência.
 * - onChange é chamado depois de cada leitura que muda a configuração.
 *
 * DEPENDÊNCIAS
 * Pode importar: view/config, plugin/locale, plugin/modals
 * Não pode importar: incisa/transport, core/csvSession
 *
 * TESTES
 * Sem teste automático (disco e janelas do Obsidian); as regras da forma
 * estão em tests/config.test.ts. Aceite da fase 4, item 2.
 *
 * REFERÊNCIAS
 * Especificação, seção 4.2 (item 1). D-021.
 *
 * NOTAS PARA IA
 * O arquivo é lido e gravado pelo adapter (o texto exato), não por
 * loadData/saveData: a conferência compara o texto. O próprio gravar
 * dispara o onExternalSettingsChange (F-06); o texto igual ao gravado é
 * ignorado.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): a cópia de conflito escolhida substitui o data.json, e
 *   a descartada vai para a lixeira da vault. Por quê: é a resolução do
 *   Syncthing que a pessoa faria à mão; a lixeira desfaz. Status: ativa.
 */

import { Notice, type App } from "obsidian";
import { emptyConfig, parseConfig, serialize, type PluginConfig } from "../view/config.js";
import { t } from "./locale.js";
import { chooseSide } from "./modals.js";

const SAVE_DELAY_MS = 500;
const CONFLICT = /^data\.sync-conflict-.*\.json$/;
const PREVIEW_CHARS = 1500;

export class ConfigStore {
  config: PluginConfig = emptyConfig();
  private known: string | null = null;
  private newer = false;
  private timer: number | null = null;
  private dirty = false;
  private resolving = false;

  constructor(
    private readonly app: App,
    private readonly dir: string,
    private readonly onChange: () => void,
  ) {}

  private get path(): string {
    return `${this.dir}/data.json`;
  }

  private async readText(path = this.path): Promise<string | null> {
    return (await this.app.vault.adapter.exists(path)) ? this.app.vault.adapter.read(path) : null;
  }

  async load(): Promise<void> {
    const text = await this.readText();
    this.apply(text);
  }

  private apply(text: string | null): void {
    let raw: unknown = null;
    if (text !== null && text.trim() !== "") {
      try {
        raw = JSON.parse(text);
      } catch {
        raw = text;
      }
    }
    const parsed = parseConfig(raw);
    this.config = parsed.config;
    this.newer = parsed.newer;
    this.known = text;
    if (parsed.newer) new Notice(t("config.newer"), 0);
    if (parsed.problems.length > 0) new Notice(t("config.quarantine", { entries: parsed.problems.join(", ") }), 0);
    this.onChange();
  }

  changed(): void {
    this.dirty = true;
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, SAVE_DELAY_MS);
  }

  async flush(): Promise<void> {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = null;
    if (!this.dirty || this.resolving) return;
    if (this.newer) {
      new Notice(t("config.newer"), 0);
      return;
    }
    const conflict = await this.conflictCopy();
    const onDisk = await this.readText();
    if (conflict !== null || onDisk !== this.known) {
      await this.resolve(conflict, onDisk);
      return;
    }
    await this.write();
  }

  private async write(): Promise<void> {
    const text = JSON.stringify(serialize(this.config), null, 2) + "\n";
    await this.app.vault.adapter.write(this.path, text);
    this.known = text;
    this.dirty = false;
  }

  private async conflictCopy(): Promise<string | null> {
    if (!(await this.app.vault.adapter.exists(this.dir))) return null;
    const listed = await this.app.vault.adapter.list(this.dir);
    return listed.files.find((f) => CONFLICT.test(f.split("/").pop() ?? "")) ?? null;
  }

  /** A escolha da pessoa diante de um conflito (VIS-04): nunca "o último vence". */
  private async resolve(conflict: string | null, onDisk: string | null): Promise<void> {
    this.resolving = true;
    try {
      const other = conflict !== null ? await this.readText(conflict) : onDisk;
      const mine = JSON.stringify(serialize(this.config), null, 2);
      const title = conflict !== null ? t("config.conflict_copy", { file: conflict.split("/").pop() ?? "" }) : t("config.conflict_changed");
      const choice = await chooseSide(this.app, title, [
        { label: t("config.keep_mine"), value: preview(mine) },
        { label: conflict !== null ? t("config.keep_copy") : t("config.keep_file"), value: preview(other ?? "") },
      ]);
      if (choice === 0) {
        await this.write();
        if (conflict !== null) await this.app.vault.adapter.trashLocal(conflict);
      } else if (choice === 1) {
        if (conflict !== null) {
          await this.app.vault.adapter.write(this.path, other ?? "");
          await this.app.vault.adapter.trashLocal(conflict);
        }
        this.dirty = false;
        this.apply(await this.readText());
      } else new Notice(t("config.conflict_left"), 0);
    } finally {
      this.resolving = false;
    }
  }

  async externalChange(): Promise<void> {
    const text = await this.readText();
    if (text === this.known) return;
    if (this.dirty) return;
    this.apply(text);
  }
}

function preview(text: string): string {
  return text.length > PREVIEW_CHARS ? `${text.slice(0, PREVIEW_CHARS)}…` : text;
}
