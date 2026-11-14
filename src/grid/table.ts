/**
 * src/grid/table.ts
 *
 * O QUE É
 * A leitura em memória de um CSV, por colunas: monta a tabela a partir da
 * resposta do collection.fields (a ordem) e do record.query (as linhas).
 *
 * POR QUE EXISTE
 * Um objeto por linha custa memória demais com 30 mil linhas (PC-16); os
 * valores ficam em uma lista por coluna, e cada linha guarda só a ref, o
 * hash e a chave (o nome ou o número da linha).
 *
 * CONTRATO
 * - buildTable(csvPath, fields, records) devolve a Table. named é true quando
 *   alguma linha tem nome (o title do registro, D-378 do incisa, ou a ref
 *   "caminho/Nome"). A chave da linha é o nome ou o número da linha do
 *   arquivo ("caminho:12" → "12"); num CSV com nome, a linha de nome
 *   repetido vem pelo número (D-379 do incisa), e a chave é "#12".
 *   titles é o rótulo mostrado: o nome, ou o número na linha sem nome
 *   (D-047).
 * - cellText(value) mostra uma lista como itens separados por vírgula e
 *   ausente como vazio; isList diz se o valor original era lista, e
 *   listOf devolve a lista original (para editar e copiar como o JSON do
 *   arquivo, VAL-04).
 * - cellSource(table, row, col) é o texto da célula como o arquivo o tem:
 *   a lista em JSON, o resto como está (a base da mesclagem e o Ctrl+C).
 * - replaceCell atualiza uma célula no lugar, depois de uma gravação
 *   confirmada, sem copiar as colunas inteiras.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian, incisa/transport
 *
 * TESTES
 * tests/table.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 2.4. D-003, D-047.
 *
 * NOTAS PARA IA
 * O incisa não manda o @document-title como campo: o nome vem na ref
 * (sondagem da fase 2). Não deduza o nome de outra coluna.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): a lista vira texto só para mostrar; o valor original
 *   fica guardado em lists. Por quê: mostrar curto, editar e copiar pelo
 *   JSON do arquivo (VAL-04, especificação 3.2 item 4). Status: ativa.
 */

export interface IncisaRecord {
  ref: string;
  hash: string;
  fields: Record<string, unknown>;
  /** O nome da linha (D-378 do incisa): o @document-title, vazio na linha sem nome. */
  title?: string;
}

export interface Table {
  csvPath: string;
  named: boolean;
  columns: string[];
  keys: string[];
  /** O rótulo mostrado: o nome, ou o número da linha num CSV sem nome (D-047). */
  titles: string[];
  refs: string[];
  hashes: string[];
  values: string[][];
  lists: Map<string, string[]>;
}

export function cellText(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (Array.isArray(value)) return value.map((v) => String(v)).join(", ");
  return String(value);
}

export function rowKey(csvPath: string, ref: string): { named: boolean; key: string } {
  if (ref.startsWith(csvPath + "/")) return { named: true, key: ref.slice(csvPath.length + 1) };
  if (ref.startsWith(csvPath + ":")) return { named: false, key: ref.slice(csvPath.length + 1) };
  return { named: false, key: ref };
}

export function buildTable(csvPath: string, fields: string[], records: IncisaRecord[]): Table {
  const columns = [...fields];
  const values = columns.map(() => new Array<string>(records.length));
  const keys = new Array<string>(records.length);
  const titles = new Array<string>(records.length);
  const refs = new Array<string>(records.length);
  const hashes = new Array<string>(records.length);
  const lists = new Map<string, string[]>();
  const parsed = records.map((r) => ({ k: rowKey(csvPath, r.ref), title: r.title ?? "" }));
  const named = parsed.some((p) => p.k.named || p.title !== "");
  records.forEach((record, row) => {
    const { k, title } = parsed[row]!;
    // A linha de nome repetido vem pelo número (D-379 do incisa): a chave é #N, que
    // nunca é um nome (o Obsidian não aceita # num nome), e o rótulo é o nome (D-047).
    keys[row] = named && !k.named ? `#${k.key}` : k.key;
    titles[row] = title !== "" ? title : k.key;
    refs[row] = record.ref;
    hashes[row] = record.hash;
    columns.forEach((column, col) => {
      const raw = record.fields[column];
      if (Array.isArray(raw)) lists.set(`${row}:${col}`, raw.map((v) => String(v)));
      values[col]![row] = cellText(raw);
    });
  });
  return { csvPath, named, columns, keys, titles, refs, hashes, values, lists };
}

export function rowCount(table: Table): number {
  return table.keys.length;
}

export function isList(table: Table, row: number, col: number): boolean {
  return table.lists.has(`${row}:${col}`);
}

export function listOf(table: Table, row: number, col: number): string[] | undefined {
  return table.lists.get(`${row}:${col}`);
}

export function cellSource(table: Table, row: number, col: number): string {
  const list = listOf(table, row, col);
  return list ? JSON.stringify(list) : (table.values[col]?.[row] ?? "");
}

/** Lê o texto digitado numa célula de lista: uma lista JSON de textos, ou null. */
export function parseListText(text: string): string[] | null {
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) && value.every((v) => typeof v === "string") ? value : null;
  } catch {
    return null;
  }
}

/** Atualiza uma célula depois de uma gravação confirmada (a ref pode mudar, S-19). */
export function replaceCell(table: Table, row: number, ref: string, hash: string, col: number, value: string | string[] | null): void {
  table.refs[row] = ref;
  table.hashes[row] = hash;
  const key = `${row}:${col}`;
  if (Array.isArray(value)) table.lists.set(key, value);
  else table.lists.delete(key);
  table.values[col]![row] = cellText(value);
}
