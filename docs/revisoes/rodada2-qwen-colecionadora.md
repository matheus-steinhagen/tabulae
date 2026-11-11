# Resposta da Colecionadora (Claude), como catalogadora de livros, jogos e discos — 2026-11-11 — sobre o documento v0.3

Li o documento inteiro. Minha persona é a que mais depende de listas, etiquetas, vistas filtradas e do elo entre a nota (a resenha) e a linha do catálogo. Vou ser direta: há três pontos que, do jeito que estão, me fariam voltar para o LibreOffice, e uma porção de coisas que vêm de graça e ninguém viu.

---

## R-01 — O arquivo é a verdade
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** concordo com a separação dado/configuração/estado de passagem. A versão de esquema e a cópia antes de migração são o mínimo para eu confiar que minhas vistas não vão sumir numa atualização.
- **Cena de uso:** eu tenho 14 vistas dos meus livros ("emprestados", "ficção policial", "não lidos", "da estante da sala"). Se uma atualização do plugin apaga o `data.json` sem aviso, eu perco três horas de curadoria.
- **O que mudar:** a "configuração ilegível mostrada como erro" precisa incluir um botão "restaurar da cópia anterior" — não só mostrar o erro. A cópia existe; ofereça-a.
- **Perguntas que este item levanta:** a configuração guarda a ordem das colunas por nome. Se uma coluna é renomeada por fora (o Alfred), a vista perde a coluna. A cópia de segurança protege disso? Não. A regra de "ordem por nome" é frágil quando o nome muda.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** a configuração é tratada como um bloco monolítico. Seria mais seguro separar em três arquivos: `views.json`, `types.json`, `formulas.json`. Uma corrupção num não apaga os outros. Vem de graça: o Obsidian já guarda `data.json` como um JSON estruturável.
- **Autocrítica:** separar em três arquivos multiplica os pontos de falha do Syncthing (três conflitos possíveis em vez de um). Resolução: manter um arquivo só, mas com seções versionadas independentemente — uma seção corrompida não invalida as outras.

## R-03 — Nunca gravar por cima de uma mudança que o tabularium não viu
- **Posição:** concordo
- **Sobre os consolidados anteriores:** a pergunta que ficou na v0.3 (o hash da linha não protege contra troca de cabeçalho) é real. Eu renomeio colunas com frequência ("autor" vira "escritor" quando estou organizando).
- **Cena de uso:** eu renomeio a coluna `generos` para `tags` no LibreOffice. Abro o tabularium, edito uma célula. O incisa grava porque a linha não mudou — mas a coluna que eu pretendia editar não existe mais. O tabularium criou uma coluna nova `generos` em silêncio.
- **O que mudar:** o hash do arquivo como condição opcional já está no incisa (D-344). O tabularium deve enviá-lo sempre que a leitura em memória ainda for a mesma da última gravação. Se o cabeçalho mudou, o incisa recusa com `divergence` e a grade mostra o aviso de esquema (GRD-11).
- **Como verificar ou medir:** testar na sondagem: `record.edit` com hash de linha válido e hash de arquivo velho, depois de uma renomeação de coluna. Verificar se o incisa recusa.

## R-04 — Conversão só pelo locale declarado
- **Posição:** concordo
- **Cena de uso:** eu coleto discos internacionais. Tenho ISBNs que começam com zero (`0-123-45678-9`). O locale pt-BR não pode transformar isso em número. A regra "valor com zero à esquerda faz a coluna ser texto" (VAL-01) me salva.
- **Perguntas que este item levanta:** e quando eu colo uma célula do LibreOffice que tem um ISBN formatado como texto, mas o tabularium infere a coluna como texto mesmo assim? A inferência está correta, mas o `ValueCodec` precisa saber que ISBN não é número mesmo quando todos os caracteres são dígitos. Isso é "correção da pessoa" (VAL-01) ou inferência?
- **O que mudar:** a inferência (VAL-01) precisa de uma lista de padrões reconhecidos como "texto mesmo parecendo número" — ISBN, CPF, CEP, código de barras. Vem de graça: o locale já carrega esses padrões em bibliotecas como `libphonenumber-js` (verificar licença e tamanho).

## R-05 — O tabularium apresenta; o incisa guarda
- **Posição:** concordo
- **Sobre os consolidados anteriores:** a decisão do rodapé mostrar "128 de 30.000 linhas" é essencial. Eu filtro meus livros por "emprestados" e quero saber quantos estão fora do total.
- **Perguntas que este item levanta:** o filtro automático do LibreOffice ignora as linhas ocultas na `SOMA`, mas a `SUBTOTAL` considera. O rodapé do tabularium mostra qual das duas? A v0.3 diz que `SOMA` conta todas e `SUBTOTAL` conta só as visíveis. Mas eu, como usuária, não sei qual fórmula usar. O rodapé não deveria oferecer um seletor: "total do filtro / total do arquivo"?
- **O que mudar:** o rodapé mostra, por padrão, o total do filtro (o que eu estou vendo). Um clique revela o total do arquivo. Sem eu escrever fórmula.
- **Ferramenta, API ou fonte:** verificar no LibreOffice 26.8 se `SUBTOTAL(9; ...)` ignora linhas ocultas por filtro automático.

## R-06 — Nada de domínio no código
- **Posição:** concordo
- **Cena de uso:** eu tenho colunas `generos`, `tags`, `categorias` em CSVs diferentes. O tabularium não pode assumir que `generos` é lista e `tags` é texto. A inferência (VAL-01) decide pelo conteúdo. Correto.
- **Perguntas que este item levanta:** mas e o nome da coluna `@document-title`? Ele é especial pelo contrato do incisa. O tabularium pode reconhecê-lo? Sim, porque é regra do arquivo, não de domínio. Mas e uma coluna `@emprestado-para`? O `@` inicial é convenção do incisa para metadados? Verificar no spec do incisa.

## DEC-05 — Espelhar o Bases
- **Posição:** concordo com ressalvas
- **Cena de uso:** eu amo a vista de cartões do Bases. Para um catálogo de livros, ela é **muito** mais útil que a grade — mostra a capa (se houver URL), o título grande, as etiquetas de gênero. A v0.3 diz "a vista de cartões espera um caso de uso". Este é o caso de uso.
- **O que mudar:** a vista de cartões entra na v1, não como "espera". É o espelho natural do Bases para coleções.
- **Como verificar ou medir:** abrir um CSV de 500 livros no Bases com vista de cartões, medir o tempo de render. Se o Bases aguenta, o tabularium também aguenta (é a mesma engine de cartões).
- **Ferramenta, API ou fonte:** verificar se o componente `BaseCardsView` do Obsidian é reutilizável por plugin (F-01 diz que `registerBasesView` aceita vistas novas, mas não confirma que a implementação de cartões é pública). Se não for, reimplementar é caro — medir.

## DEC-09 — Listas na célula como etiquetas
- **Posição:** concordo
- **Cena de uso:** a célula `["ficção","policial"]` vira duas etiquetas clicáveis. Eu clico em "policial" e a vista filtra por essa etiqueta. Isso é o que eu quero.
- **Perguntas que este item levanta:** clicar numa etiqueta filtra a vista? Ou abre um menu com "filtrar por esta etiqueta", "excluir esta etiqueta", "copiar"? A v0.3 (VAL-04) diz que a lista se edita como JSON também. Mas a interação primária tem que ser por clique na etiqueta, senão eu volto para o LibreOffice.
- **O que mudar:** o clique simples na etiqueta filtra a vista por aquela etiqueta (E lógico com outros filtros). Ctrl+clique adiciona à seleção de filtro (OU lógico). Botão direito abre o menu.
- **Autocrítica:** isso pode conflitar com o clique para selecionar a célula. Resolução: o clique na etiqueta (área pequena) filtra; o clique fora da etiqueta, na célula, seleciona. O cursor muda para pointer sobre a etiqueta.

## DEC-10 — Ordenar é vista; o tabularium lembra a ordem
- **Posição:** concordo
- **Sobre os consolidados anteriores (DEC-30):** a ordem lembrada é uma regra, não uma posição. Isso resolve o PC-07 (identidade de linha sem nome) de forma elegante. Mas cria um problema novo: eu quero ordenar meus livros "na mão" — os favoritos no topo, depois por ano. Uma regra de ordenação não permite isso.
- **Perguntas que este item levanta:** a DEC-23 diz que a dependência entre linhas é visual. Mas eu quero ordenar manualmente. Isso é "dependência visual" ou "regra de ordenação"? Se for regra, eu preciso de uma coluna `ordem_manual` que eu preencho. Se for visual, o tabularium guarda uma lista de `ref`s — mas o `ref` de linha sem nome é instável (PC-07).
- **O que mudar:** oferecer uma coluna de intenção `@ordem` (número) que, quando preenchida, vira a regra de ordenação padrão. A pessoa preenche uma vez; o tabularium lembra. Não viola R-01 (é configuração até o primeiro valor); não exige identidade estável (a ordem é pelo número, não pela linha).
- **Autocrítica:** isso é uma coluna de domínio disfarçada. Resolução: a coluna se chama `@ordem` porque o `@` é convenção do incisa para metadados de apresentação, não de domínio. O tabularium não sabe o que é "ordem manual"; só sabe que `@ordem` é uma coluna numérica que, quando existe, pode ser usada como regra de ordenação. Verificar no spec do incisa se `@` tem esse significado.

## DEC-23 — A dependência entre linhas é visual
- **Posição:** discordo
- **Cena de uso:** eu tenho uma coleção de jogos de tabuleiro. Alguns são expansões de outros. Eu quero ver, ao lado de "Catan", a linha "Catan: Navegantes". Isso é dependência entre linhas. A DEC-23 diz que é visual — eu abro as duas na grade. Mas eu quero um **link** da resenha do Catan para a linha do Catan, dentro do Obsidian.
- **Perguntas que este item levanta:** o Obsidian não tem link para linha de CSV. Mas o Obsidian tem **headers** e **blocks**. Se o tabularium expuser cada linha como um "bloco" identificável, o Obsidian pode fazer `[[Compras.csv#^pão]]`. Isso é sintaxe do Obsidian, não invenção do tabularium.
- **O que mudar:** o tabularium registra, para cada linha com nome, um block ID no estilo do Obsidian (`^nome-da-linha`). A nota pode linkar com `[[Compras.csv#^o-nome-da-rosa]]`. O clique no link abre o tabularium e rola até a linha.
- **Como verificar ou medir:** verificar se o Obsidian aceita block IDs em arquivos não-markdown (F-01 não diz). Testar: criar um `.csv` com uma linha `^teste` no final, linkar de uma nota, ver se o Obsidian abre.
- **Autocrítica:** block IDs são convenção do Obsidian para markdown. CSV não tem essa convenção. Resolução: o tabularium guarda os block IDs no `data.json`, mapeando `ref → ^id`. O Obsidian não precisa saber do CSV; o tabularium registra um `linkHandler` para `[[*.csv#^...]]` e resolve o link ele mesmo. Vem de graça: a API `registerLinkHandler` (ou equivalente) do Obsidian.
- **Ferramenta, API ou fonte:** verificar `Workspace.openLinkText` e se o Obsidian permite registrar handler para fragmentos em arquivos não-markdown.

## FRO-04 — Filtrar e ordenar: pelo incisa ou na tela?
- **Posição:** concordo
- **Cena de uso:** eu filtro meus livros por "ficção" enquanto digito. Cada tecla não pode custar 170 ms. A decisão (a) — filtrar na tela — é a única possível.
- **Perguntas que este item levanta:** a busca na grade casa o valor do arquivo e o mostrado. Mas e os valores em lista? Se eu busco "policial", a célula `["ficção","policial"]` aparece? A v0.3 não diz.
- **O que mudar:** a busca na grade casa também dentro de listas. "policial" acha `["ficção","policial"]`. A busca é por substring, case-insensitive, em qualquer campo visível.
- **Autocrítica:** busca em lista pode ser lenta em CSV grande. Resolução: a busca roda sobre a leitura em memória, que já tem as listas parseadas. Não custa mais que busca em texto.

## GRD-02 — A coluna do nome
- **Posição:** concordo
- **Cena de uso:** a coluna `@document-title` fica congelada à esquerda. Perfeito. Mas o rótulo "Título" (ou o nome da coluna) precisa ser configurável. Eu quero ver "Livro" em vez de "@document-title".
- **O que mudar:** o rótulo da coluna do nome vem da configuração da vista, não do nome da coluna no arquivo.
- **Ferramenta, API ou fonte:** —

## GRD-07 — A ordem lembrada
- **Posição:** concordo
- **Sobre os consolidados anteriores (DEC-30):** a ordem é regra, não posição. Mas uma linha nova aparece "onde a regra a puser". Se a regra é "por ano, depois por título", a linha nova aparece no meio. Eu quero que linhas novas apareçam no topo (ou no fim) por uns segundos, destacadas, para eu ver o que chegou.
- **O que mudar:** a GRA-08 ("o que mudou desde a última abertura") resolve isso em parte. Mas eu quero o destaque **na primeira abertura depois da gravação**, não só na "última abertura". O `op.history` do incisa (S-06) não traz a linha. Então o tabularium guarda, no `data.json`, o hash da última linha vista, e destaca as novas.
- **Autocrítica:** isso é a GRA-08 com outro nome. Resolução: fundir os dois pedidos. A GRA-08 vira "linhas novas ou alteradas desde a última abertura, destacadas por 30 segundos".

## GRD-10 — Navegar
- **Posição:** concordo com ressalvas
- **Cena de uso:** eu quero abrir o catálogo de livros pelo seletor rápido do Obsidian. Funciona. Mas eu quero abrir **direto na vista "emprestados"**, não na vista padrão. O seletor rápido do Obsidian aceita sufixos?
- **O que mudar:** o seletor rápido aceita `Compras.csv#emprestados` (o nome da vista). O tabularium registra um handler que abre o CSV na vista nomeada.
- **Como verificar ou medir:** verificar se o `Workspace.openLinkText` aceita fragmentos em arquivos não-markdown.
- **Ferramenta, API ou fonte:** verificar na API do Obsidian.

## GRD-11 — A mudança de esquema
- **Posição:** concordo
- **Cena de uso:** o Alfred renomeia a coluna `generos` para `tags`. Abro o tabularium. A vista "ficção policial" que filtrava por `generos` agora está quebrada. O aviso de esquema precisa dizer: "a coluna `generos` não existe mais; a vista X a usava; você quer apontar para `tags`?"
- **O que mudar:** o aviso oferece um botão "apontar para outra coluna" que atualiza a vista. A fórmula também, se for o caso (FOR-06).
- **Autocrítica:** isso exige que o tabularium saiba quais vistas e fórmulas citam cada coluna. Já sabe (estão no `data.json`). Não é custo novo.

## VAL-01 — A inferência de tipo
- **Posição:** concordo
- **Cena de uso:** minha coluna `ano` tem `1980`, `1965`, `1967`. Vira número. Minha coluna `isbn` tem `0-123-45678-9`. Vira texto (zero à esquerda). Minha coluna `nota` tem `8`, `9`, `10`. Vira número — mas eu queria texto, porque tem `8.5` e `não li`. A inferência acerta: nem todos cabem em número.
- **Perguntas que este item levanta:** e se a coluna tem `8`, `9`, `10` e uma célula vazia? O vazio conta como "cabe em número"? A VAL-05 diz que vazio = ausente. Então a inferência ignora vazios. Correto.

## VAL-04 — Listas
- **Posição:** concordo
- **Cena de uso:** a célula `["ficção","policial"]` vira duas etiquetas. Eu clico numa, filtra. Eu clico com botão direito, abre menu. Eu arrasto uma etiqueta para fora da célula, remove. Eu arrasto de outra célula, adiciona.
- **O que mudar:** drag-and-drop de etiquetas entre células, para mover um gênero de um livro para outro.
- **Autocrítica:** drag-and-drop é complexo de implementar. Resolução: deixar para depois da v1, ou fazer só dentro da mesma célula (reordenar etiquetas).

## VIS-02 — O que espelhar do Bases
- **Posição:** concordo com ressalvas
- **Cena de uso:** a vista de cartões é essencial para catálogo (DEC-05, meu comentário). Mas o Bases tem mais: **agrupamento**. Eu quero agrupar meus livros por "estado" (novo, bom, gasto) e ver quantos há em cada grupo.
- **O que mudar:** o agrupamento entra na v1. Vem de graça: o `record.aggregate` do incisa tem `group_by` (GRA-02). O tabularium só precisa renderizar.
- **Ferramenta, API ou fonte:** verificar se o Bases tem agrupamento na 1.14.5.

## VIS-03 — A configuração órfã
- **Posição:** concordo
- **Cena de uso:** o Alfred renomeia `Compras.csv` para `Livros.csv`. Minhas vistas ficam órfãs. O tabularium precisa me mostrar: "a configuração X ficou sem arquivo; o arquivo Y apareceu recentemente; é o mesmo?"
- **O que mudar:** o tabularium guarda, no `data.json`, os últimos N nomes de cada CSV (histórico de renomes). Quando uma configuração fica órfã, ele procura no histórico. Se achar uma correspondência única, sugere automaticamente.
- **Autocrítica:** o histórico de renomes pode crescer sem limite. Resolução: guardar só os últimos 5 nomes por configuração.

## VIS-04 — Conflito do data.json
- **Posição:** concordo
- **Cena de uso:** eu edito vistas no notebook e no desktop antes de o Syncthing sincronizar. Nasce um conflito. O tabularium mostra as duas versões lado a lado.
- **Perguntas que este item levanta:** a v0.3 diz "três saídas: ficar com a principal, ficar com a cópia, ou juntar à mão". Juntar à mão é inviável para uma configuração complexa. O tabularium não pode fazer uma junção automática por seção? (views.json, types.json, formulas.json — minha proposta em R-01).
- **O que mudar:** se a configuração for separada em seções (R-01), a junção automática é por seção: cada seção tem um timestamp; a mais nova vence. Conflito só se as duas foram editadas no mesmo intervalo.

## VIS-05 — Várias vistas do mesmo CSV ao mesmo tempo
- **Posição:** concordo
- **Cena de uso:** eu abro três painéis: "todos", "emprestados", "ficção". Edito um livro no painel "todos"; aparece nos outros dois. Perfeito.
- **Perguntas que este item levanta:** e se eu abro o mesmo CSV em duas janelas do Obsidian (dois monitores)? A v0.3 diz "compartilham leitura em memória". Mas o estado da vista (filtro, ordem) é de cada painel. Correto.

## EMB-01 — Uma tabela de CSV dentro de uma nota
- **Posição:** concordo com ressalvas
- **Cena de uso:** eu escrevo uma resenha do "O Nome da Rosa". No final da nota, quero um bloco que mostra "outros livros do mesmo autor". O bloco cita uma vista: `view: mesmo-autor`. A vista é filtrada por `autor = Umberto Eco`.
- **O que mudar:** o bloco embutido aceita **parâmetros dinâmicos**. `view: mesmo-autor` com `autor: {{autor-da-nota}}`. O `autor-da-nota` vem da propriedade `autor` da nota (frontmatter).
- **Como verificar ou medir:** verificar se o Obsidian permite interpolação em blocos de código. Se não, o tabularium faz a interpolação ele mesmo antes de renderizar.
- **Autocrítica:** interpolação é uma segunda linguagem. Resolução: a sintaxe é `{{propriedade}}`, que é a sintaxe de propriedades do Obsidian. Não é invenção.

## PC-03 — Não existe link para uma linha no Obsidian
- **Posição:** discordo da aceitação como limite
- **Cena de uso:** eu escrevo a resenha do "O Nome da Rosa". Quero linkar para a linha do catálogo. O Obsidian não tem link para linha. Mas o Obsidian tem **block IDs**. Se o tabularium expuser cada linha como um bloco, o link funciona.
- **O que mudar:** (já proposto em DEC-23) o tabularium registra block IDs para linhas com nome. `[[Compras.csv#^o-nome-da-rosa]]` abre o tabularium e rola até a linha.
- **Como verificar ou medir:** testar se o Obsidian aceita `[[arquivo.csv#^id]]`. Se não aceitar, o tabularium registra um handler de link customizado.

## PC-07 — A identidade de uma linha sem nome
- **Posição:** concordo com a DEC-30
- **Sobre os consolidados anteriores:** a ordem é regra, não posição. Mas e quando eu preciso apontar uma linha específica (numa fórmula, num bloco embutido)? Se a linha não tem nome, o `ref` é `caminho:linha`, que muda.
- **O que mudar:** o tabularium exige que linhas citadas (em fórmulas, em blocos) tenham nome. Se não têm, o editor recusa: "a linha precisa de um nome para ser citada".
- **Autocrítica:** isso força a pessoa a dar nome a todas as linhas. Resolução: só exige nome quando a linha é citada. Linhas não citadas podem ficar sem nome.

## PC-15 — A busca e o grafo do Obsidian não veem o conteúdo de um CSV
- **Posição:** concordo com a resolução proposta
- **Cena de uso:** eu quero buscar "Umberto Eco" em todos os meus CSVs. O comando "Buscar nos CSVs" abre uma grade com os resultados. Mas eu quero que a busca do Obsidian (Ctrl+Shift+F) também ache.
- **O que mudar:** o tabularium registra os CSVs no índice de busca do Obsidian, como se fossem notas. O conteúdo de cada linha vira um "documento virtual" no índice.
- **Como verificar ou medir:** verificar se a API do Obsidian permite registrar documentos virtuais no índice. Se não, o tabularium faz a busca ele mesmo e mostra os resultados num painel próprio.
- **Autocrítica:** indexar CSVs como notas pode poluir o grafo. Resolução: os CSVs aparecem no índice de busca, mas não no grafo (a não ser que a pessoa queira).

## GRA-02 — Um resumo por grupo
- **Posição:** concordo
- **Cena de uso:** eu agrupo meus livros por "estado" e vejo: "novo: 45, bom: 120, gasto: 30". Vem de graça do `record.aggregate` com `group_by`.
- **O que mudar:** o resumo por grupo aparece como uma **vista separada**, não só no rodapé. Eu quero ver a tabela dinâmica inteira.

## GRA-03 — Uma pasta de notas e um CSV de mesmo nome mostrados juntos
- **Posição:** concordo
- **Cena de uso:** eu tenho uma pasta `Livros/` com notas de resenhas, e um CSV `Livros.csv` com o catálogo. O tabularium mostra os dois juntos: a grade do CSV e, ao lado, as notas da pasta.
- **O que mudar:** a vista "pasta + CSV" é uma vista do Bases espelhada. O tabularium oferece.

## GRA-06 — Abrir uma tabela Markdown de uma nota na grade
- **Posição:** concordo
- **Cena de uso:** eu tenho uma nota com uma tabela Markdown de jogos emprestados. Abro na grade, só para ler. Copio uma linha para o CSV de jogos.
- **O que mudar:** a cópia da tabela Markdown para o CSV é um lote (DEC-17). O tabularium interpreta cada célula pelo locale.

## GRA-08 — Uma vista "o que mudou desde a última vez que abri"
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores:** a v0.3 diz que não vem de graça porque o `op.history` não traz a linha. Mas o tabularium pode guardar, no `data.json`, os hashes das linhas da última abertura. Na próxima abertura, compara.
- **O que mudar:** a vista destaca as linhas novas ou alteradas. Não precisa do `op.history`; precisa só dos hashes guardados.
- **Autocrítica:** guardar hashes de todas as linhas pode ser caro em CSV grande. Resolução: guardar só os hashes das linhas visíveis na última abertura (filtradas).

---

## Itens novos

### NOVO-1 — Block IDs para linhas com nome
- **Seção sugerida:** DEC-23, PC-03, GRD-10
- **Descrição:** o tabularium expõe cada linha com nome como um "bloco" no estilo do Obsidian (`^nome-da-linha`). A nota pode linkar com `[[Compras.csv#^o-nome-da-rosa]]`. O clique no link abre o tabularium e rola até a linha.
- **Cena de uso:** eu escrevo a resenha do "O Nome da Rosa". No final, linko para a linha do catálogo. Quando eu clico no link, o tabularium abre e mostra a linha destacada.
- **Como verificar ou medir:** testar se o Obsidian aceita `[[arquivo.csv#^id]]`. Se não, registrar um handler de link customizado.
- **Autocrítica (fracos, cegos, resolução):** block IDs são convenção de markdown. CSV não tem. Resolução: o tabularium guarda os block IDs no `data.json`, mapeando `ref → ^id`. O handler de link resolve.

### NOVO-2 — Vista de cartões para coleções
- **Seção sugerida:** VIS-02, DEC-05
- **Descrição:** a vista de cartões do Bases é espelhada para CSVs. Cada linha vira um cartão com a coluna do nome em destaque, as listas como etiquetas, e uma imagem de capa (se houver coluna com URL).
- **Cena de uso:** eu abro meu catálogo de livros na vista de cartões. Vejo as capas, os títulos, as etiquetas de gênero. Clico num cartão, abre a linha na grade.
- **Como verificar ou medir:** verificar se o componente de cartões do Bases é reutilizável por plugin. Se não, medir o custo de reimplementar.
- **Autocrítica (fracos, cegos, resolução):** reimplementar é caro. Resolução: se o componente não for público, adiar para depois da v1.

### NOVO-3 — Parâmetros dinâmicos no bloco embutido
- **Seção sugerida:** EMB-01
- **Descrição:** o bloco embutido aceita parâmetros dinâmicos vindos das propriedades da nota. `view: mesmo-autor` com `autor: {{autor}}` filtra a vista pelo autor da nota.
- **Cena de uso:** eu escrevo a resenha do "O Nome da Rosa", com `autor: Umberto Eco` no frontmatter. O bloco no final da nota mostra "outros livros do mesmo autor".
- **Como verificar ou medir:** verificar se o Obsidian permite interpolação em blocos de código. Se não, o tabularium faz a interpolação.
- **Autocrítica (fracos, cegos, resolução):** interpolação é uma segunda linguagem. Resolução: usar a sintaxe de propriedades do Obsidian (`{{prop}}`), que já é conhecida.

### NOVO-4 — Busca global nos CSVs pelo Obsidian
- **Seção sugerida:** PC-15, GRD-10
- **Descrição:** o tabularium registra os CSVs no índice de busca do Obsidian. A busca global (Ctrl+Shift+F) acha conteúdo de CSVs.
- **Cena de uso:** eu busco "Umberto Eco" na busca global. A resenha aparece, e a linha do catálogo também.
- **Como verificar ou medir:** verificar se a API do Obsidian permite registrar documentos virtuais no índice. Se não, o tabularium faz a busca ele mesmo.
- **Autocrítica (fracos, cegos, resolução):** indexar CSVs pode poluir o grafo. Resolução: os CSVs aparecem na busca, mas não no grafo (a não ser que a pessoa queira).

### NOVO-5 — Junção automática de configuração por seção
- **Seção sugerida:** VIS-04, R-01
- **Descrição:** a configuração é separada em seções versionadas (views, types, formulas). Em caso de conflito do Syncthing, a junção automática é por seção: cada seção tem timestamp; a mais nova vence.
- **Cena de uso:** eu edito vistas no notebook e no desktop. O Syncthing gera conflito. O tabularium junta automaticamente: as vistas do notebook vencem, os tipos do desktop vencem.
- **Como verificar ou medir:** medir o custo de separar a configuração em seções.
- **Autocrítica (fracos, cegos, resolução):** separar em seções multiplica pontos de falha. Resolução: manter um arquivo só, com seções versionadas independentemente.

---

## Top 3

1. **Block IDs para linhas com nome (NOVO-1).** Sem isso, eu não consigo linkar a resenha ao item do catálogo. A DEC-23 diz que a dependência é visual, mas isso não resolve o caso de uso. O Obsidian tem block IDs; o tabularium pode expor linhas como blocos. Vem de graça.

2. **Vista de cartões para coleções (NOVO-2).** A DEC-05 manda espelhar o Bases. O Bases tem vista de cartões. Para catálogo, é a vista principal. A v0.3 diz "espera um caso de uso". Este é o caso de uso.

3. **Parâmetros dinâmicos no bloco embutido (NOVO-3).** O bloco embutido mostra uma tabela estática. Mas eu quero mostrar "outros livros do mesmo autor", dinamicamente. A sintaxe de propriedades do Obsidian já existe. Vem de graça.

---

## 3 perguntas para o autor

1. **A vista de cartões do Bases é essencial para catálogo.** A v0.3 diz "espera um caso de uso". Este é o caso de uso. Você aceita a vista de cartões na v1, ou adia para depois?

2. **Block IDs para linhas com nome.** O Obsidian não tem link para linha de CSV. Mas tem block IDs. O tabularium pode expor linhas como blocos, para a nota linkar com `[[Compras.csv#^nome]]`. Isso viola alguma regra inviolável? Ou é só apresentação?

3. **Parâmetros dinâmicos no bloco embutido.** Eu quero que o bloco mostre "outros livros do mesmo autor", usando a propriedade `autor` da nota. A sintaxe `{{prop}}` é a do Obsidian. Você aceita, ou o bloco embutido fica estático?
