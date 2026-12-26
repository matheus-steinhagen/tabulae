# tabulae — instruções para quem mantém o projeto (IA)

Este arquivo é lido no início de toda sessão. Siga-o sem exceção. Ele guarda hábitos de trabalho; **o que construir está na fonte da verdade**, abaixo.

As regras comuns a todas as aplicações (usuário, regras de trabalho, cabeçalho, livros de pendências, máquinas) estão no arquivo abaixo, mantido pelo sênior, e não se repetem aqui:

@~/dev/senior/ecossistema.md

## O projeto

O tabulae é um plugin do Obsidian que abre, mostra e edita os CSVs da vault dentro do próprio Obsidian, como o Bases faz com as notas (DEC-05 do diário). Um CSV é uma coleção de itens sem corpo: notas que não precisam da burocracia de um `.md` cada (DEC-03). **O tabulae é um plugin puro, autossuficiente e completo** (DEC-80 a DEC-82): um editor genérico de CSV, que roda no desktop e no celular, lê e grava o arquivo sozinho e jamais se conecta com nada do ecossistema do Alfred; não conhece o domínio da pessoa nem o `@document-title`. Do incisa, herdou só os conceitos do Obsidian: cada coluna é uma propriedade do frontmatter, cada linha é uma nota sem corpo, o CSV é uma coleção, como uma pasta. Até 2026-11-22 ele foi a apresentação do incisa, pelo protocolo (DEC-18, DEC-49); os commits anteriores ao `b67c777` guardam esse caminho. É de uso pessoal na v1; a loja de plugins do Obsidian fica para a v2 (DEC-15).

O nome são as *tabulae*, as tábuas dos registros públicos que o Tabularium de Roma guardava (DEC-45). O projeto se chamou **tabularium** até 2026-11-11 (DEC-01); o `id` `tabularium` já é de outro plugin da loja do Obsidian, e "tabula" também. Os documentos em `docs/revisoes/` e `docs/historico/` guardam o nome antigo.

## A fonte da verdade

1. **O diário de decisões consolidado** (`docs/tabulae-diario-de-decisoes.md`, v1.37). Foi vivo de 2026-11-11 até a v0.10: oito rodadas de revisão por IAs com personas, e o Claude como juiz. As rodadas foram **encerradas pelo Stein** em 2026-11-11, e o diário deixou de ser vivo. As respostas cruas ficam em `docs/revisoes/` e nunca são editadas; as versões vivas, em `docs/historico/`. **Etapa atual (desde 2026-11-11, com o "faz agora os itens pequenos, as fórmulas e o bloco embutido" do Stein): as fases 5, 6 e 7 da especificação** (`docs/especificacao.md`): novo CSV, cópia em Markdown, prévia e histórico; as colunas de fórmula e o rodapé, com a bateria contra o LibreOffice; o bloco ` ```tabulae `. Aceitas pelo Stein em 2026-11-15 (DEC-77, commit `6a36caf`). **Depois, a prioridade 1 do livro próprio** ("pode começar pela prioridade 1", 2026-11-12), no commit `f85552c`, e a P-26 (DEC-50, D-038); a P-21 (D-048) em 2026-11-14; a P-07 foi descartada pelo Stein (DEC-75), e a prioridade 1 está vazia. A revisão geral do código (DEC-79, D-075 a D-078) está nos commits `4ec7629` a `126c468`. **A independência (P-01; DEC-80 a DEC-82; especificação, seção 8; D-079 a D-084)** está no commit `b67c777`, à espera do aceite do Stein na vault de teste, no desktop e no celular. **Depois (2026-12-21): o `[[link]]` em qualquer valor (DEC-83, D-085) e o filtro do bloco como o do Bases (DEC-84, DEC-85, D-086), a ordem das colunas por arrastar, também no arquivo (DEC-86, D-087), e o bloco que edita, com a mesma grade do painel, só o conteúdo (DEC-87, DEC-88, D-088, D-089), e a divisão da grade (P-34, D-090, D-091). Em 2026-12-22, a revisão geral (D-092) e um filtro só, o do Bases, também na grade (DEC-89, D-093), o .xlsx próprio (P-35, D-094) e a coluna de fórmula de outro CSV (P-04, DEC-91, D-095); o manual das fórmulas e a fórmula sem referência em todas as linhas (D-096). Em 2026-12-26, a planilha nova e o título editável, como no Bases (D-097).** As fases 1 e 2 estão no commit `d05b4b9`, a 3 no `1a1eefd`, a troca do nome para tabulae no `7103cd3` e a fase 4 (aceita) no `c4478aa`.
2. O contrato do ecossistema e a especificação do incisa não valem mais para o tabulae (DEC-82): ele não é cliente de nenhuma aplicação.
3. A especificação (`docs/especificacao.md`) manda no que construir, e o diário explica a origem das decisões. As decisões de implementação estão em `docs/decisoes.md` (D-001…), em tabela, citadas nos cabeçalhos dos arquivos.

- Contradição ou lacuna: **pare e pergunte** ao Stein, com opções e uma recomendação. Nunca resolva sozinho uma decisão de produto.

## Como o Stein quer a conversa aqui

- **Estimule a discussão:** além de propor, levante as perguntas que o assunto abre, os pontos fracos e os pontos cegos.
- **O foco técnico (DEC-25):** o desempenho, as estratégias de implementação, a resolução dos pontos fracos e cegos, o que não está sendo discutido e, **acima de tudo, as ferramentas e possibilidades que vêm de graça com o que já está sendo feito**. As escolhas técnicas vão para o diário como `decidido (juiz)`.

## Regras de trabalho

Os números são estáveis, porque o código e os documentos os citam. Uma regra marcada com § está em `~/dev/senior/ecossistema.md`, nessa seção, e não se repete aqui.

1. **Uma etapa por vez.** §3.1.
2. **Sem duplicação.** §3.2. A regra do formato do CSV mora num lugar só, `src/data/csv.ts` (D-079); a da sessão, em `src/data/session.ts` (D-080).
3. **A fronteira** (DEC-80): os dados (`src/data/`) não importam o Obsidian nem a tela; a tela (`src/ui/`, `view/`, `grid/`, `formula/`, `i18n/`) só desenha e repassa as ordens; o disco passa pela API da vault, em `src/ui/files.ts`. Nada de módulo do Node: o plugin roda no celular (D-084). O DEC-18 está revogado por esta regra.
4. **Nada desta aplicação altera outra**; o que ela precisa de outra vira pendência no livro geral. §3.3.
5. **O Obsidian é soberano** nas regras dele (links, propriedades, nomes de arquivo). O tabulae pode fazer mais que o Obsidian, nunca contradizê-lo.
6. **Sem gambiarras; código morto é removido.** §3.4.
7. **Idiomas.** §3.5. Os textos da interface, os nomes das funções de fórmula (`SOMA`/`SUM`), os meses e os dias da semana das séries vêm de arquivos de locale.
8. **Ao alterar um arquivo, atualize o cabeçalho dele na mesma entrega**, citando a decisão de onde vem. §3.6.
9. **Nunca dados reais; sandbox com dados inventados.** §3.8.
10. **Testes feitos à mão** só numa pasta de `mktemp -d -p "$HOME/.cache"`, com `set -e`. §3.9.
11. **Antes de instalar software ou baixar modelos, peça permissão**; compare ferramenta de agente com o que já está instalado. §3.12. Vale para o `npm`, os pacotes e o próprio plugin numa vault.
12. **Commit só quando o Stein pedir.** §3.13.
13. **Procure os pontos fracos e cegos do sistema inteiro.** §3.14.
14. **Todo resumo final** tem "Documentação" e "Decisões tomadas sem consulta". §3.15.

## Cabeçalho obrigatório

O padrão está em `~/dev/senior/ecossistema.md`, seção 6, no bloco `/** … */` do topo de cada `.ts`, com `DEPENDÊNCIAS` em módulos de `src/`. A forma exata do teste é decidida na especificação.

## Livro próprio

`docs/pendencias.md` (IDs `P-nn`), inclusive o que o Stein deixa para versões posteriores, na seção da prioridade dela e na posição do mais simples ao mais complexo (ordem do Stein, 2026-11-12); os IDs nunca mudam.

## Ambiente

- **Obsidian 1.14.5 em Flatpak** (`md.obsidian.Obsidian`), com acesso à pasta pessoal (`filesystems=home`). O plugin não chama programa externo: tudo passa pela API da vault, a mesma no celular.
- **Esta máquina:** Celeron N4020, 3,7 GB de RAM. Leitura de 30 mil linhas pela sessão: cerca de 70 ms; edição gravada, cerca de 55 ms (`bench/results/*-2026-11-22-session.json`).
- **Node 22.22.1, sem suporte a TypeScript embutido; npm 10.9.10 do usuário em `~/.local`** (D-002). A cadeia: TypeScript 5.9.3 (`npm run check`), esbuild 0.28.2, `node:test` (`npm test` transpila para `.build/` e roda, D-001); `npm run bench` é a medição (especificação 1.9); `npm run build` gera o plugin minificado em `dist/tabulae/` (D-084); `npm run examples` regrava os exemplos do `data.json` em `docs/exemplos/` (VIS-06); `npm run oracle` recalcula a bateria das fórmulas no LibreOffice 26.8 do Flatpak e regrava `tests/golden/formulas.json` (D-029; precisa de pasta dentro de `~`, a caixa de areia não vê o `/tmp`); `npm run vault` monta uma vault de teste nova em `~/tabulae-vault-*` e `npm run vault -- <vault>` recopia o plugin nela (D-015).
- **A vault** é sincronizada entre as máquinas pelo Syncthing, com o `.obsidian` junto, e tem backup no MEGA (DEC-14).
