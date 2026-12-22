// A bateria das fórmulas contra o resultado guardado do LibreOffice
// (especificação 6.4; VAL-06, GRA-09; D-029). O arquivo é gerado por
// npm run oracle, nunca escrito à mão.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BATTERY, DIVERGENCES } from "../bench/formulaBattery.js";
import { buildTable } from "../src/data/table.js";
import { display, footerValue, sheetFor, type FormulaValue } from "../src/formula/engine.js";
import { SUPPORTED } from "../src/formula/functions.js";
import { functionNames } from "../src/formula/syntax.js";

const golden = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "tests", "golden", "formulas.json"), "utf8")) as {
  cases: Record<string, { rows: string[][]; footers: string[] }>;
};

const ISO = /^(-?\d{4})-(\d{2})-(\d{2})$/;
const serial = (iso: string) => {
  const m = ISO.exec(iso)!;
  return String((Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - Date.UTC(1899, 11, 30)) / 86400000);
};

/** O texto como o LibreOffice o escreve no CSV: o número com 15 algarismos significativos, sem data. */
const oracleText = (v: FormulaValue) => display(v.kind === "number" ? { ...v, date: false } : v, { yes: "TRUE", no: "FALSE" });

/** O LibreOffice escolhe sozinho mostrar um número como data; compara-se o número (6.4). */
function same(engine: FormulaValue, expected: string): boolean {
  const mine = oracleText(engine);
  return mine === (ISO.test(expected) ? serial(expected) : expected);
}

for (const c of BATTERY) {
  test(`bateria: ${c.id}`, () => {
    const table = buildTable(c.columns, c.rows);
    const sheet = sheetFor(table, c.formulas);
    const wrong: string[] = [];
    c.rows.forEach((_, r) => c.formulas.forEach((f, k) => {
      const v = sheet.value(r, k);
      const want = golden.cases[c.id]!.rows[r]![k]!;
      const known = `${c.id}/${r}/${f.formula}` in DIVERGENCES;
      if (same(v, want) === known) wrong.push(`linha ${r} ${f.formula}: ${oracleText(v)} ${known ? "=" : "≠"} ${want}${known ? " (divergência declarada sumiu)" : ""}`);
    }));
    const all = c.rows.map((_, r) => r).filter((r) => !c.hidden?.includes(r));
    const names = c.formulas.map((f) => f.name);
    c.footers.forEach((f, k) => {
      const v = footerValue(table, all, f, names, (r, n) => oracleText(sheet.value(r, names.indexOf(n))));
      const want = golden.cases[c.id]!.footers[k]!;
      if (!same(v, want)) wrong.push(`rodapé ${f}: ${oracleText(v)} ≠ ${want}`);
    });
    assert.deepEqual(wrong, []);
  });
}

test("cada função do subconjunto tem caso na bateria", () => {
  const used = new Set(BATTERY.flatMap((c) => [...c.formulas.map((f) => f.formula), ...c.footers].flatMap(functionNames)));
  assert.deepEqual([...SUPPORTED].filter((n) => !used.has(n)), []);
});
