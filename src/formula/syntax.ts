/**
 * src/formula/syntax.ts
 *
 * O QUE É
 * A tradução do texto das fórmulas: da forma do locale (SOMA, vírgula
 * decimal) para a canônica do ODF (SUM, ponto decimal) e de volta; as
 * referências estruturadas ([@preço], [valor], [@[preço unitário]]) para
 * o endereço A1 do motor ou do arquivo exportado.
 *
 * POR QUE EXISTE
 * A fórmula é guardada na forma canônica e mostrada na do locale (FOR-03);
 * dentro do tabulae só existem referências estruturadas (FOR-05); o motor
 * e a exportação só entendem A1. A tradução é um módulo puro, separado do
 * motor (ARQ-09, rodada 7).
 *
 * CONTRATO
 * - SYNTAX_VERSION é a versão do analisador: a gramática em que as fórmulas
 *   guardadas estão escritas (FOR-03). Muda quando o texto guardado de uma
 *   fórmula passar a significar outra coisa; o data.json a grava ao lado
 *   das fórmulas (formulaSyntax), e uma versão mais nova que esta não é lida
 *   nem regravada (D-062).
 * - imageInner(fórmula) dá o argumento de uma fórmula que é inteira
 *   IMAGE(…), ou null (D-051).
 * - scan(fórmula, visitante) percorre o texto e chama o visitante para cada
 *   nome de função (seguido de "("), número e referência estruturada; o
 *   texto entre aspas nunca é tocado.
 * - toCanonical(texto, nomes) e toLocalized(texto, nomes): nomes é o mapa
 *   de um lado para o outro (maiúsculas); o número troca o separador
 *   decimal ("," no locale, "." na canônica).
 * - toOdfNames(fórmula) troca os nomes que o arquivo ODF escreve de outro
 *   jeito (XLOOKUP é COM.MICROSOFT.XLOOKUP no .ods; D-064).
 * - references(fórmula) lista as referências: { column, row } (row é true em
 *   [@x], a célula da mesma linha; false em [x], a coluna inteira).
 * - functionNames(fórmula) lista os nomes de função usados.
 * - renameReference(fórmula, de, para) troca as referências à coluna de
 *   pela coluna para, na mesma forma ([@x] ou [x]; [[ ]] quando o nome
 *   pede); as outras ficam como estão escritas (D-040).
 * - renameInside(fórmula, função, renomear) troca o nome só das referências
 *   dentro das chamadas daquela função (o SUBTOTAL do rodapé, D-045).
 * - toA1(fórmula, coluna, linha, linhas, endereço) troca cada referência:
 *   coluna(nome) dá o índice da coluna ou -1; a que não existe faz a
 *   tradução devolver null (#REF!, FOR-01). endereço(col, linha) escreve uma
 *   célula (o motor: "B3"; o ODF: "[.B3]"; ver a1 e odf).
 * - toColumnA1(fórmula, coluna, linhas) é a mesma tradução para a fórmula
 *   de matriz da coluna inteira: cada referência vira a coluna toda
 *   (D-029, L-03 de formula/engine).
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/formulaSyntax.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 6. D-028, D-040, D-045, D-051, D-062, D-064.
 *
 * NOTAS PARA IA
 * O separador de argumentos é ";" nas duas formas (ODF e pt-BR); um locale
 * com "," como separador pediria trocar também o separador aqui.
 * O nome de coluna da referência é comparado exatamente (como o cabeçalho
 * do arquivo), sem normalizar.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

/** A versão do analisador (FOR-03, D-062). */
export const SYNTAX_VERSION = 1;

export interface Reference {
  column: string;
  row: boolean;
  /** O outro CSV, como está escrito (Compras, ou 'Pasta/Compras' sem os apóstrofos); sem ele, o CSV aberto (DEC-67). */
  table?: string;
}

export interface Visitor {
  fn?(name: string): string;
  num?(text: string): string;
  /** O texto que substitui a referência; null a deixa como está escrita. */
  ref?(ref: Reference): string | null;
}

const FN = /^[\p{L}_][\p{L}\p{N}_.]*(?=\s*\()/u;
const NUM = /^\d+(?:[.,]\d+)?/;
const WORD = /^[\p{L}\p{N}_.$]+/u;
/** O nome do outro CSV logo antes da referência: Compras[x] ou 'Minhas compras'[x] (DEC-67). */
const TABLE = /^(?:([\p{L}_][\p{L}\p{N}_.]*)|'((?:[^']|'')+)')(?=\[)/u;
/** O fim de um texto que é o nome de um CSV (o renameInside não troca a referência dele). */
const TABLE_END = /(?:[\p{L}_][\p{L}\p{N}_.]*|'(?:[^']|'')+')$/u;

/** Como o nome de um CSV se escreve na fórmula: entre apóstrofos quando não é um nome simples (DEC-67). */
export function tableText(name: string): string {
  return /^[\p{L}_][\p{L}\p{N}_.]*$/u.test(name) ? name : `'${name.replace(/'/g, "''")}'`;
}

/** Como a referência se escreve, na forma curta quando o nome deixa. */
export function refText(ref: Reference): string {
  const simple = !/[[\]@]/.test(ref.column) && ref.column.trim() === ref.column;
  const body = ref.row ? (simple ? `[@${ref.column}]` : `[@[${ref.column}]]`) : simple ? `[${ref.column}]` : `[[${ref.column}]]`;
  return ref.table === undefined ? body : tableText(ref.table) + body;
}

function readRef(text: string, at: number): { ref: Reference; end: number } | null {
  const rest = text.slice(at);
  const forms: [RegExp, boolean][] = [
    [/^\[@\[([^\]]+)\]\]/, true],
    [/^\[@([^\][]+)\]/, true],
    [/^\[\[([^\]]+)\]\]/, false],
    [/^\[([^\][@]+)\]/, false],
  ];
  for (const [re, row] of forms) {
    const m = re.exec(rest);
    if (m) return { ref: { column: m[1]!.trim(), row }, end: at + m[0].length };
  }
  return null;
}

export function scan(formula: string, visitor: Visitor): string {
  let out = "";
  let i = 0;
  while (i < formula.length) {
    const c = formula[i]!;
    if (c === '"') {
      let j = i + 1;
      while (j < formula.length) {
        if (formula[j] === '"' && formula[j + 1] === '"') j += 2;
        else if (formula[j] === '"') break;
        else j++;
      }
      out += formula.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === "[") {
      const r = readRef(formula, i);
      if (r) {
        out += (visitor.ref ? visitor.ref(r.ref) : null) ?? formula.slice(i, r.end);
        i = r.end;
        continue;
      }
    }
    const rest = formula.slice(i);
    const table = TABLE.exec(rest);
    if (table) {
      const r = readRef(formula, i + table[0].length);
      if (r) {
        const ref = { ...r.ref, table: table[1] ?? table[2]!.replace(/''/g, "'") };
        out += (visitor.ref ? visitor.ref(ref) : null) ?? formula.slice(i, r.end);
        i = r.end;
        continue;
      }
    }
    const fn = FN.exec(rest);
    if (fn) {
      out += visitor.fn ? visitor.fn(fn[0]) : fn[0];
      i += fn[0].length;
      continue;
    }
    const num = NUM.exec(rest);
    if (num && !/[\p{L}\p{N}_.$]/u.test(formula[i - 1] ?? "")) {
      out += visitor.num ? visitor.num(num[0]) : num[0];
      i += num[0].length;
      continue;
    }
    const word = WORD.exec(rest);
    if (word) {
      out += word[0];
      i += word[0].length;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

export function toCanonical(text: string, localToCanonical: ReadonlyMap<string, string>): string {
  return scan(text, {
    fn: (name) => localToCanonical.get(name.toUpperCase()) ?? name.toUpperCase(),
    num: (n) => n.replace(",", "."),
  });
}

export function toLocalized(text: string, canonicalToLocal: ReadonlyMap<string, string>): string {
  return scan(text, {
    fn: (name) => canonicalToLocal.get(name.toUpperCase()) ?? name,
    num: (n) => n.replace(".", ","),
  });
}

/**
 * Os nomes que o ODF escreve diferente do nome da interface: as funções que o
 * LibreOffice tomou do Excel levam o prefixo COM.MICROSOFT. no arquivo (D-064).
 */
const ODF_NAMES: ReadonlyMap<string, string> = new Map([["XLOOKUP", "COM.MICROSOFT.XLOOKUP"]]);

/** A fórmula com os nomes do arquivo ODF (a bateria e a exportação, D-064). */
export function toOdfNames(text: string): string {
  return scan(text, { fn: (name) => ODF_NAMES.get(name.toUpperCase()) ?? name });
}

export function references(formula: string): Reference[] {
  const found: Reference[] = [];
  scan(formula, { ref: (r) => (found.push(r), "") });
  return found;
}

export function functionNames(formula: string): string[] {
  const found: string[] = [];
  scan(formula, { fn: (n) => (found.push(n.toUpperCase()), n) });
  return found;
}

/**
 * O argumento de uma fórmula que é inteira IMAGE(…) (o image() do Bases, D-051),
 * ou null: a fórmula com IMAGE dentro de outra conta não é de imagem.
 */
export function imageInner(formula: string): string | null {
  const text = formula.trim();
  const head = /^IMAGE\s*\(/i.exec(text);
  if (!head) return null;
  let depth = 1;
  for (let i = head[0].length; i < text.length; i++) {
    const c = text[i]!;
    if (c === '"') {
      i++;
      while (i < text.length && !(text[i] === '"' && text[i + 1] !== '"')) i += text[i] === '"' ? 2 : 1;
    } else if (c === "[") {
      let open = 1;
      while (open > 0 && ++i < text.length) open += text[i] === "[" ? 1 : text[i] === "]" ? -1 : 0;
    } else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return i === text.length - 1 ? text.slice(head[0].length, i).trim() : null;
  }
  return null;
}

export function columnLetters(col: number): string {
  let n = col + 1;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export const a1 = (col: number, row: number): string => `${columnLetters(col)}${row + 1}`;
export const a1Range = (col: number, first: number, last: number): string => `${a1(col, first)}:${a1(col, last)}`;
export const odf = (col: number, row: number): string => `[.${a1(col, row)}]`;
export const odfRange = (col: number, first: number, last: number): string => `[.${a1(col, first)}:.${a1(col, last)}]`;

export interface Addressing {
  cell(col: number, row: number): string;
  /** sheet é a folha de outro CSV, quando a planilha tem uma por arquivo (a exportação, DEC-67). */
  range(col: number, first: number, last: number, sheet?: string): string;
}

export const A1: Addressing = { cell: a1, range: a1Range };
export const ODF: Addressing = { cell: odf, range: odfRange };

/** O intervalo de outra folha no ODF: ['Compras'.B2:.B9] (DEC-67). */
export const odfSheetRange = (sheet: string, col: number, first: number, last: number): string => `['${sheet.replace(/'/g, "''")}'.${a1(col, first)}:.${a1(col, last)}]`;

/** A fórmula com as referências em A1; null se alguma coluna não existe (#REF!). */
/** Onde fica, na planilha, a coluna de outro CSV: a coluna e quantas linhas ela tem (DEC-67). */
export type External = (table: string, column: string) => { col: number; rows: number; sheet?: string } | null;

export function toA1(formula: string, column: (name: string) => number, row: number, rows: number, addressing: Addressing = A1, external?: External): string | null {
  let broken = false;
  const out = scan(formula, {
    ref: (r) => {
      if (r.table !== undefined) {
        // Do outro CSV, só a coluna inteira (FOR-04); a célula dele é para depois (P-04).
        const e = r.row ? null : (external?.(r.table, r.column) ?? null);
        if (!e) {
          broken = true;
          return "";
        }
        return addressing.range(e.col, 0, Math.max(0, e.rows - 1), e.sheet);
      }
      const col = column(r.column);
      if (col < 0 || (r.row && row < 0)) {
        broken = true;
        return "";
      }
      return r.row ? addressing.cell(col, row) : addressing.range(col, 0, Math.max(0, rows - 1));
    },
  });
  return broken ? null : out;
}

/** A fórmula de matriz da coluna inteira: cada [@x] vira a coluna x da linha 1 à última; null se alguma coluna não existe. */
export function toColumnA1(formula: string, column: (name: string) => number, rows: number): string | null {
  let broken = false;
  const out = scan(formula, {
    ref: (r) => {
      const col = r.table === undefined ? column(r.column) : -1;
      if (col < 0) {
        broken = true;
        return "";
      }
      return a1Range(col, 0, Math.max(0, rows - 1));
    },
  });
  return broken ? null : out;
}

/** Troca as referências à coluna from pela coluna to; as outras ficam como estão escritas (D-040). */
export function renameReference(formula: string, from: string, to: string): string {
  return scan(formula, {
    ref: (r) => {
      if (r.table !== undefined || r.column !== from) return null;
      const simple = !/[[\]@]/.test(to) && to.trim() === to;
      if (r.row) return simple ? `[@${to}]` : `[@[${to}]]`;
      return simple ? `[${to}]` : `[[${to}]]`;
    },
  });
}

/**
 * Reescreve as referências a outro CSV (DEC-67, D-066): rename recebe a
 * referência e devolve a nova (outro nome do CSV, outra coluna) ou null,
 * que a deixa como está escrita. A renomeação de um CSV e a de uma coluna
 * dele passam por aqui.
 */
export function renameExternal(formula: string, rename: (ref: Reference & { table: string }) => Reference | null): string {
  return scan(formula, {
    ref: (r) => {
      if (r.table === undefined) return null;
      const to = rename(r as Reference & { table: string });
      return to === null ? null : refText(to);
    },
  });
}

/**
 * Troca o nome das referências que estão dentro de uma chamada da função fn
 * (em qualquer profundidade), na mesma forma; as de fora e o texto entre
 * aspas ficam como estão. O rodapé usa isso para o SUBTOTAL ver só as linhas
 * visíveis (R-05, D-045).
 */
export function renameInside(formula: string, fn: string, rename: (column: string) => string): string {
  let out = "";
  const inside: boolean[] = [];
  let pending: string | null = null;
  let i = 0;
  while (i < formula.length) {
    const c = formula[i]!;
    if (c === '"') {
      let j = i + 1;
      while (j < formula.length) {
        if (formula[j] === '"' && formula[j + 1] === '"') j += 2;
        else if (formula[j] === '"') break;
        else j++;
      }
      out += formula.slice(i, j + 1);
      i = j + 1;
      pending = null;
      continue;
    }
    if (c === "[") {
      const r = readRef(formula, i);
      if (r) {
        // A coluna de outro CSV não tem linhas escondidas: fica como está (DEC-67).
        const name = inside.includes(true) && !TABLE_END.test(out) ? rename(r.ref.column) : null;
        out += name === null ? formula.slice(i, r.end) : r.ref.row ? `[@[${name}]]` : `[[${name}]]`;
        i = r.end;
        pending = null;
        continue;
      }
    }
    const f = FN.exec(formula.slice(i));
    if (f) {
      out += f[0];
      pending = f[0].toUpperCase();
      i += f[0].length;
      continue;
    }
    if (c === "(") {
      inside.push(pending === fn);
      pending = null;
    } else if (c === ")") inside.pop();
    else if (!/\s/.test(c)) pending = null;
    out += c;
    i++;
  }
  return out;
}

