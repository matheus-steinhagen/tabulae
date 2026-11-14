/**
 * bench/formulaBattery.ts
 *
 * O QUE É
 * A bateria das fórmulas: dados inventados e fórmulas (por linha e de
 * rodapé) que o LibreOffice calcula uma vez (npm run oracle) e o motor do
 * tabulae precisa repetir (tests/formulaOracle.test.ts).
 *
 * POR QUE EXISTE
 * O resultado precisa ser o do LibreOffice (VAL-06), e a prova é
 * eliminatória (GRA-09): cada função do subconjunto declarado (DEC-26) tem
 * pelo menos um caso aqui.
 *
 * CONTRATO
 * - BATTERY: casos { id, columns, rows, formulas, footers }; rows em texto,
 *   como o CSV os tem; formulas por linha (referências [@x]); footers sobre
 *   todas as linhas (referências [x]).
 * - DIVERGENCES: as diferenças conhecidas e aceitas entre o motor e o
 *   LibreOffice ("caso/linha/fórmula" e o porquê); o teste exige que cada
 *   uma ainda exista, para que uma correção do motor apareça.
 *
 * DEPENDÊNCIAS
 * Pode importar: formula/engine
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/formulaOracle.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 6.4. D-029, D-064.
 *
 * NOTAS PARA IA
 * Mudou a bateria, rode npm run oracle (precisa do LibreOffice do Flatpak)
 * e confira o diff de tests/golden/formulas.json.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import type { FormulaDef } from "../src/formula/engine.js";

export interface BatteryCase {
  id: string;
  columns: string[];
  rows: string[][];
  formulas: FormulaDef[];
  footers: string[];
  /** As linhas escondidas pelo filtro (o rodapé as vê no SOMA, não no SUBTOTAL; R-05, D-045). */
  hidden?: number[];
}

export const DIVERGENCES: Record<string, string> = {
  "geral/2/[@n]+[@t]":
    "o LibreOffice converte o texto \"TRUE\" em 1 numa conta; o tabulae nunca interpreta o texto do CSV (L-01 de src/formula/engine.ts) e dá #VALUE!, como para qualquer outro texto",
  "geral/3/DATE(YEAR([@d]);MONTH([@d])+1;1)":
    "num ano antes de 1900 (aqui, o da data vazia), o HyperFormula soma 1900 ao ano, como o Excel; o LibreOffice usa o ano como está",
};

const f = (formula: string, i: number): FormulaDef => ({ name: `f${i}`, formula });

export const BATTERY: BatteryCase[] = [
  {
    id: "geral",
    columns: ["n", "m", "t", "d", "b"],
    rows: [
      ["2.5", "4", "Ana", "2026-02-28", ""],
      ["10", "", "  beta  gama ", "2024-02-29", "x"],
      ["-3", "0", "TRUE", "2026-12-31", ""],
      ["0.1", "0.2", "ção", "", "7"],
    ],
    formulas: [
      "[@n]+[@m]", "SUM([@n];[@m])", "AVERAGE([@n];[@m])", "[@n]*[@m]", "[@m]", "[@n]/3",
      "ROUND([@n]/3;2)", "ROUNDUP([@n]/3;1)", "ROUNDDOWN([@n]/3;1)", "INT([@n])", "ABS([@n])", "MOD([@n];3)",
      "POWER([@n];2)", "SQRT(ABS([@n]))", "IF([@n]>[@m];\"maior\";\"menor\")", "IFERROR([@n]/[@m];\"div\")",
      "[@n]/[@m]", "AND([@n]>0;[@m]>0)", "OR([@n]>5;[@m]>0)", "NOT([@n]>0)", "CONCATENATE([@t];\"-\";[@n])",
      "LEFT([@t];2)", "RIGHT([@t];2)", "MID([@t];2;2)", "LEN([@t])", "UPPER([@t])", "LOWER([@t])", "TRIM([@t])",
      "YEAR([@d])", "MONTH([@d])", "DAY([@d])", "WEEKDAY([@d])", "WEEKDAY([@d];2)", "EDATE([@d];1)", "EOMONTH([@d];0)",
      "DATE(YEAR([@d]);MONTH([@d])+1;1)", "[@d]+1", "[@d]-DATE(2026;1;1)", "ISBLANK([@b])", "[@t]", "[@b]&\"!\"",
      "[@n]+[@t]", "[@f0]*10", "ROUND([@f5];[@m])",
    ].map(f),
    footers: [
      "SUM([n])", "AVERAGE([n])", "MIN([n])", "MAX([n])", "COUNT([m])", "COUNTA([b])", "COUNTBLANK([b])",
      "SUMIF([n];\">0\")", "COUNTIF([t];\"ana\")", "AVERAGEIF([n];\">0\")", "SUMPRODUCT([n];[n])", "MEDIAN([n])",
      "SUM([f0])", "MAX([d])", "COUNT([t])",
    ],
  },
  {
    id: "filtro",
    columns: ["n", "t"],
    rows: [["10", "a"], ["20", "b"], ["30", "c"], ["", "d"]],
    formulas: [f("[@n]*2", 0)],
    footers: [
      "SUM([n])", "SUBTOTAL(9;[n])", "SUBTOTAL(109;[n])", "SUBTOTAL(1;[n])", "SUBTOTAL(2;[n])", "SUBTOTAL(3;[t])",
      "SUBTOTAL(4;[n])", "SUBTOTAL(5;[n])", "SUM([n])-SUBTOTAL(9;[n])", "SUBTOTAL(9;[f0])", "COUNTA([t])",
    ],
    hidden: [1],
  },
  {
    id: "busca",
    columns: ["chave", "valor", "q"],
    rows: [["ana", "10", "bia"], ["Bia", "20", "zé"], ["caio", "30", "ANA"], ["", "40", ""]],
    formulas: [
      "XLOOKUP([@q];[chave];[valor])", "XLOOKUP([@q];[chave];[valor];\"nada\")", "MATCH([@q];[chave];0)",
      "INDEX([valor];MATCH([@q];[chave];0))", "INDEX([valor];2)",
    ].map(f),
    footers: ["XLOOKUP(\"caio\";[chave];[valor])", "MATCH(25;[valor];1)", "INDEX([chave];3)", "SUM([f4])"],
  },
  {
    id: "ciclo",
    columns: ["a"],
    rows: [["1"], ["2"]],
    formulas: [f("[@f1]+1", 0), f("[@f0]+1", 1), f("[@a]*2", 2)],
    footers: ["SUM([f2])"],
  },
];
