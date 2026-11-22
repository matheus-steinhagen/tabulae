/**
 * src/data/table.ts
 *
 * O QUE É
 * A tabela em memória de um CSV, por colunas: o texto de cada célula como o
 * arquivo o tem, o texto mostrado e a lista de cada célula de lista; e a
 * regra do valor digitado.
 *
 * POR QUE EXISTE
 * Um objeto por linha custa memória demais com 30 mil linhas (PC-16): os
 * valores ficam numa lista por coluna. A célula que ninguém mexeu volta ao
 * arquivo com o texto que tinha (D-079).
 *
 * CONTRATO
 * - buildTable(cabeçalho, linhas) monta a Table. ids são números de
 *   linha que nunca se repetem no processo: uma linha nova ou uma tabela
 *   relida ganha ids novos, e o id de uma linha que não existe mais não acha
 *   nada (D-080).
 * - source é o texto da célula no arquivo; values é o mostrado (a lista em
 *   itens separados por vírgula); lists é a lista de cada célula que é uma
 *   lista JSON de textos (DEC-64), undefined nas outras.
 * - setCell(table, linha, coluna, valor) grava uma célula: o texto como vai
 *   no arquivo, a lista (no texto JSON dela, listText) ou null (vazio).
 * - listText(itens) e valueText(valor) são o texto de um valor no arquivo.
 * - typedValue(texto, éLista) é a regra única do texto digitado (D-076):
 *   vazio esvazia (null); a lista JSON de textos é lista; numa célula de
 *   lista (ou numa coluna de tipo lista, D-083), outro texto é uma lista de
 *   um item; fora dela, é o texto.
 * - rowLabel(table, linha) é o rótulo de uma linha (o texto da primeira
 *   coluna, ou o número): o título do cartão, a prévia, o arrasto.
 * - isList, listOf, rowCount, cellSource.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/table.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 8.3. D-047, D-075, D-076, D-079, D-080, D-083.
 *
 * NOTAS PARA IA
 * A lista vai no arquivo como o json.dumps a escrevia (["a", "b"], com o
 * espaço depois da vírgula): a mesma forma dos CSVs que já existem (DEC-64).
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): a lista vira texto só para mostrar; o valor original
 *   fica guardado em lists. Por quê: mostrar curto, editar e copiar pelo
 *   JSON do arquivo (VAL-04). Status: ativa.
 * L-02 (2026-11-21): lists é uma lista por coluna, como values. Por quê: a
 *   grade pergunta por cada célula desenhada. Status: ativa.
 */

export type CellValue = string | string[] | null;

export interface Table {
  columns: string[];
  ids: number[];
  source: string[][];
  values: string[][];
  lists: (string[] | undefined)[][];
}

let lastId = 0;

/** Ids novos, que nenhuma tabela usou (D-080). */
export function newIds(count: number): number[] {
  const out = new Array<number>(count);
  for (let k = 0; k < count; k++) out[k] = ++lastId;
  return out;
}

/** A lista que um texto de célula é: um JSON de textos começado por "[", ou undefined. */
export function parseListText(text: string): string[] | null {
  if (!text.startsWith("[")) return null;
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) && value.every((v) => typeof v === "string") ? value : null;
  } catch {
    return null;
  }
}

/** O texto de uma lista no arquivo (DEC-64); a lista vazia é a célula vazia. */
export function listText(items: readonly string[]): string {
  return items.length === 0 ? "" : `[${items.map((i) => JSON.stringify(i)).join(", ")}]`;
}

/** O texto de um valor no arquivo: a lista em JSON, null vazio. */
export function valueText(value: CellValue): string {
  return value === null ? "" : Array.isArray(value) ? listText(value) : value;
}

export function buildTable(header: readonly string[], rows: readonly (readonly string[])[]): Table {
  const n = rows.length;
  const table: Table = {
    columns: [...header],
    ids: newIds(n),
    source: header.map(() => new Array<string>(n)),
    values: header.map(() => new Array<string>(n)),
    lists: header.map(() => new Array<string[] | undefined>(n)),
  };
  for (let c = 0; c < header.length; c++) {
    const source = table.source[c]!;
    const values = table.values[c]!;
    const lists = table.lists[c]!;
    for (let r = 0; r < n; r++) {
      const text = rows[r]![c]!;
      source[r] = text;
      const list = parseListText(text);
      if (list) {
        lists[r] = list;
        values[r] = list.join(", ");
      } else values[r] = text;
    }
  }
  return table;
}

/** Grava uma célula: o texto como vai no arquivo (que pode ser uma lista JSON), a lista, ou null. */
export function setCell(table: Table, row: number, col: number, value: CellValue): void {
  const text = valueText(value);
  const list = (Array.isArray(value) ? value : parseListText(text)) ?? undefined;
  table.source[col]![row] = text;
  table.lists[col]![row] = list && text !== "" ? list : undefined;
  table.values[col]![row] = list ? list.join(", ") : text;
}

export function rowCount(table: Table): number {
  return table.ids.length;
}

export function isList(table: Table, row: number, col: number): boolean {
  return table.lists[col]?.[row] !== undefined;
}

export function listOf(table: Table, row: number, col: number): string[] | undefined {
  return table.lists[col]?.[row];
}

export function cellSource(table: Table, row: number, col: number): string {
  return table.source[col]?.[row] ?? "";
}

export function rowLabel(table: Table, row: number): string {
  const first = table.values[0]?.[row] ?? "";
  return first === "" ? `#${row + 1}` : first;
}

/**
 * O valor que um texto digitado grava, a regra única de toda escrita (D-076):
 * o vazio esvazia (null); a lista JSON de textos é lista; numa célula de lista,
 * outro texto é a lista de um item (a propriedade de lista do Obsidian, D-083).
 */
export function typedValue(text: string, list: boolean): CellValue {
  if (text === "") return null;
  const parsed = parseListText(text);
  if (parsed) return parsed;
  return list ? [text] : text;
}
