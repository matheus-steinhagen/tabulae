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
 * - appendRows(table, fields, records) devolve uma tabela nova com as linhas
 *   lidas depois da última (o after, D-048), ou null quando a forma certa só
 *   sai da leitura inteira: colunas diferentes, o primeiro nome num CSV que
 *   não tinha nenhum, ou um nome novo que repete um nome (sem maiúsculas e
 *   sem acentos). knownNamed (de buildTable) diz que o CSV já tem nomes.
 * - cellText(value) mostra uma lista como itens separados por vírgula e
 *   ausente como vazio; isList diz se o valor original era lista, e
 *   listOf devolve a lista original (para editar e copiar como o JSON do
 *   arquivo, VAL-04).
 * - typedValue(texto, éLista) é a regra única do texto digitado (D-076):
 *   vazio esvazia, a lista JSON é lista, e numa célula de lista outro texto
 *   é recusado.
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
 * Especificação, seção 2.4. D-003, D-047, D-048, D-075, D-076.
 *
 * NOTAS PARA IA
 * O incisa não manda o @document-title como campo: o nome vem na ref
 * (sondagem da fase 2). Não deduza o nome de outra coluna.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): a lista vira texto só para mostrar; o valor original
 *   fica guardado em lists. Por quê: mostrar curto, editar e copiar pelo
 *   JSON do arquivo (VAL-04, especificação 3.2 item 4). Status: ativa.
 * L-02 (2026-11-21): lists é uma lista por coluna, como values, e não um
 *   mapa com a chave "linha:coluna". Por quê: a grade pergunta por cada
 *   célula desenhada, e a chave de texto era montada a cada pergunta; a
 *   releitura do fim só concatena, sem remontar as chaves. Status: ativa.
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
  /** A lista original de cada célula de lista, por coluna como values (vazio onde não é lista). */
  lists: (string[] | undefined)[][];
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

export function buildTable(csvPath: string, fields: string[], records: IncisaRecord[], knownNamed = false): Table {
  const columns = [...fields];
  const values = columns.map(() => new Array<string>(records.length));
  const keys = new Array<string>(records.length);
  const titles = new Array<string>(records.length);
  const refs = new Array<string>(records.length);
  const hashes = new Array<string>(records.length);
  const lists = columns.map(() => new Array<string[] | undefined>(records.length));
  const parsed = records.map((r) => ({ k: rowKey(csvPath, r.ref), title: r.title ?? "" }));
  const named = knownNamed || parsed.some((p) => p.k.named || p.title !== "");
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
      if (Array.isArray(raw)) lists[col]![row] = raw.map((v) => String(v));
      values[col]![row] = cellText(raw);
    });
  });
  return { csvPath, named, columns, keys, titles, refs, hashes, values, lists };
}

/** O nome sem maiúsculas e sem acentos: a igualdade com que o incisa vê um nome repetido (D-293 e D-379 dele). */
function fold(name: string): string {
  return name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * A tabela com as linhas acrescentadas no fim (a releitura pelo after, D-048), ou
 * null quando só a leitura inteira dá a forma certa: as colunas mudaram, uma linha
 * nova tem nome num CSV sem nome (ou o contrário), ou um nome novo repete um nome
 * (o incisa vê a repetição só entre as linhas lidas, e as duas viram caminho:linha).
 */
export function appendRows(table: Table, fields: string[], records: IncisaRecord[]): Table | null {
  if (fields.length !== table.columns.length || fields.some((f, i) => f !== table.columns[i])) return null;
  if (records.length === 0) return table;
  const part = buildTable(table.csvPath, fields, records, table.named);
  // Um nome novo num CSV que não tinha nenhum muda a chave de todas as linhas (#N).
  if (rowCount(table) > 0 && part.named && !table.named) return null;
  if (part.named) {
    const seen = new Set(table.titles.map(fold));
    for (const title of part.titles) {
      const f = fold(title);
      if (seen.has(f)) return null;
      seen.add(f);
    }
  }
  return {
    csvPath: table.csvPath,
    named: part.named || table.named,
    columns: table.columns,
    keys: table.keys.concat(part.keys),
    titles: table.titles.concat(part.titles),
    refs: table.refs.concat(part.refs),
    hashes: table.hashes.concat(part.hashes),
    values: table.values.map((col, c) => col.concat(part.values[c]!)),
    lists: table.lists.map((col, c) => col.concat(part.lists[c]!)),
  };
}

export function rowCount(table: Table): number {
  return table.keys.length;
}

export function isList(table: Table, row: number, col: number): boolean {
  return table.lists[col]?.[row] !== undefined;
}

export function listOf(table: Table, row: number, col: number): string[] | undefined {
  return table.lists[col]?.[row];
}

export function cellSource(table: Table, row: number, col: number): string {
  const list = listOf(table, row, col);
  return list ? JSON.stringify(list) : (table.values[col]?.[row] ?? "");
}

/**
 * O valor que um texto digitado grava, a regra única de toda escrita (a
 * célula, a janela da linha, o colar, o preencher, o reverter, o kanban;
 * D-076): o vazio esvazia (null); a lista JSON de textos é lista; numa célula
 * que é lista, outro texto é recusado (undefined), porque nunca se adivinha
 * (VAL-04); fora dela, é o texto.
 */
export function typedValue(text: string, list: boolean): string | string[] | null | undefined {
  if (text === "") return null;
  const parsed = parseListText(text);
  if (parsed) return parsed;
  return list ? undefined : text;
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
  table.lists[col]![row] = Array.isArray(value) ? value : undefined;
  table.values[col]![row] = cellText(value);
}
