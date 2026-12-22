// Monta uma Table de teste por objetos (coluna → texto ou lista), como o arquivo a teria.
import { buildTable, valueText, type Table } from "../src/data/table.js";

export function tableOf(columns: readonly string[], rows: readonly Record<string, string | string[]>[]): Table {
  return buildTable(columns, rows.map((r) => columns.map((c) => valueText(r[c] ?? null))));
}
