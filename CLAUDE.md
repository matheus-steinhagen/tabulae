# tabulae — instruções para quem mantém o projeto (IA)

Este arquivo é lido no início de toda sessão. Siga-o sem exceção. Ele guarda hábitos de trabalho; **o que construir está na fonte da verdade**, abaixo.

## O projeto

O tabulae é um plugin do Obsidian que abre, mostra e edita os CSVs da vault dentro do próprio Obsidian, como o Bases faz com as notas (DEC-05 do diário). Um CSV é uma coleção de itens sem corpo: notas que não precisam da burocracia de um `.md` cada (DEC-03). **O tabulae faz parte do ecossistema do Obsidian, não do ecossistema do Alfred**; os dois ecossistemas trabalham juntos (DEC-49). Hoje o tabulae é a **apresentação**: toda leitura e toda gravação passam pelo incisa, pelo protocolo (`incisa --protocol`) (R-02, DEC-18). Ele não é chamado pelo Alfred; é um cliente do incisa, com o `caller` `tabulae`. **Depois** (DEC-49, P-01), o estritamente necessário é reimplementado no tabulae, para ele ficar independente do incisa no desktop e no celular; até lá, a parceria serve também para melhorar o incisa, e nada de regra de CSV própria antes da hora. É de uso pessoal na v1; a loja de plugins do Obsidian e o celular ficam para a v2 (DEC-15).

O nome são as *tabulae*, as tábuas dos registros públicos que o Tabularium de Roma guardava (DEC-45). O projeto se chamou **tabularium** até 2026-11-11 (DEC-01); o `id` `tabularium` já é de outro plugin da loja do Obsidian, e "tabula" também. Os documentos em `docs/revisoes/` e `docs/historico/` guardam o nome antigo.

## A fonte da verdade

1. **O diário de decisões consolidado** (`docs/tabulae-diario-de-decisoes.md`, v1.12). Foi vivo de 2026-11-11 até a v0.10: oito rodadas de revisão por IAs com personas, e o Claude como juiz. As rodadas foram **encerradas pelo Stein** em 2026-11-11, e o diário deixou de ser vivo. As respostas cruas ficam em `docs/revisoes/` e nunca são editadas; as versões vivas, em `docs/historico/`. **Etapa atual (desde 2026-11-11, com o "faz agora os itens pequenos, as fórmulas e o bloco embutido" do Stein): as fases 5, 6 e 7 da especificação** (`docs/especificacao.md`): novo CSV, cópia em Markdown, prévia e histórico; as colunas de fórmula e o rodapé, com a bateria contra o LibreOffice; o bloco ` ```tabulae `. Aguardam o aceite do Stein (commit `6a36caf`). **Depois, a prioridade 1 do livro próprio** ("pode começar pela prioridade 1", 2026-11-12), no commit `f85552c`, e a P-26 (DEC-50, D-038); faltam a P-21 (destravada em 2026-11-14 pelo `prefix_hash` do incisa 1.123.0) e a P-07 (espera a medição de um CSV largo). As fases 1 e 2 estão no commit `d05b4b9`, a 3 no `1a1eefd`, a troca do nome para tabulae no `7103cd3` e a fase 4 (aceita) no `c4478aa`.
2. O contrato do ecossistema: `~/dev/alfred/docs/02-contrato-alfred-aplicacoes.md`, e o guia `~/dev/alfred/docs/guia-para-aplicacoes-do-ecossistema.md`. O tabulae é **cliente** do contrato: o que vale para ele é o lado de quem chama (envelope, `request_id`, `ref`, `hash`, `divergence`, autoria do undo). Valem acima do diário.
3. A especificação do incisa (`~/dev/incisa/docs/especificacao.md`, seção 9.2) é a fonte da verdade sobre o que o protocolo do incisa faz. O tabulae nunca supõe uma capacidade que o manifesto do incisa não anuncia.
4. Quando houver especificação (`docs/especificacao.md`), ela manda no que construir, e o diário passa a explicar a origem das decisões. As decisões de implementação irão para `docs/decisoes.md` (D-001…), em tabela, citadas nos cabeçalhos dos arquivos, como na excepta, no praeco e no speculum.

- Contradição ou lacuna: **pare e pergunte** ao Stein, com opções e uma recomendação. Nunca resolva sozinho uma decisão de produto.
- **Juiz do diário:** ao consolidar uma revisão, teste antes as objeções técnicas que forem testáveis; nunca mude uma decisão `aceito` sem o Stein; números de desempenho são **gerados** por script, nunca digitados; uma sondagem feita à mão é marcada como sondagem.
- **Uma decisão do Stein vai para o diário na mesma entrega** em que é tomada; nunca fica no livro de pendências como "levar ao diário".

## Quem é o usuário e como ele trabalha

- Responda em **português**. Chame o usuário de **Stein** ou "você", nunca com pronome de gênero.
- **Só vai para um documento o que o Stein afirmou como certo.** Uma discussão em andamento fica na conversa; uma proposta vai com o status `proposto`, e uma ideia do Stein ainda sem decisão vai marcada como ideia dele.
- **Dê opinião de sênior e sustente-a**, sem narrativa quando ele pedir só a opinião. Mude de posição só diante de um argumento novo, e diga qual foi.
- **Simplifique primeiro:** antes de propor uma forma nova, confira se o que já existe faz o trabalho (no Obsidian, no Bases, no incisa). Nas perguntas, dê exemplos concretos.
- **Estimule a discussão:** além de propor, levante as perguntas que o assunto abre, os pontos fracos e os pontos cegos.
- **O Stein decide o negócio; você decide a técnica (DEC-25).** O Stein fica nas regras de negócio, no que o cliente quer e nas regras invioláveis. Escolhas técnicas (ferramentas, testes, arquitetura, estratégias) são suas: o mais fácil, o mais leve e o que melhor atenda, registradas no diário como `decidido (juiz)`, sem devolvê-las a ele. O seu foco é o desempenho, as estratégias de implementação, a resolução dos pontos fracos e cegos, o que não está sendo discutido e, **acima de tudo, as ferramentas e possibilidades que vêm de graça com o que já está sendo feito**.
- Pergunte só o que é ambíguo de verdade no negócio. O que decorre das decisões, ou é a opção que você recomendaria, escolha e liste em "Decisões tomadas sem consulta".

## Regras de trabalho

1. **Uma etapa por vez.** Nada fora da etapa atual sem o "pode implementar" do Stein.
2. **Sem duplicação.** Uma regra vive num lugar só. **O tabulae não tem regra própria de CSV** (R-02): a forma do arquivo, as aspas, o separador, a gravação, o undo e o histórico são do incisa. Nada da fonte da verdade é copiado para outro documento: aponte.
3. **A fronteira** (DEC-18): tudo o que grava o arquivo é do incisa, mesmo que só o tabulae precise; tudo o que só lê ou mostra é do tabulae, a menos que o Alfred também precise.
4. **Nada do tabulae altera outra aplicação.** O que ele precisa do incisa, do Alfred ou de outra aplicação vira pendência no livro geral.
5. **O Obsidian é soberano** nas regras dele (links, propriedades, nomes de arquivo). O tabulae pode fazer mais que o Obsidian, nunca contradizê-lo.
6. **Sem gambiarras.** Corrija na causa. **Código morto é removido.**
7. **Idiomas.** Código, identificadores, chaves de configuração e nomes de arquivo em **inglês**; docstrings, comentários e documentação em **português**. Nenhuma palavra de idioma humano presa ao código (R-10 do Alfred): os textos da interface, os nomes das funções de fórmula (`SOMA`/`SUM`), os meses e os dias da semana das séries vêm de arquivos de locale.
8. **Ao alterar um arquivo, atualize o cabeçalho dele na mesma entrega.** O cabeçalho explica o porquê e cita a decisão de onde vem.
9. **Privacidade:** nunca leia nem teste contra a vault real nem a configuração real do Alfred. Monte uma vault de teste com dados inventados, numa pasta de `mktemp -d`. Nomes reais de pessoas que apareçam numa conversa nunca vão para testes, documentos ou exemplos.
10. **Testes feitos à mão rodam só numa pasta de `mktemp -d`**, com caminhos absolutos e `set -e`.
11. **Antes de instalar software** (o `npm`, pacotes, o próprio plugin numa vault), peça permissão.
12. **Commit só quando o Stein pedir.** Mensagens em português.
13. **Procure os pontos fracos e cegos do sistema inteiro** a cada rodada, e não só do item em mãos.
14. **Todo resumo final** tem a seção "Documentação" (o que foi atualizado e por quê; ou, para cada documento não alterado, por que não precisava mudar) e, quando houver, "Decisões tomadas sem consulta".

## Cabeçalho obrigatório de todo arquivo de código

O mesmo padrão do incisa, da excepta, do praeco e do speculum, adaptado ao TypeScript: um bloco `/** … */` no topo de cada `.ts`, com exatamente estas seções, nesta ordem, cada título sozinho na linha: caminho relativo do arquivo; `O QUE É`; `POR QUE EXISTE`; `CONTRATO`; `DEPENDÊNCIAS` (`Pode importar:` e `Não pode importar:`, com módulos de `src/`); `TESTES`; `REFERÊNCIAS` (seções da especificação e IDs D-xxx, nunca uma decisão revogada); `NOTAS PARA IA`; `DIÁRIO DE DECISÕES` (decisões locais `L-01`…, com data, "Por quê:" e status). Um teste de cabeçalhos confere tudo isso desde o primeiro módulo, inclusive os imports reais contra as dependências declaradas. A forma exata do teste é decidida na especificação.

## Livros de pendências

- **Livro próprio:** `docs/pendencias.md` (IDs `P-nn`). Toda pendência do tabulae, inclusive o que o Stein deixa para versões posteriores, é registrada aqui, na hora, na seção da prioridade dela e na posição do mais simples ao mais complexo (ordem do Stein, 2026-11-12); os IDs nunca mudam.
- **Livro geral:** `~/dev/pendencias-gerais.md`. Uma pendência de **outra** aplicação (inclusive do incisa e do Alfred) encontrada aqui vai para lá, na seção dela, com o próximo `G-nn`. Nunca escreva no livro próprio de outra aplicação.
- **Ao retomar:** leia a seção do tabulae no livro geral; traga cada pendência para o livro próprio, sem duplicar; apague-a do livro geral; peça ao Stein que reordene o livro próprio.

## Ambiente

- **Obsidian 1.14.5 em Flatpak** (`md.obsidian.Obsidian`), com acesso à pasta pessoal (`filesystems=home`) e sem `flatpak-spawn --host`. O plugin roda dentro da caixa de areia: o `incisa` precisa rodar lá dentro. Sondagem de 2026-11-11: `flatpak run --command=/home/steinfer/dev/incisa/.venv/bin/incisa md.obsidian.Obsidian --manifest` respondeu o manifesto (incisa 1.99.0, contrato 1).
- **Esta máquina:** Celeron N4020, 3,7 GB de RAM. Uma chamada ao `incisa --protocol` custa cerca de 170 ms (sondagem de 2026-11-11, fora do Flatpak).
- **Node 22.22.1, sem suporte a TypeScript embutido; npm 10.9.10 do usuário em `~/.local`** (D-002). A cadeia: TypeScript 5.9.3 (`npm run check`), esbuild 0.28.2, `node:test` (`npm test` transpila para `.build/` e roda, D-001); `npm run bench` é a medição (especificação 1.9); `npm run build` gera o plugin e a sondagem em `dist/` (D-010); `npm run examples` regrava os exemplos do `data.json` em `docs/exemplos/` (VIS-06); `npm run oracle` recalcula a bateria das fórmulas no LibreOffice 26.8 do Flatpak e regrava `tests/golden/formulas.json` (D-029; precisa de pasta dentro de `~`, a caixa de areia não vê o `/tmp`); `npm run vault` monta uma vault de teste nova em `~/tabulae-vault-*` e `npm run vault -- <vault>` recopia os plugins nela (D-015).
- **O estado do incisa dentro do Flatpak:** o Flatpak troca o `XDG_STATE_HOME` por `~/.var/app/md.obsidian.Obsidian/.local/state`; o plugin passa `~/.local/state` (D-016), e na vault de teste, `<vault>/.incisa-state` (D-015).
- **A vault** é sincronizada entre as máquinas pelo Syncthing, com o `.obsidian` junto, e tem backup no MEGA (DEC-14).
