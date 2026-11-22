# tabulae — Livro de pendências

> **Criado em:** 2026-11-11 · **Autor e decisor:** Stein
> **Feitas em 2026-11-12 e retiradas:** P-25 (o vazio esvazia pelo `unset`), P-16 (capacidades por função, D-032), P-15 (medição do motor, S-30), P-17 (abrir com um `record.query` só, D-033), P-22 (as colunas lidas na gravação, D-034), P-24 (converter para UTF-8, D-035), P-23 (as cópias de conflito do Syncthing, D-036; a mescla linha a linha espera o incisa), P-08 (os painéis do mesmo CSV dividem a sessão, D-037), P-26 (a escolha da coluna quando o cabeçalho mudou, DEC-50, D-038), P-13 (a prévia pelo teclado, D-039), P-09 (apontar a citação da coluna sumida para outra, D-040), P-20 (renomear a coluna, D-041), P-19 (desfazer e reverter pelo histórico, D-042), P-18 (colar e preencher série, D-044).
> **Feitas em 2026-11-14 e retiradas:** P-21 (a releitura só do fim, pelo `prefix_hash` do incisa 1.123.0, D-048; 30 mil linhas: medição em `bench/results/*-2026-11-14-reread.json`). P-28 (colar além do fim cria as linhas novas, sem nome num CSV com nomes, D-049, DEC-56). P-27 (as visualizações do Bases, menos o mapa: a imagem na tabela, D-051; agrupar, filtrar pelo texto e o limite, D-052; a altura das linhas, D-053; os cartões, D-054; a lista, D-055; o kanban, D-056; a janela da linha, D-050). P-29 (o resumo de cada grupo, D-057; recolher pelo teclado continua: Enter no cabeçalho do grupo, como o clique) e P-30 (a ordem manual dos grupos, D-057). P-05 (os cartões, feitos como os do Bases, D-054; retirada pelo Stein). P-31 (recolher os grupos pelo teclado, e o recolher lembrado como no Bases, D-060). P-12 (a licença GPL-3.0, DEC-65, com o arquivo `LICENSE`). P-06 (o modo "seguir", DEC-66, D-061). P-32 (o menu Propriedades, D-067) e P-33 (o menu das visualizações e a visualização padrão, D-068), DEC-70. P-07 (pedir ao incisa só as colunas da visualização) descartada pelo Stein, DEC-75. P-14 (o que faltava das fórmulas: a exportação em `.xlsx` pela SheetJS, D-073, e a referência a outro CSV no bloco embutido e na prévia, D-074), DEC-76.
> **Feita em 2026-11-22 e retirada:** P-01 (a independência do incisa, no desktop e no celular: o tabulae lê e grava o CSV sozinho; especificação, seção 8; DEC-80 a DEC-82; D-079 a D-084).
> **Ordem (Stein, 2026-11-12):** por prioridade e, dentro de cada prioridade, do mais simples ao mais complexo. Os IDs não mudam (são citados no código e nos documentos).
> **O que entra aqui:** as pendências do tabulae, inclusive as que o Stein deixou para versões posteriores. As de outra aplicação vão para o livro geral (`~/dev/senior/pendencias-gerais.md`). As decisões estão no diário (`docs/tabulae-diario-de-decisoes.md`).

## Prioridade 1 — o tabulae rodando liso sobre o incisa (DEC-49)

Nada aberto: a P-07, a última, foi descartada pelo Stein em 2026-11-14 (DEC-75). Com a independência (P-01, 2026-11-22), o tabulae não roda mais sobre o incisa.

## Prioridade 2 — o uso do dia a dia

| ID | O quê | Nasceu em |
|---|---|---|
| P-10 | **A migração dos exemplos do `data.json` entre versões (VIS-06, ARQ-14).** Os exemplos da versão 1 estão em `docs/exemplos/` e são conferidos pelos testes; a migração e o "restaurar da cópia anterior" entram com a versão 2 do esquema. **Conferido em 2026-11-12:** o esquema segue o 1 (a L-03 de `view/config` pôs as fórmulas e o rodapé nele), então não há o que migrar ainda. | Juiz, fase 4, 2026-11-11 |
| P-11 | **A sintaxe do link para uma linha e para uma visualização (DEC-47).** Opções levadas ao Stein: A, `[[Livros.csv#@Duna]]` para a linha e `[[Livros.csv#Lendo]]` para a visualização (o `#` como no Bases, que usa `![[Arquivo.base#Visualização]]` no embed); B, `[[Livros.csv#Duna]]` para a linha e `[[Livros.csv#view:Lendo]]` para a visualização; C, `#Duna` para a linha e sem link de visualização. Falta conferir se o link comum `[[Arquivo.base#Visualização]]`, sem `!`, abre a visualização (a documentação do Bases só fala do embed). Pontos fracos de qualquer opção: renomear a linha quebra o link até o incisa corrigir links de linha; só vale em CSV com nome; nomes com `#`, `|`, `[` ou `]` não cabem no link; a linha escondida pelo filtro abre na visualização padrão. Hoje o código trata `#Nome` como visualização. **Indicação do Stein (2026-11-11, DEC-48):** por enquanto fica assim; o `#` seguirá para o link da linha. **Depois da independência (2026-11-22, DEC-80):** as linhas não têm mais nome; o link de uma linha, se voltar, precisa de outra identidade (o número da linha muda quando outra linha entra ou sai acima). O link de visualização (`#Nome`) segue como está. | Stein, 2026-11-11 |
| P-34 | **Dividir `src/ui/gridView.ts` por responsabilidade (proposto, a confirmar).** Com 2,8 mil linhas depois da independência (eram 3,1 mil), o arquivo junta a tabela, os cartões, a lista, o kanban, os menus e as gravações. Proposta: os pintores dos cartões, da lista e do kanban em `src/ui/paint/`, e as ações de coluna à parte, com a GridView só como dona do estado. Ficou de fora da revisão geral (DEC-79) por ser grande e de risco sem teste da interface. | 2026-11-22 (revisão geral) |

## Prioridade 3 — depois da v1

| ID | O quê | Nasceu em |
|---|---|---|
| P-03 | **O fechamento verificável (depois da v1, DEC-33).** Marcar um período como conferido e, ao reabrir, mostrar o que mudou nas linhas dele desde então, sem travar o CSV (GRA-11 do diário). Mostrar quem mudou e o valor antigo depende do G-163 (a linha no `op.history`). **Desbloqueada (incisa 1.113.0, G-163 (2)):** o `op.history` traz `items`, o `ref` de cada linha tocada. **Depois da independência (2026-11-22, DEC-80):** o tabulae não tem mais o histórico do incisa nem um seu; o fechamento precisará guardar, ao marcar o período, o texto das linhas dele para comparar ao reabrir. | Stein, 2026-11-11 |
| P-04 | **A referência a uma célula de outro CSV nas fórmulas (depois da v1, DEC-34).** Na v1, só a busca numa coluna inteira de outro CSV. A referência a uma célula precisa de caminho relativo à vault, identidade de linha (PC-07), recálculo quando o outro CSV muda, detecção de ciclos entre arquivos e uma regra para o arquivo ausente (FOR-04 do diário). | Stein, 2026-11-11 |

## Prioridade 4 — a independência e a loja

| ID | O quê | Nasceu em |
|---|---|---|
| P-02 | **A loja de plugins do Obsidian (v2, DEC-15).** O `id` `tabulae` estava livre em 2026-11-11 (o `tabularium` e o "tabula" são de outros plugins, DEC-45); conferir de novo antes de publicar; a interface em inglês, com o pt-BR por locale; a instalação do incisa por quem não é o Stein. | Stein, 2026-11-11 |
