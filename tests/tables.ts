// Monta uma Table de teste por objetos (coluna → texto ou lista), como o arquivo a teria.
import { buildTable, listText, type Table } from "../src/data/table.js";

export function tableOf(columns: readonly string[], rows: readonly Record<string, string | string[]>[]): Table {
  return buildTable(columns, rows.map((r) => columns.map((c) => {
    const v = r[c];
    return v === undefined ? "" : Array.isArray(v) ? listText(v) : v;
  })));
}
