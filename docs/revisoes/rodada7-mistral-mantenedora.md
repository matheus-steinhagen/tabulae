# Resposta como a mantenedora daqui a dois anos — 2026-11-11 — sobre o documento v0.8

Respondi o mapa da 0.7 de cima para baixo. Pulei, pela regra 3 da 0.1: ARQ-01 e SIN-02 (decididos, sem objeção nova — a ressalva que eu teria sobre a fila foi para a EMB-02, onde a contradição mora), GRA-03, GRA-06, GRA-12 e GRA-13 (só "concordo"), PC-05 e PF-02 (`medir`, sem opinião nova que preste).

## ARQ-11

- **Posição:** concordo com ressalvas
- **Cena de uso:** terça, 2028. A pessoa teve um apagão no meio de uma gravação; religou o Obsidian. A célula que estava sendo gravada diz "em confirmação" para sempre, porque a reconciliação dos ids órfãos na carga do plugin não foi desenhada — o texto só cobre o caso "a vista continua aberta".
- **O que mudar:** três lacunas, todas na parte da operação:
  1. **Reconciliação na carga:** a consulta ao `request.status` também roda na inicialização do plugin, para os ids que ficaram no armazenamento local quando a vista fechou ou o Obsidian morreu. Até a resposta, a célula afetada aparece "em confirmação" — estado que falta no vocabulário da GRD-12, que lista "do arquivo, calculado, rascunho, desatualizado, em conflito, só leitura" e esquece o seu.
  2. **A semântica do `not_found`:** com L-1 (um processo por pedido), o incisa só responde `request.status` de um id antigo se lembra ids **entre processos**. Se essa memória é durável e se tem limite é "verificar". Um `not_found` depois de uma resposta perdida é ambíguo: "nunca chegou" ou "já esqueci". O tabularium não pode tratá-lo como "nunca enviado" e reenviar: resolve **lendo a linha** (`record.query` da `ref`), compara com o rascunho e mostra o estado do arquivo à pessoa; gravar de novo é decisão dela, nunca automática.
  3. **Fim de vida do registro:** o id sai do armazenamento local só em `committed`/recusado; o `not_found` ambíguo vira uma linha no diagnóstico, com data — a ferramenta de arqueologia de 2028.
- **Perguntas que este item levanta:** o `request.status` do incisa sobrevive a um reinício do processo dele? Tem teto de quantidade? (pedido ao incisa: "verificar"). A leitura com identidade (a metade de cima do item) carrega **quem** a usa — qual vista ou bloco —, para que o diagnóstico de 2028 diga o que está segurando uma leitura velha?
- **Como verificar ou medir:** sondagem S-21: gravar, perder a resposta (matar o incisa antes da saída), consultar `request.status` de um processo novo; variar o tempo entre os dois, e reiniciar a máquina entre eles.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** o estado "em confirmação" fora da GRD-12 (item 1); o `not_found` ambíguo (item 2); reconciliação só com a vista aberta (item 3).
- **Ferramenta, API ou fonte:** S-20 (o id não grava duas vezes; `not_found` para id nunca enviado); L-1; ARQ-11; GRD-12. A durabilidade do estado no incisa: "verificar".

## ARQ-12

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028, incisa no contrato 3. A pessoa vê "erro desconhecido"; no diagnóstico, um código que não está na minha tabela. Em 2026 a tabela era curta e batia; em 2028 ninguém a atualizou — porque ela era um `if` dentro de um arquivo de código, com frases em português coladas dentro.
- **O que mudar:**
  1. A regra do ecossistema "nenhuma língua presa ao código" vale para a tabela: **cada código vira uma chave**, e a frase vem do arquivo de locale do tabularium. O código mapeia código → chave; o texto é dado.
  2. A tabela é **por versão de contrato**: o diagnóstico registra qual versão o plugin sabe falar; um código de um contrato novo que ainda não tem frase cai no caminho já decidido (mensagem original copiável) — e a diferença fica registrada, ligada ao NOVO-1.
  3. Cada frase nomeia **o próximo passo que existe de verdade** (o `locked` aponta para o "editar assim mesmo" da DEC-31, não para um conselho vago); isso vira tabela dirigida por dados: código → chave → comando, testável.
- **Perguntas que este item levanta:** a lista de códigos que o incisa pode devolver está escrita em algum lugar citável (a especificação dele)? Se não, o pedido é publicá-la, para a tabela do tabularium nascer completa — e para o teste saber quando ela está incompleta.
- **Como verificar ou medir:** teste dirigido por tabela: para cada código da especificação, existe frase e comando; um código inventado cai no caminho genérico com a mensagem original.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** nenhum além dos acima.
- **Ferramenta, API ou fonte:** regra do ecossistema "nenhuma língua presa ao código" (seção 3.1); DEC-31; ARQ-12. Onde os códigos do incisa estão documentados: "verificar".

## GRA-16

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028, 30 mil linhas. A pessoa abre o perfil da coluna `valor`, lê "312 vazios" e apaga com base nisso. O perfil era da leitura de ontem; o Alfred gravou a noite toda. O número era verdade quando foi calculado — e mentira no momento em que foi usado.
- **O que mudar:**
  1. O perfil é um valor derivado: carrega a **identidade da leitura** (ARQ-11) e segue a regra da R-05 — vira "desatualizado" quando a leitura vira, nunca fica parado como se fosse do arquivo.
  2. O "contar os distintos só se a memória aguentar" troca a incerteza por um teto determinístico: um conjunto com limite (10 mil, por exemplo); acima dele, o perfil diz "mais de 10 mil distintos". Comportamento igual em toda máquina e em toda linha — melhor que "depende" no Celeron de 3,7 GB, e o `medir` fica só para o custo do percurso.
  3. De graça com a graça que já veio: o passo que infere e conta já percorre todos os valores; somar **quantos discordam do tipo corrigido** (VAL-01) é quase grátis — "12 valores não parecem data" é o par natural do perfil, e o número que a pessoa realmente procura quando abre um.
- **Perguntas que este item levanta:** o perfil recalcula quando a vista filtra, ou é sempre do arquivo inteiro? Minha proposta: sempre do arquivo inteiro, com o escopo escrito ao lado (o padrão da R-05), para não nascerem dois números com o mesmo nome.
- **Como verificar ou medir:** custo do passo de contagem isolado, na bateria do PF-07 (1, 5 e 30 mil linhas), com e sem o conjunto de distintos.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** perfil sem selo de leitura (item 1); distintos não determinísticos (item 2).
- **Ferramenta, API ou fonte:** GRA-16; ARQ-11; R-05; VAL-01.

## PF-07

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028. Eu mesma adiciono uma dependência pesada no caminho de abertura; o CSV de 30 mil passa de 6 s para 40 s e ninguém percebe — o protocolo de medição rodou uma vez, em 2026, e virou número num documento morto.
- **O que mudar:**
  1. O protocolo vira o **roteiro de release**: script no repositório, executado na máquina do autor a cada release, com mediana e p95 por máquina (Celeron e i5) salvos ao lado do release. A DEC-29 diz "meta não cumprida é defeito"; defeito só existe se um teste falhar. De graça: o mesmo roteiro, com o pacote final instalado, é a prova da R-07/PF-08 de que o plugin empacotado roda.
  2. **As metas não existem:** a DEC-29 fala em "metas de tempo por ação", mas o diário não tem um número. Sem número, "defeito" não é testável. É a primeira pergunta ao autor (fim do documento).
  3. Uma variante para o mesmo protocolo: com a resposta lida em fluxo (ARQ-01), **desenhar as primeiras linhas antes de o JSON inteiro chegar** — a dor de 5,3 s é o tempo até a primeira tela, não até a última. Complica a montagem por colunas (PC-16); por isso é variante medida, não decisão.
- **Perguntas que este item levanta:** qual ação tem a meta mais apertada — abrir, editar ou filtrar — e qual o número? (autor).
- **Como verificar ou medir:** rodar o protocolo duas vezes na mesma máquina antes de comparar máquinas, para conhecer a própria variância.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** medição única sem referência de regressão (item 1); meta sem número (item 2).
- **Ferramenta, API ou fonte:** DEC-29; ARQ-01 ("resposta lida em fluxo"); PC-16; o protocolo da rodada 6.

## ARQ-09

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028: o HyperFormula 4.0 sai com mudança de comportamento em `SUBTOTAL`. Eu não sei se posso atualizar. A bateria existia — serviu para escolher, em 2026, e nunca mais rodou. O motor é hoje a dependência mais arriscada do plugin, e ninguém escreveu o que fazer com ela depois.
- **O que mudar:**
  1. A bateria é o **plano B**: como a compatibilidade é de resultado (DEC-26), qualquer motor que passe na bateria serve. A bateria passa de prova eliminatória a **portão de atualização**: a versão do motor fica fixa no manifesto do plugin; atualizar só depois de a bateria e a exportação (FOR-05 + GRA-09) passarem. Motor abandonado = trocar o motor, não reescrever o plugin.
  2. O código que conhece o motor cabe em **um módulo**: a tradução das referências estruturadas (FOR-05) e a configuração de precisão. O texto que a pessoa escreve é analisado para uma forma própria mínima do tabularium; o motor recebe a forma compilada. Trocar de motor não toca nos arquivos da vault nem nas vistas.
  3. **A saúde da dependência entra na sonda:** a F-02 diz o que o HyperFormula faz; ninguém anotou se ele está vivo (cadência de lançamentos, fila de issues, quem responde). A anotação — com data — entra no relatório consolidado, e a recomendação já nasce com o plano B.
- **Perguntas que este item levanta:** o `functionArgSeparator` ("verificar", F-02) decide o ponto-e-vírgula do pt-BR: se não existir, a tradução do separador é do tabularium — onde fica escrito de quem é esse pedaço?
- **Como verificar ou medir:** rodar a bateria em duas versões do HyperFormula (a escolhida e a seguinte) e guardar os dois resultados como referência de regressão.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** motor sem portão de atualização (item 1). Autocrítica da forma própria mínima: ela pode virar uma segunda gramática que diverge da do LibreOffice — a bateria tem de bater nela também, e ela fica pequena de propósito (referências, nomes de função, literais), sem aspirar a reimplementar o LibreOffice.
- **Ferramenta, API ou fonte:** DEC-26; F-02; GRA-09; FOR-05. A cadência de manutenção do HyperFormula: "verificar" (e anotar com data).

## GRD-12

- **Posição:** concordo
- **Cena de uso:** 2028: um update do Obsidian muda a entrega de foco da grade; o Orca lê a linha errada. O passe com o Orca foi feito uma vez, em 2026 — e nunca mais.
- **O que mudar:** o vocabulário de estados ("do arquivo, calculado, rascunho, desatualizado, em conflito, só leitura" — e o "em confirmação" da ARQ-11) é texto de tela: vem do locale, não do código. E o passe com o Orca entra num **roteiro de release** (manual, datado), com um cenário por estado anunciado, escrito **antes** do primeiro passe — porque o que sobrevive não é o teste, é o roteiro. Automação de leitor de tela: "verificar" se o Orca tem modo de script.
- **Perguntas que este item levanta:** o passe do Orca roda a todo release ou só nas versões grandes? Minha proposta: todo release que mude grade, foco ou virtualização; os outros, o roteiro de fumaça (ARQ-08) basta.
- **Como verificar ou medir:** o plano da v0.8 (Orca, 30 mil linhas), com o roteiro de cenários guardado no repositório, para não depender da memória de quem rodou.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** nenhum novo; o estado faltante está na ARQ-11.
- **Ferramenta, API ou fonte:** GRD-12; padrão ARIA de grade (estável); "verificar" a scriptabilidade do Orca.

## SIN-04

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028: a pessoa resolveu o conflito ontem — copiou as linhas pela grade, como manda a SIN-04 — mas a marca "em conflito" segue na tela, porque a cópia `sync-conflict` continua na pasta e ninguém escreveu **quando a marca sai**.
- **O que mudar:** definir o fim da marca: ela sai quando a leitura de pasta deixa de ver a cópia; e a tela diz o que falta ("ainda há uma cópia de conflito na pasta"), porque nada é apagado sem a pessoa pedir. O padrão `sync-conflict-*` é convenção do Syncthing: "verificar" se é configurável; no código, é uma constante nomeada e documentada, não uma string espalhada em três arquivos.
- **Perguntas que este item levanta:** a comparação lado a lado precisa ler a cópia de conflito — ela entra na fila como coleção comum ou com prioridade? Minha proposta: comum; conflito resolvido com calma é resolvido melhor.
- **Como verificar ou medir:** criar a cópia com o padrão de nome real do Syncthing na vault de teste (uma configuração default dele), e conferir a saída da marca depois de removê-la.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** marca sem fim definido (acima).
- **Ferramenta, API ou fonte:** SIN-04; DEC-14. Configurabilidade do padrão de nome do Syncthing: "verificar".

## ARQ-10

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028: a coluna de fórmula está vazia. Vazio por quê — o motor falhou ao carregar? A leitura está velha? A fórmula tem erro? A ARQ-10 decidiu carregar por capacidade, mas não decidiu **onde a capacidade conta o que aconteceu com ela**; sem registro, é adivinhação.
- **O que mudar:** o registro de capacidades (nome, estado: carregada/falhou/não tentada, versão, tempo de carga, motivo da falha) vira um painel do diagnóstico (ARQ-02) — de graça, porque o carregador por capacidade já sabe tudo disso; falta escrever. E a política de falha parcial fica escrita: motor falha → as colunas de fórmula mostram "indisponível: motivo" (a frase da ARQ-12) e a grade segue viva; teste injetando uma carga que falha.
- **Perguntas que este item levanta:** o carregamento é por vault (decidido) — o registro é por vault também? Minha resposta: sim, junto com o `data.json`, porque a mesma configuração viaja e o mesmo diagnóstico precisa explicar.
- **Como verificar ou medir:** o `medir` da v0.8, com o painel ligado e desligado (para provar que ele é de graça).
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** falha parcial sem política escrita (acima).
- **Ferramenta, API ou fonte:** ARQ-10; ARQ-02; ARQ-12.

## EMB-02

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028: cinco blocos numa nota, e eu, lendo o código por causa de um bug, encontro **duas filas** — uma por CSV (ARQ-01) e uma global (EMB-02). Qual era a decisão? O diário diz as duas coisas, com a mesma palavra "fila".
- **O que mudar:** unificar o modelo **no texto antes de no código**: fila de gravação por coleção (ARQ-01) + **limitador global de processos simultâneos** para todos os pedidos (um ou dois — o `medir` da EMB-02 decide); as leituras não esperam a fila da coleção, mas disputam o limitador. Uma frase no relatório elimina a ambiguidade que, no código, viraria duas interpretações — e dois bugs.
- **Perguntas que este item levanta:** um bloco numa nota de fundo (painel sem foco) lê? Minha proposta: só quando visível ao trabalho (foco ou rolagem), senão "nota aberta" vira custo invisível; "verificar" se o Obsidian avisa visibilidade de painel (não encontrei na F-01).
- **Como verificar ou medir:** o `medir` da v0.8 (cinco blocos, três CSVs, 5 mil linhas), com fila e limitador separados nos números.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** "fila global" vs "fila por CSV" (acima); bloco invisível (pergunta).
- **Ferramenta, API ou fonte:** ARQ-01; EMB-02; F-01; "verificar" evento de visibilidade de painel.

## FOR-04

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028: a pessoa renomeia `Compras.csv` para `Mercado.csv` **pela interface do Obsidian**, não pelo incisa. O `record.rename` nunca roda; as vistas seguem pelo caminho (VIS-03), mas dez fórmulas escrevem `Compras[categoria]` e continuam apontando para um arquivo que não existe.
- **O que mudar:** a FOR-04 diz que a fórmula acompanha a renomeação "pelo mesmo caminho das vistas", mas não diz o mecanismo. Faltam duas frases: (1) o texto da fórmula é **reescrito** quando o CSV citado muda de nome — e o gatilho é o evento `rename` da vault, que cobre o `record.rename` e a renomeação por fora; (2) toda reescrita fica no registro de migração da configuração — editar o texto que a pessoa escreveu é mutação de dado e precisa de trilha. A alternativa (id interno resolvido na hora de mostrar) daria estabilidade, mas quebraria a fidelidade do "o que você vê é o que você digitou" e a exportação; reescrever com registro é o equilíbrio.
- **Perguntas que este item levanta:** a renomeação de coluna (G-164, pedido pendente ao incisa) muda `Compras[categoria]` para `Compras[classe]` pelo mesmo mecanismo? O pedido ao incisa já está feito; o mecanismo do tabularium, não.
- **Como verificar ou medir:** renomear pela vault e pelo incisa com fórmulas citando o arquivo; conferir texto reescrito, resultado calculado e registro de migração.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** renomeação fora do incisa não coberta pelo texto (acima).
- **Ferramenta, API ou fonte:** FOR-04; VIS-03; GRA-05; G-164 (seção 19).

## FOR-05

- **Posição:** concordo
- **Cena de uso:** 2028: um bug do exportador só aparece com acento no nome da coluna e subcaminho; eu o reproduzo à mão no LibreOffice toda vez que ele volta — porque o tradutor só rodava dentro do Obsidian.
- **O que mudar:** o tradutor (estruturado → `A1` absoluto, na ordem do arquivo) é um **módulo puro**: entra a fórmula e o mapa linha/posição, sai o texto. Assim ele roda no roteiro de release contra o oráculo (GRA-09), sem Obsidian e sem vault. De graça: a bateria (ARQ-09) já inclui o exportado; falta apenas arrancar o tradutor do resto para ele ser testável sozinho.
- **Perguntas que este item levanta:** hoje só há ida (exportar); quando houver volta (GRA-07, ler `.xlsx`/`.ods`), a ida e a volta têm de bater no mesmo teste — exporta, abre, exporta de novo, mesmo `A1`? Minha resposta: sim, quando a volta existir; por ora, a ida testada basta.
- **Como verificar ou medir:** os dois `medir` abertos da FOR-05 (a S-16 pela interface; o exportado depois de inserir e apagar linhas no LibreOffice), no roteiro de release.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** nenhum novo.
- **Ferramenta, API ou fonte:** FOR-05; S-16; GRA-09; GRA-07.

## ARQ-04

- **Posição:** concordo
- **Cena de uso:** 2028: eu acho no repositório um plugin de sondagem esquecido, criado em 2026 como "descartável" — e os "verificar" do diário continuam sem resposta, porque o relatório dele nunca virou fonte.
- **O que mudar:** o plugin descartável responde **as três perguntas de API de uma vez**: (1) o subcaminho e os eventos `modify`/`rename` dentro do Flatpak, para gravações do incisa, do LibreOffice e do Syncthing (F-05, ARQ-04); (2) o `onExternalSettingsChange` com o Syncthing (GRA-10); (3) a prévia ao passar o mouse sobre `[[Compras.csv]]` — se a prévia de página chama o plugin para `.csv` (GRA-13, "verificar"). O relatório dele vira uma linha F-06 na seção 0.5, e o plugin é apagado depois — "descartável" precisa de data de descarte, senão ele dura para sempre.
- **Perguntas que este item levanta:** os eventos do Syncthing chegam em rajada sobre o mesmo arquivo que os do LibreOffice — o atraso crescente (decidido) cobre, mas vale registrar a rajada no relatório, para o teto do ARQ-04 ter número.
- **Como verificar ou medir:** o plano da v0.8, com as duas perguntas extras no roteiro do plugin de sondagem.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** nenhum novo.
- **Ferramenta, API ou fonte:** F-05; GRA-10; GRA-13; ARQ-04.

## GRD-13

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028: o incisa anuncia o contrato 3. A pessoa não vê diagnóstico novo — "não se repete a cada atualização" — e a grade quebra no meio de uma leitura, porque o contrato mudou por baixo e nada liga a mudança ao primeiro uso.
- **O que mudar:** o gatilho certo não é o calendário, é a **impressão digital do manifesto**: no primeiro uso, guardam-se a versão e o `contract_version` vistos; em toda primeira grade da sessão (o `--manifest` já roda aí, ARQ-10), comparam-se; diferentes → a sequência de diagnóstico roda de novo, e a grade fica só para leitura até o fim. "Não se repete" vira "repete quando o motivo existe". E o primeiro uso **grava o que viu** (caminho do incisa, versão, contrato, capacidades, locale, data) no diagnóstico — a ferramenta de arqueologia de 2028.
- **Perguntas que este item levanta:** contrato mudou, locale não: o re-diagnóstico refaz a sequência inteira ou só a parte do contrato? Minha resposta: inteira — é uma leitura, e a "leitura de verdade" que nada grava já está no desenho.
- **Como verificar ou medir:** um incisa de mentira que fala contrato 2 (o fixture do NOVO-1) trocado por um de contrato 3, no teste, e o gatilho dispara.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** mudança de contrato sem gatilho (acima).
- **Ferramenta, API ou fonte:** GRD-13; ARQ-02; ARQ-10; NOVO-1.

## PF-08

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028: o Obsidian remove um método que a camada fina usa. A função "desliga com o motivo" — decidido —, mas ninguém **testou o desligamento**; ele próprio quebra, com a tela em branco em vez do motivo.
- **O que mudar:** o caminho de degradação vira teste: um falso ambiente sem um dos pontos usados, e a carga tem de terminar com a função desligada, o motivo no painel de capacidades (ARQ-10) e a grade viva. O manifesto guarda a versão mínima e a testada (decidido); acrescento: a versão testada também aparece na tela do diagnóstico, para a pessoa saber o que esperar antes do aperto.
- **Perguntas que este item levanta:** a volta por `flatpak update --commit` precisa do número do commit — ele fica anotado onde? Minha proposta: no release, ao lado da versão testada, para o caminho de volta ser um comando, não uma pesquisa.
- **Como verificar ou medir:** o roteiro de fumaça (ARQ-08) a cada versão nova do Obsidian, com o resultado anotado no release; o teste de degradação no roteiro comum.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** degradação sem teste (acima).
- **Ferramenta, API ou fonte:** PF-08; ARQ-08; ARQ-10.

## VIS-04

- **Posição:** concordo com ressalvas
- **Cena de uso:** 2028: o `data.json` tem vistas de três versões, como sempre se temeu. Eu escrevo a migração 3→4 sem nenhum arquivo v1 real para testá-la: os meus fixtures são arquivos que **eu** escrevi à mão, nunca produzidos pelo plugin de verdade.
- **O que mudar:** nada na decisão (parar e mostrar a diferença é certo); o que falta é a **prova** da promessa da R-01 ("versão de esquema, cópia antes de migrar, validação com quarentena, restaurar"): o cemitério de fixtures do NOVO-3. E a cópia antes de migrar precisa de nome e lugar definidos (ao lado do `data.json`, com a versão no nome), apagada só depois de a migração passar na validação; "verificar" se o `onExternalSettingsChange` ignora a cópia por engano.
- **Perguntas que este item levanta:** a quarentena da R-01 rejeita a **vista** ou a **entrada** inválida? Minha resposta: a entrada, e a vista abre sem ela, com o aviso — senão um byte errado do Syncthing esconde a vista inteira.
- **Como verificar ou medir:** o `medir` da v0.8 (o evento com o Syncthing) entra no plugin descartável da ARQ-04.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** migração sem fixture real (NOVO-3).
- **Ferramenta, API ou fonte:** VIS-04; R-01; GRA-10.

## FRO-04

- **Posição:** concordo
- **Cena de uso:** 2028: chega um bug: "o filtro some com a linha 12". Eu recrio o CSV de cabeça, porque os casos-limite da ARQ-08 viviam na memória de quem os escreveu, não em arquivo.
- **O que mudar:** o corpus de casos-limite vira um **fixture do repositório** (CSV + filtros + resultados esperados, com o resultado real do `record.query` ao lado), rodado pelos testes cruzados da ARQ-08 sem Obsidian. E o corpus **nomeia os dois casadores**: a semântica do `where` e a busca da tela (sem maiúsculas nem acentos) são casadores diferentes com aparência de irmãos; rotulados no corpus, ninguém em 2028 "conserta" um no outro.
- **Perguntas que este item levanta:** quando a pessoa filtra pela barra da vista (não busca), qual casador vale — o do `where` (exato) ou o da busca (sem acentos)? O documento não responde, e a resposta muda o que a pessoa encontra.
- **Como verificar ou medir:** rodar o corpus contra o `record.query` real a cada mudança do incisa — de graça: o mesmo fixture do NOVO-1 serve.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** nenhum novo.
- **Ferramenta, API ou fonte:** FRO-04; ARQ-08; S-18.

## Itens novos

### NOVO-1 — As respostas douradas: os fixtures de contrato

- **Seção sugerida:** 8 (ARQ), ao lado da ARQ-02
- **Descrição:** as sondagens S-01 a S-20 já produziram respostas reais do incisa: cada uma vira um **fixture** (pedido → resposta gravada) no repositório do tabularium, com um **incisa de mentira** (script burro que só repete os fixtures) para os testes rodarem sem o incisa de verdade. Todo pedido que o tabularium faz tem um fixture; um incisa novo que responder diferente do fixture **não passa despercebido**: o diagnóstico registra a diferença (campo novo, código novo, forma mudada) e a função degrada com o motivo. A deriva do contrato vira visível, não silenciosa — é o seguro contra o "contrato 3 de 2028".
- **Cena de uso:** 2028: atualizei o incisa; abro a grade; o diagnóstico diz "o incisa passou a devolver X; a leitura segue, a gravação espera" — em vez de um `undefined` no meio do código.
- **Como verificar ou medir:** cada fixture documenta a sondagem de origem (S-nn); o roteiro de release roda a bateria contra o incisa de verdade e compara com os fixtures.
- **Autocrítica (fracos, cegos, resolução):** os fixtures envelhecem — por isso são *a referência de mudança*, não a verdade: a verdade continua sendo o incisa (R-02). O incisa de mentira é código a manter; mantê-lo burro (só repete respostas) limita o custo. E os fixtures não cobrem erros de transporte (JSON partido, processo morto): esses são testes do tabularium com o burro jogando fora a resposta — dois casos extras, não um incisa inteligente.

### NOVO-2 — O porquê viaja com o código: o diário dentro do repositório

- **Seção sugerida:** 0.6 (curadoria) e 19
- **Descrição:** o diário morre na consolidação ("deixa de ser vivo", 0.6), e o relatório consolidado mora fora do repositório do plugin. A mantenedora de 2028 lê "o código, os cabeçalhos dos arquivos e este diário" — mas nada garante que o diário esteja ao alcance do código. Proposta: (1) o relatório consolidado entra no repositório a cada release, sem edição; (2) convenção de comentário: toda decisão implementada cita o ID no código (`// ARQ-01: fila por gravação por CSV — o porquê no relatório`), e um script de release confere que todo ID citado existe no relatório. O porquê de 2026 tem de estar a um `grep` de distância.
- **Cena de uso:** 2028: eu quero mexer na fila; o comentário aponta o ARQ-01; leio o porquê (S-17, a recusa injusta) e não cometo o erro ao contrário.
- **Como verificar ou medir:** o script de conferência de IDs roda no release; num commit qualquer, `grep` acha o porquê.
- **Autocrítica (fracos, cegos, resolução):** comentários com ID apodrecem igual (o código muda, o comentário fica); o script pega o ID inexistente, não o velho — mitigar fazendo o comentário citar a decisão, não a linha. E a cópia do relatório no repositório pode divergir do original: a regra é que, a partir do primeiro release, a cópia vira a única e o original para.

### NOVO-3 — O cemitério de fixtures do `data.json`: a migração provada

- **Seção sugerida:** 12 (VIS), ao lado da VIS-04
- **Descrição:** a R-01 promete versão de esquema, cópia e restauração, mas migração sem teste é escudo de papel. Proposta: a cada release, o plugin de verdade gera um `data.json` de exemplo com todas as construções da versão (vistas, tipos, fórmulas, colunas de intenção, ordenações, intenções de coluna); o arquivo entra no repositório como o fixture daquela versão. O roteiro de release **migra todos os fixtures já existentes** para a versão atual e valida: quebrar o fixture de 2026 em 2028 vale o mesmo que quebrar o da véspera. "Restaurar da cópia anterior" também tem teste: restaurou, a configuração é válida e abre.
- **Cena de uso:** 2028: a migração 3→4 passa nos fixtures v1, v2 e v3 de verdade — produzidos pelos plugins de verdade — antes de chegar perto do `data.json` da pessoa.
- **Como verificar ou medir:** o roteiro de release; o fixture da versão N é gerado pelo release N (de graça: o plugin gera, ninguém escreve à mão).
- **Autocrítica (fracos, cegos, resolução):** o fixture exemplar cobre o que o gerador lembrou de cobrir; construções nascidas de correções só entram no fixture seguinte. Mitigar: o gerador usa as mesmas fábricas do código (as vistas nunca são montadas à mão duas vezes) e todo bug corrigido vira caso do fixture seguinte.

### NOVO-4 — Nits de consistência para a v0.9

- **Seção sugerida:** 0.6 (curadoria)
- **Descrição:** três ajustes de forma que atrapalham a arqueologia: (1) na seção 5, a DEC-41 aparece **antes** da DEC-40 (e a DEC-40 é da v0.7, mais antiga) — ordenar por número; (2) o status da FOR-04 é "aceito na regra; a forma, `proposto`", combinação que não existe na legenda da 0.4 — ou a legenda ganha a combinação, ou o item vira dois; (3) a ARQ-01 fala de fila por CSV e a EMB-02 de fila global, sem remeterem uma à outra (a proposta de unificação está na minha resposta à EMB-02).
- **Cena de uso:** 2028: procuro "DEC-40" e encontro "DEC-41" primeiro; um índice automático de decisões ordena errado para sempre.
- **Como verificar ou medir:** conferir a tabela da seção 5 e a legenda da 0.4 na v0.9.
- **Autocrítica (fracos, cegos, resolução):** é forma, não fundo; mas o diário é o documento de referência daqui a dois anos — forma errada aqui vira citação errada lá.

## Top 3

1. **A deriva do contrato do incisa em silêncio** (ARQ-11, ARQ-12, GRD-13, NOVO-1): o documento desenha o contrato 1 com carinho, e nenhuma linha garante que o tabularium **perceba** o contrato 3. Sem fixtures, sem gatilho de re-diagnóstico e sem degradação visível, o plugin quebra no meio de uma grade, sem motivo, em 2028.
2. **A migração do `data.json` sem prova** (NOVO-3): "o data.json tem vistas de três versões diferentes" é o cenário declarado da minha persona; a R-01 promete versão e migração, mas a promessa não tem teste. É escudo de papel contra o medo exato que o documento já tem.
3. **O porquê fora do código** (NOVO-2): o diário morre na consolidação e o relatório não mora no repositório; sem o porquê a um `grep` de distância, a mantenedora de 2028 reescreve o que já estava certo e desprotege o que estava protegido por um argumento que ela nunca vai ler.

## 3 perguntas para o autor

1. **Quais são os números da DEC-29?** "Metas de tempo por ação" sem número não é meta nem defeito: quanto tempo a pessoa pode esperar para abrir, editar e filtrar um CSV de 1, 5 e 30 mil linhas — e qual dessas ações importa mais?
2. **A v2 na loja vale GPL para você?** O HyperFormula é GPLv3 ou comercial (F-02): na v1, uso pessoal, tanto faz; na loja (DEC-15), o plugin inteiro seria GPLv3. Você aceita — ou a escolha do motor já nasce com o plano B de licença?
3. **Quando o Bases ler CSV (DEC-24), o que acontece com a configuração?** Vistas, fórmulas, tipos e ordenações do `data.json` são a parte que o Bases não teria: elas têm destino (uma exportação para o formato do Bases) ou são descartáveis — e, se são descartáveis, por que o esforço de torná-las portáteis?
