# Resposta de GPT-6, como contador doméstico e engenheira sênior — 11/11/2026 — sobre o documento v0.2

Critério desta revisão: primeira rodada, portanto não há consolidados de revisores anteriores para avaliar. Não vou repetir decisões aceitas que não tenham uma contribuição nova. Vou concentrar a análise nos itens que ainda podem mudar o desenho, nos aceitos que escondem riscos e nos pontos em que há contradições.

## 4. REGRAS INVIOLÁVEIS

### R-01 — O arquivo é a verdade

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: fecho novembro, reabro o CSV e confiro os lançamentos. Quero ver o que está realmente gravado, não uma versão antiga que ficou na memória do plugin. Também quero que as fórmulas e o total continuem lá, embora não estejam no CSV.
- O que mudar: separar três conceitos que hoje estão misturados:
  1. Dados persistidos: o conteúdo do CSV, cuja autoridade é do incisa.
  2. Configuração da aplicação: fórmulas, vistas, tipos corrigidos e colunas de intenção, armazenados pelo plugin.
  3. Estado transitório: rascunho de edição, cache, seleção e dados ainda não confirmados.

O arquivo é a verdade dos dados, mas não é a verdade da aplicação inteira. A perda do `data.json` pode deixar o CSV intacto e, mesmo assim, destruir fórmulas e vistas. A regra deve dizer que esses dados auxiliares são reconstruíveis apenas quando possível, e que sua perda precisa ser detectável e apresentada.

Também recomendo que o tabularium mostre a origem de cada valor calculado: valor lido do CSV, valor apresentado após formatação ou resultado de fórmula. Isso evita que um total calculado seja confundido com um campo persistido.

- Perguntas que este item levanta: a pessoa consegue distinguir visualmente um valor gravado de um valor calculado? O que acontece quando o CSV existe, mas a configuração que continha suas fórmulas desaparece? O plugin reconhece uma configuração incompatível com a versão atual?
- Como verificar ou medir: apagar uma cópia de teste do `data.json`, restaurar o CSV e verificar quais informações podem ser reconstruídas e quais são declaradas perdidas. Testar também uma configuração de versão antiga.
- Pontos fracos ou cegos ainda não registrados, com a resolução: a configuração auxiliar pode se tornar um segundo lugar de perda de dados. Adicionar versão de esquema, validação, cópia de segurança antes de migrações e diagnóstico de configuração corrompida.
- Ferramenta, API ou fonte (ou "verificar"): `Plugin.loadData()` e `Plugin.saveData()` do Obsidian para persistência do plugin — verificar detalhes da API e comportamento em falhas de gravação.

### R-02 — Toda leitura e toda gravação passam pelo incisa

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: abro uma planilha com 30 mil lançamentos. Não quero esperar cinco segundos para filtrar por farmácia e mais cinco para conferir outro mês. Mas também não aceito que o tabularium leia o arquivo por conta própria e interprete uma linha de maneira diferente do Alfred.
- O que mudar: manter a regra de que o tabularium nunca interpreta bytes CSV. Contudo, diferenciar leitura do arquivo de consulta sobre uma leitura já realizada.

&#x20; A leitura pelo incisa produz um conjunto de dados em memória. O tabularium pode manter essa representação e aplicar filtros, ordenações, cálculos e buscas sobre ela, sem reler o arquivo. Isso já está encaminhado pela FRO-04, mas deveria ser uma consequência explícita da regra.

Para arquivos grandes, minha decisão técnica é: não criar um segundo parser no tabularium e não implantar imediatamente um processo residente. Primeiro, perfilar o incisa. Depois, otimizar o caminho de leitura e edição dentro dele. Um mecanismo de snapshot ou sessão só entra se a medição demonstrar que a otimização interna não basta.

- Perguntas que este item levanta: o resultado de `record.query` é uma fotografia identificável de uma versão do arquivo? Como o tabularium sabe que seu cache ainda corresponde ao CSV? O incisa pode retornar uma versão da coleção junto com os itens?
- Como verificar ou medir: medir separadamente tempo de partida do Python, leitura, parsing, construção dos objetos, hash, serialização JSON e gravação. Repetir em 1 mil, 5 mil, 30 mil e 100 mil linhas, no Celeron e no i5.
- Pontos fracos ou cegos ainda não registrados, com a resolução: a regra não distingue cache de cópia autoritativa. Formalizar que o cache é descartável, sempre derivado de resposta do incisa e invalidado por uma versão da coleção.
- Ferramenta, API ou fonte (ou "verificar"): `record.query`, `collection.fields`, `record.history`/`op.history` e `request.status` do incisa. A existência de um identificador de versão da coleção deve ser solicitada ou verificada.

### R-03 — Nunca gravar por cima de uma mudança que o tabularium não viu

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: estou digitando a categoria de um lançamento. O Alfred atualiza a mesma linha com uma informação que chegou depois. Não quero perder o dado novo nem perder o que digitei.
- O que mudar: o hash por linha é necessário, mas insuficiente como proteção geral. Uma alteração no cabeçalho, uma substituição do CSV, uma mudança de esquema ou uma sincronização podem afetar a interpretação da operação mesmo quando a linha editada parece não ter mudado.

Recomendo que o incisa complemente os hashes das linhas com uma versão da coleção, validada em toda gravação em lote. A operação deve declarar:

- versão da coleção que a grade leu;
- `ref` e `hash` de cada linha alterada;
- campos alterados;
- identificadores da operação e do pedido.

O lote deve ser atômico: ou todas as células são gravadas, ou nenhuma. Uma falha de validação em uma linha não pode deixar as demais gravadas.

- Perguntas que este item levanta: o hash da linha também protege contra alteração do cabeçalho? E se o arquivo inteiro for substituído por outro com linhas coincidentemente iguais? O `dry_run` valida a mesma versão que a gravação efetiva?
- Como verificar ou medir: alterar o cabeçalho entre leitura e gravação; substituir o arquivo; alterar uma linha do lote; alterar uma linha fora do lote; interromper o processo durante um lote. Em todos os casos, comprovar que não há gravação parcial nem sobrescrita silenciosa.
- Pontos fracos ou cegos ainda não registrados, com a resolução: um hash por linha não define consistência transacional da coleção. Pedir ao incisa uma precondição de versão global e semântica explícita de tudo-ou-nada.
- Ferramenta, API ou fonte (ou "verificar"): contrato do incisa para `hash`, `divergence`, `dry_run` e `request_id`; solicitar versão de coleção caso ainda não exista.

### R-04 — Conversão só pelo locale declarado; nunca adivinhar

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: baixo o extrato bancário. Ele vem em Windows-1252, separado por ponto e vírgula, com `1.500,00`. Quero importar sem abrir o LibreOffice para salvar outra versão. Depois, colo os lançamentos na planilha doméstica. Um código `0012` precisa continuar sendo `0012`.
- O que mudar: a regra ainda mistura quatro coisas diferentes:
  1. locale de entrada;
  2. locale de exibição;
  3. tipo semântico da coluna;
  4. representação textual armazenada no CSV.

Elas precisam ser independentes. O locale pt-BR interpreta `1.500,00` como 1500; a representação canônica pode ser `1500.00`; e a exibição pode voltar a ser `1.500,00`. Isso não autoriza transformar um identificador textual `0012` em número.

Minha recomendação é uma camada de conversão tipada no tabularium que sempre produza uma representação canônica textual para o incisa. Para valores monetários e decimais, usar aritmética decimal, não `Number` como representação intermediária.

Contesto a ideia de que a inferência de tipo possa autorizar conversão. Inferência serve para sugerir apresentação e editor. Uma coluna de identificadores numéricos aparentes deve continuar texto até que a pessoa a configure.

- Perguntas que este item levanta: a configuração de locale será global, por arquivo ou por coluna? A formatação `1.50` no CSV significa que a coluna foi escrita em en-US ou apenas que alguém escolheu esse texto? Como o plugin diferencia código, CPF, conta, CEP e número comum sem conhecer o domínio?
- Como verificar ou medir: testar `0012`, `1.234`, `1.234,56`, `1,234.56`, `-0,01`, `0,10`, valores vazios e números com muitas casas. Conferir o texto gravado, não somente a aparência da célula.
- Pontos fracos ou cegos ainda não registrados, com a resolução: um locale único não resolve arquivos de origens diferentes. Guardar um perfil de importação por arquivo ou operação, sem transformar isso em regra de domínio. Exigir confirmação quando a origem não estiver declarada.
- Ferramenta, API ou fonte (ou "verificar"): `Intl.NumberFormat` para apresentação; parser decimal de precisão arbitrária, a escolher e verificar. `Intl.NumberFormat` não deve ser tratado como parser de entrada.

### R-05 — O tabularium apresenta; o incisa guarda

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): não há consolidado de revisor. A revisão do juiz na v0.2 faz sentido ao separar consultas visuais de operações sobre o arquivo.
- Cena de uso: filtro novembro e vejo R$ 4.257,70 no rodapé. Preciso saber se esse total soma todos os lançamentos ou apenas os que estão visíveis depois do filtro.
- O que mudar: manter a decisão de calcular no tabularium, mas especificar a semântica do cálculo. "O resultado do LibreOffice" não é uma definição suficientemente precisa: há funções que consideram linhas filtradas e funções que as ignoram.

Recomendo que o rodapé tenha duas noções distintas:

- fórmula normal, calculada sobre o conjunto de dados da vista conforme a semântica da função;
- resumo explícito das linhas visíveis, quando a pessoa quiser conferir somente o resultado do filtro.

Não alterar silenciosamente o significado de `SOMA` por causa de um filtro. O comportamento de `SUBTOTAL` e equivalentes precisa ser testado contra a versão de LibreOffice adotada como referência.

- Perguntas que este item levanta: as fórmulas operam sobre todos os registros, sobre os filtrados ou sobre os selecionados? O que acontece quando a ordenação muda? Uma fórmula no rodapé pode referenciar outra coluna calculada?
- Como verificar ou medir: montar uma planilha equivalente no LibreOffice com linhas ocultas por filtro, linhas ocultas manualmente e valores vazios. Comparar função por função.
- Pontos fracos ou cegos ainda não registrados, com a resolução: o mesmo número pode ser correto para a fórmula e errado para a conferência mensal pretendida. Mostrar no rodapé o escopo usado no cálculo e não apenas o valor.
- Ferramenta, API ou fonte (ou "verificar"): HyperFormula, formula.js e LibreOffice Calc são candidatos/referências a testar; semântica exata deve ser verificada por experimento.

### R-06 — Nada de domínio no código

- Posição: concordo
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: uso a mesma grade para extrato bancário, lista de compras, inventário e agenda. Não quero que o tabularium tenha sido programado para entender apenas uma planilha de finanças.
- O que mudar: —
- Perguntas que este item levanta: a configuração de tipos e formatos pode ser reutilizada como perfil sem introduzir conhecimento de domínio? Como impedir que uma futura funcionalidade de categoria vire uma regra escondida para todos os CSVs?
- Como verificar ou medir: testar os mesmos recursos em arquivos sem relação entre si, com cabeçalhos e valores distintos.
- Pontos fracos ou cegos ainda não registrados, com a resolução: o risco não está apenas em `if (arquivo === "Compras.csv")`; está em padrões implícitos de nome de coluna. Proibir heurísticas que atribuam significado de negócio a nomes de campo. Permitir configurações explícitas do usuário.
- Ferramenta, API ou fonte (ou "verificar"): configurações declarativas por arquivo/vista, sem regras específicas embutidas.

### R-07 — A v1 é só desktop

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: uso o Obsidian no desktop para conciliar o extrato. A v1 não precisa funcionar no celular, mas precisa funcionar no Celeron e no i5 do ecossistema.
- O que mudar: manter desktop-only, mas não confundir desktop com máquina potente. Testar o plugin nas duas máquinas mínimas, especialmente inicialização do incisa, memória da grade e fórmulas.
- Perguntas que este item levanta: o desktop do ecossistema é sempre Linux x86-64? Há máquinas sem Node ou com arquitetura diferente? O pacote de produção exige bibliotecas nativas?
- Como verificar ou medir: teste de instalação limpa e uso real nas duas máquinas, sem ferramentas de desenvolvimento instaladas.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma dependência nativa pode funcionar no computador de desenvolvimento e falhar no i5. Preferir dependências JavaScript puras e testar o pacote final, não somente o ambiente de desenvolvimento.
- Ferramenta, API ou fonte (ou "verificar"): manifesto do plugin e ambiente de execução do Obsidian; compatibilidade de cada dependência deve ser verificada.

## 5. DECISÕES DO AUTOR

### DEC-17 — A gravação em lote é do incisa

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: colo 200 lançamentos do extrato. Não posso esperar 200 processos nem aceitar 200 operações de undo.
- O que mudar: o lote precisa ser uma operação transacional, não apenas uma chamada que recebe uma lista. O incisa deve validar todos os `ref` e hashes antes de escrever qualquer coisa, devolver erros localizados por célula e registrar uma única operação no histórico. `dry_run` e gravação precisam usar a mesma validação.
- Perguntas que este item levanta: se a gravação for interrompida depois de validar metade das linhas, o arquivo fica intacto? Como o `request_id` evita repetir um lote que foi gravado, mas cuja resposta se perdeu? O lote pode alterar campos diferentes em linhas diferentes e criar colunas de intenção?
- Como verificar ou medir: falhar deliberadamente em uma célula do lote; encerrar o processo após a escrita; repetir o mesmo `request_id`; consultar `request.status`; confirmar um único undo.
- Pontos fracos ou cegos ainda não registrados, com a resolução: lotes enormes podem gerar JSON e respostas grandes. O incisa deve aceitar lotes de tamanho variável e o tabularium deve montar a prévia sem exigir um segundo pedido para cada célula.
- Ferramenta, API ou fonte (ou "verificar"): `record.edit` em lote, `dry_run`, `request.status`, `op.undo`; a semântica atômica é um requisito a verificar no incisa.

### DEC-19 — A coluna de intenção

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: crio a coluna "categoria" antes de importar os lançamentos. Quero vê-la ao lado da data, embora ainda esteja vazia.
- O que mudar: a intenção da coluna deve ser vinculada ao arquivo e à identidade do campo, não apenas à posição visual. Quando o incisa materializar a coluna no fim do cabeçalho, a vista mantém a posição escolhida. Se o Alfred criar uma coluna de mesmo nome antes disso, o plugin deve reconciliar a intenção em vez de criar uma duplicata.
- Perguntas que este item levanta: duas colunas podem ter nomes iguais em momentos diferentes? Qual é a regra de comparação de nomes — sensível a maiúsculas, acentos e normalização Unicode? A coluna de intenção sobrevive à remoção e recriação do CSV?
- Como verificar ou medir: criar uma coluna de intenção, criar o mesmo campo pelo Alfred e reabrir; testar nome com acento e diferenças de caixa; testar CSV vazio e CSV que perde todos os valores de uma coluna.
- Pontos fracos ou cegos ainda não registrados, com a resolução: a intenção pode apontar para um campo que já não existe ou que foi recriado com outro significado. Mostrar estado "intenção pendente", "materializada" ou "conflito" e exigir reconciliação quando houver ambiguidade.
- Ferramenta, API ou fonte (ou "verificar"): `data.json` e `collection.fields` do incisa.

### DEC-20 — O aviso do LibreOffice aberto

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: deixo o LibreOffice aberto para conferir o extrato, volto ao Obsidian e tento editar. Quero ser avisado antes de criar uma disputa entre os dois.
- O que mudar: o arquivo `.~lock.<nome>.csv#` é um indício, não uma proteção. O tabularium deve avisar, mas a segurança real continua sendo a versão/hash validada pelo incisa. Recomendo que a presença do lock torne o arquivo somente leitura por padrão, com possibilidade explícita de tentar editar após fechar o LibreOffice. Não confiar na ausência do lock.
- Perguntas que este item levanta: o marcador aparece em todas as versões e plataformas do LibreOffice? O que acontece se o programa fechar abruptamente e deixar um lock órfão? Há outro programa editando o CSV sem criar esse arquivo?
- Como verificar ou medir: abrir, salvar, fechar normalmente e encerrar abruptamente o LibreOffice; observar o marcador e testar edição concorrente com outro editor.
- Pontos fracos ou cegos ainda não registrados, com a resolução: o aviso pode criar falsa sensação de segurança. Explicar na interface que ele detecta uma situação conhecida, mas não substitui a validação de divergência.
- Ferramenta, API ou fonte (ou "verificar"): comportamento de lock do LibreOffice; protocolo de hash do incisa.

### DEC-21 — A atualização ao vivo

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: o Alfred inclui um lançamento enquanto deixo a planilha aberta. Quero vê-lo sem fechar e abrir a vista.
- O que mudar: atualizar por eventos, com debounce e coalescência. Uma gravação feita pelo próprio tabularium também provoca evento `modify`; o plugin precisa reconhecer que foi sua operação e não disparar uma segunda leitura desnecessária. Também deve preservar rascunhos de células em edição.
- Perguntas que este item levanta: o evento chega antes ou depois de a gravação estar visível? O que acontece quando chegam vários eventos seguidos? Há evento de renomeação distinto de modificação? Como distinguir uma mudança externa de uma gravação própria?
- Como verificar ou medir: executar gravações do incisa dentro e fora do Flatpak, além de mudanças do Syncthing; medir atraso e quantidade de consultas geradas.
- Pontos fracos ou cegos ainda não registrados, com a resolução: confiar em evento sem verificar a versão pode deixar a grade desatualizada. Usar eventos como gatilho e validar versão/hash antes de substituir o estado da tela.
- Ferramenta, API ou fonte (ou "verificar"): eventos `vault.on("modify")` e `vault.on("rename")` do Obsidian; comportamento concreto no Flatpak deve ser testado.

### DEC-22 — As fórmulas

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: somo os lançamentos do mês e calculo o saldo por categoria. O CSV precisa continuar sendo um conjunto de dados simples para o Alfred; minhas fórmulas são uma camada visual.
- O que mudar: manter fórmulas fora do CSV, mas tratar sua configuração como dado importante, com versão, validação, backup e diagnóstico. Definir também como o rodapé reage aos filtros. Fórmula quebrada não pode desaparecer nem virar célula vazia: deve apresentar erro identificável.
- Perguntas que este item levanta: qual é a unidade de cálculo — linha, coluna, vista ou arquivo? Fórmulas podem depender de outras fórmulas? Como são detectados ciclos? O que ocorre quando uma coluna referenciada é renomeada?
- Como verificar ou medir: apagar uma coluna referenciada, criar referência circular, mudar locale, filtrar registros e comparar resultados com LibreOffice.
- Pontos fracos ou cegos ainda não registrados, com a resolução: fórmulas fora do arquivo tornam o backup do plugin parte do backup dos dados. Incluir exportação/importação de configurações e avisar quando a configuração estiver ausente.
- Ferramenta, API ou fonte (ou "verificar"): motor de fórmulas a escolher; armazenamento versionado no `data.json`.

### DEC-26 — A sintaxe usual, nunca uma inventada

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: recebo uma planilha de outra pessoa e espero que as fórmulas não exijam aprender uma linguagem exclusiva do tabularium.
- O que mudar: aceitar a sintaxe conhecida é um bom objetivo de interoperabilidade, mas não prometer que todas as sintaxes de Excel e LibreOffice serão idênticas. Minha decisão técnica é usar uma representação interna em árvore sintática (AST), com parser de entrada no dialeto do locale e serialização/exportação para os formatos externos suportados. O usuário continua escrevendo fórmulas usuais; o plugin não precisa armazenar literalmente cada fórmula como texto regional.
- Perguntas que este item levanta: qual versão do LibreOffice será a referência? A compatibilidade exigida é sintática ou semântica? Quais funções são obrigatórias na v1?
- Como verificar ou medir: manter uma matriz de fórmulas de referência, rodá-las no tabularium e em versões fixadas do LibreOffice/Excel quando disponíveis. Comparar resultado e erro, não apenas aceitação do texto.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma AST não garante compatibilidade; pode esconder diferenças de função, datas, texto e erros. Documentar subconjunto compatível e não aceitar silenciosamente funções que não foram implementadas.
- Ferramenta, API ou fonte (ou "verificar"): parser e motor da ARQ-09; especificações ODF e documentação do LibreOffice/Excel — verificar.

### DEC-27 — O CSV que o incisa não entende

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: baixo o extrato do banco em Windows-1252, com ponto e vírgula e vírgula decimal. Quero importar diretamente, sem converter à mão.
- O que mudar: a conversão precisa ser um fluxo de importação assistido, de responsabilidade do incisa, mas iniciado pela interface do tabularium:
  1. escolher ou confirmar a codificação;
  2. visualizar uma amostra decodificada;
  3. confirmar o separador e a interpretação dos campos;
  4. executar conversão para um novo arquivo UTF-8;
  5. conferir quantidade de linhas, cabeçalhos e campos rejeitados;
  6. preservar o original sem alteração.

Não usar o locale para deduzir codificação como decisão definitiva. Windows-1252 e ISO-8859-1 são diferentes em certos bytes; ambos podem aparecer em arquivos brasileiros. O padrão pode ser uma sugestão da interface, nunca uma conversão silenciosa.

- Perguntas que este item levanta: como a pessoa sabe que o arquivo convertido contém o mesmo número de lançamentos? Como são tratados caracteres inválidos? A conversão mantém o separador original? Como o incisa informa a codificação escolhida e o resultado?
- Como verificar ou medir: criar amostras Latin-1, Windows-1252, UTF-8 com e sem BOM, ponto e vírgula, vírgula decimal e CRLF. Conferir linhas, campos, acentos e bytes do original.
- Pontos fracos ou cegos ainda não registrados, com a resolução: conversão de codificação não é necessariamente conversão de estrutura. Relatar separadamente codificação, separador, terminadores de linha e linhas inválidas.
- Ferramenta, API ou fonte (ou "verificar"): capacidade nova do incisa, derivada do pedido G-161; `dry_run` e criação de arquivo novo. A disponibilidade real precisa ser confirmada no contrato.

### DEC-28 — Todas as máquinas do ecossistema

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: alterno entre o Celeron e o i5. Não aceito que o plugin funcione somente no computador mais novo.
- O que mudar: manter a decisão, mas acrescentar uma matriz de compatibilidade de runtime e dependências. Não basta o plugin abrir: a consulta, a edição, a virtualização e o motor de fórmulas precisam funcionar nas máquinas mínimas.
- Perguntas que este item levanta: as duas máquinas executam a mesma versão do Obsidian? O Flatpak é igual em ambas? Qual versão do Node e quais recursos de JavaScript são garantidos?
- Como verificar ou medir: instalar a mesma versão publicada do plugin nas duas máquinas, sem ferramentas de desenvolvimento, e rodar a suíte de testes funcionais.
- Pontos fracos ou cegos ainda não registrados, com a resolução: compatibilidade de CPU não é somente AVX. Dependências nativas e módulos compilados podem introduzir requisitos adicionais. Preferir código JavaScript puro e testar o pacote real.
- Ferramenta, API ou fonte (ou "verificar"): Node 22 e runtime do Obsidian/Flatpak; dependências de produção devem ser auditadas.

### DEC-29 — Sem limite de tamanho

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: tenho um histórico de anos com dezenas de milhares de lançamentos. Não quero que o plugin se recuse a abrir o arquivo porque alguém decidiu um limite arbitrário.
- O que mudar: preservar o princípio de não impor limite artificial, mas acrescentar metas mensuráveis de desempenho. "Sem limite" não pode significar "aceita qualquer tamanho, mesmo que leve minutos e consuma toda a memória".

Minha recomendação é definir níveis de experiência, não limites de aceitação: abertura progressiva, edição segura e filtros responsivos. O plugin pode continuar aceitando arquivos grandes sem prometer que todos os recursos terão a mesma latência em qualquer tamanho.

- Perguntas que este item levanta: qual é o maior CSV real do ecossistema? Qual o tempo máximo aceitável para abrir, filtrar, colar e editar? O que a interface mostra enquanto a consulta está em andamento?
- Como verificar ou medir: benchmark com arquivos de diferentes larguras, tamanhos de texto e quantidade de linhas nas duas máquinas mínimas; registrar tempo, RAM e tamanho do JSON.
- Pontos fracos ou cegos ainda não registrados, com a resolução: virtualizar a tela não resolve consulta lenta, JSON grande nem parsing no incisa. Tratar separadamente leitura, transporte, estado em memória, cálculo e renderização.
- Ferramenta, API ou fonte (ou "verificar"): benchmark reproduzível do incisa e do plugin.

## 7. FRONTEIRAS (FRO)

### FRO-02 — Interpretar a entrada pelo locale é do tabularium

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: digito `1.500,00` no valor de uma compra. O arquivo guarda `1500.00`. Ao reabrir, vejo `1.500,00`.
- O que mudar: adotar a interpretação no tabularium, como proposto, mas não deixar que o incisa precise adivinhar o formato da coluna. O tabularium envia texto canônico, e o incisa grava conforme seu contrato. A conversão deve ser feita por uma camada única de entrada, compartilhada por digitação, colagem e preenchimento.
- Perguntas que este item levanta: a representação canônica será sempre ponto decimal? Como representar valores com mais casas que a precisão visual? O que acontece com uma coluna cuja representação muda ao longo do arquivo?
- Como verificar ou medir: fazer a mesma edição pela digitação, colagem e preenchimento; comparar os textos enviados ao incisa e os bytes finais.
- Pontos fracos ou cegos ainda não registrados, com a resolução: três caminhos de entrada podem implementar três parsers diferentes. Criar um único serviço `ValueCodec`, responsável por interpretar, validar, formatar e produzir texto canônico.
- Ferramenta, API ou fonte (ou "verificar"): parser decimal, `Intl.NumberFormat` e contrato de valores do incisa.

### FRO-03 — O CSV que o incisa recusa

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): a decisão da DEC-27 é correta. A confirmação de codificação pelo usuário é indispensável.
- Cena de uso: o banco me entrega um CSV em Windows-1252. Quero abrir, visualizar uma amostra e converter para UTF-8 sem perder acentos ou lançamentos.
- O que mudar: não encerrar o fluxo na mensagem "arquivo recusado". Minha decisão é solicitar ao incisa uma capacidade de pré-inspeção e conversão, com relatório. O tabularium apresenta a amostra, os parâmetros e o resultado. O arquivo original nunca é alterado.

Um detalhe importante: o exemplo da seção 2 mistura problemas diferentes. Codificação, separador e terminadores de linha devem ser reportados separadamente. Um CSV com `;` não é necessariamente inválido para o incisa; verificar o comportamento efetivo do parser.

- Perguntas que este item levanta: o usuário pode comparar a primeira e a última linha antes de confirmar? Quantos registros foram encontrados? Como o processo informa linhas com campos a mais ou a menos? Como evita converter duas vezes o arquivo já convertido?
- Como verificar ou medir: testar Windows-1252 e ISO-8859-1 com caracteres na faixa em que diferem; CSV com CRLF e LF; `;` e `,`; BOM; campos com aspas e delimitadores internos.
- Pontos fracos ou cegos ainda não registrados, com a resolução: criar uma cópia convertida com nome previsível pode sobrescrever uma importação anterior. Usar criação exclusiva, nome não conflitante e confirmação do destino.
- Ferramenta, API ou fonte (ou "verificar"): incisa, nova capacidade derivada de G-161; `dry_run` e `record.add` para a criação controlada do novo CSV.

### FRO-04 — Filtrar e ordenar na tela

- Posição: concordo
- Sobre os consolidados anteriores (se houver): a decisão do juiz na v0.2 é a direção certa. A medição demonstra que delegar cada filtro ao incisa seria ruim para a interação.
- Cena de uso: filtro por `categoria = farmácia`, depois por `data`, e quero que a grade responda enquanto digito.
- O que mudar: estabelecer um estado de dados em memória por arquivo e uma sequência clara:

`incisa → snapshot da coleção → modelo em memória → filtros/ordenação/fórmulas → renderização`.

A consulta ao incisa só ocorre na abertura, na invalidação do snapshot ou quando uma operação exige dados atualizados. Não consultar o incisa por tecla digitada ou por mudança de filtro.

- Perguntas que este item levanta: os filtros são aplicados antes ou depois da ordenação? Como os filtros se comportam com tipos corrigidos? Uma busca textual procura o valor bruto ou o valor formatado?
- Como verificar ou medir: abrir um CSV de 30 mil linhas; aplicar, remover e combinar filtros. Medir o tempo entre digitação e atualização visual sem novas invocações do incisa.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma coleção inteira em memória pode ser pesada em arquivos muito largos ou com campos grandes. Medir memória e considerar estruturas compactas, sem duplicar desnecessariamente os objetos recebidos do incisa.
- Ferramenta, API ou fonte (ou "verificar"): `record.query` do incisa; estruturas JavaScript em memória e virtualização da grade.

## 8. ARQUITETURA (ARQ)

### ARQ-01 — O transporte

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: colo os dados do extrato e o incisa recebe uma operação. Não quero que uma vírgula, aspas ou quebra de linha no texto provoque falha no protocolo.
- O que mudar: usar `child_process.spawn` com caminho absoluto e sem shell. Enviar um único JSON pela entrada padrão e ler a resposta estruturada. Implementar:
  - timeout por operação;
  - tratamento de encerramento anormal;
  - limite de saída e estratégia para respostas grandes;
  - separação entre `stdout` (protocolo) e `stderr` (diagnóstico);
  - cancelamento de consultas que perderam utilidade;
  - correlação por `request_id`.

Não usar `exec` com interpolação de parâmetros. Além de risco de interpretação pelo shell, a resposta grande do incisa pode ultrapassar limites de buffer.

- Perguntas que este item levanta: como lidar com processo que não termina? Como distinguir resposta JSON inválida de falha do incisa? O que fazer se o processo encerra depois de gravar, mas antes de devolver a resposta?
- Como verificar ou medir: executar pedidos com Unicode, aspas, valores extensos, saída grande, timeout e encerramento forçado. Simular perda de resposta após gravação e consultar `request.status`.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma consulta antiga pode terminar depois de uma consulta nova e substituir dados recentes na tela. Adicionar sequência de geração da requisição por arquivo; descartar respostas obsoletas.
- Ferramenta, API ou fonte (ou "verificar"): `node:child_process`, preferencialmente `spawn`; `crypto.randomUUID()` para identificadores.

### ARQ-02 — Encontrar o incisa

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: abro o Obsidian pelo menu gráfico. Não quero precisar abrir um terminal antes para configurar o ambiente.
- O que mudar: manter caminho absoluto por máquina e lançador fixo. Minha decisão é fazer uma verificação do manifesto na inicialização do plugin e repetir apenas quando ocorrer falha de transporte ou mudança de versão, em vez de chamar o manifesto toda vez que uma vista abre.

A falha deve bloquear a edição, mas não derrubar o Obsidian inteiro. Mostrar uma tela de diagnóstico com caminho encontrado, versão, contrato, código de saída e instrução objetiva de correção. Não oferecer leitura alternativa do CSV.

- Perguntas que este item levanta: se o executável está presente, mas o Python não inicia, a tela diferencia os dois casos? Como uma atualização do incisa é detectada sem reiniciar o Obsidian? O lançador devolve corretamente os erros do Python?
- Como verificar ou medir: atualizar o runtime Flatpak, mudar a versão do incisa, remover o executável e quebrar temporariamente o interpretador. Testar sempre de dentro do Flatpak.
- Pontos fracos ou cegos ainda não registrados, com a resolução: um caminho fixo não garante que as bibliotecas usadas pelo Python continuem disponíveis. Fixar o ambiente e incluir um teste de saúde que confirme uma operação simples, não apenas a existência do arquivo executável.
- Ferramenta, API ou fonte (ou "verificar"): `incisa --manifest`; armazenamento local por máquina. Forma correta de isolamento do Python deve ser verificada.

### ARQ-03 — A vista do arquivo

- Posição: concordo
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: clico em `Compras.csv` no explorador do Obsidian e espero abrir a grade, sem que o arquivo seja convertido em uma nota de texto editável.
- O que mudar: minha escolha técnica é uma vista customizada baseada em `ItemView`, não uma vista de texto que assuma posse do conteúdo do arquivo. O plugin recebe o arquivo como referência e solicita os dados ao incisa. A vista não deve implementar ciclo de salvamento próprio do Obsidian.

Manter o modelo de dados separado da interface. Isso permite testar filtros, ordenação, cálculo, clipboard e conflitos sem precisar criar uma instância real do Obsidian.

- Perguntas que este item levanta: é possível abrir duas vistas do mesmo CSV, cada uma com filtro e ordenação próprios? Fechar uma vista e reabri-la restaura sua configuração? Como o Obsidian escolhe entre plugins que registram a mesma extensão?
- Como verificar ou medir: protótipo mínimo de registro da extensão, abertura de arquivo, duas vistas simultâneas e fechamento/reabertura. Confirmar o comportamento de plugins concorrentes.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma vista única por arquivo pode impedir a comparação entre duas perspectivas. Usar estado por instância da vista, mantendo configuração nomeada por arquivo.
- Ferramenta, API ou fonte (ou "verificar"): `ItemView`, registro de extensão e `WorkspaceLeaf` do Obsidian; API exata e comportamento de registro duplicado devem ser verificados na versão 1.14.5.

### ARQ-04 — A atualização ao vivo

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: o Alfred grava um lançamento enquanto estou olhando o CSV. Quero ver o novo lançamento sem perder a célula que estou editando.
- O que mudar: usar eventos do Obsidian como sinal para atualizar, não como prova de que o conteúdo já está pronto. Aplicar debounce, verificar a versão do arquivo e impedir que uma resposta atrasada substitua uma versão mais nova.

Minha decisão é separar estado da grade em:

- dados confirmados;
- rascunhos ainda não gravados;
- seleção e posição;
- estado de consulta (filtros e ordenação).

Uma atualização externa substitui apenas os dados confirmados. O rascunho é tratado pelo SIN-02.

- Perguntas que este item levanta: o evento de modificação ocorre para gravação feita por um processo externo dentro do Flatpak? O Syncthing gera vários eventos para uma única sincronização? A atualização pode ser cancelada enquanto o incisa ainda está consultando?
- Como verificar ou medir: gravar pelo incisa em processo externo, pelo próprio tabularium e pelo Syncthing. Registrar horário de modificação, evento recebido, início da consulta e atualização da grade.
- Pontos fracos ou cegos ainda não registrados, com a resolução: usar apenas evento `modify` pode deixar passar renomeações e substituições. Escutar também os eventos de renomeação e exclusão, e validar a existência atual do arquivo.
- Ferramenta, API ou fonte (ou "verificar"): eventos `modify`, `rename` e `delete` do Obsidian Vault; testar com Flatpak e Syncthing.

### ARQ-05 — O lote

- Posição: concordo
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: colo uma coluna com duzentos valores. Quero uma única prévia, uma única gravação e um único desfazer.
- O que mudar: —
- Perguntas que este item levanta: o lote permite valores diferentes por campo e por linha? A resposta permite apontar exatamente qual célula falhou? A operação é reversível como unidade?
- Como verificar ou medir: benchmark com 50, 500 e 5 mil células; comprovar gravação atômica e undo único.
- Pontos fracos ou cegos ainda não registrados, com a resolução: —
- Ferramenta, API ou fonte (ou "verificar"): capacidade de lote do incisa, ainda dependente da implementação.

### ARQ-06 — Muitas linhas

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): a virtualização decidida pelo juiz é necessária, mas só resolve a renderização. Não resolve o tempo de leitura do incisa.
- Cena de uso: abro 30 mil lançamentos e rolo até outubro sem que o Obsidian desenhe milhares de elementos fora da tela.
- O que mudar: adotar virtualização de linhas e, quando necessário, de colunas. Não criar uma linha de DOM por registro. A virtualização deve preservar foco, teclado, edição e acessibilidade.

Não começar por paginação de interface como substituto de desempenho do incisa. O primeiro gargalo é o tempo de consulta e o JSON de 7,4 MB; isso precisa ser medido e resolvido na fronteira correta.

- Perguntas que este item levanta: a virtualização suporta altura variável? Como a seleção atravessa o fim da área visível? O foco permanece na célula correta quando uma ordenação muda?
- Como verificar ou medir: testar 30 mil e 100 mil linhas, rolagem, navegação por teclado, colagem grande e uso de memória. Medir separadamente DOM, memória do modelo e consulta.
- Pontos fracos ou cegos ainda não registrados, com a resolução: virtualização costuma introduzir bugs de foco e seleção se a identidade da linha for instável. Resolver a PC-07 antes de depender dela para seleção persistente.
- Ferramenta, API ou fonte (ou "verificar"): biblioteca de grade com virtualização madura; TanStack Virtual é candidato para virtualização, mas sua integração com uma grade de planilha completa deve ser verificada.

### ARQ-07 — A cadeia de construção

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: instalo o plugin no Celeron sem precisar instalar npm, TypeScript ou ferramentas de desenvolvimento.
- O que mudar: separar cadeia de construção e execução. O npm não precisa existir nas máquinas de uso. Minha decisão é manter TypeScript e um processo de build reproduzível numa máquina de desenvolvimento, fixando versões e dependências num lockfile. O resultado distribuído é JavaScript compilado, sem ferramentas de desenvolvimento.

Para o ambiente atual, instalar npm uma vez ou usar uma distribuição de Node que o inclua é um problema do ambiente de desenvolvimento, não um requisito do plugin em execução.

- Perguntas que este item levanta: o build será executado no próprio Celeron? Quem atualiza dependências? Como reproduzir exatamente um pacote publicado?
- Como verificar ou medir: compilar de uma instalação limpa com versões fixadas; comparar artefatos; instalar o pacote final numa máquina sem npm.
- Pontos fracos ou cegos ainda não registrados, com a resolução: instalar dependências sem lockfile pode gerar builds diferentes em duas máquinas. Comitar o lockfile e registrar versões exatas do Node e do gerenciador de pacotes.
- Ferramenta, API ou fonte (ou "verificar"): TypeScript, esbuild, npm; verificar a cadeia oficial do template de plugin da versão-alvo do Obsidian.

### ARQ-08 — Os testes

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): a escolha de `node:test` pelo juiz é adequada para testes unitários e de integração do código independente do Obsidian.
- Cena de uso: quero confiar que colar um extrato não transformará `0012` em `12`, mesmo depois de uma alteração interna.
- O que mudar: manter `node:test`, mas não depender apenas de dublês para testar o ciclo de vida do plugin. Criar três camadas:
  1. testes puros de locale, tipos, fórmulas e ordenação;
  2. testes de protocolo com um executável incisa falso, incluindo timeout, divergência e resposta perdida;
  3. testes manuais automatizáveis no Obsidian real para abertura, eventos, foco, clipboard e Flatpak.

Fixtures de CSV devem cobrir codificação, delimitadores, campos vazios, zeros à esquerda e números financeiros.

- Perguntas que este item levanta: como testar a área de transferência no Linux? Como testar uma gravação externa com o Obsidian aberto? Há um conjunto de arquivos de regressão que acompanha o incisa?
- Como verificar ou medir: suíte de regressão com casos de entrada e saída exatos, comparados byte a byte quando apropriado.
- Pontos fracos ou cegos ainda não registrados, com a resolução: testes com mocks podem confirmar um comportamento que a API real não tem. Reservar um teste de fumaça na versão real do Obsidian antes de cada release.
- Ferramenta, API ou fonte (ou "verificar"): `node:test`; dublês da API e execução real do Obsidian.

### ARQ-09 — O motor de fórmulas

- Posição: discordo da ideia de escolher apenas comparando quantidade de funções
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: somo 4.257,70 em lançamentos e quero que a mesma fórmula continue correta quando o mês tem centenas de valores.
- O que mudar: minha decisão é fazer uma prova de conceito com HyperFormula como primeiro candidato, mas não aprovar a dependência antes de testar licença, tamanho, desempenho no Celeron e comportamento numérico.

`formula.js` não deve ser tratado automaticamente como equivalente a um motor de planilha completo: é necessário verificar se oferece parser, dependências, recálculo e tratamento de erros necessários. Se for apenas um conjunto de funções, exigirá outra camada para resolver a planilha.

O motor precisa passar por um teste financeiro específico: `0.10 + 0.20`, cem mil parcelas de `0.01`, valores negativos, arredondamento e operações com divisão. Se a aritmética for binária, o resultado visual não basta como prova de exatidão.

- Perguntas que este item levanta: o plugin será distribuído sob qual licença? O motor tem suporte a funções localizadas ou somente nomes em inglês? Qual é o tamanho efetivo do pacote final? Como trata datas e valores vazios?
- Como verificar ou medir: comparar HyperFormula e formula.js com as mesmas fórmulas; medir carregamento, memória e recálculo em 30 mil linhas no Celeron. Conferir licenças e condições de distribuição atuais.
- Pontos fracos ou cegos ainda não registrados, com a resolução: escolher HyperFormula pode resolver o conjunto de funções e criar um problema de licença e peso. A prova de conceito deve ser eliminatória: se não atender às restrições, não se tenta compensar com uma camada própria extensa.
- Ferramenta, API ou fonte (ou "verificar"): HyperFormula, formula.js e eventualmente decimal.js; versões, licenças, suporte a decimal e tamanho devem ser verificados antes da decisão.

## 9. A GRADE E O USO (GRD)

### GRD-01 — O teclado

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: estou classificando lançamentos sem tirar as mãos do teclado. Enter entra em edição; Esc cancela; Tab avança. Quero percorrer centenas de linhas sem depender do mouse.
- O que mudar: incluir no mínimo:
  - Home e End: início e fim da linha;
  - Ctrl+Home e Ctrl+End: início e fim da grade;
  - Shift+setas: ampliar seleção;
  - Ctrl+setas: saltar até a borda de uma região preenchida;
  - Delete: limpar seleção, com confirmação conforme o tamanho;
  - Ctrl+A: selecionar a região de dados, não todo o documento Obsidian;
  - F2: editar sem substituir o conteúdo.

A implementação deve separar navegação da grade, edição da célula e seleção. Não deixar que os atalhos disputem indiscriminadamente com os atalhos globais do Obsidian.

- Perguntas que este item levanta: como o Tab funciona na última coluna? Enter desce ou confirma? Como o teclado acessa menus de filtro e listas? O que acontece com atalhos quando uma célula contém uma lista?
- Como verificar ou medir: executar um roteiro completo sem mouse, incluindo colagem, edição, filtro, ordenação, erro de validação e recuperação de conflito.
- Pontos fracos ou cegos ainda não registrados, com a resolução: atalhos aparentemente simples podem tornar a grade inacessível quando o foco se perde após uma atualização. Criar testes específicos de foco e de navegação.
- Ferramenta, API ou fonte (ou "verificar"): eventos de teclado do DOM, foco e atributos ARIA; biblioteca de grade candidata deve demonstrar comportamento de teclado.

### GRD-02 — A coluna do nome

- Posição: concordo
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: vejo o nome do lançamento ou do item mesmo quando percorro muitas colunas para a direita.
- O que mudar: congelar a coluna de identificação somente quando ela existir e tiver valores úteis. Não presumir que `@document-title` será único sem uma garantia do incisa. Duplicatas ou valores vazios devem aparecer como problema de identidade, não como dois itens indistinguíveis.
- Perguntas que este item levanta: o nome é único por contrato? Pode ser alterado pelo Alfred? O que acontece se dois registros recebem o mesmo nome?
- Como verificar ou medir: criar CSV com nome duplicado, vazio, acentos e renomeação. Conferir a abertura, a edição e a seleção.
- Pontos fracos ou cegos ainda não registrados, com a resolução: tratar nome como identidade pode tornar referências quebradiças. Separar identidade técnica e rótulo visual.
- Ferramenta, API ou fonte (ou "verificar"): `record.ref` e `record.rename` do incisa; garantias de unicidade devem ser verificadas.

### GRD-03 — Criar um CSV zerado

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: crio uma planilha de controle do mês. Quero começar com as colunas de data, valor e categoria, mesmo antes de inserir o primeiro lançamento.
- O que mudar: manter o CSV vazio, mas deixar claro na interface que as colunas iniciais são intenções e não existem fisicamente ainda. A criação da primeira linha deve materializar as colunas necessárias numa operação atômica.
- Perguntas que este item levanta: como o incisa interpreta um arquivo de zero bytes? Como `collection.fields` responde? Uma coluna de intenção pode ser criada antes de existir qualquer linha?
- Como verificar ou medir: criar CSV vazio, adicionar duas colunas de intenção, preencher uma linha e reabrir em outra máquina.
- Pontos fracos ou cegos ainda não registrados, com a resolução: um CSV vazio pode ser confundido com arquivo corrompido ou sem cabeçalho. Mostrar um estado explícito de "coleção vazia, sem cabeçalho".
- Ferramenta, API ou fonte (ou "verificar"): `record.add` e `collection.fields` do incisa.

### GRD-04 — Colar de outra planilha

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: copio as linhas do extrato no LibreOffice e colo no tabularium. Quero que data, descrição e valor ocupem as colunas certas. Quero manter zeros à esquerda e valores monetários exatos.
- O que mudar: minha decisão é implementar a colagem como importação tabular com prévia, e não como simples atribuição de texto separado por tabulação.

O fluxo recomendado:

1. Ler os formatos disponíveis na área de transferência.
2. Priorizar uma representação tabular estruturada, quando confiável; usar texto tabulado como fallback.
3. Converter a entrada pelo perfil de locale explicitamente configurado.
4. Validar todas as células e apresentar uma prévia com valores originais e valores que serão gravados.
5. Enviar um único lote ao incisa.
6. Atualizar a grade com a resposta confirmada.

A prévia precisa destacar conversões: `0012` preservado como texto; `1.500,00` convertido para `1500.00`; célula ambígua recusada. Uma célula inválida deve invalidar todo o lote, como proposto.

- Perguntas que este item levanta: o LibreOffice e o Excel disponibilizam HTML da tabela no Linux em todos os ambientes? O texto simples representa o conteúdo exibido ou o valor subjacente? Como distinguir célula vazia de célula ausente na matriz copiada? Como colar uma linha que contém tabulação dentro de uma descrição?
- Como verificar ou medir: capturar os formatos reais da área de transferência no LibreOffice e Excel, em X11 e Wayland. Criar fixtures com datas, números, texto, zeros à esquerda, células vazias, aspas, tabulações e quebras de linha.
- Pontos fracos ou cegos ainda não registrados, com a resolução: escolher HTML sem uma política de interpretação pode introduzir conversões silenciosas via metadados numéricos. Exibir no preview o valor bruto extraído e o valor canônico proposto; não confiar em formatação visual como única fonte.
- Ferramenta, API ou fonte (ou "verificar"): `navigator.clipboard` e API de clipboard do Electron/Obsidian — verificar suporte e permissões no Obsidian desktop; formatos MIME `text/plain` e `text/html` precisam ser testados.

### GRD-05 — Preencher para baixo

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: tenho três datas consecutivas e quero completar o restante do mês; ou escolho duas células com valores 100 e 150 e quero continuar a série.
- O que mudar: a série deve ser uma operação explícita com prévia. Minha decisão é implementar primeiro números e datas ISO, depois meses e dias localizados. Não tentar reproduzir todas as heurísticas do Excel na primeira versão.

A série precisa preservar precisão decimal e não inferir que um código é um número sequencial.

- Perguntas que este item levanta: ao preencher `001`, `002`, o resultado será `003` ou `3`? Datas no fim do mês avançam para o mesmo dia ou para o último dia do mês? Fins de semana são incluídos? O passo pode ser negativo?
- Como verificar ou medir: reproduzir casos equivalentes no LibreOffice, com números decimais, datas de fim de mês, séries negativas e textos numéricos com zeros à esquerda.
- Pontos fracos ou cegos ainda não registrados, com a resolução: o recurso pode parecer correto em casos simples e danificar códigos e identificadores. Desabilitar série automática em colunas de texto e exigir uma prévia antes de gravar.
- Ferramenta, API ou fonte (ou "verificar"): `ValueCodec` e gerador de séries próprio, pequeno e testável. Compatibilidade exata com o LibreOffice deve ser verificada.

### GRD-06 — A coluna de intenção

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: crio a coluna categoria, arrasto para a posição desejada, depois importo os lançamentos. Não quero que a coluna apareça em outro lugar só porque o incisa a materializou no fim do cabeçalho.
- O que mudar: a intenção deve acompanhar a identidade lógica do campo e ser sincronizada com a vista. Quando a coluna deixa de existir no arquivo, mas continua na configuração, o plugin deve detectar se é uma coluna de intenção antiga ou uma coluna removida externamente.
- Perguntas que este item levanta: como diferenciar uma coluna apagada intencionalmente de uma coluna vazia que o incisa removeu automaticamente? Se o Alfred recriar o nome, a intenção antiga é reaproveitada?
- Como verificar ou medir: criar, materializar, apagar todos os valores, recriar por fora e reabrir em duas máquinas.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma intenção antiga pode ressuscitar uma coluna cujo significado mudou. Exibir estado pendente e exigir confirmação quando a configuração não puder ser reconciliada.
- Ferramenta, API ou fonte (ou "verificar"): `data.json` e `collection.fields` do incisa.

### GRD-07 — A ordem lembrada

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: organizo as colunas de data, valor e categoria. O Alfred inclui novos lançamentos. Quero que a apresentação continue organizada.
- O que mudar: a ordem das colunas pode ser persistida sem dificuldade relevante. A ordem das linhas, porém, só deve ser lembrada quando houver uma identidade estável.

Minha decisão: não prometer ordenação persistente de linhas sem nome enquanto o incisa só oferece `caminho:linha`. Usar `@document-title` se sua unicidade estiver garantida ou solicitar ao incisa uma identidade técnica estável. Na ausência de identidade estável, a ordem é apenas temporária e a interface deve informar isso.

- Perguntas que este item levanta: nome de item pode mudar? Há linhas duplicadas? O hash é suficiente para identificar uma linha que foi editada? Duas linhas com conteúdo idêntico podem existir?
- Como verificar ou medir: inserir, apagar e reordenar linhas pelo Alfred; editar uma linha; criar linhas duplicadas; observar se a ordem lembrada aponta para o registro correto.
- Pontos fracos ou cegos ainda não registrados, com a resolução: hash não serve como identidade permanente, porque muda quando a linha muda e pode colidir semanticamente entre registros iguais. Solicitar `record_id` imutável ao incisa ou limitar a persistência da ordem.
- Ferramenta, API ou fonte (ou "verificar"): contrato de `ref` e `hash` do incisa; nova identidade técnica, se necessária.

### GRD-08 — Apagar e renomear

- Posição: discordo parcialmente
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: percebo que a coluna "descrição antiga" não serve mais. Quero removê-la sem apagar lançamentos por engano. Também quero corrigir o nome de uma coluna sem reconstruir a planilha.
- O que mudar: apagar uma coluna por meio de `unset` em todas as linhas é aceitável somente se for uma operação atômica, reversível e com prévia. Renomear coluna deve ser uma capacidade explícita do incisa, não uma sequência improvisada de criar coluna nova, copiar valores e apagar a antiga.

Recomendo solicitar ao incisa `collection.field.rename`, com:

- validação de nome duplicado;
- hash/versão da coleção;
- preservação da ordem física do cabeçalho;
- histórico e undo;
- atualização da resposta de `collection.fields`.

Para apagar, a prévia deve informar quantas linhas contêm valor e quais configurações do tabularium dependem da coluna.

- Perguntas que este item levanta: o que acontece com fórmulas que citam a coluna apagada? O que ocorre quando duas colunas passam a ter o mesmo nome? O incisa realmente remove o cabeçalho quando todos os valores ficam vazios? É possível criar uma coluna intencionalmente vazia depois de apagar a antiga?
- Como verificar ou medir: testar exclusão em CSV vazio, em coluna parcialmente preenchida e em coluna totalmente preenchida; testar undo e renomeação com caracteres especiais.
- Pontos fracos ou cegos ainda não registrados, com a resolução: `unset` pode apagar dados que parecem vazios, mas carregam significado para o usuário. Mostrar prévia, dependências e contagem antes da confirmação.
- Ferramenta, API ou fonte (ou "verificar"): solicitar capacidade de renomeação de campo ao incisa; `record.edit`, `dry_run` e `op.undo` para exclusão.

### GRD-09 — O LibreOffice aberto

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: deixo o LibreOffice aberto para comparar o total do extrato. Se ele estiver segurando o arquivo, não quero que o tabularium permita uma gravação concorrente sem me avisar.
- O que mudar: o lock é um sinal útil, mas não um mecanismo de integridade. Minha recomendação é marcar a vista como potencialmente em conflito e oferecer leitura. A edição fica bloqueada por padrão enquanto o lock existir, com opção explícita de tentar novamente após fechar o outro programa.

O incisa deve continuar sendo a última barreira por meio de hash e versão. Se o LibreOffice salvar o arquivo inteiro, o tabularium precisa detectar a alteração global e invalidar o snapshot.

- Perguntas que este item levanta: o lock órfão será distinguido de lock ativo? Há risco de o LibreOffice e o incisa gravarem simultaneamente sem que o lock seja observado? O lock é confiável dentro da pasta sincronizada?
- Como verificar ou medir: abrir o LibreOffice, editar e salvar; manter o arquivo aberto sem alterações; encerrar abruptamente; simular gravação externa.
- Pontos fracos ou cegos ainda não registrados, com a resolução: o lock não evita a perda de dados quando o outro editor salva depois. Adicionar aviso de atualização externa e validação global antes da gravação.
- Ferramenta, API ou fonte (ou "verificar"): marcador `.~lock`; protocolo de versão e divergência do incisa.

### GRD-10 — Navegar

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: quero achar o lançamento de uma farmácia sem abrir a planilha e procurar linha por linha. Também quero abrir o arquivo por um link numa nota.
- O que mudar: priorizar:
  1. abrir CSV por link interno;
  2. seletor de arquivo;
  3. busca dentro da coleção aberta;
  4. busca em todas as coleções, posteriormente.

Para a busca na coleção aberta, usar a representação já carregada em memória. Não criar uma chamada ao incisa por tecla. A busca global deve usar a leitura de coleções pelo incisa e respeitar o estado de cada arquivo.

- Perguntas que este item levanta: a busca deve procurar valores brutos ou formatados? A busca por `4.257,70` encontra `4257.70`? Como pesquisar texto com acento e caixa diferente? O resultado permite abrir a linha mesmo sem um link nativo do Obsidian para linhas?
- Como verificar ou medir: testar busca por número localizado e canônico, acentos, substring, nomes duplicados e arquivos grandes.
- Pontos fracos ou cegos ainda não registrados, com a resolução: busca global pode fazer o plugin carregar todas as coleções desnecessariamente. Criar busca sob demanda e não indexar a vault inteira na abertura.
- Ferramenta, API ou fonte (ou "verificar"): comandos e navegação do Obsidian; `record.query` e possível `text.find` do incisa. A busca nativa do Obsidian em CSV deve ser verificada na versão-alvo.

## 10. VALORES (VAL)

### VAL-01 — A inferência de tipo

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: abro meu extrato e vejo valores monetários como números, datas como datas, mas códigos bancários continuam exatamente como vieram.
- O que mudar: a regra "todos os valores cabem no tipo" é conservadora, mas ainda não basta. Um campo com `0012`, `0013` e `0014` cabe numericamente e, ainda assim, não deve ser exibido como `12`, `13` e `14`.

Minha decisão:

- datas ISO podem ser inferidas com segurança maior que datas localizadas;
- valores decimais só são inferidos quando a representação é inequívoca;
- números com zeros à esquerda são texto por padrão;
- números com separadores ambíguos são texto até correção explícita;
- a correção manual prevalece, mas nunca altera os bytes existentes.

Não inferir novamente toda a coluna em toda abertura se a configuração já guarda uma correção explícita.

- Perguntas que este item levanta: como distinguir código de número? Uma coluna que contém `0012` e `12` deve ser texto? Como tratar datas `01/02/2026`? A inferência é refeita quando chegam novas linhas?
- Como verificar ou medir: criar uma bateria com identificadores, números, valores monetários, datas, booleanos, JSON e conteúdo misto.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma inferência incorreta pode esconder zeros sem alterar o arquivo. Mostrar uma indicação discreta de tipo inferido e permitir consultar o valor bruto de qualquer célula.
- Ferramenta, API ou fonte (ou "verificar"): inferência própria sobre dados do incisa; `Intl` para apresentação.

### VAL-02 — O locale de exibição

- Posição: discordo da ideia de usar somente o idioma do Obsidian como decisão definitiva
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: uso pt-BR, mas abro um CSV recebido de um sistema americano. Quero continuar vendo a interface em português sem interpretar os valores de origem como se fossem brasileiros.
- O que mudar: ter duas configurações independentes:
  - locale de interface e exibição;
  - perfil de interpretação da entrada por arquivo, importação ou coluna.

Minha decisão é sugerir o locale do Obsidian no primeiro uso e solicitar confirmação explícita. A pessoa pode definir pt-BR como padrão de exibição e usar outro perfil para importar um CSV de outra origem.

- Perguntas que este item levanta: o locale deve viajar com a vault ou com a máquina? A mesma vault aberta em duas máquinas deve mostrar números diferentes? O perfil de entrada acompanha o arquivo original ou cada importação?
- Como verificar ou medir: abrir a mesma vault em duas máquinas com locales distintos e importar arquivos com formatos diferentes.
- Pontos fracos ou cegos ainda não registrados, com a resolução: salvar tudo no `data.json` sincronizado pode fazer a preferência de exibição de uma máquina sobrescrever a outra. Definir explicitamente quais preferências são da vault e quais são locais.
- Ferramenta, API ou fonte (ou "verificar"): `Intl.NumberFormat` e `Intl.DateTimeFormat`; disponibilidade de dados ICU na versão do Node deve ser verificada.

### VAL-03 — A entrada pelo locale

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: digito `1.500,00` e o rodapé soma o valor correto. Digito `1.500` numa coluna cujo formato de origem é desconhecido; o tabularium não decide por mim.
- O que mudar: separar parsing de entrada e formato armazenado. O fato de o arquivo conter `1.50` não prova, por si só, que a coluna usa en-US. Recomendo que a configuração do campo guarde o tipo e, quando necessário, o formato de armazenamento declarado.

Em pt-BR, `1.500` pode ser interpretado como mil e quinhentos quando o perfil está definido; a recusa deve ocorrer quando a entrada é incompatível com o perfil ou quando há conflito com a configuração explícita do campo. Não chamar todo valor com ponto de ambíguo sem considerar o contexto declarado.

- Perguntas que este item levanta: o que significa "formato da coluna"? É inferido, configurado ou determinado pelo primeiro valor? Como são tratados `1,500` e `1.500` quando a origem está em outro locale? A pessoa pode colar números de um locale diferente do locale de exibição?
- Como verificar ou medir: testes de parsing para pt-BR, en-US e valores canônicos; casos com agrupamento de milhares e escala decimal.
- Pontos fracos ou cegos ainda não registrados, com a resolução: parser baseado em substituições de caracteres pode transformar valores sem perceber. Usar gramática estrita por locale, com rejeição de agrupamento malformado.
- Ferramenta, API ou fonte (ou "verificar"): parser decimal com locale explícito; verificar bibliotecas adequadas e sua licença.

### VAL-04 — Listas

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: uma compra pode ter mais de uma etiqueta. Quero clicar para incluir ou retirar uma etiqueta, mas também preciso conseguir copiar a lista sem perder o conteúdo.
- O que mudar: manter JSON no arquivo e etiquetas na tela. Adicionar edição textual da lista e acesso ao valor bruto. Uma lista malformada deve continuar visível como texto, sem tentativa de reparo automática.
- Perguntas que este item levanta: a ordem das etiquetas importa? Duplicatas são aceitas? Como uma etiqueta que contém vírgula ou aspas é exibida? Uma lista vazia é `[]`, célula vazia ou ausente?
- Como verificar ou medir: testar JSON inválido, listas vazias, elementos repetidos, Unicode e caracteres especiais.
- Pontos fracos ou cegos ainda não registrados, com a resolução: etiquetas visuais podem esconder diferenças de representação. Disponibilizar edição/cópia do JSON bruto.
- Ferramenta, API ou fonte (ou "verificar"): parser JSON nativo e `record.edit` com operações `add` e `remove`.

### VAL-05 — Vazio e ausente

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: deixo a categoria de uma linha vazia enquanto estou conferindo o extrato. Quero que o total some corretamente sem tratar a célula vazia como zero.
- O que mudar: manter a apresentação visual igual, mas documentar que vazio e ausente são a mesma semântica no modelo do incisa, caso isso seja realmente garantido pelo contrato. O motor de fórmulas precisa ter regra clara para células vazias.
- Perguntas que este item levanta: `COUNT` ignora vazios? `COUNTA` conta uma string vazia? `SUM` ignora texto? A célula com espaços é vazia ou texto? O `unset` equivale a gravar `""`?
- Como verificar ou medir: comparar célula vazia, campo ausente no JSON, string vazia, espaços e zero numérico; testar as funções de contagem e soma no LibreOffice.
- Pontos fracos ou cegos ainda não registrados, com a resolução: o incisa pode omitir campo vazio na resposta, mas isso não prova que vazio e ausência são indistinguíveis em todas as operações. Testar leitura, gravação, `unset` e undo.
- Ferramenta, API ou fonte (ou "verificar"): comportamento de `fields`, `unset` e parser do incisa; semântica de funções do motor.

### VAL-06 — Números nas fórmulas

- Posição: discordo de deixar a precisão para depois da escolha do motor
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: somo 0,10 e 0,20 e vejo 0,30, não uma dízima que precise ser corrigida visualmente. Um centavo de diferença no mês fechado é inaceitável.
- O que mudar: precisão decimal é requisito de seleção do motor, não detalhe de implementação posterior. Minha decisão é exigir uma prova com aritmética decimal antes de aceitar o motor. Um valor monetário com duas casas deve ser convertido para unidades inteiras de centavos ou representação decimal exata antes das operações, sem passar por `Number` como representação autoritativa.

Para funções gerais, a precisão e o arredondamento precisam ser definidos. Não basta arredondar o resultado mostrado: isso pode esconder erros acumulados.

- Perguntas que este item levanta: qual é a escala máxima? Como arredondar divisão? A precisão é decimal fixa ou arbitrária? Como tratar moedas diferentes sem conhecer domínio?
- Como verificar ou medir: somar 0,10 + 0,20; somar cem mil parcelas de 0,01; dividir 1 por 3; multiplicar valores decimais longos; comparar com LibreOffice usando o mesmo formato e precisão.
- Pontos fracos ou cegos ainda não registrados, com a resolução: aritmética exata pode ter custo de desempenho e limitar funções. Medir no Celeron e definir precisão por função, evitando converter tudo para uma biblioteca pesada.
- Ferramenta, API ou fonte (ou "verificar"): `decimal.js` ou equivalente para operações decimais; HyperFormula e sua capacidade de precisão devem ser verificadas. Não presumir que a biblioteca de fórmulas usa decimal exato.

## 11. FÓRMULAS (FOR)

### FOR-01 — A coluna de fórmula

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: crio uma coluna calculada que multiplica preço por quantidade. A coluna aparece no fim, sem modificar o CSV.
- O que mudar: definir como as fórmulas são vinculadas às colunas antes de implementar o editor. Referências por nome de campo precisam ser resolvidas contra o esquema atual. Não depender de posição física da coluna.
- Perguntas que este item levanta: uma fórmula pode referenciar outra coluna calculada? Pode haver dependência circular? Como uma fórmula é migrada após renomeação de campo?
- Como verificar ou medir: criar fórmulas dependentes, referências inexistentes, ciclos e alteração de cabeçalho.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma fórmula pode continuar sintaticamente válida, mas apontar para outro campo depois de uma alteração. Guardar a resolução das referências e invalidar quando o esquema mudar.
- Ferramenta, API ou fonte (ou "verificar"): AST do motor de fórmulas e `collection.fields` do incisa.

### FOR-02 — O rodapé

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): a decisão do juiz em PC-13, de usar o motor de fórmulas, é adequada. Falta definir o conjunto de linhas sobre o qual a fórmula é calculada.
- Cena de uso: filtro o mês de novembro e vejo o total no rodapé. Preciso saber se o número corresponde a novembro ou ao arquivo inteiro.
- O que mudar: não mostrar somente o número. Mostrar também o escopo: total da coleção ou total das linhas visíveis. Para a conciliação mensal, o total das linhas filtradas precisa ser acessível sem que a pessoa tenha de construir outra fórmula.

Reforço um detalhe: `R$ 4.257,70` e `4257.7` representam o mesmo número decimal. A diferença entre eles é de apresentação; não é, por si só, divergência de cálculo. O problema real é saber se os dois resultados foram calculados com os mesmos registros, a mesma precisão e a mesma regra de arredondamento.

- Perguntas que este item levanta: o total muda ao filtrar? A fórmula fica vinculada à vista ou à coleção? O total de uma seleção temporária afeta o rodapé? Como indicar um resultado parcial?
- Como verificar ou medir: usar o exemplo da persona e comparar o total da coleção com o total após filtros por mês e categoria; confrontar com o LibreOffice.
- Pontos fracos ou cegos ainda não registrados, com a resolução: um rodapé visualmente correto pode somar o conjunto errado. Exibir escopo e quantidade de linhas consideradas.
- Ferramenta, API ou fonte (ou "verificar"): motor da ARQ-09, filtros da FRO-04 e semântica do LibreOffice.

### FOR-03 — A sintaxe do LibreOffice e a língua

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: uso a interface em português, mas abro a mesma vault em outra máquina. Não quero que uma fórmula deixe de funcionar porque o locale mudou.
- O que mudar: concordo com a forma canônica interna, mas prefiro armazenar uma AST versionada em vez de uma fórmula em texto inglês. A interface aceita e mostra a sintaxe localizada; a AST preserva a estrutura independente de idioma.

O separador interno de argumentos não precisa ser `;` nem `,`: isso é detalhe da representação textual e do parser. Guardar na configuração a versão do parser e o locale em que a fórmula foi originalmente digitada ajuda a explicar erros e migrações.

- Perguntas que este item levanta: como a fórmula é migrada quando o parser muda? O usuário pode copiar uma fórmula de en-US numa interface pt-BR? Como são apresentados nomes de funções ainda não traduzidos?
- Como verificar ou medir: gravar fórmulas em pt-BR, mudar o locale, reabrir, editar e exportar; comparar a estrutura e o resultado.
- Pontos fracos ou cegos ainda não registrados, com a resolução: AST não garante que a função exista na versão nova. Versionar o modelo e manter testes de migração.
- Ferramenta, API ou fonte (ou "verificar"): parser do motor escolhido; suporte a funções localizadas deve ser verificado.

### FOR-04 — Referência a outro CSV

- Posição: concordo com ressalvas; recomendo adiar a implementação da referência externa para depois da v1
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: quero que uma planilha de lançamentos consulte uma lista de categorias de outra coleção, sem criar cópias manuais.
- O que mudar: a regra de interoperabilidade é válida, mas ainda não há um modelo estável de identidade das linhas. Uma referência por número de linha se quebra com inserções; uma referência por nome de item se quebra com renomeação; um caminho absoluto se quebra na segunda máquina.

Minha recomendação é restringir a primeira versão a referências dentro do próprio CSV. A referência entre arquivos fica para uma fase posterior, quando houver:

- caminho relativo à raiz da vault;
- identidade estável de linha;
- detecção de ciclos entre arquivos;
- invalidação de dependências quando outro CSV mudar;
- comportamento definido quando um arquivo estiver ausente.

Não presumir que referências externas de Excel e LibreOffice funcionem da mesma maneira quando o destino é um CSV independente. Isso precisa ser testado em arquivos reais.

- Perguntas que este item levanta: uma referência externa é recalculada quando o outro CSV muda? E quando a outra coleção está aberta em outra vista? Como são representados caminhos com espaços, acentos e caracteres especiais? A exportação leva a dependência junto?
- Como verificar ou medir: protótipo com duas coleções, caminhos relativos e mudança externa. Abrir ambas em duas máquinas com a vault em caminhos diferentes.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma fórmula externa pode fazer uma consulta lenta e em cascata. Manter um grafo de dependências e recalcular somente os arquivos afetados.
- Ferramenta, API ou fonte (ou "verificar"): fórmulas externas do LibreOffice e Excel, HyperFormula e caminhos relativos de arquivos; compatibilidade exata deve ser verificada.

### FOR-05 — Como uma fórmula aponta uma célula

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): a revisão do juiz na v0.2 sobre referências estruturadas é uma direção melhor que referências `A1` dependentes da ordem visual. Contudo, a compatibilidade real entre Excel e LibreOffice precisa ser demonstrada, não presumida.
- Cena de uso: ordeno por valor e insiro novas linhas. A fórmula de cada lançamento precisa continuar multiplicando o preço pela quantidade daquele lançamento, não pela linha física anterior.
- O que mudar: adotar referências estruturadas como primeiro candidato, com protótipo de compatibilidade. Minha decisão é não implementar `A1` sobre a posição visual nem sobre a ordem física do arquivo como referência de fórmula interna.

Também recomendo não usar `@document-title` como identidade técnica automática. Nome é rótulo mutável. Para apontar para uma linha específica de outra coleção, será necessária identidade estável.

- Perguntas que este item levanta: nomes de campos com espaços, colchetes ou caracteres reservados são suportados? Como o parser diferencia nome de campo de função? O que acontece com duas colunas de mesmo nome, caso o incisa permita?
- Como verificar ou medir: criar uma tabela equivalente no Excel e LibreOffice, com cabeçalhos acentuados, espaços e caracteres especiais. Reordenar colunas e linhas, inserir registros e exportar.
- Pontos fracos ou cegos ainda não registrados, com a resolução: referências estruturadas podem não ter equivalência completa em fórmulas externas. Manter uma matriz de compatibilidade e exibir `#REF!` quando uma referência não puder ser resolvida.
- Ferramenta, API ou fonte (ou "verificar"): referências estruturadas do Excel e referências de intervalo de banco de dados do LibreOffice Calc; verificar suporte e exportação nas versões testadas.

### FOR-07 — Converter para LibreOffice e Excel

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: termino o fechamento do mês e quero levar a planilha ao LibreOffice para uma conferência independente. As fórmulas precisam continuar funcionando.
- O que mudar: separar exportação de gravação do CSV. A DEC-18 deve continuar governando a escrita de dados na vault, mas a exportação de um arquivo derivado, fora da vault ou em outro formato, é uma operação diferente. Não forçar o incisa a gravar `.ods` ou `.xlsx` apenas para preservar uma fronteira que foi pensada para o CSV da vault.

Minha decisão técnica é:

1. adiar `.ods` e `.xlsx` para depois da primeira versão funcional;
2. definir um formato intermediário de exportação;
3. testar primeiro `.xlsx`, depois `.ods`;
4. garantir que valores, tipos e fórmulas exportados sejam equivalentes;
5. nunca substituir o CSV original.

Não aprovo SheetJS sem verificar licença, suporte real a gravação ODS e fórmulas. Uma biblioteca que escreve a expressão de fórmula não necessariamente calcula e grava o resultado em cache. Isso precisa ser testado com o LibreOffice.

- Perguntas que este item levanta: exportação inclui apenas linhas filtradas ou a coleção toda? Como ficam fórmulas que dependem de outro CSV? O arquivo exportado contém valores calculados ou fórmulas vivas? O que acontece com tipos textuais como `0012`?
- Como verificar ou medir: exportar o exemplo financeiro para `.xlsx` e `.ods`, abrir no LibreOffice, recalcular, salvar e reabrir. Conferir valores, casas decimais, fórmulas e zeros à esquerda.
- Pontos fracos ou cegos ainda não registrados, com a resolução: exportar fórmulas vivas exige compatibilidade de função e referência. Exibir relatório de fórmulas não exportáveis e não substituí-las silenciosamente por valores.
- Ferramenta, API ou fonte (ou "verificar"): SheetJS, ExcelJS e bibliotecas ODS candidatas; licença, leitura, escrita, fórmulas e caches devem ser verificados separadamente.

### FOR-06 — As fórmulas fora do arquivo

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: reabro meu CSV seis meses depois e espero encontrar os mesmos totais e fórmulas que deixei configurados.
- O que mudar: manter fórmulas no `data.json`, mas adicionar exportação e importação das configurações do tabularium. Elas precisam ser versionadas e migráveis.

Além disso, ao renomear uma coluna, não tentar substituir texto dentro da fórmula por uma busca e substituição simples. Resolver referências pela AST e sinalizar as que não podem mais ser resolvidas.

- Perguntas que este item levanta: há fórmula sem referência válida? A configuração exportada pode ser compartilhada com outra vault? Como restaurar apenas as fórmulas de uma vista sem substituir filtros e ordenação?
- Como verificar ou medir: backup, exclusão, restauração e migração de configuração; renomeação de campo referenciado.
- Pontos fracos ou cegos ainda não registrados, com a resolução: a exportação completa pode levar configuração de arquivos que não existem mais. Gerar um relatório de dependências e permitir restauração seletiva.
- Ferramenta, API ou fonte (ou "verificar"): `Plugin.loadData()`/`saveData()` e formato próprio versionado; APIs exatas a verificar.

## 12. VISTAS E CONFIGURAÇÕES (VIS)

### VIS-01 — Onde fica cada coisa

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: organizo minhas vistas no desktop e depois abro a vault em outro computador. Espero encontrar os filtros e fórmulas que configurei.
- O que mudar: manter as configurações da vault em arquivo sincronizado, mas não assumir que `app.saveLocalStorage` seja uma API pública e estável para preferências por máquina. Minha escolha é utilizar o armazenamento local próprio do plugin, com persistência claramente separada da configuração sincronizada. A implementação exata deve ser verificada com a API do Obsidian.

Também separar:

- configurações compartilhadas: vistas, fórmulas, tipos corrigidos e intenções;
- configurações locais: caminho do executável, preferências de janela e configurações específicas do dispositivo.
- Perguntas que este item levanta: uma vista criada no Celeron aparece no i5 com o mesmo locale? O caminho absoluto do incisa pode ser diferente por máquina sem conflito de sincronização? Como o usuário faz backup das preferências locais?
- Como verificar ou medir: criar configurações nas duas máquinas, sincronizar, desconectar a rede e testar o comportamento de cada armazenamento.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma API interna pode mudar ou não existir na versão futura do Obsidian. Usar apenas APIs públicas documentadas ou encapsular a persistência local num adaptador testável.
- Ferramenta, API ou fonte (ou "verificar"): `Plugin.loadData()`/`saveData()` e mecanismos locais do Obsidian; `app.saveLocalStorage` deve ser verificado.

### VIS-02 — O que espelhar do Bases

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: tenho uma vista de todos os lançamentos, outra só de novembro e outra agrupada por categoria. Quero alternar sem reconstruir os filtros.
- O que mudar: espelhar primeiro os elementos que fazem sentido em coleções: vistas nomeadas, filtros, ordenação, colunas visíveis, fórmulas e resumos. Não construir a vista de cartões antes de haver um caso concreto de uso.

Minha recomendação é tratar o Bases como referência de comportamento e vocabulário, não como dependência interna. O tabularium deve continuar funcional mesmo se o Bases mudar sua implementação.

- Perguntas que este item levanta: quais operadores de filtro são equivalentes? Como são representados os grupos de filtros AND/OR? O Bases possui funções que dependem de propriedades de notas inexistentes no CSV? Existe uma forma de compartilhar definições entre uma vista do Bases e uma vista do tabularium?
- Como verificar ou medir: comparar a documentação atual do Bases com uma matriz de recursos que o tabularium pretende oferecer. Criar exemplos equivalentes de filtros, ordenações e fórmulas.
- Pontos fracos ou cegos ainda não registrados, com a resolução: tentar reproduzir o Bases inteiro pode transformar o plugin numa cópia incompleta e cara. Definir um subconjunto explícito e testado, sem prometer paridade total.
- Ferramenta, API ou fonte (ou "verificar"): Bases do Obsidian, documentação oficial e exemplos `.base`; sintaxe e recursos atuais devem ser verificados.

### VIS-03 — A configuração órfã

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: o Alfred renomeia `Compras.csv` para `Despesas.csv`. Quero conservar minhas vistas e fórmulas sem ter de recriá-las.
- O que mudar: minha decisão é manter um mapa de aliases de caminho e consumir eventos de renomeação do Obsidian quando disponíveis. Para renomeações externas que não sejam observadas diretamente, tentar reconciliar por histórico do incisa; se não houver evidência suficiente, solicitar associação manual.

Não usar apenas hash do conteúdo para decidir que dois arquivos são o mesmo: cópias podem ser idênticas e ainda representar coleções diferentes.

- Perguntas que este item levanta: o `record.rename` devolve caminho antigo e novo? A configuração pode ser atualizada no mesmo pedido? Como diferenciar renomeação de substituição por outro arquivo?
- Como verificar ou medir: renomear dentro do Obsidian, pelo incisa e pelo terminal; observar evento, histórico e configuração.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma reconciliação automática pode associar vistas ao CSV errado. Só migrar automaticamente com evidência inequívoca; caso contrário, manter configuração órfã recuperável.
- Ferramenta, API ou fonte (ou "verificar"): evento de renomeação do Obsidian, `record.rename` e `op.history` do incisa.

### VIS-04 — Conflito do `data.json`

- Posição: discordo da proposta implícita de simplesmente ler uma das cópias
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: mudo filtros no Celeron, depois mudo fórmulas no i5 antes de sincronizar. Não quero perder uma configuração sem saber.
- O que mudar: não aceitar silenciosamente a escolha de uma cópia. Minha decisão é detectar arquivos `data.json.sync-conflict-*`, preservar ambos e apresentar uma resolução explícita.

Para a v1, não implementaria um algoritmo complexo de mesclagem automática. Compararia os dois arquivos e ofereceria:

- manter a versão principal;
- substituir pela cópia de conflito;
- salvar uma terceira cópia resolvida.

Mesclagem por campo só deve ser adicionada depois de um teste que demonstre que os objetos podem ser combinados sem colisão.

- Perguntas que este item levanta: o plugin carrega a configuração principal antes de detectar a cópia? Como sabe que há um conflito? É possível resolver sem perder fórmulas e vistas de arquivos diferentes?
- Como verificar ou medir: alterar partes diferentes e iguais do `data.json` em duas máquinas desconectadas; sincronizar; resolver e reabrir.
- Pontos fracos ou cegos ainda não registrados, com a resolução: a configuração principal pode ser carregada e sobrescrita antes de o conflito ser percebido. Verificar conflitos antes de qualquer gravação de configuração e fazer backup preventivo.
- Ferramenta, API ou fonte (ou "verificar"): arquivos de conflito do Syncthing e esquema versionado do `data.json`.

## 13. O BLOCO EMBUTIDO (EMB)

### EMB-01 — Uma tabela de CSV dentro de uma nota

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: escrevo uma nota de fechamento de novembro. Quero incorporar uma tabela com os lançamentos do mês e abrir o editor a partir dela, se precisar corrigir alguma coisa.
- O que mudar: manter o bloco somente para leitura. Minha decisão é utilizar uma estrutura declarativa simples, validada e sem linguagem de execução. A fonte é um caminho relativo à vault. Filtros e colunas são configuração de apresentação.

&#x20; Recomendo que o bloco possa identificar uma vista nomeada, além de aceitar os parâmetros próprios. Assim, não é preciso repetir a configuração de filtros em cada nota.

Não implementaria uma segunda linguagem de consultas só para o bloco. Reaproveitar o mecanismo de filtros das vistas.

- Perguntas que este item levanta: a tabela é atualizada quando o CSV muda? E se o CSV não existir? É possível embutir duas vistas diferentes do mesmo arquivo na mesma nota? O bloco respeita a permissão de edição somente leitura?
- Como verificar ou medir: incorporar CSV existente, inexistente, renomeado e com filtro. Editar o arquivo por fora e observar a atualização do bloco.
- Pontos fracos ou cegos ainda não registrados, com a resolução: um bloco embutido pode fazer consultas repetidas quando a nota aparece em vários painéis. Compartilhar o snapshot da coleção entre instâncias e renderizar cada bloco a partir dele.
- Ferramenta, API ou fonte (ou "verificar"): processador de blocos Markdown do Obsidian e sintaxe YAML dos `.base`; compatibilidade exata deve ser verificada.

## 14. SINCRONIZAÇÃO, CONFLITOS E UNDO (SIN)

### SIN-02 — A mudança externa no meio de uma edição

- Posição: discordo parcialmente da proposta
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: digito `farmácia` numa categoria enquanto o Alfred atualiza a descrição da mesma compra. O tabularium recusa a gravação. Quero recuperar minha edição e não apagar a atualização do Alfred.
- O que mudar: guardar o rascunho é obrigatório. Porém, não recomendo oferecer simplesmente "aplicar por cima com o hash novo". Isso pode transformar uma edição segura em sobrescrita explícita de dados que a pessoa não percebeu.

Minha decisão é implementar mesclagem de três vias:

- versão original que a pessoa leu;
- versão nova recebida;
- rascunho que a pessoa digitou.

Se a pessoa alterou `categoria` e o Alfred alterou `descricao`, o sistema pode combinar as mudanças. Se ambos alteraram `categoria`, deve pedir decisão. Se o campo foi removido ou o esquema mudou, não deve tentar mesclar automaticamente.

- Perguntas que este item levanta: o incisa retorna somente `divergence` ou também a linha atual? Como recuperar o rascunho se o Obsidian fechar? Um lote pode conter conflitos independentes em várias linhas?
- Como verificar ou medir: testar mudanças simultâneas em campos diferentes e iguais, exclusão de linha, alteração de cabeçalho e gravação em lote.
- Pontos fracos ou cegos ainda não registrados, com a resolução: a mesclagem depende de um identificador estável da linha. Sem ele, a comparação pode combinar registros errados. Condicionar a mesclagem automática à identidade inequívoca e permitir apenas edição manual nos outros casos.
- Ferramenta, API ou fonte (ou "verificar"): `hash`, `ref`, resposta `divergence` e `record.query` do incisa.

### SIN-04 — O conflito do Syncthing

- Posição: discordo parcialmente da proposta
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: edito novembro no Celeron, enquanto outra edição acontece no i5. Depois da sincronização, encontro `Compras.sync-conflict-...csv`. Não quero confundir esse arquivo com uma nova coleção legítima.
- O que mudar: o arquivo de conflito deve marcar a coleção original como em conflito. Não trataria automaticamente a cópia como outra planilha independente na interface principal.

Minha decisão:

- detectar o arquivo de conflito;
- bloquear gravações na coleção original até a resolução;
- manter ambos os arquivos intactos;
- permitir comparar registros e valores;
- oferecer escolha explícita da versão que prevalece;
- permitir salvar uma versão conciliada com nome novo.

A mesclagem automática de linhas fica condicionada à identidade estável.

- Perguntas que este item levanta: o Syncthing pode criar mais de uma cópia de conflito? Como a pessoa identifica qual versão foi editada em cada máquina? O que acontece se uma cópia for sincronizada enquanto a comparação está aberta?
- Como verificar ou medir: editar o mesmo CSV em duas máquinas offline, sincronizar em ordens diferentes e observar nomes, conteúdo e detecção dos conflitos.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma cópia pode desaparecer durante a resolução por nova sincronização. Fazer a conciliação sempre sobre cópias preservadas e validar as versões antes de concluir.
- Ferramenta, API ou fonte (ou "verificar"): Syncthing e detecção de arquivos na vault; leitura pelo incisa.

### SIN-05 — O undo

- Posição: discordo parcialmente de tratar Ctrl+Z como simples chamada a `op.undo`
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: corrijo dez categorias, o Alfred grava outro lançamento e percebo que uma das correções foi errada. Pressiono Ctrl+Z. Espero desfazer minha última operação, não desfazer o lançamento do Alfred.
- O que mudar: implementar uma pilha de operações locais do tabularium, mas com a autoridade do histórico do incisa.

Minha decisão:

- Ctrl+Z consulta a última operação própria ainda reversível;
- o identificador da operação original é usado para desfazer;
- operações do Alfred nunca são desfeitas pelo Ctrl+Z do tabularium;
- se o incisa recusar por `authorship` ou divergência, a interface informa que a operação não pôde ser desfeita;
- a operação não deve simplesmente desaparecer da pilha como se tivesse sido desfeita;
- Ctrl+Y refaz uma operação própria, se o contrato permitir.

Não implementar um segundo mecanismo de histórico ou de undo no plugin.

- Perguntas que este item levanta: o undo do incisa permite desfazer uma operação anterior do mesmo chamador depois de outra operação? Como ele garante que o undo não apague uma mudança posterior do Alfred? Existe um identificador único de operação e uma referência ao seu resultado?
- Como verificar ou medir: sequência `tabularium → Alfred → tabularium`, desfazer cada uma, repetir após mudança externa, desfazer duas operações em lote e tentar refazer depois de uma nova edição.
- Pontos fracos ou cegos ainda não registrados, com a resolução: Ctrl+Z pode causar uma falsa sensação de que o último estado global foi restaurado. A interface deve distinguir "desfazer minha operação" de "voltar a coleção ao estado anterior".
- Ferramenta, API ou fonte (ou "verificar"): `op.undo`, `op.redo`, `op.history` e erro `authorship` do incisa.

## 15. PONTOS FRACOS (PF)

### PF-01 — Um processo por pedido ao incisa

- Posição: concordo
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: edito várias células do extrato e não quero esperar uma partida de Python para cada célula.
- O que mudar: —
- Perguntas que este item levanta: além do lote, quais ações podem ser agrupadas? Uma sequência de edições numa mesma célula gera vários processos ou é consolidada?
- Como verificar ou medir: medir o custo de partida isolado e comparar operações unitárias e em lote.
- Pontos fracos ou cegos ainda não registrados, com a resolução: —
- Ferramenta, API ou fonte (ou "verificar"): `child_process.spawn` e lote do incisa.

### PF-02 — Dependência do Python dentro do Flatpak

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: atualizo o Obsidian e, depois, abro o tabularium. Quero que o incisa continue disponível sem uma investigação manual do runtime.
- O que mudar: minha primeira escolha é manter o lançador fixo, mas eliminar dependências implícitas do runtime do Flatpak. A solução inicial mais simples é um ambiente Python isolado e reproduzível, com suas dependências fixadas e diagnóstico de saúde.

Só migraria para empacotamento autônomo do executável depois de comparar tamanho, manutenção, compatibilidade com o i5 e comportamento de atualização. Não introduziria PyInstaller ou outra ferramenta sem prova.

- Perguntas que este item levanta: qual libpython o lançador carrega? O Python do ambiente isolado continua disponível depois da atualização do Flatpak? O sistema precisa atualizar o incisa independentemente do Obsidian?
- Como verificar ou medir: executar `--manifest` e operações reais antes e depois de atualizar o runtime. Verificar bibliotecas compartilhadas utilizadas pelo interpretador.
- Pontos fracos ou cegos ainda não registrados, com a resolução: um ambiente isolado também pode depender de bibliotecas do sistema. Registrar as dependências externas e testar a instalação no computador mais fraco.
- Ferramenta, API ou fonte (ou "verificar"): Python 3.12, venv/pyenv e carregamento de bibliotecas; ambiente exato deve ser verificado.

### PF-03 — CSVs recusados

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): FRO-03 resolve a responsabilidade da conversão, mas não descreve completamente a experiência de importação.
- Cena de uso: recebo o extrato bancário sem UTF-8 e quero importá-lo sem abrir outro programa.
- O que mudar: oferecer conversão assistida e relatório com contagem de linhas, cabeçalhos e campos problemáticos. Nunca esconder uma linha descartada.
- Perguntas que este item levanta: como conferir que o valor total importado corresponde ao extrato? Como o usuário encontra linhas rejeitadas?
- Como verificar ou medir: comparar a quantidade de lançamentos antes e depois da conversão e validar um total de controle.
- Pontos fracos ou cegos ainda não registrados, com a resolução: conversão bem-sucedida na codificação não garante importação sem perda de estrutura. Relatar os dois resultados separadamente.
- Ferramenta, API ou fonte (ou "verificar"): incisa, capacidade de conversão a solicitar.

### PF-04 — A coluna vazia

- Posição: concordo
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: crio categoria antes de classificar as compras.
- O que mudar: —
- Perguntas que este item levanta: como a intenção é recuperada depois de sincronização ou perda da configuração?
- Como verificar ou medir: testar criação, materialização e recuperação da configuração.
- Pontos fracos ou cegos ainda não registrados, com a resolução: —
- Ferramenta, API ou fonte (ou "verificar"): `data.json`.

### PF-05 — Segunda regra de números

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): PC-13 e PC-14 tratam do problema, mas falta estabelecer uma fonte de referência para testes de precisão.
- Cena de uso: comparo o rodapé da grade com o saldo do banco e com o resultado do incisa.
- O que mudar: instituir um conjunto fixo de testes com valores decimais. O LibreOffice é a referência de compatibilidade de fórmula; o contrato numérico canônico do incisa é a referência de persistência. Os dois precisam ser comparados, sem presumir que o resultado numérico de uma biblioteca JavaScript equivale ao texto decimal do arquivo.
- Perguntas que este item levanta: como o tabularium demonstra que uma diferença é apenas de representação e não de valor? Como diagnostica arredondamentos diferentes?
- Como verificar ou medir: comparar resultado decimal exato, valor formatado e representação persistida em cada teste.
- Pontos fracos ou cegos ainda não registrados, com a resolução: formatar dois valores iguais de formas diferentes pode parecer divergência. Mostrar um detalhe técnico com valor canônico e precisão.
- Ferramenta, API ou fonte (ou "verificar"): motor de fórmulas, aritmética decimal e incisa.

### PF-06 — Sem npm na máquina

- Posição: concordo
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: utilizo o plugin instalado, sem ferramenta de construção.
- O que mudar: —
- Perguntas que este item levanta: —
- Como verificar ou medir: instalar o pacote final em uma máquina sem npm.
- Pontos fracos ou cegos ainda não registrados, com a resolução: —
- Ferramenta, API ou fonte (ou "verificar"): bundle JavaScript de produção.

### PF-07 — Desempenho em CSV grande

- Posição: discordo de escolher agora entre os três caminhos sem perfilar primeiro
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: abro meus 30 mil lançamentos e espero que a grade apareça, que a soma seja calculada e que eu consiga filtrar por mês. Onze segundos para editar uma célula é inaceitável para uma tarefa cotidiana.
- O que mudar: minha decisão técnica é:

Primeiro: perfilamento interno do incisa. Não começar por um processo residente nem por paginação. A tabela mostra que uma edição é mais de duas vezes mais lenta que uma consulta completa. Isso sugere que existe custo relevante adicional no caminho de gravação, validação, histórico ou serialização.

Perfilar:

- inicialização do Python;
- leitura do arquivo;
- parsing;
- resolução do `ref`;
- cálculo dos hashes;
- validação da operação;
- aplicação da mudança;
- escrita segura;
- histórico e undo;
- geração e serialização do JSON.

Segundo: otimização interna do incisa. Como primeira hipótese, reduzir trabalho duplicado e melhorar parsing/serialização, preservando o contrato e os resultados.

Terceiro: leitura incremental. Se a consulta inteira continuar cara, solicitar ao incisa uma capacidade de leitura por páginas com token de snapshot. Não fazer paginação com um `record.query` que reprocessa o arquivo inteiro em cada página, pois apenas deslocaria o problema.

Quarto: cache residente, somente se necessário. Um processo persistente traz manutenção, invalidação e complexidade de ciclo de vida. Não é minha primeira escolha, especialmente com Syncthing e várias aplicações do ecossistema.

Também não escolheria cache baseado apenas em tamanho e data de modificação: essas propriedades podem permanecer iguais em uma substituição ou alteração rápida. Usar fingerprint de conteúdo ou versão confiável fornecida pelo incisa.

- Perguntas que este item levanta: quanto dos 11 segundos é realmente parsing? Quanto é escrita segura? O incisa recalcula todos os hashes? O JSON de 7,4 MB é um gargalo na ida, na volta ou nos dois lados? O custo muda com 5 colunas versus 30?
- Como verificar ou medir: perfilamento com as mesmas fixtures nas duas máquinas. Medir 1 mil, 5 mil, 30 mil e 100 mil linhas, além de arquivos largos. Separar latência de primeira abertura, consulta repetida, edição e colagem. Guardar os resultados no livro de decisões do incisa.
- Pontos fracos ou cegos ainda não registrados, com a resolução: acelerar a escrita sem preservar atomicidade e integridade pode transformar um gargalo de desempenho num problema de perda de dados. Cada otimização precisa executar os testes de bytes, divergência, undo e histórico.
- Ferramenta, API ou fonte (ou "verificar"): `cProfile`/`pstats` para o incisa Python; `node:perf_hooks` para o plugin; benchmark reproduzível no Celeron N4020 e no i5 650.

## 16. PONTOS CEGOS (PC)

### PC-05 — Conflito de registro da extensão CSV

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: instalo outro plugin de CSV e, de repente, o arquivo abre em outra interface. Quero saber qual plugin está atendendo o clique.
- O que mudar: o diagnóstico deve verificar conflitos conhecidos e mostrar uma orientação. Não presumir que o último plugin ganha. O comportamento precisa ser observado na versão real do Obsidian.
- Perguntas que este item levanta: o Obsidian permite registrar mais de uma vista para a mesma extensão? O usuário consegue escolher uma delas? Como o tabularium identifica que não está sendo chamado para abrir o arquivo?
- Como verificar ou medir: instalar dois plugins de teste que registrem `csv`, reordenar a ativação e abrir arquivos.
- Pontos fracos ou cegos ainda não registrados, com a resolução: o diagnóstico pode detectar um cenário, mas não resolver a escolha do Obsidian. Oferecer comando próprio "Abrir no tabularium" como alternativa.
- Ferramenta, API ou fonte (ou "verificar"): `Plugin.registerExtensions()` e `Plugin.registerView()` do Obsidian; comportamento de conflito a verificar.

### PC-07 — Identidade de uma linha sem nome

- Posição: discordo de presumir que a ordem lembrada possa resolver o problema
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: o Alfred inclui uma compra acima de um lançamento que já classifiquei. Ao reabrir, não quero que a categoria apareça associada ao lançamento errado.
- O que mudar: este é um dos problemas estruturais mais importantes do projeto.

`caminho:linha` é endereço, não identidade. Hash é conteúdo, não identidade. `@document-title` pode ser rótulo, não identidade.

&#x20; Minha decisão é solicitar ao incisa uma identidade técnica estável para cada linha, que não seja alterada ao editar o conteúdo ou reordenar a coleção. Pode ser um identificador interno mantido pelo incisa, desde que o contrato consiga devolvê-lo e usá-lo na edição.

Se isso não for possível sem alterar o CSV, a alternativa é uma coluna técnica explícita, mas ela precisa ser aceita pelo autor porque altera o modelo de dados. Não inventaria uma identidade na memória com heurística.

- Perguntas que este item levanta: o histórico do incisa consegue identificar uma linha depois de renomear? Uma identidade interna sobrevive à reescrita completa do arquivo pelo LibreOffice? Como tratar importação, duplicação e exclusão?
- Como verificar ou medir: inserir uma linha antes de outras, mover registros, editar campos, duplicar registros e reordenar pelo LibreOffice. Conferir se a mesma identidade acompanha a linha correta.
- Pontos fracos ou cegos ainda não registrados, com a resolução: um ID externo pode se perder em programas de planilha que descartem colunas técnicas. Se a identidade for armazenada na própria linha, permitir ocultá-la na grade e documentar o risco de exportação.
- Ferramenta, API ou fonte (ou "verificar"): contrato `ref` e `hash` do incisa; solicitar identidade estável ou documentar a limitação.

### PC-13 — Duas contas para a mesma soma

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): concordo com a decisão do juiz de calcular o rodapé exclusivamente pelo motor de fórmulas. Discordo apenas de deixar implícito que o resultado será automaticamente equivalente ao incisa.
- Cena de uso: meu rodapé mostra R$ 4.257,70; o incisa devolve `4257.7`. Não fico preocupado com a diferença de formatação. Fico preocupado se o valor matemático estiver diferente.
- O que mudar: o motor deve ser a única fonte do resultado visual, mas o teste de integridade precisa confrontá-lo com `record.aggregate` e com a soma de referência no LibreOffice.

A diferença entre `4257.7` e `4257.70` é representação. Uma diferença entre `4257.70` e `4257.71` é resultado matemático. Não misturar as duas categorias no diagnóstico.

- Perguntas que este item levanta: o incisa devolve números decimais como texto ou números JSON? Qual a escala? Como valores vazios são tratados? A fórmula soma todo o arquivo ou somente o conjunto filtrado?
- Como verificar ou medir: um conjunto fechado de lançamentos, com totais conhecidos e filtros. Comparar valores matemáticos sem formatação e depois comparar a apresentação.
- Pontos fracos ou cegos ainda não registrados, com a resolução: o valor agregado do incisa pode estar numericamente correto e usar um escopo diferente do rodapé. A comparação deve usar os mesmos registros e a mesma regra de ausência.
- Ferramenta, API ou fonte (ou "verificar"): `record.aggregate`, HyperFormula, LibreOffice Calc e aritmética decimal.

### PC-14 — Ponto flutuante nas fórmulas

- Posição: discordo de deixar a questão aberta sem transformá-la em critério eliminatório de seleção
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: uma soma de pequenos lançamentos chega ao fechamento. Não aceito que um acumulado de casas decimais produza uma diferença que eu não consiga explicar.
- O que mudar: adotar requisito de precisão exata para operações financeiras no conjunto de testes. Aqui há uma observação técnica decisiva sobre o HyperFormula: sua documentação informa que as operações aritméticas usam os números nativos do JavaScript e que a precisão é limitada a aproximadamente 15 algarismos significativos. Portanto, ele não satisfaz sozinho o requisito de aritmética decimal exata.

Minha recomendação anterior de usá-lo como primeiro candidato deve ser entendida como prova de conceito de funcionalidade e desempenho, não como aprovação para cálculos financeiros definitivos. A alternativa deve ser testada com uma camada decimal exata ou outro motor que satisfaça o requisito.

- Perguntas que este item levanta: o tabularium pretende oferecer todas as funções do LibreOffice ou um subconjunto? Como as funções que envolvem divisão, arredondamento e percentagem respeitam a precisão?
- Como verificar ou medir: executar a bateria de somas, multiplicações, divisões e arredondamentos em HyperFormula, motor alternativo e LibreOffice. Inspecionar valores internos, não só a exibição.
- Pontos fracos ou cegos ainda não registrados, com a resolução: acrescentar uma camada decimal ao redor de um motor binário pode criar dois sistemas numéricos coexistentes. Melhor escolher um mecanismo matemático coerente desde o início e testar funções completas, não somente `SOMA`.
- Ferramenta, API ou fonte (ou "verificar"): documentação oficial do HyperFormula sobre `precisionRounding` e uso de números JavaScript.&#x20;

  [image](https://www.google.com/s2/favicons?domain=https://hyperformula.handsontable.com\&sz=32)

  HyperFormula (v3.4.0)+1

  `decimal.js` é candidato para avaliação.



### PC-15 — Busca e grafo do Obsidian não veem o conteúdo do CSV

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: procuro a descrição de uma compra em toda a vault e espero encontrar o registro, mesmo que esteja dentro de um CSV.
- O que mudar: não tentaria modificar a busca global nativa do Obsidian na primeira versão. Ofereceria comando "Buscar nos CSVs" que consulta as coleções disponíveis sob demanda e abre a linha na grade.
- Perguntas que este item levanta: a busca encontra valores brutos e formatados? Permite filtrar por arquivo ou campo? Como distingue uma correspondência em um campo de uma correspondência no nome do arquivo?
- Como verificar ou medir: testar busca em dezenas de CSVs, incluindo arquivos grandes, e medir a quantidade de consultas disparadas.
- Pontos fracos ou cegos ainda não registrados, com a resolução: busca em toda a vault pode aumentar muito o tempo de inicialização. Deve ser uma ação explícita, sem varredura automática.
- Ferramenta, API ou fonte (ou "verificar"): comandos do Obsidian e `record.query`/`text.find` do incisa.

### PC-16 — Resposta JSON grande

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): a medição de 7,4 MB confirma a gravidade do problema.
- Cena de uso: abro 30 mil linhas. Não quero que a interface congele enquanto o processo constrói e transfere milhões de caracteres.
- O que mudar: solicitar ao incisa uma resposta que possa ser reduzida aos campos efetivamente necessários, usando `fields`, e avaliar serialização mais compacta.

Minha decisão é não implementar paginação até verificar se ela elimina o custo de parsing interno. Se cada página reler o CSV inteiro, teremos apenas multiplicado o custo.

- Perguntas que este item levanta: o que significa `limit` internamente? É aplicado antes ou depois de carregar todos os registros? O JSON contém campos que o tabularium não apresenta? É possível devolver valores e hashes sem metadados redundantes?
- Como verificar ou medir: medir o tamanho da resposta com todos os campos e com subconjuntos; comparar o tempo de processamento interno e o tempo de transporte.
- Pontos fracos ou cegos ainda não registrados, com a resolução: reduzir o JSON sem reduzir a estrutura em memória do incisa não resolve o custo principal. Medir os dois lados separadamente.
- Ferramenta, API ou fonte (ou "verificar"): `record.query` com `fields` e `limit`; perfilamento do incisa.

### PC-17 — Atualização do runtime Flatpak

- Posição: concordo
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: atualizo o Obsidian. O incisa continua abrindo sem intervenção.
- O que mudar: —
- Perguntas que este item levanta: quais bibliotecas dinâmicas o ambiente utiliza? É possível descobrir incompatibilidades no diagnóstico?
- Como verificar ou medir: teste antes/depois de atualização e execução do manifesto.
- Pontos fracos ou cegos ainda não registrados, com a resolução: —
- Ferramenta, API ou fonte (ou "verificar"): lançador local e ambiente Python fixado.

### PC-18 — Coluna criada por fora

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: o Alfred cria uma coluna `conta` enquanto estou usando uma vista em que ela não existia.
- O que mudar: a coluna nova aparece no fim da ordem física e no fim da ordem visual, salvo configuração manual. Ela não deve ser automaticamente inserida no meio de colunas já organizadas.
- Perguntas que este item levanta: o usuário pode configurar que novas colunas sejam inicialmente ocultas? A coluna aparece em todas as vistas ou apenas na que está aberta?
- Como verificar ou medir: adicionar campos pelo Alfred e pelo LibreOffice e observar as vistas existentes.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma nova coluna pode conter dados importantes e passar despercebida. Exibir indicação de esquema alterado e destacar novas colunas.
- Ferramenta, API ou fonte (ou "verificar"): `collection.fields` do incisa.

## 17. PERGUNTAS EM ABERTO (Q)

### Q-07 — Quem grava o `.ods` ou `.xlsx`?

- Posição: discordo de tornar o incisa responsável pela exportação de formatos que não fazem parte do seu contrato atual
- Sobre os consolidados anteriores (se houver): a pergunta foi corretamente aberta pela v0.2. Minha proposta resolve a fronteira sem alterar a responsabilidade do incisa sobre o CSV.
- Cena de uso: termino a conferência do mês e exporto uma cópia para o LibreOffice. Quero que ela seja independente do arquivo original.
- O que mudar: criar um componente de exportação do próprio tabularium, responsável exclusivamente por gerar artefatos derivados fora da coleção original. A DEC-18 continua valendo para o CSV da vault.

Há uma descoberta importante sobre a candidata já mencionada: a documentação oficial da SheetJS Community Edition informa suporte a leitura e escrita de XLSX e ODS, além de Apache 2.0. Também informa que a edição comunitária não calcula as fórmulas: ela pode gravar a expressão para que o LibreOffice ou Excel a recalcule ao abrir. Portanto, é candidata real para exportação, mas não substitui o motor de fórmulas.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.sheetjs.com\&sz=32)

SheetJS Community Edition+2



Minha decisão é testar SheetJS CE para exportação e importação tabular, sem usá-la como calculadora. O XLSX deve ser o primeiro formato experimental; ODS entra depois de validar compatibilidade.

- Perguntas que este item levanta: como serão transportados os resultados das fórmulas que o motor do tabularium calculou? O arquivo exportado terá fórmulas vivas, valores armazenados em cache ou ambos? O que acontece se uma fórmula não existir no formato de destino?
- Como verificar ou medir: gerar um `.xlsx` e um `.ods` com dados financeiros, fórmulas e códigos com zeros à esquerda. Abrir em LibreOffice, recalcular, salvar e reabrir. Comparar valores e expressões.
- Pontos fracos ou cegos ainda não registrados, com a resolução: suporte declarado a ODS não significa implementação integral das particularidades do LibreOffice. Manter arquivos de teste reais e só anunciar compatibilidade para os recursos efetivamente verificados.
- Ferramenta, API ou fonte (ou "verificar"): SheetJS CE. Licença Apache 2.0, escrita XLSX/ODS e suporte a fórmulas documentados; cálculo automático de fórmulas não oferecido pela edição comunitária.&#x20;

  [image](https://www.google.com/s2/favicons?domain=https://docs.sheetjs.com\&sz=32)

  SheetJS Community Edition+2



## 18. O QUE VEM DE GRAÇA (GRA)

### GRA-01 — Painel de histórico do CSV

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: fechei o mês, mas percebo que o saldo mudou. Quero descobrir se o Alfred incluiu algo ou se eu corrigi algum lançamento.
- O que mudar: dar prioridade ao painel de histórico. Porém, apresentar exatamente o que o `op.history` fornece. Não presumir que ele sempre contenha valores anteriores e posteriores completos, se isso não estiver no contrato.
- Perguntas que este item levanta: o histórico oferece comparação célula a célula? É possível filtrar por autor, operação e período? Há histórico para renomeações e exclusões?
- Como verificar ou medir: realizar operações de cada chamador e inspecionar a informação realmente devolvida.
- Pontos fracos ou cegos ainda não registrados, com a resolução: alterações feitas pelo LibreOffice podem não aparecer como operações do incisa. Complementar o histórico com fingerprint do arquivo.
- Ferramenta, API ou fonte (ou "verificar"): `op.history` do incisa.

### GRA-02 — Resumo por grupo

- Posição: discordo parcialmente da implementação implícita
- Sobre os consolidados anteriores (se houver): PC-13 decidiu que o motor de fórmulas é responsável pelos cálculos visuais. Isso precisa ser respeitado aqui.
- Cena de uso: agrupo as compras por categoria e vejo quanto foi gasto em mercado, farmácia e alimentação.
- O que mudar: oferecer resumo por grupo, mas calcular sobre o snapshot em memória, usando o mesmo mecanismo matemático das fórmulas. Não chamar `record.aggregate` a cada mudança de filtro, pois isso reproduziria o gargalo medido no incisa e criaria uma segunda regra numérica no tabularium.

O `record.aggregate` continua valioso para o Alfred e para comparação de resultados durante testes.

- Perguntas que este item levanta: o agrupamento respeita filtros? Como classifica células vazias? A ordem dos grupos é alfabética, numérica ou manual?
- Como verificar ou medir: agrupar 30 mil lançamentos por categoria e comparar o resultado com a soma individual das categorias.
- Pontos fracos ou cegos ainda não registrados, com a resolução: agrupamentos podem gerar muitos grupos e sobrecarregar a interface. Virtualizar os resultados e permitir recolher grupos.
- Ferramenta, API ou fonte (ou "verificar"): `record.aggregate` do incisa para comparação; motor de fórmulas e snapshot em memória para execução da vista.

### GRA-03 — Pasta de notas e CSV de mesmo nome

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: tenho uma nota `Compras.md` e um `Compras.csv`. Quero enxergar que os dois pertencem ao mesmo conjunto de informações.
- O que mudar: apresentar a relação de maneira discreta, sem presumir que nomes iguais significam necessariamente a mesma entidade. A associação deve depender da capacidade efetivamente devolvida pelo incisa.
- Perguntas que este item levanta: a nota contém metadados referentes à coleção? Uma renomeação acompanha os dois elementos? O que acontece se houver duas pastas com notas e CSVs de mesmo nome?
- Como verificar ou medir: testar pares com nomes iguais em pastas diferentes, renomeações e exclusões.
- Pontos fracos ou cegos ainda não registrados, com a resolução: associação por nome pode produzir falso vínculo. Exigir correspondência inequívoca e permitir desfazer a associação.
- Ferramenta, API ou fonte (ou "verificar"): coleção unida do incisa, conforme manifesto e contrato.

### GRA-04 — Prévia de lote

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: antes de colar 500 lançamentos, quero ver quantas células mudarão e identificar qualquer valor inválido.
- O que mudar: não mostrar apenas uma lista técnica da diferença. Mostrar uma prévia em formato de grade, com o valor original, o proposto e o motivo de qualquer recusa.

A prévia precisa ser vinculada à versão que foi validada. Caso o arquivo mude entre prévia e confirmação, exigir nova validação. Não reutilizar uma prévia antiga como autorização para gravar.

- Perguntas que este item levanta: o `dry_run` devolve um identificador de plano? Uma prévia pode ficar aberta enquanto o Alfred modifica o arquivo? Qual é o tamanho máximo prático da prévia?
- Como verificar ou medir: preparar lote grande, executar `dry_run`, alterar o CSV externamente e confirmar. Verificar se o incisa exige nova validação.
- Pontos fracos ou cegos ainda não registrados, com a resolução: a prévia pode se tornar uma segunda consulta cara. Solicitar ao incisa um resultado reutilizável e associado à versão da coleção, se isso for possível sem enfraquecer a segurança.
- Ferramenta, API ou fonte (ou "verificar"): `dry_run` e lote do incisa.

### GRA-05 — Renomear CSV corrige links

- Posição: concordo
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: renomeio `Compras.csv` para `Despesas.csv` e quero que meus links internos continuem funcionando.
- O que mudar: —
- Perguntas que este item levanta: a correção ocorre também quando a renomeação é feita pelo Alfred ou pelo terminal?
- Como verificar ou medir: renomear por cada caminho disponível e validar os links.
- Pontos fracos ou cegos ainda não registrados, com a resolução: —
- Ferramenta, API ou fonte (ou "verificar"): `record.rename` do incisa.

### GRA-06 — Abrir tabela Markdown na grade

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: tenho uma tabela de conferência numa nota e quero consultar suas linhas de forma organizada.
- O que mudar: manter como leitura somente. Não permitir edição que altere o Markdown por meio de uma grade inicialmente concebida para CSV.
- Perguntas que este item levanta: a tabela pode ter cabeçalhos repetidos? Como são tratadas células com links, negrito e texto Markdown?
- Como verificar ou medir: abrir tabelas com caracteres especiais, células formatadas e conteúdo multiline.
- Pontos fracos ou cegos ainda não registrados, com a resolução: renderizar Markdown como texto simples pode esconder a diferença entre conteúdo textual e sintaxe. Mostrar o valor bruto quando necessário.
- Ferramenta, API ou fonte (ou "verificar"): `note.tables` do incisa.

### GRA-07 — Abrir XLSX e ODS somente para leitura

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): SheetJS CE é candidata concreta, mas não deve ser confundida com motor de fórmulas.
- Cena de uso: baixo uma planilha de conferência enviada pelo banco ou por outra pessoa e copio seus valores para o CSV.
- O que mudar: esta é uma funcionalidade de alto valor. Eu a colocaria antes da exportação com fórmulas vivas.

A SheetJS CE documenta leitura e escrita dos dois formatos. A importação pode aproveitar a biblioteca para ler os dados tabulares, apresentar uma prévia e copiar valores para o tabularium. A importação não deve executar macros nem fórmulas arbitrárias do arquivo recebido.

- Perguntas que este item levanta: como são tratados erros de fórmula armazenada em arquivos externos? A leitura preserva números como texto quando o arquivo original usa células textuais? Como escolher uma aba quando o arquivo tem várias?
- Como verificar ou medir: criar XLSX e ODS com duas abas, fórmulas, textos numéricos, datas e células vazias; testar leitura e colagem para CSV.
- Pontos fracos ou cegos ainda não registrados, com a resolução: formatos de planilha podem conter recursos não representáveis em CSV. Exibir aviso de perda de recursos e nunca importar silenciosamente uma aba sem mostrar qual foi selecionada.
- Ferramenta, API ou fonte (ou "verificar"): SheetJS CE; leitura de ODS/XLSX confirmada na documentação.&#x20;

  [image](https://www.google.com/s2/favicons?domain=https://docs.sheetjs.com\&sz=32)

  SheetJS Community Edition+1



### GRA-08 — O que mudou desde a última abertura

- Posição: concordo com ressalvas
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: abro a planilha depois de alguns dias. Quero ver os lançamentos que o Alfred acrescentou desde a última vez que conferi.
- O que mudar: implementar a vista de novidades com `op.history` e a data da última abertura, como proposto. Mas classificar os resultados pela origem confirmada. Uma alteração que o histórico não conhece deve ser mostrada como mudança externa não identificada, e não atribuída ao Alfred.
- Perguntas que este item levanta: como saber se uma alteração foi feita pelo LibreOffice? O histórico é ordenado por data e operação? O que acontece se a última abertura ocorreu antes de uma sincronização que trouxe alterações antigas?
- Como verificar ou medir: adicionar registros pelo Alfred, pelo tabularium, por LibreOffice e por sincronização; verificar a classificação.
- Pontos fracos ou cegos ainda não registrados, com a resolução: data de abertura não representa confirmação de leitura. Separar "última abertura" de "última conferência confirmada pelo usuário".
- Ferramenta, API ou fonte (ou "verificar"): `op.history`, `op.undo` e timestamp de última abertura local.

## Itens novos

### NOVO-1 — Fechamento verificável e fotografia de integridade

- Seção sugerida: 18, derivado de GRA-01, GRA-08, PC-07 e PC-13.
- Descrição: uma função que permite marcar um período como conferido e fechado. Não é uma trava de edição do CSV. É uma fotografia verificável do estado no momento do fechamento.

Na prática, o tabularium registra:

- arquivo e versão da coleção;
- data e hora do fechamento;
- filtro que definiu o período;
- quantidade de registros;
- total calculado pelo motor;
- hashes das linhas, associados a identificadores estáveis, quando disponíveis;
- fingerprint do arquivo inteiro.

&#x20; Depois, ao reabrir, apresenta um resultado como:



Conferência — novembro de 2026

Registros no fechamento

128

Total conferido

R$ 4.257,70

Integridade

Sem alterações detectadas

Exemplo ilustrativo, não resultado de uma verificação real.

&#x20; Há uma distinção importante: se não existir identidade estável de linha, o modo de fechamento pode garantir somente que o arquivo inteiro permaneceu idêntico. Com identidade estável, permite detectar mudanças específicas nos registros do mês, mesmo quando outros meses foram alterados.

&#x20; Eu solicitaria ao incisa uma capacidade de fingerprint da coleção, calculada sobre os bytes reais, e, se possível, uma versão da coleção. O tabularium não deve abrir o CSV diretamente para calcular esse hash, pois isso violaria R-02.

O fechamento deve permitir comparar a fotografia inicial com o estado atual e mostrar:

- registros alterados;
- registros removidos;
- registros novos;
- diferença no total;
- alterações fora do período que também mudaram o arquivo.

É uma aplicação direta de `hash`, `op.history` e do histórico do incisa, sem criar outro banco de dados.

- Cena de uso: no último dia do mês, confiro o saldo do banco e marco novembro como fechado. Três semanas depois, o Alfred atualiza uma linha antiga. Ao abrir a coleção, vejo que o fechamento não corresponde mais ao estado atual e descubro exatamente o que mudou. Não preciso confiar na minha memória nem comparar manualmente duas planilhas.
- Como verificar ou medir: fechar um período de teste; alterar uma célula do mês, outra de mês diferente, inserir e apagar registros e modificar o CSV pelo LibreOffice. Conferir detecção de alterações, falsos positivos e precisão do total.
- Autocrítica (fracos, cegos, resolução): um fingerprint de arquivo inteiro marca como alterado um fechamento mensal quando qualquer mês posterior muda. Isso não é erro de integridade, mas pode ser excessivamente alarmante. Resolver separando integridade do arquivo e integridade do conjunto de registros do período. Outra limitação: sem identidade estável, a conciliação por linha pode ser ambígua. Nesse caso, oferecer apenas o modo conservador de fotografia integral.

### NOVO-2 — A vista pode ser múltipla, não apenas uma janela por arquivo

- Seção sugerida: 12, relacionada a VIS-02 e DEC-05.
- Descrição: permitir várias vistas do mesmo CSV simultaneamente, cada uma com filtros, ordenação, colunas e resumos próprios.

Esta possibilidade aproveita o modelo do Bases: uma base pode ter múltiplas vistas, configurações próprias, filtros gerais e específicos, agrupamento e resumos. A documentação também descreve cópia e exportação dos resultados da vista.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://obsidian.md\&sz=32)

Obsidian Help+1



&#x20; Minha proposta não é fazer o tabularium depender da implementação interna do Bases. É reproduzir o modelo de interação com configurações próprias e reaproveitar a organização visual por meio das folhas e painéis do Obsidian.

Exemplo:

- vista "Todos os lançamentos";
- vista "Novembro", filtrada;
- vista "Por categoria", agrupada.

As três podem estar abertas em painéis diferentes. Todas leem o mesmo snapshot do incisa, então não multiplicam consultas.

- Cena de uso: mantenho novembro à esquerda e o histórico completo à direita. Quando altero a categoria de um lançamento, a mudança aparece nas duas vistas sem que eu tenha de alternar filtros.
- Como verificar ou medir: abrir três vistas da mesma coleção com filtros distintos, editar um registro e observar se todas são atualizadas a partir da mesma resposta do incisa.
- Autocrítica (fracos, cegos, resolução): várias vistas podem aumentar o consumo de memória e provocar recálculos duplicados. Resolver compartilhando snapshot e motor de fórmulas por coleção, mas mantendo filtros e estado visual independentes. Verificar o ciclo de vida de `WorkspaceLeaf` e a compatibilidade da API do Obsidian.

### NOVO-3 — O esquema da coleção como aviso de integridade

- Seção sugerida: 9, relacionada a GRD-07, GRD-08 e PC-18.
- Descrição: sempre que a estrutura da coleção mudar, o tabularium exibe um aviso específico de esquema, separado do aviso de alteração de conteúdo.

Uma mudança de esquema inclui:

- coluna nova;
- coluna removida;
- coluna renomeada;
- alteração da ordem física;
- nome duplicado ou inválido;
- coluna de intenção que foi materializada ou perdeu correspondência.

A interface deve identificar quais vistas e fórmulas são afetadas e quais continuam válidas.

- Cena de uso: o Alfred acrescenta `conta` enquanto estou conferindo o CSV. A grade avisa que surgiu uma coluna nova, mostra-a no fim e informa que minhas vistas não foram alteradas.
- Como verificar ou medir: alterar cabeçalhos pelo incisa e pelo LibreOffice; verificar se a grade detecta cada situação e preserva as configurações independentes.
- Autocrítica (fracos, cegos, resolução): avisar sobre toda mudança pode gerar excesso de notificações. Resolver agrupando as mudanças de esquema numa única mensagem por atualização e permitindo consultar o histórico.

## Correções técnicas decorrentes da verificação das fontes

Há três conclusões que merecem ficar registradas para o juiz:

1\. HyperFormula não resolve sozinho o problema financeiro.

A documentação oficial da versão 3.5 informa que o cálculo usa os números nativos do JavaScript, com limitações de ponto flutuante e aproximadamente 15 algarismos significativos. A configuração `precisionRounding` arredonda resultados; não transforma a aritmética em decimal exata. A licença também oferece caminhos distintos: GPLv3 ou licença comercial.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://hyperformula.handsontable.com\&sz=32)

HyperFormula (v3.4.0)+2



Portanto, minha recomendação definitiva para ARQ-09 é: não aprovar HyperFormula para a versão financeira antes de resolver PC-14. Ele pode continuar como referência funcional de planilha.

2\. SheetJS CE é mais útil do que o documento inicialmente sugere.

A documentação oficial confirma Apache 2.0, leitura e escrita de XLSX e ODS e escrita de fórmulas. Mas não calcula os resultados das fórmulas. Isso separa claramente o trabalho de exportação do trabalho do motor matemático.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.sheetjs.com\&sz=32)

SheetJS Community Edition+2



3\. O Obsidian já oferece mais recursos aproveitáveis pelo tabularium.

A documentação atual do Bases confirma:

- múltiplas vistas com configurações independentes;
- filtros gerais e específicos;
- filtros AND, OR e NOT;
- ordenação e agrupamento;
- resumos;
- cópia e exportação dos resultados;
- incorporação de arquivos `.base` em notas.

Não significa que o Bases aceite CSV: continua sendo uma ferramenta de visualização de arquivos e propriedades da vault. Mas seu modelo de interação fornece muito mais material para o tabularium do que apenas uma tabela.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://obsidian.md\&sz=32)

Obsidian Help+2



A API do Obsidian documenta também o registro de extensões e vistas próprias, além do gerenciamento de eventos do Vault. Isso sustenta a direção arquitetural proposta, embora os detalhes de integração com CSV devam ser testados na versão 1.14.5.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://obsidian.md\&sz=32)

Obsidian+2



## Uma contestação adicional: DEC-18 — A fronteira

- Posição: discordo parcialmente da amplitude da regra
- Sobre os consolidados anteriores (se houver): —
- Cena de uso: fecho o mês e exporto uma cópia `.xlsx` para enviar ao contador. O CSV original permanece intacto.
- O que mudar: DEC-18 afirma que tudo que grava arquivo, mesmo quando só o tabularium precisa, pertence ao incisa. Isso é uma ótima regra para o dado original, mas excessivamente ampla para artefatos derivados.

Minha decisão é restringir a regra:

- alteração do CSV da vault: sempre incisa;
- conversão do CSV da vault: sempre incisa;
- histórico e undo do CSV: sempre incisa;
- exportação de relatório ou planilha derivada fora da coleção: responsabilidade do exportador do tabularium.

Isso não transforma o tabularium num segundo gravador de CSV. Preserva a fronteira importante e permite usar bibliotecas apropriadas para outros formatos.

- Perguntas que este item levanta: um arquivo exportado para dentro da vault passa a ser responsabilidade do incisa? Quem controla sobrescrita de uma exportação anterior? Uma exportação possui histórico?
- Como verificar ou medir: exportar para fora da vault e para dentro dela, sem modificar o CSV original. Testar sobrescrita, cancelamento e recuperação.
- Pontos fracos ou cegos ainda não registrados, com a resolução: a exceção pode crescer até virar uma segunda implementação de persistência. Limitar formalmente a exceção a arquivos derivados, sem edição posterior deles na grade.
- Ferramenta, API ou fonte (ou "verificar"): SheetJS CE, API de arquivos do Node e contrato do incisa.

## Top 3

1\. PF-07 — O desempenho do incisa.

É o maior risco para a adoção do tabularium. Uma planilha que leva 11 segundos para editar uma célula não compete com o LibreOffice, mesmo que sua interface seja excelente.

A decisão precisa ser baseada em perfilamento, não em palpites sobre cache, paginação ou processos residentes.

2\. PC-14 / VAL-06 — Precisão matemática.

O usuário não pode perder a confiança no rodapé. Formatação não é precisão. Arredondamento visual não é correção matemática.

Eu não aprovaria o motor de fórmulas antes de demonstrar resultados exatos nos testes financeiros.

3\. PC-07 / R-03 / SIN-02 / SIN-04 — Identidade e integridade das linhas.

O projeto já tem hashes e recusas de divergência, mas ainda precisa resolver identidade estável, conflitos de sincronização e mesclagem segura de edições simultâneas.

Sem isso, a pessoa pode ver uma categoria associada ao lançamento errado sem perceber. Esse é um risco mais grave do que qualquer falha visual.

## 3 perguntas para o autor

1\. Identidade das linhas

Você aceita solicitar ao incisa um identificador técnico imutável para cada registro, eventualmente armazenado numa coluna reservada e ocultada da grade? Ou o CSV precisa permanecer sem qualquer campo técnico adicional?

Essa decisão afeta ordenação, fórmulas entre arquivos, mesclagem de conflitos e fechamento verificável.

2\. Integridade financeira

O requisito é que operações financeiras com duas casas decimais sejam matematicamente exatas, ou que o tabularium reproduza exatamente o comportamento do LibreOffice, inclusive suas limitações de ponto flutuante?

São objetivos diferentes. Eu defenderia exatidão decimal para o domínio numérico, com compatibilidade de resultados e fórmulas explicitamente testada.

3\. Fechamento de dados

Você imagina o CSV como um histórico sempre modificável ou quer a possibilidade de marcar períodos como conferidos e detectar qualquer alteração posterior?

Minha proposta é permitir o fechamento verificável sem bloquear o arquivo. Isso transforma o tabularium de um simples editor numa ferramenta de auditoria pessoal, sem colocá-lo para assumir o papel do incisa.

Minha conclusão técnica: eu não começaria implementando a grade. Começaria por três provas de conceito independentes: desempenho do incisa em 30 mil linhas, aritmética decimal exata e identidade estável das linhas.

A grade depende dessas três fundações. Construí-la antes pode produzir uma interface pronta apoiada em decisões que depois exigirão refazer boa parte da arquitetura.

E há uma oportunidade que considero especialmente valiosa: o fechamento verificável. O incisa já oferece hashes e histórico; o Obsidian já oferece notas, vistas e navegação; o tabularium pode reuni-los numa experiência de conferência mensal sem criar banco de dados, servidor ou outro guardião de dados. Essa é uma funcionalidade que merece entrar na discussão desde a primeira versão.
