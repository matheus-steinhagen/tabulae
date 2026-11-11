# Resposta de Claude (modelo), como o pesquisador — 2026-11-11 — sobre o documento v0.4

>[!think] Pensamento do deepseek sobre o nome
> Resposta de Claude (modelo), como o pesquisador — 2026-11-11 — sobre o documento v0.4
> Wait, I'm "the reviewer". The template says "# Resposta de <seu nome (modelo)>, como <persona> — <data> — sobre o documento v<versão>". I'll write "Resposta de Claude (Opus), como o pesquisador". Hmm, but the reviewer is presumably a different model. The prompt says "A sua persona e a sua lente técnica: PERSONA: o pesquisador." It doesn't say which model I am. I'll just say "Resposta do revisor (modelo), como o pesquisador". Better: "Resposta de um revisor (modelo), como o pesquisador — 2026-11-11 — sobre o documento v0.4".

Now content per item.



## R-01
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores (se houver):** concordo com a v0.3 e a v0.4 (versão de esquema, cópia antes da migração, quarentena por entrada, "restaurar da cópia anterior"). A separação dado/configuração/estado de passagem está certa. Falta uma coisa: o **estado de passagem** (o rascunho, a seleção) precisa carregar de que leitura ele nasceu.
- **Cena de uso:** o script do pesquisador reescreveu o `consumo.csv` às 3h; ele abre a grade, digita numa célula, fecha o Obsidian sem gravar, reabre no dia seguinte. O rascunho sobreviveu — mas nasceu de uma leitura que não é mais a do arquivo. Sem carimbo, a tentativa de gravar só descobre isso na `divergence`.
- **O que mudar:** todo rascunho guarda o `hash` da linha e o token de leitura (o do G-163) de quando nasceu. Ao reabrir, se o token não bate com o do arquivo, o rascunho é mostrado como "de uma versão anterior" e a pessoa decide. É um atalho para não tentar uma gravação que já se sabe que vai ser recusada.
- **Perguntas que este item levanta:** o token de leitura sobrevive ao reinício do Obsidian? Se o G-163 ainda não existe, o rascunho guarda o quê?
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** o carimbo envelhece; a mesclagem de três vias (SIN-02) já resolve o caso geral. O carimbo é só para não gastar 11 s numa gravação que vai ser recusada.
- **Ferramenta, API ou fonte (ou "verificar"):** G-163.

## R-02
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o consolidado da v0.3. A leitura em memória derivada e descartável é a regra certa para o pesquisador: ele já viu o LibreOffice "lembrar" um valor que o arquivo não tinha.
- **Cena de uso:** o pesquisador não quer um segundo parser; ele quer que o número da grade venha do mesmo lugar que o número do `head` do arquivo.
- **O que mudar:** a leitura em memória precisa de **duas** coisas do incisa, não uma: o token de versão (G-163) e um token de crescimento (NOVO-1). Sem o segundo, cada linha nova do script custa uma releitura de 30 mil (5,3 s).
- **Perguntas que este item levanta:** o `record.query` aceita `offset`/cursor no manifesto 1.99.0? A S-… não testou (verificar). Se não, é pedido ao incisa.
- **Como verificar ou medir:** medir `record.query` completo vs. `record.query` com `offset` num CSV de 30 mil, no Celeron.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** um `offset` por número de linha mente se uma linha acima foi apagada; o cursor tem de ser por hash da última linha lida, não por número.
- **Ferramenta, API ou fonte (ou "verificar"):** manifesto do incisa 1.99.0 — verificar os parâmetros do `record.query`.

## R-03
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a v0.3 e com a v0.4. A S-10 é exatamente o caso do pesquisador: o script dele muda o cabeçalho (`kwh` → `energia_kwh`) e a grade antiga recria `kwh` em silêncio. O G-166 é o pedido certo, e a recusa deve levar ao aviso de esquema (GRD-11).
- **Cena de uso:** o script do pesquisador mudou o nome de uma coluna para ficar mais claro; ele abre a grade de ontem, edita uma célula de `kwh`, e a coluna volta vazia no fim, sem aviso.
- **O que mudar:** além do G-166, guardar no `data.json` o **esquema lido** (a lista de colunas e os tipos inferidos) para a comparação ser local e imediata, sem pedido ao incisa. E a condição do G-166 deve ser a lista de colunas inteira, não só "a coluna X existe".
- **Perguntas que este item levanta:** o G-166 cobre coluna renomeada, coluna a mais e coluna a menos? A condição é a lista ordenada ou o conjunto?
- **Como verificar ou medir:** rodar a edição com um script que só faz append (a taxa de recusa deve ser zero) e com um que reescreve o cabeçalho (deve ser 100%).
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** a condição do cabeçalho não protege contra uma reescrita que mantém o cabeçalho e muda valores; para isso continua valendo o hash da linha.
- **Ferramenta, API ou fonte (ou "verificar"):** G-166.

## R-04
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com a rejeição dos padrões de domínio (v0.4) — ISBN é texto porque o valor tem zero à esquerda, não porque "é ISBN". Concordo com a exibição sem `Number` (o código de 17 dígitos mostraria outros dígitos). A regra está certa para o pesquisador: `0.42` fica `0.42` no arquivo e `0,42` na tela.
- **Cena de uso:** o pesquisador digita `0.4237` numa coluna `kwh` que está escrita com duas casas (`0.42`). O que o incisa grava? Se ele arredonda para `0.42` em silêncio, a R-04 foi violada — a pessoa não adivinhou, o **formato da coluna** adivinhou.
- **O que mudar:** o caso da **entrada com mais precisão do que o formato atual da coluna** precisa de regra explícita. Proponho: o `ValueCodec` compara a precisão da entrada com a precisão do último valor da coluna e, se a entrada for mais precisa, mostra "a coluna está escrita com 2 casas; gravar 0,4237 vai arredondar — gravar assim mesmo / ajustar a coluna". Nunca arredondar sem dizer.
- **Perguntas que este item levanta:** o "formato da coluna" do incisa (L-7) tem casas fixas, ou é o formato do último valor gravado? Se tem casas fixas, ele arredonda? (verificar)
- **Como verificar ou medir:** gravar `0.4237` numa coluna que tem `0.42` e ver o que o incisa grava; repetir com `0.4200` e com `0.4`.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** a "precisão da coluna" pode ser enganosa (uma coluna com `0.5` e `0.42` tem 1 e 2 casas); a regra deve usar a maior precisão vista, não a do último valor.
- **Ferramenta, API ou fonte (ou "verificar"):** L-7 do incisa — verificar.

## R-05
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com o escopo ("128 de 30.000") e com o resumo sobre as visíveis (S-13 confirmou). Falta o que o pesquisador mais precisa: **a proveniência do número**. "média 0,42 · 720/720" não diz sobre qual versão do arquivo.
- **Cena de uso:** o script grava uma linha entre a leitura e o cálculo. O número do rodapé é de uma versão que não é mais a do disco, e o pesquisador não tem como saber.
- **O que mudar:** o rodapé mostra, além do escopo, a **hora da leitura e o hash curto do arquivo** (o que o G-163 vai trazer): "média 0,4237 · 720/720 · leitura 14:02 · a1b2c3". Quando o arquivo muda por fora, o rodapé marca "desatualizado" até a releitura — nunca recalcula em silêncio sobre uma leitura velha.
- **Perguntas que este item levanta:** quando a leitura é invalidada (ARQ-04), o rodapé esconde o número ou o mostra marcado? O pesquisador prefere o número marcado a não ter número.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** o hash curto é suficiente para o olho humano, não para prova; o "copiar com procedência" (NOVO-3) leva o hash inteiro.
- **Ferramenta, API ou fonte (ou "verificar"):** G-163.

## R-06
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a v0.3 e a v0.4. A inferência por valor (VAL-01) já respeita a regra; nenhuma coluna `kwh` ou `fase` é tratada por nome.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** o agrupamento por mês de uma coluna ISO data-hora (NOVO-4) é regra de vista, não de domínio? Sim — a chave é calculada pelo tipo, não pelo nome.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-07
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo. "Desktop" inclui o Celeron do pesquisador; o teste é o do pacote final instalado, como está.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## ARQ-01
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com o `spawn` sem shell, o fluxo, o `request_id` e o número de geração. O que falta é o **tempo limite por capacidade**.
- **Cena de uso:** abrir o `consumo.csv` de 30 mil custa um processo (170 ms) + 5,3 s de query; editar uma célula, 11,2 s. Um tempo limite único de 5 s mataria a operação no meio.
- **O que mudar:** tempos-limite separados e generosos: leitura, por exemplo, 30 s; gravação, 60 s; `--manifest`, 5 s. A tela mostra "lendo… (5 s)" e o botão "cancelar". Se o tempo estourar numa gravação, o `request.status` confirma se gravou — nunca repetir às cegas.
- **Perguntas que este item levanta:** o `--protocol` do incisa pode ser interrompido no meio de uma gravação sem deixar o arquivo pela metade? (verificar)
- **Como verificar ou medir:** o tempo real de uma gravação de uma célula em 30 mil é 11,2 s (seção 2); o limite tem de ser folgado sobre isso.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** um tempo limite alto deixa a interface "congelada" à espera; a tela precisa de progresso e de cancelar.
- **Ferramenta, API ou fonte (ou "verificar"):** `child_process.spawn` com `timeout`/`kill` — verificar a semântica no Node 22.

## ARQ-03
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo. O `TextFileView` salvaria por cima do incisa; o `FileView` é o certo.
- **Cena de uso:** o pesquisador já perdeu dado com o LibreOffice salvando por cima; não quer repetir.
- **O que mudar:** confirmar que o `FileView` não tem autosave (o F-01 só descreve o `TextFileView`).
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** verificar no `obsidian.d.ts` que o `FileView` não grava sozinho.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** F-01; `obsidian.d.ts`.

## ARQ-04
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com o debounce, a geração e a troca só dos dados lidos (rascunho e seleção ficam). Falta o caso do script que grava em lote.
- **Cena de uso:** o script do pesquisador grava 24 linhas de uma vez no fim do dia; o debounce de 300 ms relê no meio do lote, e depois de novo, e depois de novo — 3 releituras de 30 mil (16 s).
- **O que mudar:** (1) debounce **adaptativo**: se o `modify` chega de novo antes de a releitura terminar, espera mais; (2) **distinguir append de reescrita** com o NOVO-1: cabeçalho igual + contagem maior = append; pedir só a cauda com `offset`. (3) A gravação do próprio tabularium não precisa de releitura se a resposta do `record.edit` já trouxer a linha (NOVO-2).
- **Perguntas que este item levanta:** o `modify` do Obsidian chega para uma gravação do incisa **dentro do Flatpak**? (F-01, continua `medir`) O atraso é de quantos ms?
- **Como verificar ou medir:** medir o atraso `modify` no Flatpak; medir uma releitura completa vs. uma leitura de cauda com 30 mil.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** o `modify` pode chegar antes de o incisa terminar de gravar; a releitura leria um arquivo pela metade. O `collection.stat` (NOVO-1) com o hash da última linha detecta isso; ou o debounce espera o arquivo "parar".
- **Ferramenta, API ou fonte (ou "verificar"):** F-01; NOVO-1.

## ARQ-05
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o G-158 e com os detalhes (tudo ou nada, a célula na recusa, o `dry_run`). O pesquisador cola 50 medições de uma vez e não pode pagar 8,5 s e 50 undos.
- **Cena de uso:** o pesquisador importa o dia inteiro de um caderno de papel.
- **O que mudar:** enquanto o lote não existe, o tabularium pode agrupar o **preencher para baixo com o mesmo valor** num `record.edit` com `where`+`all` (o incisa já faz, S-09). Para valores diferentes (a série 1,2,3), não há como — é o G-158.
- **Perguntas que este item levanta:** o lote do G-158 segue o desenho do `record.delete` com `refs` (D-357)?
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** G-158.

## ARQ-06
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com a virtualização e com o TanStack Virtual como candidato (verificar licença e teclado).
- **Cena de uso:** 30 mil linhas no Celeron; a grade desenha só as visíveis.
- **O que mudar:** a leitura **paginada** (offset) para a primeira tela aparecer em ~1 s, com o rodapé dizendo "primeiras 500 de 30.000 — carregando". O filtro e a ordem rodam sobre o que já chegou, e o total é recalculado quando a leitura termina. Depende do NOVO-1.
- **Perguntas que este item levanta:** a primeira tela precisa das 30 mil para o filtro? Não — o filtro é sobre o que está em memória, e o total do rodapé espera a leitura terminar (ou mostra "parcial").
- **Como verificar ou medir:** o tempo até a primeira tela com `limit: 200` (a S-… mediu 4,9 s — ainda alto) vs. com `offset` (a medir).
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** a grade com leitura parcial pode mostrar um filtro "certo" sobre dados incompletos; a tela precisa dizer que a leitura ainda corre.
- **Ferramenta, API ou fonte (ou "verificar"):** TanStack Virtual — verificar; `record.query` com `offset` — verificar.

## ARQ-09
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com a prova eliminatória e com a bateria da GRA-09. Falta o **oráculo do script**.
- **Cena de uso:** o pesquisador compara a média do rodapé com a do script em Python. Se as duas divergirem na 7ª casa, ele confia no script — e volta para o terminal.
- **O que mudar:** a bateria inclui o Python (`sum`, `math.fsum`, `statistics.mean`) como segundo oráculo (NOVO-5). O objetivo não é o tabularium concordar com o Python, é **saber onde discorda** e mostrar. A DEC-26 (LibreOffice) continua a referência da compatibilidade; a autoridade do número para o pesquisador é uma pergunta ao autor (Q abaixo).
- **Perguntas que este item levanta:** para dados de medição, a autoridade é o LibreOffice (DEC-26) ou o script que escreveu o CSV? Se o script usa `math.fsum`, ele dá um número diferente do LibreOffice em somas longas.
- **Como verificar ou medir:** rodar a mesma bateria no LibreOffice e no Python 3 do sistema; comparar.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** o Python tem várias somas; a "verdade" depende de qual o script usa. O painel mostra os dois métodos, com a diferença.
- **Ferramenta, API ou fonte (ou "verificar"):** Python do sistema (o incisa usa; verificar a versão); LibreOffice 26.8.

## VAL-01
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com o aperto (zero à esquerda, separador de milhar, ISO). Falta a **data-hora ISO**.
- **Cena de uso:** a coluna `momento` do pesquisador é `2026-11-10T00:00` — data **com hora**. A VAL-01 só fala de data (`2026-11-11`).
- **O que mudar:** inferir data-hora ISO também, e a vista agrupar por mês/dia/hora (NOVO-4). A data-hora é o caso do pesquisador; sem ela, `momento` vira texto e não se agrupa por mês.
- **Perguntas que este item levanta:** a data-hora ISO com fuso (`…Z`, `…+00:00`) entra? O pesquisador grava UTC ou local? (o script dele decide)
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** a data-hora sem fuso é ambígua entre máquinas; a regra deve tratar o texto como está e nunca converter para o fuso local em silêncio.
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VAL-06
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com a rejeição da aritmética decimal exata e com a referência ao LibreOffice. Mas o ponto cego para o pesquisador é **qual número é a verdade**: o script, o LibreOffice ou o motor. A S-08 mostrou que o JS ingênuo erra; o `sum` do Python também erra; o `math.fsum` acerta.
- **Cena de uso:** a média de 720 leituras de `kwh`; o script dá `0.4236999…`, o LibreOffice arredonda, o motor com `precisionEpsilon` pode dar outro número.
- **O que mudar:** o rodapé mostra o **método** (soma/contagem, ou o nome da fórmula) e o `n`. E o "conferir com o script" (NOVO-5) mostra a diferença quando ela passa de um limiar.
- **Perguntas que este item levanta:** a grade deve mostrar o valor sem arredondar a um atalho? O pesquisador quer `0,4237`, não `0,42`.
- **Como verificar ou medir:** o `precisionRounding`/`precisionEpsilon` do HyperFormula na média de 720 valores — a GRA-09 testa.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** mostrar dois números (o do motor e o do script) confunde; só mostrar quando a diferença passar de `1e-9`, com "por quê?".
- **Ferramenta, API ou fonte (ou "verificar"):** F-02; GRA-09.

## FOR-02
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o escopo e o total das visíveis a um clique. Acrescento a proveniência (R-05).
- **Cena de uso:** o pesquisador lê "média 0,4237 · 720/720 · leitura 14:02" e sabe que o número é de agora.
- **O que mudar:** a hora e o hash curto ao lado do número; o "copiar com procedência" (NOVO-3) leva o hash inteiro.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** G-163.

## FRO-04
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a v0.3 (busca casa o valor do arquivo e o mostrado) e com a v0.4 (casa dentro das listas, S-12).
- **Cena de uso:** filtrar 30 mil em memória a cada tecla é rápido (poucos ms); o gargalo é a leitura, não o filtro.
- **O que mudar:** o filtro precisa **sobreviver à releitura**: quando o arquivo muda (ARQ-04), o filtro é reaplicado sobre a leitura nova, sem a pessoa reconfigurar.
- **Perguntas que este item levanta:** o filtro por data-hora (NOVO-4) — "mês = 2026-11" — é uma regra de vista sobre a chave calculada?
- **Como verificar ou medir:** o custo de filtrar 30 mil por tecla (esperado < 10 ms no Celeron).
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRD-10
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com a proposta do juiz (`[[consumo.csv#Novembro]]`, a mesma convenção do Bases) e com o "Abrir vista…" enquanto o F-05 não for medido.
- **Cena de uso:** o pesquisador quer uma nota "Novembro" que abra a vista "Novembro" do `consumo.csv`.
- **O que mudar:** o caminho **garantido** é o bloco embutido (EMB-01) com `view: Novembro`, que não depende do subcaminho; o link com subcaminho é o atalho. Propor as duas formas, com a nota explicando.
- **Perguntas que este item levanta:** o subcaminho chega à vista de um CSV? (F-05, `medir`)
- **Como verificar ou medir:** um protótipo mínimo com `[[x.csv#vista]]` e o `setEphemeralState`.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** F-05; EMB-01.

## GRD-11
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o aviso separado e com o "apontar para outra coluna".
- **Cena de uso:** o script do pesquisador adiciona `temperatura` no fim; a grade avisa e destaca.
- **O que mudar:** o aviso diz **quantas linhas** a coluna nova tem e se o tipo inferido dela é número (o pesquisador quer saber se já pode usar). E o "apontar para outra coluna" corrige as fórmulas pela estrutura (FOR-06).
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PF-07
- **Posição:** discordo em parte — o problema não é só o incisa; é o **desenho da leitura**.
- **Sobre os consolidados anteriores:** concordo com a ordem (perfilar → otimizar → ler aos pedaços → residente) e com o alerta de que editar custa o dobro de consultar. Mas falta o caminho mais barato: **não reler o que não mudou**.
- **Cena de uso:** o script grava uma linha por hora; a grade aberta relê 30 mil a cada hora (5,3 s de congelamento). O pesquisador desiste e volta para o terminal.
- **O que mudar:** (1) `collection.stat` (NOVO-1): um pedido barato que diz se o arquivo mudou e se só cresceu; (2) `record.query` com `offset`/cursor (G-162): a cauda, não o arquivo; (3) a resposta do `record.edit` com a linha nova (NOVO-2): não reler depois de gravar. As três são pedidos ao incisa, de baixo custo; o residente fica por último (estado em memória que pode divergir do arquivo).
- **Perguntas que este item levanta:** o incisa guarda o arquivo analisado entre pedidos? (não, L-1). O `offset` é por número de linha ou por hash? (o hash da última linha é o certo — o número mente se uma linha acima sair).
- **Como verificar ou medir:** o tempo de `record.query` com `offset` e de `collection.stat` no Celeron com 30 mil; comparar com os 5,3 s e 11,2 s da seção 2.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** o `collection.stat` com hash do arquivo inteiro custa uma leitura; ele devolve só tamanho+mtime+hash do cabeçalho+hash da última linha, e o hash inteiro só quando pedido. O mtime pode não mudar numa gravação no mesmo segundo — o hash da última linha resolve.
- **Ferramenta, API ou fonte (ou "verificar"):** G-162; NOVO-1; NOVO-2.

## PC-16
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com pedir só os `fields` visíveis e medir o custo dentro do incisa e o do transporte.
- **Cena de uso:** 7,4 MB de JSON no Celeron com 3,7 GB de RAM e o Obsidian aberto.
- **O que mudar:** a leitura guarda os `fields` como arrays, não objetos por linha (menos memória), e a grade virtualizada só materializa as visíveis (decisão do juiz). A leitura paginada (ARQ-06) reduz o pico.
- **Perguntas que este item levanta:** o JSON de 7,4 MB é o do `record.query` inteiro; com `fields` reduzido, cai para quanto? (medir)
- **Como verificar ou medir:** medir o tamanho da resposta com e sem `fields`, com 30 mil.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PC-14
- **Posição:** concordo (ver VAL-06)
- **Sobre os consolidados anteriores:** concordo com a resposta da v0.3 (a referência é o LibreOffice, e o JS ingênuo não a atinge). A pergunta certa agora é se o HyperFormula atinge.
- **O que mudar:** o PC-14 diz "verificar se o motor tem aritmética decimal" — o HyperFormula **não tem** (F-02): usa `Number` com `precisionRounding`/`precisionEpsilon`. A pergunta é se esses cuidados dão o número do LibreOffice na bateria (GRA-09), inclusive a média.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** GRA-09 com a média, a soma longa e a divisão.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** F-02.

## SIN-02
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a mesclagem de três vias (S-03 dá os três lados). Falta uma condição de "não mesclar".
- **Cena de uso:** o script grava uma linha nova no fim enquanto o pesquisador edita a linha 500; a linha 500 não mudou, o hash dela não mudou, não há divergência. O problema é a **reescrita**: se o script reescreveu o arquivo e a linha 500 mudou de conteúdo ou de lugar, o `ref` sem nome (`:500`) aponta para outra linha.
- **O que mudar:** a mesclagem automática **não roda** quando o cabeçalho mudou (G-166), quando o número de linhas mudou, ou quando a linha não tem nome e o número de linhas mudou. Nesses casos, o rascunho é guardado e mostrado, e a pessoa decide.
- **Perguntas que este item levanta:** o `ref` sem nome do incisa é estável sob append? (o append no fim não desloca a linha 500; o insert no meio desloca)
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** G-166.

## SIN-05
- **Posição:** concordo com ressalvas — é o ponto mais frágil para o pesquisador.
- **Sobre os consolidados anteriores:** concordo com a v0.3 (o undo é por arquivo; recusar sem sumir da pilha; não há segundo undo) e com o G-165 (desfazer fora do topo quando as linhas não foram tocadas).
- **Cena de uso:** o script grava de hora em hora; o Ctrl+Z do pesquisador quase sempre é recusado ("o Alfred gravou neste arquivo depois da sua edição"). Uma recusa frequente faz o Ctrl+Z perder a confiança.
- **O que mudar:** além do G-165, um caminho explícito e **separado**: "voltar ao valor anterior" (não é undo) — o tabularium lê o valor atual da linha e grava o valor antigo com um `record.edit` novo. É seguro, deixa rastro no histórico, e funciona mesmo quando o undo do incisa não pode. A tela distingue "desfazer (o incisa não deixa mais)" de "reverter (uma gravação nova)".
- **Perguntas que este item levanta:** o G-165 cobre o caso de o script ter gravado uma linha nova? (sim, se a linha editada não foi tocada) E se o script reescreveu o arquivo inteiro? (não; a reversão explícita é o caminho)
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** a reversão explícita pode reverter por cima de uma mudança que a pessoa não viu; ela mostra os dois valores antes de gravar.
- **Ferramenta, API ou fonte (ou "verificar"):** `record.edit`.

## VIS-04
- **Posição:** concordo com a rejeição da junção automática (v0.4)
- **Sobre os consolidados anteriores:** concordo: sem a versão comum, "a mais nova vence" pode apagar a mudança da outra máquina. A escolha é da pessoa.
- **Cena de uso:** o pesquisador usa duas máquinas; o Syncthing sincroniza o `data.json` com as vistas. A cópia de conflito é provável.
- **O que mudar:** o `onExternalSettingsChange` (GRA-10) só avisa quando o `data.json` muda por fora do Obsidian; o Syncthing troca o arquivo — verificar se o evento chega. Se não, o adaptador (VIS-01) confere o `mtime` ao abrir.
- **Perguntas que este item levanta:** o evento dispara numa troca do Syncthing com o Obsidian aberto? (verificar)
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** F-01; GRA-10.

## VIS-05
- **Posição:** concordo — é o item que mais ajuda o pesquisador.
- **Sobre os consolidados anteriores:** concordo com a leitura e o cálculo compartilhados; só o estado da vista é de cada painel.
- **Cena de uso:** "Todos", "Por mês", "Só fase B", três painéis, uma leitura só — sem 3× 30 mil na memória do Celeron.
- **O que mudar:** garantir que o **cálculo por linha** (a coluna de fórmula) também seja compartilhado entre as vistas — o resultado não depende do filtro. O rodapé é por vista (depende do filtro).
- **Perguntas que este item levanta:** uma edição numa vista aparece nas outras sem pedido novo? (sim, como está)
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## EMB-01
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o `this.<propriedade>` (F-04) e com a rejeição do `{{propriedade}}` (não existe no Obsidian).
- **Cena de uso:** a nota "Novembro" do pesquisador embute a tabela filtrada por mês.
- **O que mudar:** o bloco embutido é o caminho **garantido** para "abrir a vista numa nota" enquanto o F-05 não for medido; o bloco aceita `view: Novembro` (v0.3). Propor a nota como a "página" da vista.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** F-04.

## PC-15
- **Posição:** concordo com a rejeição da busca global (v0.4)
- **Sobre os consolidados anteriores:** concordo: a API não tem como (F-05). Fica o comando "Buscar nos CSVs".
- **Cena de uso:** o pesquisador procura a leitura das 3h de um dia específico e não lembra em qual CSV ela está.
- **O que mudar:** o comando busca com `record.query` + `where` nos CSVs da pasta (ou nos abertos) e abre a linha na grade. Sem indexação ao abrir o Obsidian. A busca em 30 mil × N CSVs custa N × 5,3 s — a tela mostra "buscando…" e permite cancelar; o resultado diz o CSV e a linha.
- **Perguntas que este item levanta:** a busca é nos CSVs da pasta aberta, da vault, ou dos que a pessoa escolher?
- **Como verificar ou medir:** o custo de 10 CSVs de 30 mil (≈ 53 s — inviável sem o NOVO-1/offset).
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** sem índice, a busca é lenta; o pesquisador aceita, desde que cancelável e com resultado parcial.
- **Ferramenta, API ou fonte (ou "verificar"):** `record.query`.

## GRA-08
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o caminho (hashes da última abertura) e com a rejeição de guardar só as visíveis. O "quem mudou" continua dependendo do G-163.
- **Cena de uso:** o pesquisador abre o CSV e vê as 24 linhas novas do dia destacadas — é o "o que mudou desde ontem" que ele quer.
- **O que mudar:** a última abertura no **armazenamento local** é por máquina; o pesquisador usa duas, e a marcação muda de uma para outra. Proponho: a data/hora e os hashes ficam no `data.json` (vault, sincronizado), para a marcação ser a mesma nas duas. Custo: 30 mil hashes de 16 caracteres ≈ 0,5 MB no `data.json` — aceitável? (pergunta)
- **Perguntas que este item levanta:** 0,5 MB no `data.json` sincronizado é aceitável para o Syncthing e para o Obsidian?
- **Como verificar ou medir:** medir o tamanho do `data.json` com 30 mil hashes; medir o tempo de leitura/gravação.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** o `data.json` grande atrasa o carregamento; mitigação: guardar um hash agregado do conjunto + os hashes das linhas, ou só os das linhas com `@document-title`.
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-09
- **Posição:** concordo — é a ferramenta mais valiosa do documento.
- **Sobre os consolidados anteriores:** concordo com o LibreOffice como oráculo. Acrescento o oráculo de script (NOVO-5).
- **Cena de uso:** o pesquisador confia no número porque ele foi conferido contra o LibreOffice **e** contra o script dele.
- **O que mudar:** incluir a **média** (não só a soma) na bateria, e o Python como segundo oráculo.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** rodar a bateria no LibreOffice e no Python; comparar.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** LibreOffice 26.8; Python (verificar a versão no Celeron).

## GRA-02
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o cálculo no motor, não no `record.aggregate` a cada filtro.
- **Cena de uso:** "média de kwh por mês" — o agrupamento é uma vista agrupada (VIS-02) com o resumo do motor.
- **O que mudar:** (1) a chave do grupo (o mês) é calculada pela vista, por linha, e o resumo é por grupo, no motor; (2) um botão "conferir com o incisa", sob pedido, que roda o `record.aggregate` uma vez e mostra a diferença — para o pesquisador reconciliar, sem virar a fonte da tela (PC-13).
- **Perguntas que este item levanta:** o agrupamento por mês de uma data-hora (NOVO-4) usa a mesma chave?
- **Como verificar ou medir:** comparar o resumo do motor com o `record.aggregate` com as mesmas linhas e o mesmo vazio.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** o "conferir" pode virar rotina e esconder uma divergência sistemática; a bateria de testes (ARQ-08) já compara os dois.
- **Ferramenta, API ou fonte (ou "verificar"):** `record.aggregate`.

---

## Itens novos

### NOVO-1 — `collection.stat`: o estado do arquivo num pedido barato
- **Seção sugerida:** 3.2 (capacidades do incisa), 8 (ARQ-01, ARQ-04), 15 (PF-07)
- **Descrição:** uma capacidade nova do incisa que devolve, num pedido só: o tamanho, o `mtime`, o número de linhas, o hash do cabeçalho e o hash da última linha. Barato: não precisa ler o arquivo inteiro para o hash. Permite: (1) saber se a leitura em memória ainda vale (G-163) sem o `record.query`; (2) distinguir append de reescrita (cabeçalho igual + contagem maior = append); (3) pedir só a cauda com `offset` (G-162).
- **Cena de uso:** o script do pesquisador grava uma linha por hora; a grade aberta faz um `collection.stat` e, se for append, um `record.query` com `offset` — 1 linha, não 30 mil.
- **Como verificar ou medir:** medir o `collection.stat` no Celeron com 30 mil (esperado ~170 ms + o custo do hash da última linha); comparar com os 5,3 s do `record.query`.
- **Autocrítica (fracos, cegos, resolução):** se o incisa não guardar o hash da última linha, o stat custa uma leitura; ele devolve só o que é barato (tamanho, mtime, hash do cabeçalho, hash da última linha), e o hash do arquivo inteiro só quando pedido. O `mtime` pode não mudar numa gravação no mesmo segundo; o hash da última linha resolve. É um **pedido ao incisa**, não uma regra do tabularium (R-02).

### NOVO-2 — A resposta da gravação traz a linha nova
- **Seção sugerida:** 3.2, 8 (ARQ-04)
- **Descrição:** o `record.edit` devolve, além do hash novo, os `fields` da linha gravada. O tabularium atualiza a linha em memória sem um `record.query` de 5,3 s. O `modify` ainda chega, mas a grade já sabe o que mudou.
- **Cena de uso:** o pesquisador edita uma célula; a gravação leva 11,2 s; a grade não pode somar mais 5,3 s de releitura.
- **Como verificar ou medir:** o `record.edit` do incisa 1.99.0 devolve os `fields`? (verificar no manifesto; a S-03 mostrou que a `divergence` devolve; o sucesso não está documentado). Se não, pedido ao incisa.
- **Autocrítica (fracos, cegos, resolução):** a linha em memória pode ficar velha se outra gravação tocar a mesma linha entre a gravação e a atualização; o `modify` + o hash resolvem. O ganho é grande e o custo é pequeno.

### NOVO-3 — O número com procedência (mostrar e copiar)
- **Seção sugerida:** 9 (GRD), 11 (FOR-02), 18 (GRA)
- **Descrição:** todo número calculado (rodapé, célula de fórmula, resumo) tem um comando "copiar com procedência" que põe na área de transferência `média = 0,4237 (n=720; 720/720 linhas; leitura 14:02; arquivo a1b2c3)`. O rodapé mostra a mesma procedência em letra pequena. **Vem de graça:** o hash vem da leitura (G-163), o `n` o motor já tem, a hora o tabularium sabe.
- **Cena de uso:** o pesquisador cola o número no caderno de laboratório dele com a proveniência junto — é o que ele faz hoje à mão.
- **Como verificar ou medir:** —
- **Autocrítica (fracos, cegos, resolução):** a procedência de uma célula de fórmula depende de o motor expor o `n` e o método; se não, só o rodapé tem. A procedência é longa; o "copiar" resolve. Não substitui o GRA-11 (fechamento), é o irmão leve e imediato.

### NOVO-4 — Agrupar por mês/dia/hora numa data-hora ISO, e o modo "seguir"
- **Seção sugerida:** 12 (VIS-02), 10 (VAL-01)
- **Descrição:** (a) a VAL-01 infere data-hora ISO (`2026-11-10T00:00`) além da data; a vista agrupa por mês/dia/hora como o Bases agrupa por uma propriedade (F-04). (b) Um modo "seguir" (follow) na vista: a grade fica pinada nas últimas linhas e mostra as novas à medida que chegam (ARQ-04 + NOVO-1). Para o pesquisador que acompanha a medição ao vivo.
- **Cena de uso:** o pesquisador abre "Por mês" e vê a média de kwh de cada mês; noutro painel, "Seguir" mostra as últimas leituras chegando.
- **Como verificar ou medir:** o agrupamento por data do Bases (F-04) — verificar se ele agrupa por mês ou só por valor exato; o follow é uma regra da vista (a rolagem fica no fim).
- **Autocrítica (fracos, cegos, resolução):** o agrupamento por mês precisa de uma "chave" calculada por linha (o mês) — é uma coluna virtual da vista, não do arquivo (R-01: não vai para o CSV). O follow briga com a seleção (a pessoa seleciona uma linha e ela sai da tela); mitigação: o follow pausa quando há seleção. Nomear bem para não confundir com "atualização ao vivo".

### NOVO-5 — O oráculo de script nos testes de fórmula
- **Seção sugerida:** 18 (GRA-09), 8 (ARQ-09)
- **Descrição:** além do LibreOffice, a bateria de fórmulas roda num script Python (`sum`, `math.fsum`, `statistics.mean`) e compara. O objetivo não é o tabularium concordar com o Python, é **saber onde discorda** — e o rodapé mostrar a diferença quando a conta é a mesma. **Vem de graça:** o Python já está nas máquinas (o incisa usa), o LibreOffice já está.
- **Cena de uso:** o pesquisador vê "média 0,4237 (LibreOffice); o seu script diria 0,4236999…; diferença na 7ª casa".
- **Como verificar ou medir:** rodar a bateria no Python 3.x do sistema; comparar com a do LibreOffice.
- **Autocrítica (fracos, cegos, resolução):** o Python tem várias formas de somar; a "verdade" do script depende de qual ele usa. A solução é o script declarar o método; o painel mostra os dois. Pode confundir mais do que ajudar; mitigação: só mostra quando a diferença passar de `1e-9`, com um "por quê?".

---

## Top 3
1. **PF-07 com o NOVO-1 e o NOVO-2.** Sem a leitura incremental e sem a linha nova na resposta da gravação, o CSV de 30 mil do pesquisador congela o Obsidian a cada hora e cada edição custa 16 s. A DEC-29 ("sem limite") vira uma promessa que o produto não cumpre no Celeron.
2. **A proveniência e a autoridade do número (R-05, VAL-06, ARQ-09).** O pesquisador confia no script; se a grade mostra outro número sem dizer por quê, ele volta para o terminal. O rodapé com método, escopo, hora e hash, e o "conferir com o script", são o que faz o número ser aceito.
3. **O undo num arquivo que o script escreve (SIN-05).** A recusa frequente do Ctrl+Z mata a confiança no atalho. O G-165 ajuda, mas precisa do caminho explícito de "reverter" como uma gravação nova e separada.

## 3 perguntas para o autor
1. **Para dados de medição, a autoridade do número é o LibreOffice (DEC-26) ou o script que escreveu o CSV?** Quando os dois divergem na 7ª casa (o `sum` do Python e o `math.fsum` dão números diferentes), qual a grade mostra — e ela diz por quê?
2. **O senhor aceita pedir ao incisa, com prioridade sobre o G-158, o `collection.stat` (NOVO-1) e o `offset` no `record.query` (G-162)?** São eles que tornam o CSV de 30 mil usável no Celeron; sem eles, o "sem limite" da DEC-29 não se sustenta. É uma pergunta de prioridade, não de escolha técnica.
3. **O modo "seguir" e o agrupamento por mês de uma data-hora (NOVO-4) entram na v1, ou ficam para depois?** São o uso diário do pesquisador — abrir o CSV e ver as medições chegando, e a média por mês sem escrever fórmula.
