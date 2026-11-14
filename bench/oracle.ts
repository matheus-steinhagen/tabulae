/**
 * bench/oracle.ts
 *
 * O QUE É
 * O oráculo das fórmulas: escreve a bateria num .fods (uma folha por caso),
 * pede ao LibreOffice do Flatpak, sem interface, o CSV de cada folha, e
 * grava os resultados em tests/golden/formulas.json.
 *
 * POR QUE EXISTE
 * O LibreOffice 26.8 é o oráculo (GRA-09): os números de referência são
 * gerados por ele, nunca digitados (CLAUDE.md, juiz do diário).
 *
 * CONTRATO
 * - npm run oracle: precisa de flatpak run org.libreoffice.LibreOffice;
 *   trabalha numa pasta temporária dentro de ~/.cache (a caixa de areia do
 *   Flatpak não vê o /tmp do sistema) e a apaga no fim.
 * - O CSV sai no locale C (ponto decimal); a data que o LibreOffice formata
 *   como MM/DD/AAAA volta para AAAA-MM-DD.
 *
 * DEPENDÊNCIAS
 * Pode importar: formula/syntax, formula/engine
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/formulaOracle.test.ts usa o arquivo gerado.
 *
 * REFERÊNCIAS
 * Especificação, seção 6.4. D-029, D-064.
 *
 * NOTAS PARA IA
 * As opções do filtro CSV do LibreOffice, na ordem: separador 44, aspas 34,
 * UTF-8 76, primeira linha 1, formatos vazios, idioma 1033, texto entre
 * aspas false, números especiais true, "como mostrado" false, fórmulas
 * false, espaços false, todas as folhas -1.
 *
 * O nome de função vai ao arquivo pelo toOdfNames (XLOOKUP é
 * COM.MICROSOFT.XLOOKUP no ODF; sem a troca, o LibreOffice dá #NAME?, D-064).
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { BATTERY, type BatteryCase } from "./formulaBattery.js";
import { ODF, toA1, toOdfNames } from "../src/formula/syntax.js";
import { cellInput } from "../src/formula/engine.js";

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function dataCell(text: string): string {
  const v = cellInput(text);
  if (v === null) return "<table:table-cell/>";
  if (typeof v === "number") return `<table:table-cell office:value-type="float" office:value="${v}"/>`;
  if (!v.startsWith("'")) return `<table:table-cell office:value-type="date" office:date-value="${v}"/>`;
  return `<table:table-cell office:value-type="string"><text:p>${xml(v.slice(1))}</text:p></table:table-cell>`;
}

const formulaCell = (formula: string | null) => (formula === null ? "<table:table-cell/>" : `<table:table-cell table:formula="${xml(`of:=${toOdfNames(formula)}`)}"/>`);

function sheet(c: BatteryCase, index: number): string {
  const names = [...c.columns, ...c.formulas.map((f) => f.name)];
  const column = (n: string) => names.indexOf(n);
  const rows = c.rows.map((row, r) => `<table:table-row${c.hidden?.includes(r) ? ' table:visibility="filter"' : ""}>${row.map(dataCell).join("")}${c.formulas.map((f) => formulaCell(toA1(f.formula, column, r, c.rows.length, ODF))).join("")}</table:table-row>`);
  rows.push(`<table:table-row>${c.footers.map((f) => formulaCell(toA1(f, column, -1, c.rows.length, ODF))).join("")}</table:table-row>`);
  return `<table:table table:name="c${index}">${rows.join("")}</table:table>`;
}

function parseCsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") row.push(cell), (cell = "");
    else if (ch === "\n") row.push(cell), out.push(row), (row = []), (cell = "");
    else if (ch !== "\r") cell += ch;
  }
  if (cell !== "" || row.length > 0) row.push(cell), out.push(row);
  return out;
}

const fromUs = (s: string) => s.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$1-$2");

const cache = join(homedir(), ".cache");
mkdirSync(cache, { recursive: true });
const dir = mkdtempSync(join(cache, "tabulae-oraculo-"));
try {
  const doc = `<?xml version="1.0" encoding="UTF-8"?>
<office:document xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:of="urn:oasis:names:tc:opendocument:xmlns:of:1.2" office:version="1.3" office:mimetype="application/vnd.oasis.opendocument.spreadsheet">
<office:body><office:spreadsheet>${BATTERY.map(sheet).join("\n")}</office:spreadsheet></office:body></office:document>`;
  writeFileSync(join(dir, "b.fods"), doc);
  const app = "org.libreoffice.LibreOffice";
  execFileSync("flatpak", ["run", "--env=LC_ALL=C.UTF-8", "--env=LANG=C.UTF-8", app, "--headless", "--convert-to", "csv:Text - txt - csv (StarCalc):44,34,76,1,,1033,false,true,false,false,false,-1", "--outdir", dir, join(dir, "b.fods")], { stdio: "ignore" });
  const listed = execFileSync("flatpak", ["list", "--app", "--columns=application,version"], { encoding: "utf8" });
  const version = listed.split("\n").find((l) => l.startsWith(app))?.split(/\s+/)[1] ?? "?";
  const cases: Record<string, { rows: string[][]; footers: string[] }> = {};
  BATTERY.forEach((c, i) => {
    const lines = parseCsv(readFileSync(join(dir, `b-c${i}.csv`), "utf8"));
    const width = c.columns.length;
    cases[c.id] = {
      rows: c.rows.map((_, r) => c.formulas.map((__, k) => fromUs(lines[r]?.[width + k] ?? ""))),
      footers: c.footers.map((_, k) => fromUs(lines[c.rows.length]?.[k] ?? "")),
    };
  });
  const out = join(import.meta.dirname, "..", "..", "tests", "golden", "formulas.json");
  mkdirSync(join(out, ".."), { recursive: true });
  writeFileSync(out, JSON.stringify({ generator: `LibreOffice ${version} (${app})`, cases }, null, 1) + "\n");
  console.log(`gravado ${out}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
