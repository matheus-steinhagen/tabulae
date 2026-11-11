# Resposta como o usuário de teclado — 2026-11-11 — sobre o documento v0.6

> Nota de persona: vivo no terminal e no Vim. Minha régua para este plugin é dura: se uma ação exige o mouse, se um atalho conflita com o Obsidian, ou se a tecla demora mais que a resposta, volto para o `incisa` no terminal. Meu voto de confiança se dá quando a grade e o terminal concordam.

## R-01 — O arquivo é a verdade
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os três consolidados, em particular com o da v0.5: o rascunho que guarda hash e campos de origem. Quem digita rápido pelo teclado gera rascunhos por engano (Esc no meio do caminho, Enter cedo demais); um rascunho sem proveniência seria uma bomba-relógio.
- **Cena de uso:** 07h50, abro `Tarefas.csv`, filtro `status == aberta`, ordeno por prazo. Às 08h10 o Alfred grava uma linha. Minha leitura em memória continua válida para filtrar e ordenar — a configuração da vista não toca no arquivo.
- **O que mudar:** —
- **Perguntas que este item levanta:** o rascunho guardado em armazenamento local (SIN-02) é por máquina; se eu abrir o mesmo CSV na outra máquina antes do Syncthing levar o armazenamento local (que não viaja, VIS-01), o rascunho simplesmente não existe lá — é aceitável, mas deve estar explícito, para eu não achar que o rascunho "sumiu".
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-02 — Toda leitura e gravação passam pelo incisa
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o da v0.5 (cauda + estado barato) e com o da v0.6 (o tamanho não basta; a cauda só com hash do cabeçalho e da última linha conhecida). Uma nota prática do usuário de teclado: o evento `modify` chega quando eu acabo de apertar Enter — a janela de releitura curta é exatamente onde a coerência entre grade e terminal se ganha.
- **Cena de uso:** edito `prazo` de "Ligar para a escola", Enter. O processo sobe (~170 ms num CSV pequeno), a resposta volta, a célula confirma. Sem o G-167, a confirmação vem de uma releitura inteira a mais — num CSV de 30 mil linhas, um Enter meu custaria 5 s de espera extra.
- **O que mudar:** —
- **Perguntas que este item levanta:** o "estado barato do arquivo" (G-163) precisa dizer o quê, exatamente, para a regra da v0.6 funcionar? Proponho: tamanho, mtime, e um hash curto do cabeçalho mais o da última linha conhecida — tudo que a grade precisa para decidir "só cresceu" sem processo novo por tecla. Se o G-163 vier só com tamanho+mtime, a decisão fica fraca (o Syncthing pode trocar por uma versão antiga de mesmo tamanho).
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-03 — Nunca gravar por cima de uma mudança que o tabularium não viu
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o G-166 (a lista de colunas inteira, na ordem, como condição). É o conserto certo para o caso da S-10 — e é especialmente importante para mim porque sou eu quem renomeia coluna no terminal às vezes. Um pedido de melhoria ao G-166: a recusa por cabeçalho deveria vir com o **diff do cabeçalho** (o que saiu, o que entrou), não só "divergence". A tela assim pode dizer "o Alfred criou a coluna `tags`" em vez de um aviso genérico — e a correção vira uma tecla.
- **Cena de uso:** renomeei `prioridade` para `prio` no terminal para testar um script. Abro a grade, edito uma célula: recusa clara, com o motivo, em vez da coluna `prioridade` renascendo em silêncio no fim do arquivo.
- **O que mudar:** acrescentar ao G-166: a recusa traz o cabeçalho atual, para a tela poder oferecer "apontar para outra coluna" direto da recusa, sem nova chamada ao incisa.
- **Perguntas que este item levanta:** o G-166 protege a gravação, mas não a **leitura**: se o cabeçalho mudou entre a leitura e o uso, a grade mostra dados com colunas trocadas até o próximo `modify`. A ARQ-04 cobre quando o evento chega; vale a pena o G-163 barato ser conferido também antes de cada gravação (já é o caso, pela condição) — ok, fechado. Nenhuma pergunta aberta.
- **Como verificar ou medir:** teste de protocolo no incisa falso: cabeçalho trocado → recusa com o cabeçalho atual na resposta.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-04 — Conversão só pelo locale declarado; nunca adivinhar
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com todos, incluindo o da v0.6 (célula marcada quando o texto gravado difere do digitado). Para quem vive no teclado, o feedback por atalho ("o valor do arquivo está a um atalho") importa mais que a marcação visual: proponho que o mesmo atalho sirva em qualquer célula escolhida, não só na recém-editada.
- **Cena de uso:** numa coluna de dinheiro, digito `0.4`, Enter. Grava `0.40` (S-14). Quero confirmar com uma tecla, sem esperar o `modify`.
- **O que mudar:** o atalho "valor do arquivo" (VAL-01) vale para a célula escolhida a qualquer momento.
- **Perguntas que este item levanta:** o `ValueCodec` valida na confirmação (Enter) ou por caractere? Recomendo: edição livre durante a digitação, validação estrita ao confirmar — do jeito que o Vim deixa você digitar qualquer coisa e reclama ao sair. Validar por caractere impede de digitar `1.` antes do `5`.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-05 — O tabularium apresenta; o incisa guarda
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o desenho do rodapé da v0.4 (resumo sobre as visíveis + fórmula com semântica do LibreOffice). Responde ao caso da pergunta provocadora — "se o filtro da grade e o do incisa no terminal discordarem, qual está errado?": nenhum; são dois escopos diferentes. O terminal (`record.aggregate` do incisa) é sobre **todas** as linhas; o resumo do rodapé é sobre as **visíveis**. O que não pode é o mesmo número, na mesma tela, sem dizer o escopo — e o rodapé já diz ("128 de 30.000 linhas"). A GRA-12 (procedência copiada) fecha isso para quem leva o número para outro lugar.
- **Cena de uso:** filtro `prioridade == alta`; o rodapé mostra a soma das visíveis, e um clique (ou atalho) me dá o total do arquivo — o mesmo que `incisa record.aggregate` dá no terminal.
- **O que mudar:** —
- **Perguntas que este item levanta:** o motor candidato implementa `SUBTOTAL` com a semântica 9/109 (visíveis/inclui-occultas) da S-13? É o coração do resumo sobre as visíveis. Verificar no HyperFormula e no formula.js antes da bateria; se não houver, o SUBTOTAL vira implementação própria sobre o conjunto de linhas visíveis — pequeno, mas conta para a decisão ARQ-09.
- **Como verificar ou medir:** a bateria da GRA-09 já cobre SUBTOTAL com filtro; confirmar explicitamente os casos 9 e 109.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** verificar SUBTOTAL nos dois candidatos.

## R-06 — Nada de domínio no código
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo (S-11 resolveu o `@`).
- **Cena de uso:** minha coluna `prioridade` com valores `alta/média/baixa` é só texto para o tabularium; a ordenação `alta < média < baixa` que eu quero é uma regra minha, expressa na vista (DEC-30), nunca um significado embutido no plugin.
- **O que mudar:** —
- **Perguntas que este item levanta:** a ordenação por uma regra que não é alfabética nem numérica (a ordem `alta, média, baixa`) — como a pessoa a expressa com o teclado? A DEC-30 diz "regra de ordenação"; proponho que a regra aceite uma lista de valores explícita (`baixa, média, alta`) num campo da vista, que é dado da pessoa, não domínio. Sem isso, só me resta criar uma coluna numérica auxiliar — o que a DEC-30 quer evitar.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-07 — A v1 é só desktop
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## DEC-01 a DEC-11, DEC-14, DEC-15
- **Posição:** concordo (são `aceito`; não tenho objeção que mude alguma).
- **Notas da persona onde ela usa a decisão:**
  - **DEC-12/GRD-03 (CSV zerado):** quero criar o CSV sem mouse: comando de paleta "Tabularium: novo CSV" (NOVO-1). Na grade vazia, Tab no fim da (inexistente) linha deveria criar a primeira coluna de intenção nomeada — hoje o fluxo de criar coluna só pela barra de cabeçalho seria mouse.
  - **DEC-10/DEC-30 (ordem como regra):** corretíssimo para o teclado — uma regra é reproduzível e previsível; uma ordem de posições escolhida à mão morre a cada linha nova do Alfred. Ver a pergunta de ordem por lista de valores em R-06.
  - **DEC-16 (teclado primeiro):** é a decisão que me traz; ver GRD-01 e NOVO-1.
  - **DEC-11:** correto — `data.json` viaja, caminho do incisa fica local.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## DEC-17 a DEC-38 (as demais decisões)
- **Posição:** concordo, com um reparo em uma delas (abaixo).
- **Sobre os consolidados anteriores:** — 
- **Cena de uso:** —
- **O que mudar:** nada além do reparo na DEC-19 (abaixo, GRD-06).
- **Perguntas que este item levanta:** **DEC-31:** quando o `.~lock` aparece com a grade aberta, a mudança para o modo só-leitura acontece no meio do meu trabalho. Como a tela avisa sem roubar o foco do teclado? Um banner que não move o foco (a grade continua navegável, a edição é que é recusada com o motivo). E o "editar assim mesmo" precisa ser alcançável por teclado.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FRO-01 — Gravação é do incisa; apresentação é do tabularium
- **Posição:** concordo
- **Sobre os consolidados anteriores:** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FRO-02 — Interpretar a entrada pelo locale é do tabularium
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o `ValueCodec` único — e quero estender o argumento: o codec deve servir também à **leitura** dos valores para a busca. Quando eu busco `4257` pela grade, o que casa é o valor canônico, não o texto formatado — a decisão da v0.3 (buscar no valor e no mostrado) precisa do mesmo codec dos dois lados. Um codec, quatro usos: digitar, colar, preencher, buscar.
- **Cena de uso:** busco `1.500` no campo de busca da grade; casa a célula que o arquivo guarda como `1500.00` e a mostrada como `1.500,00`.
- **O que mudar:** o `ValueCodec` entra na busca (FRO-04) também, como requisito explícito.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FRO-03 — O CSV que o incisa recusa
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o fluxo de importação da v0.3. Para mim, a importação é o único momento em que tolero um assistente: o resto do tempo quero recusa seca com motivo.
- **Cena de uso:** um extrato do banco em Windows-1252 cai na pasta via Syncthing. O tabularium mostra a recusa; o comando de importação oferece a amostra; grava ao lado, o original intocado.
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FRO-04 — Filtrar e ordenar: pelo incisa ou na tela?
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com a opção (a) — filtrar na leitura em memória — e com os três consolidados. A ressalva é a coerência com o terminal, que a minha persona vive: **a gramática de filtros da vista deve ser a gramática do `where` do incisa** (mesmos operadores `eq`, `ne`, `contains`, `gt`…), implementada uma vez, no tabularium, e testada contra o incisa real nos testes (ARQ-08, camada 2). Assim "a grade e o terminal mostrando o mesmo resultado" deixa de ser esperança e vira teste. O que eu **não** proponho: traduzir filtros da vista para o `where` na hora de filtrar (isso seria um processo por filtro, o que a opção (a) matou); proponho só compartilhar a gramática e a semântica, com a execução local.
- **Cena de uso:** escrevo `status == aberta && prazo < 2026-11-15` no campo de filtro da vista; no terminal, `record.query` com o mesmo `where`. As mesmas linhas, nos dois lugares, pelos mesmos motivos.
- **O que mudar:** adicionar ao FRO-04: "a gramática de condições da vista é a do `where` do incisa; a bateria de testes compara o resultado do avaliador local com o `record.query` real sobre casos gerados".
- **Perguntas que este item levanta:** o `where` do incisa expressa OU e agrupamento? O manifesto lista operadores binários; se não houver OU, os filtros `E/OU/NÃO` das vistas (VIS-02) terão casos que não têm tradução — o que não é defeito (a vista é mais rica que o protocolo), mas deve estar dito, para ninguém prometer equivalência total. Verificar no manifesto 1.99.0.
- **Como verificar ou medir:** testes cruzados: 200 condições geradas, avaliadas no filtro local e no `record.query` real; divergência = defeito.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** verificar o suporte a OU/NOT no `where` do incisa.

## ARQ-01 — O transporte
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com os dois consolidados. A ressalva é um ponto fraco que ninguém registrou: **gravações concorrentes do próprio tabularium**. Com o VIS-05 (duas vistas do mesmo CSV), se eu confirmar Enter nas duas em sequência rápida, a segunda gravação leva o hash da linha como ela era antes da primeira — recusa injusta de `divergence`, ou pior, dependendo de como o incisa serializa. Resolução: **fila serial de gravações por CSV** no transporte — os pedidos de leitura continuam paralelos, os de gravação para o mesmo arquivo são enfileirados e o rascunho da segunda é validado contra o hash pós-primeira. Quem deseja duas gravações verdadeiramente independentes não existe na v1 (um usuário só, DEC-15).
- **Cena de uso:** duas vistas de `Tarefas.csv` lado a lado; marco "Trocar óleo" como `feita` numa e corrijo o `prazo` na outra, rápido. Duas gravações, sem corrida.
- **O que mudar:** acrescentar ao ARQ-01: serialização de gravações por `ref` de arquivo; pedido de leitura nunca espera a fila (para não travar a releitura da ARQ-04 atrás de uma gravação lenta).
- **Perguntas que este item levanta:** o incisa serializa pedidos concorrentes sobre o mesmo arquivo? Se sim, a fila do tabularium é só para justiça de recusa; se não, ela é proteção. Verificar na especificação do incisa (D-177 e a trava).
- **Como verificar ou medir:** teste de protocolo: dois `record.edit` simultâneos no incisa falso e no real; conferir o desfecho no arquivo.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** este mesmo — registrado acima como fila serial.
- **Ferramenta, API ou fonte (ou "verificar"):** verificar a serialização no incisa.

## ARQ-02 — Encontrar o incisa
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo; a tela de diagnóstico que separa os três casos é o certo. Quero a mesma informação pelo teclado: o diagnóstico também como comando de paleta "Tabularium: diagnosticar incisa" (NOVO-1), com a saída copiável para eu colar no terminal.
- **Cena de uso:** o Obsidian atualizou o runtime do Flatpak e o incisa não sobe; abro a paleta, rodo o diagnóstico, copio a mensagem de erro do Python, resolvo no terminal sem tirar a mão do teclado.
- **O que mudar:** o diagnóstico é também um comando de paleta, com saída copiável.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## ARQ-03 — A vista do arquivo
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o `FileView` — escolha certa para quem não quer um modelo de dados fantasma do `TextFileView` gravando por cima do incisa.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## ARQ-04 — A atualização ao vivo
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados. Nota de teclado: uma releitura no meio da navegação não pode roubar o foco nem a posição — o consolidado da v0.5 já manda a vista sobreviver à releitura; quero explicitado que o **foco e a célula escolhida também sobrevivem** (guardam nome/hash de linha e coluna, já decidido no GRD-01), para a releitura do Alfred às 08h10 não me jogar para o topo da grade no meio de um movimento.
- **Cena de uso:** estou na linha "Revisar contrato"; o Alfred grava uma linha nova; a grade atualiza, e eu continuo exatamente onde estava.
- **O que mudar:** acrescentar: a releitura preserva foco, célula escolhida e posição de rolagem.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** teste: gravação externa durante navegação; a célula escolhida não muda.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## ARQ-05 — O lote
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a rejeição do `where` + `all`: quem escolhe as linhas é a seleção da pessoa na grade, não uma condição sobre os dados. Exatamente.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## ARQ-06 — Muitas linhas
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os três consolidados, incluindo a rejeição (v0.6) da primeira tela parcial sem o G-162: num `record.query` que analisa o arquivo inteiro de qualquer jeito, "primeiras 500" não chegam mais cedo. O que dá para fazer **já**, sem o G-162: mostrar o estado do arquivo (tamanho, mtime) no cabeçalho da grade enquanto lê, para a pessoa saber o que está esperando.
- **Cena de uso:** abro um CSV de 30 mil linhas no Celeron; a grade mostra "lendo — 2,1 MB, modificado 11:52" com barra; quando acaba, a navegação por teclado está pronta de uma vez.
- **O que mudar:** a tela de espera da leitura mostra o tamanho e a mtime do arquivo (do `TFile.stat`, R-02).
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** TanStack Virtual: MIT, verificar licença e tamanho no lockfile (ARQ-07).

## ARQ-07 — A cadeia de construção
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## ARQ-08 — Os testes
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com as três camadas. Acrescento uma quarta camada barata para a minha persona: **testes cruzados grade × terminal** (FRO-04) — o avaliador de filtros local contra o `record.query` real, e o resumo do rodapé contra o `record.aggregate` (já parcialmente coberto pelo "conferir com o incisa", GRA-02).
- **Cena de uso:** —
- **O que mudar:** incluir na camada 2 os testes cruzados de filtro e agregação.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## ARQ-09 — O motor de fórmulas
- **Posição:** concordo com a prova eliminatória; discordo de qualquer atalho
- **Sobre os consolidados anteriores:** concordo com os três consolidados — a bateria contra o LibreOffice é o desenho certo, e as funções da v0.6 (`SOMASE`, `CONT.SE`, `PROCV`) são as que eu testaria primeiro. Sobre o pedido da rodada 5 (a S-16 e o FOR-05): **concordo plenamente com a decisão** — forma estruturada dentro do tabularium, `A1` na exportação. Não há jeito conhecido de fazer o LibreOffice 26.8 calcular referências estruturadas (a S-16 o confirmou com a API; repetir com o intervalo pela interface vale a pena só para fechar a questão, mas a expectativa é a mesma). Minha contribuição: em vez de uma tabela de tradução própria `SOMA→SUM`, verificar se o motor escolhido aceita **pacote de idioma de funções customizado** — o HyperFormula já tem i18n de nomes de funções (ptPT existe; pacote próprio é possível, F-02). Se aceitar, os nomes em português e o separador `;` viram configuração do motor, com os nomes vindos do locale do tabularium (regra do ecossistema), e não uma segunda gramática para manter. Verificar também se o separador de argumentos é configurável no HyperFormula (não sei; se não for, a tradução `;`↔`,` fica no analisador, como já previsto).
- **Cena de uso:** digito `=SOMASE([prioridade];"alta";[prazo])` no rodapé; o motor, com o pacote pt-BR, calcula; a exportação grava `SUMIF(...)` em `A1`.
- **O que mudar:** acrescentar ao ARQ-09: "se o motor aceitar pacote de idioma customizado, os nomes de função vêm dele (configuráveis por locale), não de tabela própria; a tradução restante (`;`↔`,`) fica no analisador".
- **Perguntas que este item levanta:** a bateria deve testar `PROCV` com correspondência aproximada (4º argumento VERDADEIRO)? Ela exige a coluna ordenada e tem semântica esquisita; minha recomendação: v1 só a exata (FALSO), e a aproximada é recusada com o motivo — mais barato e mais seguro. Verificar se o HyperFormula implementa a aproximada de qualquer jeito.
- **Como verificar ou medir:** a bateria existente, com os casos acima.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** verificar a API de language packs do HyperFormula e a configurabilidade do separador de argumentos.

## GRD-01 — O teclado
- **Posição:** concordo com ressalvas (a ressalva é a contribuição central desta rodada)
- **Sobre os consolidados anteriores:** concordo com os três consolidados, incluindo o `scope` da vista. Respondo à pergunta provocadora "quais atalhos colidem e quem ganha": as colisões reais são Ctrl+F (busca do Obsidian × filtro da grade), Ctrl+H, Ctrl+Shift+F, Ctrl+P. O consolidado já resolve: com o foco na grade, a grade ganha; fora dela, nunca. Minha ressalva vai além: **não basta a grade ganhar; a pessoa precisa poder mudar o resultado**. Proposta: **toda ação da grade é um comando do Obsidian com hotkey configurável** (vem de graça da API de plugins; verificar o registro de hotkeys por comando). Assim, conflitos se resolvem na tela de atalhos do Obsidian — o mecanismo nativo, que já uso para tudo — e nenhuma ação fica presa a um atalho duro. E ações nunca existem só no menu de contexto do mouse: cada uma tem comando de paleta com prefixo "Tabularium:".
- **Sobre o modo Vim (a pergunta provocadora):** um modo normal/inserção estrito **não entra** — ele colide com a veterana do Excel, com o F2/Enter do LibreOffice (GRD-01) e com o DEC-16 ("se usa toda pelo teclado" ≠ "se usa como o Vim"). O que entra: hjkl como **comandos configuráveis opcionais** (via NOVO-1), com Esc para sair da edição (já decidido) e gg/G para ir ao topo/fim (já coberto por Ctrl+Home/Ctrl+End, configuráveis ao gosto). O nicho fica servido sem tributo do público maior.
- **Cena de uso:** minha manhã inteira sem mouse: Ctrl+P para abrir `Tarefas.csv` (seletor rápido), Ctrl+F para filtrar (a grade tem o foco, ela ganha), j/k navegam (configurei), Enter edita, `u` desfaz (configurei Ctrl+Z no atalho nativo e `u` no comando), comando de paleta para "criar coluna".
- **O que mudar:** acrescentar: (1) todas as ações da grade como comandos com hotkeys configuráveis; (2) nenhuma ação só em menu de contexto; (3) hjkl/gg/G como comandos opcionais, não como modo modal.
- **Perguntas que este item levanta:** com o foco num campo de edição de célula (um input), os atalhos do `scope` da vista ainda valem? Eles não devem — dentro do input, Ctrl+A seleciona o texto do input, não a região de dados. Verificar a precedência exata entre o handler do input e o `scope` da vista; o desejado é: input ganha tudo enquanto edita, Esc devolve à grade.
- **Como verificar ou medir:** teste manual no roteiro de fumaça: foco na grade, no input de célula, e fora da vista; conferir quem recebe Ctrl+A, Ctrl+F, Ctrl+Z em cada um.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** verificar `Plugin.addCommand` com hotkeys e a precedência do `Scope` com foco em input.

## GRD-02 — A coluna do nome
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRD-03 — Criar um CSV zerado
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o estado "coleção vazia".
- **Cena de uso:** comando de paleta "Tabularium: novo CSV", digito o nome, a grade abre vazia; Tab cria a primeira coluna de intenção e já nomeio pelo teclado (`status`, Enter; `prioridade`, Enter; `prazo`, Enter); as três ficam pendentes até o primeiro valor.
- **O que mudar:** na grade vazia, Tab no fim da linha de cabeçalho cria coluna de intenção nomeada pelo teclado (DEC-19).
- **Perguntas que este item levanta:** o nome do CSV novo é validado como caminho (sem `/`, não começa em ponto)? A recusa vem do incisa ou do tabularium? Pela DEC-18, a gravação é do incisa — a validação deve vir na resposta dele, não numa regra duplicada no tabularium.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRD-04 — Colar de outra planilha
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados — a prévia como grade de antes/depois (v0.6) é exatamente como quero confirmar pelo teclado: navego nas recusas com as setas, Enter confirma, Esc cancela.
- **Cena de uso:** copio duas colunas do LibreOffice, colo na grade; a prévia mostra célula a célula o que será gravado; as recusas têm o motivo; Enter grava o lote.
- **O que mudar:** a prévia da colagem é navegável por teclado (setas entre células, Enter confirma, Esc cancela) — com o foco nela, seus atalhos valem antes dos da grade.
- **Perguntas que este item levanta:** o Ctrl+V com o foco no **campo de edição** de uma célula cola texto na célula (comportamento de input), não na grade — certo? E o Ctrl+V com uma área de transferência em HTML (do LibreOffice) mas sem o texto tabulado? O consolidado da v0.3 pôs o HTML de fora na v1; a recusa deve dizer "copie de novo como texto".
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRD-05 — Preencher para baixo
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados — gravar ao soltar, num lote, é o certo. Nota de teclado: o preencher também precisa de equivalente de teclado completo, porque a alça é mouse: Ctrl+D (já decidido na v0.6) cobre "repetir a de cima"; para a **série**, o caminho de teclado é: selecionar as duas primeiras células com o passo, então "preencher série até…" com um comando que pede o destino (a última linha) — como no LibreOffice, que tem Folha > Preencher células > Série. Sem isso, a série só existe para quem usa a alça.
- **Cena de uso:** quero `prazo` em sequência de dias úteis até o fim do mês: digito duas datas ISO, seleciono, comando "preencher série", informo o fim, Enter.
- **O que mudar:** um comando de série por teclado (passo + destino), além da alça.
- **Perguntas que este item levanta:** a série em **dias úteis** (pular sábado e domingo) existe no LibreOffice e é a que eu usaria todo dia — entra na bateria da GRA-09 junto com as bordas do dia 31?
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** verificar se o HyperFormula tem função de série de datas com dias úteis (WORKDAY não preenche células; a série é comportamento de preenchimento, não de fórmula).

## GRD-06 — A coluna de intenção
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o consolidado da v0.3. Um reparo ao DEC-19 (por isso a menção nas DECs): quando a coluna se materializa, ela nasce no **fim** do cabeçalho (L-4) mas a vista a mostra onde a pessoa a pôs — para quem lê o arquivo no terminal, a coluna nova está no fim, e é o certo. A coerência grade × terminal se mantém porque o terminal vê o arquivo e a grade é transparente sobre isso (a coluna é marcada como de intenção até se materializar).
- **Cena de uso:** crio `contexto` como quarta coluna na grade; ela é pendente; a primeira tarefa que ganha um contexto a materializa no fim do arquivo, e o Alfred a vê daí em diante.
- **O que mudar:** —
- **Perguntas que este item levanta:** quando a coluna de intenção se materializa no fim (L-4) e a pessoa a vê no meio da grade, uma ordenação da vista por essa coluna usa os valores — ok. Mas uma fórmula que cite `[@contexto]` antes da materialização: resolve como vazio (a coluna não existe no arquivo) ou é `#REF!`? Recomendo: vazio, porque a intenção existe na configuração; `#REF!` seria para coluna que sumiu do arquivo (FOR-01).
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRD-07 — A ordem lembrada
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRD-08 — Apagar e renomear
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados. O ponto cego do revisor da v0.6 (um programa gravando pelo nome antigo recria a coluna velha) é real e é meu caso de uso: meus scripts gravam pelo nome da coluna. O G-166 me protege quando vou eu; um script meu no terminal fica desprotegido — mas isso é do incisa/protocolo, e a observação já vai no G-164.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRD-09 — O LibreOffice aberto
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o DEC-31; ver a pergunta sobre o aviso sem roubo de foco na DEC-31.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRD-10 — Navegar
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os três consolidados. Nota: o caminho **garantido** (bloco embutido com `view:`) é o que eu uso em notas; o link com subcaminho é o atalho que a medição (F-05) vai confirmar. E para o seletor rápido: ele não aceita subcaminho, então "Abrir vista…" como comando de paleta — com o nome da vista digitável, completando com Tab. Verificar se dá para reutilizar o `FuzzySuggestModal` da API para a lista de vistas (é API pública; verificar a assinatura atual).
- **Cena de uso:** Ctrl+P, `tarefas`, Enter — abre na vista padrão; Ctrl+P, "Tabularium: abrir vista", `vencidas`, Enter.
- **O que mudar:** o comando "Abrir vista…" usa um modal de sugestão difusa da API.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** verificar `FuzzySuggestModal`.

## GRD-11 — A mudança de esquema
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados — o "apontar para outra coluna" do aviso é a peça que me deixa resolver renomeação externa em duas teclas, e a prévia do diff de cabeçalho (R-03) o alimenta.
- **Cena de uso:** renomeei `prioridade` para `prio` no terminal; a grade avisa; escolho "apontar para outra coluna", seleciono `prio` no modal difuso, Enter; as vistas e fórmulas que citavam a coluna são remapeadas.
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VAL-01 — A inferência de tipo
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados. A inferência "todos os valores, toda abertura" num CSV de 30 mil linhas é trabalho de cada abertura — custa CPU no Celeron; a v0.4 guardou os hashes por máquina (GRA-08), e a inferência pode **aproveitar o mesmo truque**: se os hashes das colunas não mudaram desde a última abertura nesta máquina, o tipo inferido é reaproveitado; só as colunas com linhas novas ou alteradas são reanalisadas. Vem de graça com a GRA-08.
- **Cena de uso:** abro `Tarefas.csv` (poucas linhas — instantâneo); abro um CSV grande de hábitos com 20 mil linhas, e a abertura não re-infiere o que não mudou.
- **O que mudar:** cache de inferência por coluna, chaveado pelos hashes das linhas (armazenamento local, como a GRA-08).
- **Perguntas que este item levanta:** quando a pessoa corrige o tipo explicitamente, a correção se aplica só a ela — mas se a correção foi feita numa máquina, a outra máquina re-infiere (o `data.json` viaja, e a correção está nele, DEC-11 — então viaja junto; ok). Nenhuma pergunta aberta.
- **Como verificar ou medir:** tempo de abertura com e sem o cache, 30 mil linhas, Celeron.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** o cache pode segurar um tipo errado se a lógica de invalidação falhar; resolução: invalidar por coluna sempre que qualquer hash de linha com valor nela mudar — teste no incisa falso com linhas trocadas.
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VAL-02 — O locale de exibição
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a rejeição do perfil por arquivo — digitar é sempre a pessoa, no locale dela.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VAL-03 — A entrada pelo locale
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VAL-04 — Listas
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o proposto (clique filtra, Ctrl+clique soma, menu pelo botão direito). O equivalente de teclado já foi previsto ("o mesmo menu numa tecla"); quero o nome da tecla: com a célula escolhida, uma tecla abre o menu das etiquetas (acrescentar ao NOVO-1 como ação de comando), e dentro dele as setas escolhem a etiqueta.
- **Cena de uso:** célula `tags` escolhida, tecla, menu das etiquetas, Enter em "filtrar por esta".
- **O que mudar:** ação de comando "menu da etiqueta" para a célula escolhida.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VAL-05 — Vazio e ausente
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** "Ligar para a escola" tem `prazo` vazio; no filtro `prazo < 2026-11-15`, a linha some — como no LibreOffice. E a bateria da GRA-09 já confere.
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VAL-06 — Números nas fórmulas
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados; o valor completo a um atalho (v0.5) é a minha forma de conferir `5.55e-17` sem sair do teclado.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FOR-01 — A coluna de fórmula
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** coluna `=DIAS360([@prazo];HOJE())` para saber o atraso de cada tarefa — nunca vai para o arquivo; o terminal continua vendo o CSV puro.
- **O que mudar:** —
- **Perguntas que este item levanta:** como uma coluna de fórmula entra com o teclado? Com a célula de cabeçalho da coluna nova escolhida, digitar `=` deveria abrir o editor de fórmula direto (como no Excel/LibreOffice), e não criar uma coluna de intenção de texto chamada "=". Resolução: `=` no início do nome de coluna abre o editor de fórmula.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FOR-02 — O rodapé
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FOR-03 — A sintaxe do LibreOffice e a língua
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a rejeição da AST (DEC-26) e com a versão do analisador guardada. O texto canônico do ODF como forma guardada é a escolha certa — é o que o LibreOffice mesmo escreve.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** quando o locale de exibição muda (de pt-BR para en-US), as fórmulas digitadas continuam válidas porque a forma guardada é canônica — mas os **nomes digitados** no histórico da vista (o que a pessoa lembra de ter escrito) mudam de língua; a migração é só de apresentação. Está coberto; sem pergunta aberta.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FOR-04 — Referência a outro CSV
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os três consolidados (a forma do LibreOffice, caminho relativo à vault, acompanhamento de renomeação). E concordo com a DEC-34: coluna inteira na v1.
- **Cena de uso:** `=PROCV([@categoria];Categorias.csv[categoria→tipo];2;0)` — a busca de categoria numa lista.
- **O que mudar:** —
- **Perguntas que este item levanta:** o caminho relativo à vault resolve o caso de máquinas com a vault em lugares diferentes (DEC-28) — mas o que acontece quando o outro CSV **não existe** (ainda não criado, ou renomeado por fora sem evidência)? Recomendo: a fórmula mostra o erro de arquivo ausente do LibreOffice (`#REF!`), e o aviso de esquema (GRD-11) diz qual fórmula cita arquivo que sumiu — a pessoa aponta de novo.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FOR-05 — Como uma fórmula aponta uma célula
- **Posição:** concordo
- **Sobre os consolidados anteriores:** **concordo integralmente com o consolidado da v0.6** — esta é a resposta à S-16 e ao pedido da rodada 5. A forma estruturada dentro do tabularium é a única estável (o Alfred grava uma linha e nenhuma referência se move), é a sintaxe usual do Excel (DEC-26), e o `A1` na exportação é a única forma que o LibreOffice calcula. A repetição da S-16 com o intervalo definido pela interface é um bom desfecho, mas a decisão não depende dela. Um acréscimo: na exportação, cada referência estruturada `[@coluna]` de uma linha vira o endereço `A1` **absoluto** da linha correspondente na planilha exportada — e a correspondência linha-do-CSV → linha-da-planilha precisa ser registrada (a planilha exportada tem cabeçalho na linha 1, dados a partir da 2; com a ordem da vista ou a do arquivo? recomendo a do arquivo, porque a exportação promete compatibilidade com ferramentas externas, e a ordem da tela é do tabularium).
- **Cena de uso:** exporto `Tarefas.csv` com a coluna de fórmula; abro no LibreOffice; os números batem com a grade.
- **O que mudar:** a exportação usa a ordem do arquivo para o mapeamento de linhas (não a da vista).
- **Perguntas que este item levanta:** como a pessoa **confere** que a tradução para `A1` está certa? Resposta: a GRA-09 estendida — a bateria compara o resultado do tabularium com o do LibreOffice sobre o arquivo exportado, que é o teste de ponta a ponta da DEC-26.
- **Como verificar ou medir:** exportar, abrir no LibreOffice headless, comparar célula a célula com a grade.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FOR-06 — As fórmulas fora do arquivo
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FOR-07 — Converter para o LibreOffice e o Excel
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a prioridade da GRA-07 (ler antes de escrever) e com o DEC-32 (o tabularium grava o derivado).
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VIS-01 — Onde fica cada coisa
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo (F-01 confirmou).
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VIS-02 — O que espelhar do Bases
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os três consolidados. O agrupamento por coluna de fórmula (`ESQUERDA([@momento];7)`) é o tipo de truque que eu faria no terminal — bom que funcione na vista.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VIS-05 — Várias vistas do mesmo CSV ao mesmo tempo
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com os dois consolidados — leitura e cálculo compartilhados, estado por painel. A ressalva é a mesma do ARQ-01: com duas vistas abertas, as gravações precisam de fila serial por CSV; e uma edição confirmada numa vista deve atualizar a outra **sem pedido ao incisa** (já previsto: "aparece nas outras sem pedido novo"), mas o rascunho em edição na outra vista precisa do tratamento da SIN-02 se a linha for a mesma.
- **Cena de uso:** "Todas" à esquerda, "Vencidas" à direita; marco uma tarefa feita na esquerda; a direita atualiza na hora.
- **O que mudar:** explicitar: edição confirmada numa vista propaga para as outras pela leitura compartilhada (sem `modify` ao incisa); rascunho aberto na linha tocada segue a SIN-02.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** teste: duas vistas, edição numa, a outra reflete sem chamada ao incisa (contar processos no teste).
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## VIS-03 — A configuração órfã
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** verificar se o `op.history` traz caminho antigo e novo de uma renomeação (já marcado no item).

## VIS-04 — Conflito do `data.json`
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com as duas rejeições (junção automática por seção, v0.4; hashes no `data.json`, v0.5/Gra-08). "A mais nova vence" sem a versão comum é apagar mudança invisível — correto rejeitar.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** a sondagem do `onExternalSettingsChange` com o Syncthing (já `medir`).
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## EMB-01 — Uma tabela de CSV dentro de uma nota
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados, incluindo a rejeição do `{{propriedade}}` (F-04) e o `this.<propriedade>` no filtro — o certo é espelhar o Bases, não inventar sintaxe. Para a minha persona, o bloco embutido é secundário (leio notas, mas vivo na grade); o que importa é que ele seja só leitura (DEC-06) e não vire um segundo caminho de edição.
- **Cena de uso:** numa nota de projeto, `![[Tarefas.csv#Este projeto]]` mostra as linhas; o atalho abre o editor.
- **O que mudar:** —
- **Perguntas que este item levanta:** o atalho "abrir o editor" do bloco precisa de equivalente de teclado (Enter no bloco focado, ou comando de paleta "abrir CSV do bloco atual")? Proponho: com o cursor num bloco tabularium, um comando abre o CSV na vista citada.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## SIN-01 — A mudança externa com a grade aberta
- **Posição:** concordo
- **Sobre os consolidados anteriores:** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## SIN-02 — A mudança externa no meio de uma edição
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os dois consolidados — a mesclagem de três vias quando dá, e as condições de não-mesclar da v0.5 (cabeçalho mudou; linha sem nome com contagem de linhas mudada). Para o teclado, o fluxo todo precisa ser fechável sem mouse: a divergência abre a comparação, setas escolhem o lado por campo, Enter aplica, Esc guarda o rascunho.
- **Cena de uso:** edito o `prazo` de "Revisar contrato"; o Alfred gravou a `descricao` da mesma linha no meio do caminho; a tela mostra os três lados, aplica só o meu campo, e me diz o que aconteceu.
- **O que mudar:** a comparação de divergência é navegável por teclado, campo a campo.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** teste com o incisa falso: `divergence` com campos atuais; conferir a mesclagem por campo.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## SIN-03 — O LibreOffice aberto
- **Posição:** concordo
- **Sobre os consolidados anteriores:** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## SIN-04 — O conflito do Syncthing
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## SIN-05 — O undo
- **Posição:** concordo
- **Sobre os consolidados anteriores:** **concordo com a mudança de posição do juiz na v0.5** — e o argumento do DeepSeek é o tipo de argumento que muda decisão: a reversão não é um segundo undo, é uma edição comum com hash, que passa pelo incisa e fica no histórico. Isso preserva a S-05 (o undo é por arquivo, uma pilha só) e ainda dá à pessoa um caminho quando a pilha já passou. Com os reparos da v0.6 (mostrar valor atual e o que volta; um pedido por linha até o G-158), o desenho está completo. Duas notas: (1) o caminho **principal** continua sendo o G-165 (undo de operação não-topo quando nada posterior tocou as mesmas linhas) — a reversão é o fallback, e a tela já distingue "desfazer" de "reverter", o que é essencial para a pessoa não achar que revertendo ela "apagou o histórico"; (2) para o teclado: Ctrl+Z no topo funciona sempre; quando recusado, a mensagem oferece "reverter" como ação de tecla única.
- **Cena de uso:** edito três células; o Alfred grava uma linha nova logo depois; Ctrl+Z recusado ("o Alfred gravou depois da sua edição"); escolho "reverter minhas células", vejo o diff, Enter, uma gravação nova por linha, protegida por hash.
- **O que mudar:** —
- **Perguntas que este item levanta:** a reversão de uma operação **antiga** pode regravar valores que eram corretos na época mas que, entre a operação e a reversão, foram legitimamente corrigidos por outra máquina — o hash da linha protege a gravação (`divergence`), mas a tela de diff é o que protege a pessoa. Já está no desenho (mostra valor atual e o que vai voltar); quero só confirmar que o diff é **obrigatório**, nunca reversão direta de uma tecla.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PF-01 — Um processo por pedido
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo; medir dentro do Flatpak vale dobrado para mim, porque é onde rodo. 170 ms fora da caixa pode ser mais dentro (o Flatpak adiciona camadas ao spawn).
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** a medição dentro do Flatpak, com o mesmo CSV de 1 mil/5 mil/30 mil linhas.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PF-02 — Dependência do incisa dentro do Flatpak
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo; medir o que a atualização do runtime quebra antes de empacotar Python à parte é a ordem certa.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PF-03 — CSVs que o incisa recusa
- **Posição:** concordo
- **Sobre os consolidados anteriores:** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PF-04 — A coluna vazia não existe
- **Posição:** concordo
- **Sobre os consolidados anteriores:** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PF-05 — Duas regras de número
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a separação representação/valor.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PF-06 — Sem `npm` na máquina
- **Posição:** concordo
- **Sobre os consolidados anteriores:** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PF-07 — O incisa lento num CSV grande
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com a ordem consolidada (perfilar; otimizar no incisa; pedaços com marcador; residente por último), com a rejeição da tela parcial sem o G-162 (o `limit` não reduz o custo — correto), e com o DEC-38 (G-167 e G-163 primeiro — certo, porque valem para qualquer tamanho). Concordo também com o "não reler o que não mudou" da v0.5: para o fluxo teclado, o G-167 tem um efeito direto que ninguém frisou — **o Enter deixa de precisar de releitura para confirmar a célula**; a resposta da gravação já traz a linha. Enquanto não há G-162, proponho um detalhe de experiência: a espera da abertura mostra o tamanho/mtime (ARQ-06) e a navegação por teclado só é habilitada quando a leitura fecha — previsível, sem estado intermediário quebradiço.
- **Cena de uso:** no Celeron, abro o CSV de 30 mil linhas: vejo "lendo — 2,1 MB"; termina; navego com as setas sem soluça.
- **O que mudar:** enquanto não há G-162: a grade bloqueia a navegação até a leitura fechar (com progresso), em vez de abrir num estado parcial instável.
- **Perguntas que este item levanta:** quando o G-162 chegar, a leitura aos pedaços precisa de uma ordem de apresentação definida (a do arquivo, que é a única que existe antes de qualquer ordenação) — trivial, mas deve estar escrito para a virtualização não reordenar no meio.
- **Como verificar ou medir:** as metas da DEC-29, com a navegação e o filtro medidos a partir do fim da leitura.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PC-01 a PC-06, PC-08 a PC-12, PC-17, PC-18
- **Posição:** concordo com o tratamento de cada um (aceito, resolvido ou com caminho registrado).
- **Sobre os consolidados anteriores:** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PC-07 — A identidade de uma linha sem nome
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o DEC-30 (ordem como regra, sem coluna técnica). Para os **meus** CSVs pequenos de controle, a resposta certa é do usuário, não do sistema: dar `@document-title` aos CSVs onde a identidade importa — e como eu também uso o incisa no terminal, nomear as linhas me dá o mesmo endereço nos dois lugares (`/vault/Tarefas.csv/Revisar contrato`).
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** criar `@document-title` num CSV existente é uma renomeação de coluna do incisa (G-164) ou um caso especial? Se é renomeação comum, a coluna precisa existir com conteúdo — e nomear 30 mil linhas à mão não existe. Sem resposta boa, fica a recomendação: novos CSVs de controle já nascem com `@document-title` (o tabularium poderia oferecer isso na criação, DEC-12).
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PC-13 — Duas contas para a mesma soma
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a decisão (tudo no motor) e com o botão "conferir com o incisa" (GRA-02, v0.5). É a resposta certa para a minha pergunta de coerência: a tela vem do motor (a regra do DEC-26), e a conferência com o incisa existe sob pedido — o terminal e a grade conversam, sem se contradizer.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PC-14 — O ponto flutuante
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo (VAL-06).
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PC-15 — A busca e o grafo não veem o CSV
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com as três rodadas, incluindo a rejeição da busca global (F-05: não há API). O comando "Buscar nos CSVs" com progresso e cancelamento (v0.5) é o suficiente — e para mim, o mais usado será "buscar no CSV aberto" (na leitura em memória, instantâneo), que já vem de graça com o FRO-04.
- **Cena de uso:** Ctrl+F na grade, `escola`, Enter — as linhas que casam ficam visíveis (com o escopo no rodapé, R-05).
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PC-16 — JSON grande numa consulta
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o decidido da v0.5 (valores por coluna).
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## Q-01 a Q-16
- **Posição:** todas respondidas; concordo com as respostas.
- **Sobre os consolidados anteriores:** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** as minhas três para o autor estão no fim.
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-01 — O painel de histórico
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com o consolidado da v0.3 — o painel mostra o que o `op.history` traz (quem, quando, a operação, o arquivo) e nunca inventa a linha nem os valores.
- **Cena de uso:** comando de paleta "histórico deste CSV"; vejo que o Alfred gravou às 08:10; quero "reverter" de lá — e o painel já marca o que é reversível (SIN-05).
- **O que mudar:** o painel de histórico é comando de paleta e ações nele são teclado (abrir a linha na grade, reverter com diff).
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-02 — O resumo por grupo
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo (cálculo no motor; conferência sob pedido).
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-03 — Pasta e CSV de mesmo nome juntos
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** abro `Projetos/` — as notas do projeto e o `Projetos.csv` numa vista só; navego entre as notas pelo seletor e o CSV fica ao lado.
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-04 — A prévia do lote
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-05 — Renomear corrige os links
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo — e é o tipo de coisa que só se acredita vendo: renomear `Tarefas.csv` para `Afazeres.csv` pelo terminal e os `[[Tarefas.csv]]` da vault continuam vivos.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-06 — Tabela Markdown na grade
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo (copiar é uma colagem, GRD-04).
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-07 — Ler `.xlsx` e `.ods`
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com a prioridade sobre a exportação com fórmulas.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-08 — O que mudou desde a última abertura
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com os três consolidados — vem de graça pelos hashes de linha guardados **no armazenamento local** (a rejeição dos hashes no `data.json`, v0.5, é a correta: o `data.json` é sincronizado e viraria fonte de conflito). Para mim, a marcação é o que me faz confiar na atualização ao vivo: sem ela, uma releitura silenciosa é indistinguível de "nada aconteceu".
- **Cena de uso:** abro `Tarefas.csv` de manhã; as linhas que o Alfred gravaram de madrugada estão destacadas; pulo entre elas com uma tecla (ação de comando "próxima linha alterada").
- **O que mudar:** ação de comando "próxima/anterior alterada" para navegar nas marcações.
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-09 — O LibreOffice como referência
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo com todos os consolidados. A bateria é a peça que transforma a DEC-26 de promessa em teste — e a minha confiança de terminal nele. Acrescentos: (1) `SUBTOTAL` com filtro, casos 9 e 109 (a S-13 mediu a semântica; a bateria mede o motor); (2) `PROCV` só com correspondência exata na v1 (ver ARQ-09); (3) a versão estendida da FOR-05: a bateria roda também sobre o arquivo **exportado**, comparando com o LibreOffice — o teste de ponta a ponta da compatibilidade.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-10 — A configuração relida
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo; a sondagem do `medir` no Syncthing é o caminho.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-11 — O fechamento verificável
- **Posição:** concordo (adiado, DEC-33)
- **Sobre os consolidados anteriores:** concordo com a autocrítica registrada (fechamento por período, não por arquivo) e com o adiamento.
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-12 — O número com procedência
- **Posição:** concordo
- **Sobre os consolidados anteriores:** concordo — para quem copia números de um lugar para outro (eu, para notas e scripts), a procedência é o que diferencia um número auditável de um número solto.
- **Cena de uso:** copio o total do rodapé e colo numa nota: `média = 0,4237 (n = 720; 720 de 720 linhas; leitura 14:02; arquivo a1b2c3)`.
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRA-13 — A prévia ao passar o mouse
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo como proposta (a API existe; verificar se a prévia de página chama o plugin para `.csv`). Para a minha persona é mouse — mas veio de graça, não atrapalha, e para a veterana é ouro.
- **Cena de uso:** —
- **O que mudar:** o equivalente de teclado: com o cursor num link `[[Tarefas.csv]]` numa nota, um comando mostra as primeiras linhas e abre (ou: o comando "abrir link sob o cursor" do Obsidian já abre o CSV registrado — verificar).
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** verificar `registerHoverLinkSource` + `HoverPopover` e o comando de abrir link sob cursor.

## Itens novos

### NOVO-1 — Toda ação da grade é um comando do Obsidian com hotkey configurável
- **Seção sugerida:** GRD-01 (DEC-16).
- **Descrição:** cada ação da grade (filtrar, ordenar, criar coluna, criar CSV, apagar linha, trocar de vista, ir para linha, menu da etiqueta, conferir com o incisa, histórico, próxima alterada, abrir vista…) é registrada como um comando do Obsidian (`Plugin.addCommand`), com prefixo "Tabularium:" na paleta e hotkey configurável na tela de atalhos do Obsidian. Nenhuma ação existe só no menu de contexto. Os atalhos fixos da GRD-01 são os padrões desses comandos; hjkl, `u` e `gg` são configurações opcionais da mesma forma, sem modo modal. Conflitos com atalhos do Obsidian se resolvem no mecanismo nativo de atalhos, que a pessoa já conhece.
- **Cena de uso:** configuro `j/k` para navegar e `u` para desfazer na tela de atalhos do Obsidian; no dia a dia, a paleta tem "Tabularium: criar coluna", "Tabularium: ir para linha…", e nada me obriga a clicar.
- **Como verificar ou medir:** verificar `Plugin.addCommand` com `hotkeys` na API atual; roteiro de fumaça: listar os comandos na paleta, ligar um hotkey, conferir a precedência com o foco na grade, no input de célula e fora da vista.
- **Autocrítica (fracos, cegos, resolução):** **fraco:** cinquenta comandos poluem a paleta. **Resolução:** prefixo comum e nomes verbosos; a paleta do Obsidian filtra bem; e só ações sem atalho direto precisam de nome longo. **cego:** hotkey configurável pode conflitar com o `scope` fixo da vista (dois caminhos para o mesmo atalho). **Resolução:** o comando é a fonte da verdade; o `scope` interno chama o mesmo handler — um atalho, um caminho. **cego 2:** um comando com foco fora da vista precisa de uma vista alvo (qual grade recebe "criar coluna"?). **Resolução:** comandos que exigem a grade são desabilitados sem vista ativa; comandos globais (novo CSV, buscar nos CSVs) valem sempre.

### NOVO-2 — Ir para linha pelo nome (Ctrl+G)
- **Seção sugerida:** GRD-10.
- **Descrição:** um comando "Tabularium: ir para linha…" abre um modal de sugestão difusa com os nomes das linhas (o `@document-title` já está na leitura em memória) e um prévio; Esc fecha, Enter vai. Num CSV sem `@document-title`, o comando oferece números de linha com prévio do conteúdo — o número pode mentir depois de inserções (PC-07), mas para navegação humana serve, e o modal mostra o conteúdo para a pessoa conferir. É o mesmo endereço que o terminal usa (`/vault/Tarefas.csv/Revisar contrato`): coerência R-02 de ponta a ponta.
- **Cena de uso:** Ctrl+G, `revisar`, Enter — estou na linha "Revisar contrato".
- **Como verificar ou medir:** verificar `FuzzySuggestModal` na API; medir a abertura do modal num CSV de 30 mil linhas (30 mil itens numa lista difusa pode pesar no Celeron — medir; se pesar, o modal busca sob demanda na leitura em memória).
- **Autocrítica (fracos, cegos, resolução):** **fraco:** sem `@document-title`, o "ir para" é por número frágil. **Resolução:** a recomendação de PC-07 (CSV de controle nasce com `@document-title`) e o prévio de conteúdo no modal. **cego:** duas linhas com nome parecido — a busca difusa resolve; o prévia confirma. **cego 2:** a busca difusa de 30 mil nomes pode ter latência perceptível. **Resolução:** medir; filtrar a lista em chunks se necessário (a leitura em memória já está lá).

### NOVO-3 — A vista ativa persiste no estado do leaf
- **Seção sugerida:** VIS-02 (DEC-10).
- **Descrição:** a vista escolhida em cada painel fica no estado do leaf (`View.getState`/`setState` — verificar a assinatura atual), então ao reabrir o Obsidian cada painel volta na vista em que estava, sem configuração extra. Vem de graça com o workspace do Obsidian. Interage com o link de subcaminho (GRD-10/F-05): quando o link trouxer uma vista no `eState`, ela vence; sem subcaminho, o estado do leaf manda; sem nenhum, a vista padrão.
- **Cena de uso:** deixo "Vencidas" aberta no painel direito; fecho o Obsidian; ao reabrir, o painel direito já está em "Vencidas".
- **Como verificar ou medir:** verificar `getState`/`setState` e o `eState` no `OpenViewState` (F-05); teste: abrir em vista X, reiniciar o Obsidian, conferir.
- **Autocrítica (fracos, cegos, resolução):** **fraco:** estado por leaf multiplica superfícies de estado (leaf × data.json × link). **Resolução:** a precedência acima (subcaminho > leaf > padrão), escrita uma vez. **cego:** uma vista apagada com o leaf gravado nela — cai na vista padrão com aviso silencioso ou barulho? **Resolução:** vista padrão, sem aviso (o estado do leaf é conveniência, não dado).

### NOVO-4 — Serialização de gravações por CSV (ponto fraco novo, de ARQ-01)
- **Seção sugerida:** ARQ-01 (e menção em VIS-05).
- **Descrição:** ponto fraco ainda não registrado: gravações concorrentes do próprio tabularium (duas vistas do mesmo CSV, VIS-05) podem produzir recusas injustas de `divergence` — a segunda gravação leva o hash lido antes da primeira terminar. Resolução: fila serial de **gravações** por arquivo, com invalidação do rascunho da segunda gravação contra o estado pós-primeira; leituras nunca esperam a fila (para não travar a ARQ-04 atrás de uma gravação lenta). Verificar se o incisa já serializa pedidos concorrentes no mesmo arquivo; a fila do tabularium é justiça de recusa de qualquer forma.
- **Cena de uso:** duas vistas abertas; confirmo Enter nas duas quase juntas; a segunda espera a primeira e grava com o hash certo — sem recusa injusta.
- **Como verificar ou medir:** teste no incisa real: dois `record.edit` simultâneos no mesmo arquivo; conferir o desfecho no arquivo e no `op.history`.
- **Autocrítica (fracos, cegos, resolução):** **fraco:** serializar atrasa a segunda gravação. **Resolução:** é o preço da correção; num Celeron, 170 ms a mais na segunda operação. **cego:** a fila esconde uma condição de corrida real entre máquinas? Não — entre máquinas o hash já protege (R-03); a fila é só intra-processo. **cego 2:** gravação de um CSV enquanto outro CSV lê — não há interação; fila é por arquivo.

### NOVO-5 — Série de preenchimento por teclado e cache de inferência (duas pequenas, de GRD-05 e VAL-01)
- **Seção sugerida:** GRD-05 e VAL-01.
- **Descrição:** (1) GRD-05: equivalente de teclado para a série além da alça do mouse — comando "preencher série até…" com passo e destino, como no menu Folha do LibreOffice; incluir dias úteis na bateria da GRA-09. (2) VAL-01: a inferência de tipo reaproveita os hashes de linha que a GRA-08 já guarda por máquina — colunas cujas linhas não mudaram não são reanalisadas; só as com linhas novas ou alteradas.
- **Cena de uso:** digito duas datas ISO, comando de série, informo o fim do mês, Enter — prazos preenchidos; abro o CSV grande de hábitos e a abertura não re-infiere o que não mudou.
- **Como verificar ou medir:** (1) bateria da GRA-09 com séries de datas, bordas do dia 31 e dias úteis. (2) tempo de abertura com e sem cache no Celeron, 30 mil linhas.
- **Autocrítica (fracos, cegos, resolução):** **fraco (série):** o diálogo de destino é um passo a mais que a alça. **Resolução:** quem tem a alça usa a alça; o diálogo existe para quem não tira a mão do teclado. **cego (cache):** invalidação errada segura um tipo errado. **Resolução:** invalidar por coluna quando qualquer hash de linha com valor nela muda; teste no incisa falso com linhas trocadas. **cego 2 (série):** dias úteis é regra de calendário com feriados? Não — sábado/domingo só, como no LibreOffice; feriados são domínio (R-06) e ficam de fora.

## Top 3
1. **PF-07 + DEC-38 (o desempenho nos CSVs grandes, e a ordem dos pedidos ao incisa).** É o maior risco medido e mata exatamente a minha persona: teclado sem resposta é pior que mouse. O G-167/G-163 primeiro é a única parte que melhora **já** a vida de quem edita célula a célula; o resto decide se o projeto escala.
2. **G-166 (a condição de cabeçalho nas gravações).** Sem ela, uma renomeação externa corrompe a estrutura em silêncio — e quem vive entre a grade e o terminal (eu) é quem mais renomeia coluna. É a proteção da confiança do usuário de terminal no tabularium.
3. **NOVO-1 (comandos de paleta + hotkeys configuráveis para tudo).** É a decisão DEC-16 feita de verdade: se qualquer ação importante ficar só no mouse ou num atalho fixo que conflita com o Obsidian, a persona desiste — e a veterana do Excel agradece os atalhos configuráveis também.

## 3 perguntas para o autor
1. **Você edita o mesmo CSV no tabularium e no terminal ao mesmo tempo, no dia a dia?** Isso decide o peso da coerência grade × terminal (FRO-04) e da fila de gravações (NOVO-4): se o terminal é só o Alfred, a fila é precaução; se é você, é requisito.
2. **Quantos CSVs você abre por sessão, e com que frequência troca entre eles?** Se são muitos e trocas rápido, manter as leituras em memória ativas entre abas (VIS-05) e o cache de inferência (NOVO-5) valem mais que qualquer otimização de abertura única.
3. **Os seus CSVs reais têm `@document-title`?** A identidade de linha (PC-07), o "ir para linha" (NOVO-2) e as fórmulas entre CSVs (FOR-04) ficam melhores com nomes; se os seus não têm, a recomendação de nascerem com a coluna (DEC-12) passa de detalhe para decisão de desenho.
