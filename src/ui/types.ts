/**
 * src/ui/types.ts
 *
 * O QUE É
 * O tipo de cada coluna: o tipo da propriedade de mesmo nome no Obsidian
 * (o .obsidian/types.json da vault), lido e trocado como o Obsidian faz.
 *
 * POR QUE EXISTE
 * Cada coluna é uma propriedade do frontmatter (DEC-80): o tipo dela é um
 * só na vault, nas notas e nos CSVs (D-083). O tabulae não guarda tipo
 * próprio.
 *
 * CONTRATO
 * - columnType(app, coluna) é o tipo atribuído (text, multitext, tags,
 *   aliases, number, checkbox, date, datetime) ou null sem tipo.
 * - setColumnType(app, coluna, tipo) troca o tipo na vault (o mesmo que
 *   trocar o tipo de uma propriedade no Obsidian).
 * - TYPES são os tipos oferecidos; isListType diz se o tipo é de lista
 *   (o texto digitado vira um item da lista, D-083).
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: data/session
 *
 * TESTES
 * Sem teste automático (a API do Obsidian); aceite à mão na vault de teste.
 *
 * REFERÊNCIAS
 * Especificação, seção 8.4. D-083.
 *
 * NOTAS PARA IA
 * O metadataTypeManager não está nos tipos públicos da API: é usado só se
 * existe, com as duas funções conferidas. Sem ele (outra versão do
 * Obsidian), o types.json é lido e gravado pelo adapter, com a mesma forma
 * ({ "types": { nome: tipo } }).
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import type { App } from "obsidian";

export const TYPES = ["text", "multitext", "number", "checkbox", "date", "datetime"] as const;
const LISTS = new Set(["multitext", "tags", "aliases"]);

interface TypeManager {
  getAssignedType(name: string): string | null;
  setType(name: string, type: string): void;
}

/** O gerenciador de tipos do Obsidian, se esta versão o tem; null faz ler o types.json. */
function manager(app: App): TypeManager | null {
  const m = (app as unknown as { metadataTypeManager?: Partial<TypeManager> }).metadataTypeManager;
  return m && typeof m.getAssignedType === "function" && typeof m.setType === "function" ? (m as TypeManager) : null;
}

/** O types.json lido pelo adapter, quando não há o gerenciador. */
let fallback: Record<string, string> = {};

async function readFallback(app: App): Promise<Record<string, string>> {
  try {
    const raw = JSON.parse(await app.vault.adapter.read(`${app.vault.configDir}/types.json`)) as { types?: Record<string, string> };
    fallback = raw.types ?? {};
  } catch {
    fallback = {};
  }
  return fallback;
}

/** Lê o types.json uma vez, quando a vault não tem o gerenciador. */
export async function loadTypes(app: App): Promise<void> {
  if (!manager(app)) await readFallback(app);
}

export function columnType(app: App, column: string): string | null {
  const m = manager(app);
  if (m) return m.getAssignedType(column);
  const k = column.toLowerCase();
  return Object.entries(fallback).find(([name]) => name.toLowerCase() === k)?.[1] ?? null;
}

export async function setColumnType(app: App, column: string, type: string): Promise<void> {
  const m = manager(app);
  if (m) return m.setType(column, type);
  const types = await readFallback(app);
  types[column] = type;
  await app.vault.adapter.write(`${app.vault.configDir}/types.json`, JSON.stringify({ types }, null, 2));
}

export function isListType(type: string | null): boolean {
  return type !== null && LISTS.has(type);
}
