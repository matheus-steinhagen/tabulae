// Colar e preencher (especificação 3; GRD-04, GRD-05; D-044): as regras puras.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTsv, series } from "../src/grid/fill.js";

test("o texto com tabulações vira o bloco; aspas guardam tabulação, quebra e aspas", () => {
  assert.deepEqual(parseTsv("a\tb\r\nc\td\n"), [["a", "b"], ["c", "d"]]);
  assert.deepEqual(parseTsv("um\n\ndois"), [["um"], [""], ["dois"]]);
  assert.deepEqual(parseTsv('"x\ty"\t"linha\nnova"\t"diz ""oi"""\n'), [["x\ty", "linha\nnova", 'diz "oi"']]);
  assert.deepEqual(parseTsv('5" de altura\tok'), [['5" de altura', "ok"]], "a aspa que não fecha a célula é texto");
  assert.deepEqual(parseTsv("só\t\n"), [["só", ""]]);
  assert.deepEqual(parseTsv(""), []);
});

test("a série: números com as casas, datas por dia e por dia útil; texto não", () => {
  assert.deepEqual(series("1", "1", 3), ["2", "3", "4"]);
  assert.deepEqual(series("0.1", "0.2", 3), ["0.3", "0.5", "0.7"], "sem o erro do binário");
  assert.deepEqual(series("10", "-2.5", 2), ["7.5", "5.0"]);
  assert.deepEqual(series("2026-01-30", "1", 3), ["2026-01-31", "2026-02-01", "2026-02-02"]);
  assert.deepEqual(series("2026-11-13", "1", 3, true), ["2026-11-16", "2026-11-17", "2026-11-18"], "sexta, depois segunda");
  assert.deepEqual(series("2026-11-14", "1", 1, true), ["2026-11-16"], "do sábado para a segunda");
  assert.equal(series("abc", "1", 2), null);
  assert.equal(series("2026-02-30", "1", 2), null, "dia que não existe");
  assert.equal(series("2026-01-01", "0.5", 2), null, "passo de data é inteiro");
  assert.equal(series("1", "x", 2), null);
});

test("a série por extenso anda na lista do locale, dá a volta e escreve como o início (D-063)", () => {
  const months = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const days = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  const short = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const names = [months, days, short];
  assert.deepEqual(series("novembro", "1", 3, false, names), ["dezembro", "janeiro", "fevereiro"]);
  assert.deepEqual(series("Marco", "2", 2, false, names), ["Maio", "Julho"], "sem acento, e a maiúscula do início");
  assert.deepEqual(series("SEX", "1", 2, false, names), ["SÁB", "DOM"]);
  assert.deepEqual(series("segunda-feira", "-1", 1, false, names), ["domingo"]);
  assert.equal(series("março", "0.5", 1, false, names), null, "passo inteiro só");
  assert.equal(series("abacaxi", "1", 1, false, names), null);
  assert.deepEqual(series("3", "1", 1, false, names), ["4"], "o número continua número");
});
