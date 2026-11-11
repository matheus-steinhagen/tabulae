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
