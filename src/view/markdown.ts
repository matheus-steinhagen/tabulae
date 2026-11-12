/**
 * src/view/markdown.ts
 *
 * O QUE É
 * A tabela Markdown de uma visualização: o cabeçalho e as linhas como a
 * grade os mostra.
 *
 * POR QUE EXISTE
 * "Copiar como tabela Markdown" (GRA-17) põe o que se vê numa nota; o Ctrl+C
 * segue copiando a célula como o arquivo a tem.
 *
 * CONTRATO
 * - markdownTable(cabeçalho, linhas) devolve o texto da tabela, com uma
 *   linha de separação; "|" vira "\|", quebras de linha viram espaço; uma
 *   célula vazia fica vazia.
 *
 * DEPENDÊNCIAS
 * Pode importar: nenhum módulo de src/
 * Não pode importar: obsidian
 *
 * TESTES
 * tests/markdown.test.ts
 *
 * REFERÊNCIAS
 * Especificação, seção 5.2 (item 2).
 *
 * NOTAS PARA IA
 * O valor é o mostrado (a lista como itens separados por vírgula), como a
 * GRA-17 pede; o locale de exibição (VAL-02) ainda não existe.
 *
 * DIÁRIO DE DECISÕES
 * Nenhuma decisão local.
 */

function escape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

export function markdownTable(header: readonly string[], rows: readonly (readonly string[])[]): string {
  const line = (cells: readonly string[]) => `| ${cells.map(escape).join(" | ")} |`;
  return [line(header), `|${header.map(() => " --- ").join("|")}|`, ...rows.map(line)].join("\n") + "\n";
}
