/**
 * src/grid/navigation.ts
 *
 * O QUE É
 * O movimento da célula ativa pelo teclado: dada a tecla e a posição,
 * devolve a nova posição.
 *
 * POR QUE EXISTE
 * O teclado da grade segue o do LibreOffice (GRD-01); a regra fica pura, fora
 * do DOM, para ser testada e reutilizada pelos comandos.
 *
 * CONTRATO
 * - move(cell, key, dims) devolve a nova célula, sempre dentro da grade;
 *   key é uma das NavKey; dims traz linhas, colunas e as linhas por página.
 * - Uma grade vazia devolve a própria célula.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/navigation.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 2.5.
 *
 * NOTAS PARA IA
 * Ctrl+setas vão até a borda da grade nesta fase; "até a borda da região de
 * dados" (parar no vazio, como o LibreOffice) entra com o preencher.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): Home e End andam na linha; Ctrl+Home e Ctrl+End vão
 *   aos cantos. Por quê: GRD-01. Status: ativa.
 */

export interface Cell {
  row: number;
  col: number;
}

export interface Dims {
  rows: number;
  cols: number;
  pageRows: number;
}

export type NavKey =
  | "up" | "down" | "left" | "right"
  | "home" | "end" | "docStart" | "docEnd"
  | "edgeUp" | "edgeDown" | "edgeLeft" | "edgeRight"
  | "pageUp" | "pageDown";

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));

export function move(cell: Cell, key: NavKey, dims: Dims): Cell {
  if (dims.rows <= 0 || dims.cols <= 0) return cell;
  const lastRow = dims.rows - 1;
  const lastCol = dims.cols - 1;
  const page = Math.max(1, dims.pageRows);
  const at = (row: number, col: number): Cell => ({ row: clamp(row, lastRow), col: clamp(col, lastCol) });
  switch (key) {
    case "up": return at(cell.row - 1, cell.col);
    case "down": return at(cell.row + 1, cell.col);
    case "left": return at(cell.row, cell.col - 1);
    case "right": return at(cell.row, cell.col + 1);
    case "home": return at(cell.row, 0);
    case "end": return at(cell.row, lastCol);
    case "docStart": return at(0, 0);
    case "docEnd": return at(lastRow, lastCol);
    case "edgeUp": return at(0, cell.col);
    case "edgeDown": return at(lastRow, cell.col);
    case "edgeLeft": return at(cell.row, 0);
    case "edgeRight": return at(cell.row, lastCol);
    case "pageUp": return at(cell.row - page, cell.col);
    case "pageDown": return at(cell.row + page, cell.col);
  }
}
