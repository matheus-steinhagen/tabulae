/**
 * src/grid/fill.ts
 *
 * O QUE É
 * As regras puras de colar e de preencher: o texto separado por tabulações
 * da área de transferência vira um bloco de células; um valor inicial e um
 * passo viram uma série de números ou de datas.
 *
 * POR QUE EXISTE
 * Colar de outra planilha (GRD-04) e preencher série (GRD-05, DEC-13) são
 * uma gravação só, com um desfazer (DEC-17); a tela só monta a prévia e
 * manda o lote à sessão. As regras ficam fora do DOM para serem testadas.
 *
 * CONTRATO
 * - parseTsv(texto) devolve as linhas de células: tabulação separa as
 *   células, quebra de linha separa as linhas (\r\n ou \n); a última quebra
 *   não cria linha; uma célula entre aspas (como o LibreOffice copia a que
 *   tem tabulação, quebra ou aspas) pode ter tabulação e quebra dentro, e ""
 *   vale uma aspa. As linhas podem ter tamanhos diferentes.
 * - series(início, passo, quantos, diasÚteis) devolve os quantos valores
 *   depois do início, ou null quando o início não é número nem data:
 *   número canônico (ponto decimal, como o arquivo guarda; R-04): soma o
 *   passo, com as casas do maior entre início e passo; data AAAA-MM-DD:
 *   soma o passo em dias; com diasÚteis, conta só de segunda a sexta (como
 *   a série de dias da semana do LibreOffice; feriado é domínio e fica de
 *   fora). O passo é um número (inteiro numa data). Com nomes (as listas do
 *   locale: meses e dias da semana, por extenso e abreviados), um início que
 *   é um desses nomes, sem maiúsculas e sem acento, anda na lista pelo passo
 *   inteiro, dando a volta, e escreve como o início (D-063).
 *
 * DEPENDÊNCIAS
 * Pode importar: data/csv
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/fill.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 3. D-044, D-063, D-076.
 *
 * NOTAS PARA IA
 * Aqui só se parte o bloco colado; cada célula vira valor na tela, pela regra
 * única do texto digitado (typedValue, D-076), como na edição de uma célula.
 * A comparação dos nomes da série é a de data/csv (normalize).
 * As listas dos nomes vêm do locale (series.*), nunca do código (R-10).
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

import { normalize } from "../data/csv.js";

/** O bloco de células de um texto separado por tabulações (GRD-04). */
export function parseTsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let i = 0;
  let atCellStart = true;
  while (i < text.length) {
    const c = text[i]!;
    if (atCellStart && c === '"') {
      let j = i + 1;
      let value = "";
      while (j < text.length) {
        if (text[j] === '"' && text[j + 1] === '"') {
          value += '"';
          j += 2;
        } else if (text[j] === '"') break;
        else value += text[j++];
      }
      const next = text[j + 1];
      // Só é célula entre aspas se a aspa final fecha a célula; senão, a aspa é texto.
      if (j < text.length && (next === undefined || next === "\t" || next === "\n" || next === "\r")) {
        cell = value;
        i = j + 1;
        atCellStart = false;
        continue;
      }
    }
    if (c === "\t") {
      row.push(cell);
      cell = "";
      atCellStart = true;
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      atCellStart = true;
    } else {
      cell += c;
      atCellStart = false;
    }
    i++;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const NUMBER = /^-?\d+(\.\d+)?$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function decimals(text: string): number {
  const dot = text.indexOf(".");
  return dot < 0 ? 0 : text.length - dot - 1;
}

/** Os valores da série depois do início (GRD-05, DEC-13); null se o início não é número nem data. */
export function series(start: string, step: string, count: number, weekdays = false, names: readonly (readonly string[])[] = []): string[] | null {
  if (!NUMBER.test(step)) return null;
  const out: string[] = [];
  const named = nameSeries(start, step, count, names);
  if (named) return named;
  if (NUMBER.test(start)) {
    const places = Math.max(decimals(start), decimals(step));
    const scale = 10 ** places;
    const first = Math.round(Number(start) * scale);
    const delta = Math.round(Number(step) * scale);
    for (let k = 1; k <= count; k++) out.push(((first + k * delta) / scale).toFixed(places));
    return out;
  }
  const m = DATE.exec(start);
  if (!m || !Number.isInteger(Number(step))) return null;
  const day = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (day.toISOString().slice(0, 10) !== start) return null;
  const delta = Number(step);
  const sign = delta < 0 ? -1 : 1;
  for (let k = 1; k <= count; k++) {
    if (!weekdays) day.setUTCDate(day.getUTCDate() + delta);
    else {
      for (let n = 0; n < Math.abs(delta) || isWeekend(day); ) {
        day.setUTCDate(day.getUTCDate() + sign);
        if (!isWeekend(day)) n++;
      }
    }
    out.push(day.toISOString().slice(0, 10));
  }
  return out;
}

/**
 * A série por extenso (GRD-05): o início é um nome de uma das listas do
 * locale (os meses, os dias, por extenso ou abreviados), sem maiúsculas e
 * sem acento; a série anda pelo passo na lista, em volta, e escreve como o
 * início (tudo maiúsculo, a primeira maiúscula ou como a lista), como o
 * LibreOffice (D-063).
 */
function nameSeries(start: string, step: string, count: number, names: readonly (readonly string[])[]): string[] | null {
  const word = start.trim();
  const key = normalize(word);
  if (key === "" || !Number.isInteger(Number(step))) return null;
  for (const list of names) {
    const at = list.findIndex((n) => normalize(n) === key);
    if (at < 0) continue;
    const shape = (n: string) =>
      word === word.toUpperCase() && word !== word.toLowerCase() ? n.toUpperCase() : word[0] === word[0]!.toUpperCase() && word[0] !== word[0]!.toLowerCase() ? n[0]!.toUpperCase() + n.slice(1) : n;
    const out: string[] = [];
    const len = list.length;
    for (let k = 1; k <= count; k++) out.push(shape(list[(((at + k * Number(step)) % len) + len) % len]!));
    return out;
  }
  return null;
}

function isWeekend(day: Date): boolean {
  const d = day.getUTCDay();
  return d === 0 || d === 6;
}
