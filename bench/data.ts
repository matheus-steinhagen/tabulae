/**
 * bench/data.ts
 *
 * O QUE É
 * Os CSVs inventados da medição e da vault de teste.
 *
 * POR QUE EXISTE
 * A medição da fase 1 e a vault de teste da fase 2 usam os mesmos dados,
 * gerados e determinísticos; nunca um CSV real (CLAUDE.md, regra 9).
 *
 * CONTRATO
 * - expensesCsv(linhas): 5 colunas, sem nome (o caso mais comum).
 * - booksCsv(): poucas linhas com nome (@document-title) e uma lista (tags).
 * - wideCsv(linhas, colunas): o CSV muito largo da GRD-14.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * Sem teste próprio: os dados são conferidos pela medição e pela vault.
 *
 * REFERÊNCIAS
 * Especificação, seções 1.9 e 2.10. D-015.
 *
 * NOTAS PARA IA
 * Mudar expensesCsv muda a régua da S-23: meça de novo antes de comparar.
 *
 * DIÁRIO DE DECISÕES
 * L-01 (2026-11-11): saiu de bench/measure.ts para servir à vault de teste.
 *   Por quê: uma regra num lugar só. Status: ativa.
 */

import { crc32, deflateSync } from "node:zlib";

export function expensesCsv(rows: number): string {
  const cats = ["mercado", "casa", "saude", "lazer", "transporte"];
  const lines = ["nome,categoria,valor,data,nota"];
  for (let i = 1; i <= rows; i++) {
    const day = String((i % 28) + 1).padStart(2, "0");
    const month = String((i % 12) + 1).padStart(2, "0");
    lines.push(`item-${String(i).padStart(6, "0")},${cats[i % cats.length]},${(i % 997) + 1}.50,2026-${month}-${day},nota de teste ${i}`);
  }
  return lines.join("\n") + "\n";
}

export function booksCsv(): string {
  return [
    "@document-title,autor,ano,tags",
    'Livro Alfa,Autor Um,1965,"[""ficcao"", ""classico""]"',
    'Livro Beta,Autor Dois,1961,"[""ficcao""]"',
    "Livro Gama,Autor Tres,1972,",
    'Livro Delta,Autor Quatro,1984,"[""ensaio""]"',
  ].join("\n") + "\n";
}

export function wideCsv(rows: number, cols: number): string {
  const header = Array.from({ length: cols }, (_, c) => `coluna_${String(c + 1).padStart(3, "0")}`).join(",");
  const lines = [header];
  for (let r = 1; r <= rows; r++) lines.push(Array.from({ length: cols }, (_, c) => `${r}.${c + 1}`).join(","));
  return lines.join("\n") + "\n";
}

/** Os discos inventados, com a capa, o gênero e o estado (as visualizações do Bases, P-27). */
export const DISCS: readonly { name: string; artist: string; genre: string; state: string; year: number; color: [number, number, number] }[] = [
  { name: "Mar de Vidro", artist: "Banda Alfa", genre: "rock", state: "ouvido", year: 1994, color: [200, 60, 60] },
  { name: "Noite Clara", artist: "Coral Beta", genre: "jazz", state: "na fila", year: 2001, color: [60, 120, 200] },
  { name: "Trilhos", artist: "Banda Alfa", genre: "rock", state: "na fila", year: 1997, color: [220, 160, 40] },
  { name: "Serra Azul", artist: "Trio Gama", genre: "mpb", state: "ouvido", year: 1988, color: [60, 170, 110] },
  { name: "Vento Sul", artist: "Trio Gama", genre: "mpb", state: "ouvindo", year: 2010, color: [150, 80, 190] },
  { name: "Cidade Baixa", artist: "Coral Beta", genre: "jazz", state: "ouvido", year: 2015, color: [90, 90, 90] },
];

/** O CSV dos discos: a capa como caminho, como link e como cor, para as três regras do Bases (D-051). */
export function discsCsv(): string {
  const lines = ["@document-title,artista,genero,estado,ano,capa"];
  DISCS.forEach((d, i) => {
    const file = `capas/${d.name.toLowerCase().replace(/ /g, "-")}.png`;
    const capa = i === 1 ? `[[${file.slice(6)}]]` : i === 5 ? "#5a5a5a" : file;
    lines.push(`${d.name},${d.artist},${d.genre},${d.state},${d.year},${capa}`);
  });
  return lines.join("\n") + "\n";
}

/** Um PNG de cor lisa com uma faixa diagonal mais clara (para ver o corte da capa). */
export function png(width: number, height: number, [r, g, b]: [number, number, number]): Buffer {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 3 + 1)] = 0;
    for (let x = 0; x < width; x++) {
      const light = Math.abs(x - y) < width / 8 ? 60 : 0;
      const o = y * (width * 3 + 1) + 1 + x * 3;
      raw[o] = Math.min(255, r + light);
      raw[o + 1] = Math.min(255, g + light);
      raw[o + 2] = Math.min(255, b + light);
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
