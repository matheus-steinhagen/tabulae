/**
 * src/plugin/external.ts
 *
 * O QUE É
 * Acha o CSV que uma fórmula cita pelo nome (Compras[valor]) e reescreve as
 * fórmulas quando esse CSV, ou uma coluna dele, muda de nome.
 *
 * POR QUE EXISTE
 * O nome do outro CSV é achado pela regra de links do Obsidian, como
 * [[Compras]] (DEC-67): o Obsidian é soberano nos links. Renomear o CSV,
 * pelo Obsidian ou pelo incisa, reescreve o texto das fórmulas que o citam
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
 *
 * DEPENDÊNCIAS
 * Pode importar: view/config, formula/syntax
 * Não pode importar: core/csvSession
 *
 * TESTES
 * Sem teste automático (a regra de links é do Obsidian); a reescrita está em
 * tests/config.test.ts e tests/formulaSyntax.test.ts.
 *
 * REFERÊNCIAS
 * D-066, D-077.
 *
 * NOTAS PARA IA
 * No evento rename o arquivo já tem o caminho novo: o nome antigo não acha
 * mais nada, a não ser outro CSV de mesmo nome (aí a referência fica).
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { TFile, type App } from "obsidian";
import { rewriteExternal, type PluginConfig } from "../view/config.js";
import { references } from "../formula/syntax.js";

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
