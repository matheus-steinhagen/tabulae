/**
 * src/ui/files.ts
 *
 * O QUE É
 * A ponte entre o lado dos dados e a vault do Obsidian: o CsvFile de um
 * arquivo da vault, a leitura de quem só lê, o CSV novo, a conversão para
 * UTF-8 e as cópias de conflito do Syncthing.
 *
 * POR QUE EXISTE
 * O lado dos dados (data/) não conhece o Obsidian (DEC-80); tudo o que toca
 * o disco passa pela API da vault, a mesma no desktop e no celular, e mora
 * aqui, num lugar só.
 *
 * CONTRATO
 * - vaultFile(app, arquivo) é o CsvFile do TFile: o carimbo é a data e o
 *   tamanho do adapter.stat; write confere o carimbo antes de gravar e
 *   devolve "changed" quando outro programa gravou depois da leitura.
 * - readTable(app, caminho) lê e monta a Table (a leitura compartilhada do
 *   bloco e da prévia); lança Error com a frase do motivo.
 * - createCsv(app, pasta) cria o CSV vazio com o primeiro nome livre da
 *   pasta (Sem título, Sem título 1…, como o Obsidian e o Bases, D-097);
 *   devolve o TFile ou a frase do motivo.
 * - ENCODINGS são as codificações da conversão (nomes do TextDecoder);
 *   convertPreview(app, arquivo, codificação) decodifica e lê, sem gravar
 *   (o ConvertPreview que a janela da conversão mostra);
 *   convertCsv(app, arquivo, codificação, nome) grava o CSV novo em UTF-8 ao
 *   lado (D-035).
 * - conflictCopies(arquivo) são as cópias de conflito do Syncthing do CSV,
 *   na mesma pasta (<nome>.sync-conflict-….csv); conflictPreview mostra as
 *   linhas da cópia que o arquivo não tem; keepFile manda as cópias para a
 *   lixeira; takeCopy grava a cópia no arquivo e manda para a lixeira o
 *   conteúdo de antes, na própria cópia (D-036).
 *
 * DEPENDÊNCIAS
 * Pode importar: data/csv, data/session, data/table, ui/locale, ui/modals
 * Não pode importar: ui/gridView
 *
 * TESTES
 * Sem teste automático (a API da vault); as regras puras estão em
 * tests/csv.test.ts e tests/session.test.ts.
 *
 * REFERÊNCIAS
 * Especificação, seção 8.3. D-035, D-036, D-080, D-097.
 *
 * NOTAS PARA IA
 * A lixeira é a do fileManager.trashFile, que segue a escolha da pessoa nas
 * configurações do Obsidian (a do sistema, a .trash da vault ou apagar).
 * O TextDecoder do celular e do desktop conhece as mesmas codificações (o
 * Encoding Standard): latin-1 é um apelido do windows-1252 ali.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-22): a cp850 saiu da conversão. Por quê: o TextDecoder do
 *   Encoding Standard não a tem, e uma tabela própria seria código a mais
 *   para um caso raro. Status: ativa, a confirmar pelo Stein.
 */

import { TFile, type App } from "obsidian";
import { decodeCsv, parseCsv } from "../data/csv.js";
import type { CsvFile } from "../data/session.js";
import { buildTable, type Table } from "../data/table.js";
import { errorText, t } from "./locale.js";
import type { ConvertPreview } from "./modals.js";

export const ENCODINGS = ["windows-1252", "iso-8859-15", "macintosh", "utf-16le", "utf-16be"] as const;

const CONFLICT = ".sync-conflict-";

function stampOf(stat: { mtime: number; size: number } | null): string | null {
  return stat ? `${stat.mtime}:${stat.size}` : null;
}

export function vaultFile(app: App, file: TFile): CsvFile {
  const adapter = app.vault.adapter;
  return {
    stamp: async () => stampOf(await adapter.stat(file.path)),
    read: async () => {
      const stamp = stampOf(await adapter.stat(file.path));
      return stamp === null ? null : { bytes: new Uint8Array(await app.vault.readBinary(file)), stamp };
    },
    write: async (bytes, expected) => {
      if (stampOf(await adapter.stat(file.path)) !== expected) return "changed";
      await app.vault.modifyBinary(file, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
      return stampOf(await adapter.stat(file.path)) ?? "";
    },
  };
}

export async function readTable(app: App, path: string): Promise<Table> {
  const file = app.vault.getFileByPath(path);
  if (!file) throw new Error(errorText("file.missing"));
  const text = decodeCsv(new Uint8Array(await app.vault.readBinary(file)));
  if (text === null) throw new Error(errorText("csv.encoding"));
  const r = parseCsv(text);
  if (r.kind === "error") throw new Error(errorText(r.reason));
  return buildTable(r.doc.header, r.doc.rows);
}

function sibling(file: TFile, name: string): string {
  return file.parent && !file.parent.isRoot() ? `${file.parent.path}/${name}` : name;
}

export async function createCsv(app: App, folder: string): Promise<TFile | string> {
  const base = (folder === "" ? "" : `${folder}/`) + t("csv.untitled");
  let path = `${base}.csv`;
  for (let n = 1; app.vault.getAbstractFileByPath(path); n++) path = `${base} ${n}.csv`;
  try {
    return await app.vault.create(path, "");
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

async function decodeAs(app: App, file: TFile, encoding: string): Promise<string> {
  return new TextDecoder(encoding).decode(await app.vault.readBinary(file));
}

export async function convertPreview(app: App, file: TFile, encoding: string): Promise<ConvertPreview> {
  const text = await decodeAs(app, file, encoding);
  const r = parseCsv(text);
  return r.kind === "ok" ? { kind: "ok", text, records: r.doc.rows.length } : { kind: "failed", reason: errorText(r.reason) };
}

export async function convertCsv(app: App, file: TFile, encoding: string, name: string): Promise<TFile | string> {
  const preview = await convertPreview(app, file, encoding);
  if (preview.kind === "failed") return preview.reason;
  const path = sibling(file, `${name}.csv`);
  if (app.vault.getAbstractFileByPath(path)) return errorText("file.exists", { path });
  return app.vault.create(path, preview.text);
}

export function conflictCopies(file: TFile): TFile[] {
  const prefix = `${file.basename}${CONFLICT}`;
  return (file.parent?.children ?? []).filter((c): c is TFile => c instanceof TFile && c.extension === "csv" && c.basename.startsWith(prefix));
}

/** As linhas da cópia que o arquivo não tem: o que se ganha ao ficar com ela. */
export async function conflictPreview(app: App, file: TFile, copy: TFile, limit: number): Promise<string> {
  const [mine, theirs] = await Promise.all([app.vault.read(file), app.vault.read(copy)]);
  const have = new Set(mine.split(/\r?\n/));
  return theirs.split(/\r?\n/).filter((l) => l !== "" && !have.has(l)).slice(0, limit).join("\n");
}

export async function keepFile(app: App, copies: readonly TFile[]): Promise<void> {
  for (const copy of copies) await app.fileManager.trashFile(copy);
}

export async function takeCopy(app: App, file: TFile, copy: TFile): Promise<void> {
  const [mine, theirs] = await Promise.all([app.vault.readBinary(file), app.vault.readBinary(copy)]);
  await app.vault.modifyBinary(file, theirs);
  await app.vault.modifyBinary(copy, mine);
  await app.fileManager.trashFile(copy);
}
