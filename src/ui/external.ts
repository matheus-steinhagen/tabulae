/**
 * src/ui/external.ts
 *
 * O QUE É
 * Acha o CSV que uma fórmula cita pelo nome (Compras[valor]) e reescreve as
 * fórmulas quando esse CSV, ou uma coluna dele, muda de nome; e dá ao filtro
 * do Bases o que só o Obsidian sabe (achar um arquivo pelo link, o tipo da
 * coluna, a nota do bloco).
 *
 * POR QUE EXISTE
 * O nome do outro CSV é achado pela regra de links do Obsidian, como
 * [[Compras]] (DEC-67): o Obsidian é soberano nos links. Renomear o CSV,
 * pelo Obsidian, reescreve o texto das fórmulas que o citam
 * (FOR-04); a coluna renomeada pelo tabulae também (G-164).
 *
 * CONTRATO
 * - resolveCsv(app, nome, de) dá o TFile do CSV que o nome aponta a partir
 *   de de (caminho na vault), ou null; o nome vem com ou sem a extensão,
 *   com ou sem a pasta. É a regra única de achar um CSV pelo nome: a
 *   fórmula que cita outro CSV, o source: do bloco e o comando que abre o
 *   CSV do bloco (D-077).
 * - citedTables(fórmulas) são os nomes dos outros CSVs que as fórmulas
 *   citam, cada um uma vez (a grade, o bloco e a prévia, D-066).
 * - csvRenamed(app, config, antes, depois) reescreve as referências ao CSV
 *   renomeado: a escrita com a pasta ('Pasta/Compras') passa ao caminho
 *   novo; a escrita só pelo nome (Compras) passa ao nome novo, ou ao
 *   caminho quando o nome novo não acha o arquivo dali. Só troca o nome que
 *   nenhum outro CSV atende mais (era o renomeado). Devolve se mudou.
 * - columnRenamed(app, config, csv, de, para) troca a coluna nas
 *   referências de outros CSVs que apontam este. Devolve se mudou.
 * - rowWhere(app, filtro, tabela, fórmulas, texto da fórmula, de, nota,
 *   onError) é o teste de cada linha pelo filtro, o da visualização e o do
 *   bloco, pela mesma regra (view/embed, filterWhere): o ExprHost daqui
 *   (agora, o moment do Obsidian, o arquivo achado pelo link a partir de de,
 *   com file.tags, file.links e as propriedades) e this, a nota do bloco
 *   (null no painel). A primeira linha que não se avalia chama onError uma
 *   vez, e dali em diante nenhuma linha passa (D-086, D-093).
 *
 * DEPENDÊNCIAS
 * Pode importar: view/config, formula/syntax, data/table, view/embed, view/expr, ui/types
 * Não pode importar: data/session
 *
 * TESTES
 * Sem teste automático (a regra de links é do Obsidian); a reescrita está em
 * tests/config.test.ts e tests/formulaSyntax.test.ts, e o filtro em
 * tests/embed.test.ts e tests/expr.test.ts.
 *
 * REFERÊNCIAS
 * D-066, D-077, D-086, D-093.
 *
 * NOTAS PARA IA
 * No evento rename o arquivo já tem o caminho novo: o nome antigo não acha
 * mais nada, a não ser outro CSV de mesmo nome (aí a referência fica).
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { getAllTags, moment, TFile, type App } from "obsidian";
import type { Table } from "../data/table.js";
import { rewriteExternal, type PluginConfig } from "../view/config.js";
import { references } from "../formula/syntax.js";
import { filterWhere } from "../view/embed.js";
import type { ExprHost, FileInfo, Filter } from "../view/expr.js";
import { columnType } from "./types.js";

const noExt = (path: string) => path.replace(/\.csv$/i, "");
const baseName = (path: string) => noExt(path.split("/").pop() ?? path);

export function resolveCsv(app: App, name: string, from: string): TFile | null {
  const file = app.metadataCache.getFirstLinkpathDest(`${noExt(name)}.csv`, from);
  return file instanceof TFile && file.extension === "csv" ? file : null;
}

export function citedTables(formulas: readonly string[]): string[] {
  return [...new Set(formulas.flatMap((f) => references(f).flatMap((r) => (r.table === undefined ? [] : [r.table]))))];
}

export function csvRenamed(app: App, config: PluginConfig, oldPath: string, newPath: string): boolean {
  return rewriteExternal(config, (from, ref) => {
    const byPath = ref.table === noExt(oldPath);
    const byName = ref.table === baseName(oldPath);
    if ((!byPath && !byName) || resolveCsv(app, ref.table, from)) return null;
    const short = baseName(newPath);
    const table = byName && resolveCsv(app, short, from)?.path === newPath ? short : noExt(newPath);
    return { ...ref, table };
  });
}

export function columnRenamed(app: App, config: PluginConfig, csvPath: string, from: string, to: string): boolean {
  return rewriteExternal(config, (path, ref) => (ref.column === from && resolveCsv(app, ref.table, path)?.path === csvPath ? { ...ref, column: to } : null));
}

/** Um arquivo da vault como a linguagem do Bases o vê (file.name, file.tags, file.links…). */
function fileInfo(app: App, file: TFile): FileInfo {
  const cache = app.metadataCache.getFileCache(file);
  return {
    name: file.name,
    basename: file.basename,
    path: file.path,
    folder: file.parent && !file.parent.isRoot() ? file.parent.path : "",
    ext: file.extension,
    size: file.stat.size,
    ctime: file.stat.ctime,
    mtime: file.stat.mtime,
    tags: cache ? (getAllTags(cache) ?? []) : [],
    links: Object.keys(app.metadataCache.resolvedLinks[file.path] ?? {}),
    properties: (cache?.frontmatter as Record<string, unknown> | undefined) ?? {},
  };
}

/** O moment que o Obsidian traz (o mesmo do Bases); os tipos dele o declaram como módulo, não como função. */
const clock = moment as unknown as (ms: number) => { format(pattern: string): string; fromNow(): string };

/** O que só o Obsidian sabe para a linguagem do Bases: agora, o moment e achar um arquivo pelo link. */
function exprHost(app: App, from: string): ExprHost {
  // Um desenho pergunta o mesmo arquivo a cada linha: a resposta fica guardada até o próximo desenho.
  const found = new Map<string, FileInfo | null>();
  return {
    now: () => Date.now(),
    format: (ms, pattern) => clock(ms).format(pattern),
    relative: (ms) => clock(ms).fromNow(),
    file: (path) => {
      if (!found.has(path)) {
        const file = app.metadataCache.getFirstLinkpathDest(path.replace(/#.*$/, ""), from) ?? app.vault.getAbstractFileByPath(path);
        found.set(path, file instanceof TFile ? fileInfo(app, file) : null);
      }
      return found.get(path)!;
    },
  };
}

/**
 * O teste de cada linha pelo filtro (o da visualização junto com o do bloco,
 * D-093), com o que só o Obsidian sabe: o tipo de cada coluna, a nota do
 * bloco (this) e o host achado a partir de from. A primeira linha que não se
 * avalia chama onError uma vez, e dali em diante nenhuma linha passa.
 */
export function rowWhere(
  app: App,
  filter: Filter,
  table: Table,
  formulaNames: readonly string[],
  formulaText: (row: number, k: number) => string,
  from: string,
  self: TFile | null,
  onError: (e: unknown) => void,
): (row: number) => boolean {
  const test = filterWhere(filter, table, formulaNames, formulaText, (c) => columnType(app, c), self ? fileInfo(app, self) : null, exprHost(app, from));
  let failed = false;
  return (row) => {
    if (failed) return false;
    try {
      return test(row);
    } catch (e) {
      failed = true;
      onError(e);
      return false;
    }
  };
}
