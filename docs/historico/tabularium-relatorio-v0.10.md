# tabularium — Relatório consolidado

> **O que é:** o destino dos tópicos que saem do diário vivo (`tabularium-diario-de-decisoes.md`) quando o potencial de discussão cai abaixo de 3. Cresce a cada rodada. Quando todas as rodadas e personas terminarem, este relatório, com os tópicos velhos e novos bem trabalhados, **é o diário consolidado**: deixa de ser vivo e vira a base da especificação.
> **Precedência:** as regras invioláveis (R) e as decisões do autor (DEC) continuam no diário vivo enquanto ele existir. Um tópico daqui volta ao diário só com argumento novo.
> **Atualizado em:** 2026-11-11, diário v0.10 (rodadas 1 a 8).

---

## Fronteiras (FRO)

### FRO-01 — Gravação é do incisa; apresentação é do tabularium
É a DEC-18. **Incisa:** o lote, a conversão de codificação. **Tabularium:** inferência de tipo, fórmulas, coluna de intenção, vistas, ordem, locale de exibição, o arquivo derivado (DEC-32).
**Status:** aceito.

### FRO-02 — Interpretar a entrada pelo locale é do tabularium
Quem chama traduz o locale; o incisa recebe o canônico (ponto decimal, sem milhar). Um `ValueCodec` serve aos **quatro usos**: digitar, colar, preencher e buscar.
**Status:** decidido (juiz). **Origem:** rodadas 1 e 5.

### FRO-03 — O CSV que o incisa recusa
O incisa recusa a **codificação** (S-02), não o `;` nem o CRLF. Pela DEC-27, a conversão é do incisa (G-161): a codificação é **declarada** (o padrão do locale é só a sugestão), com amostra decodificada antes de gravar (`dry_run`), arquivo novo ao lado, com undo, o original intocado, e o número de linhas conferido antes e depois.
**Status:** aceito. **Origem:** S-02; rodada 1.

### FRO-04 — Filtrar e ordenar na tela
O tabularium lê o CSV uma vez pelo incisa e filtra, ordena e calcula **na leitura em memória**; o incisa é chamado só ao abrir, quando a leitura fica velha e para gravar, nunca por tecla. A busca casa o valor do arquivo e o mostrado, sem maiúsculas nem acentos, também dentro das listas. A vista sobrevive à releitura.
Cada comparação do filtro (`eq`, `contains`, `gt`…) tem **a semântica do `where` do incisa**, e os testes cruzados (ARQ-08) comparam com o `record.query` real. A vista vai além do `where` com **OU** e **NÃO** (S-18); a equivalência vale por comparação.
**Rodada 7 (decidido, juiz):** são **dois casadores**: o **filtro** da vista usa a semântica exata do `where`; a **busca** (Ctrl+F, PC-15) ignora maiúsculas e acentos. Os casos-limite são um arquivo de exemplos do repositório, com o resultado do `record.query` ao lado e o casador nomeado.
**Status:** decidido (juiz). **Origem:** PF-07, S-12, S-18; rodadas 1 a 6.

---

## Arquitetura (ARQ)

### ARQ-02 — Encontrar o incisa
O caminho absoluto fica por máquina (DEC-11); um lançador fixo (`~/.local/bin/incisa`, como no speculum) dá um caminho estável. O `--manifest` roda ao **primeiro uso** (ARQ-10) e depois de uma falha de transporte, e confere a versão do contrato e **as capacidades de que o tabularium precisa**: uma capacidade ausente desliga só a função que depende dela, com o motivo (o lote, quando vier o G-158, por exemplo); um contrato de outra versão bloqueia a edição. A tela de diagnóstico separa: o executável não existe; o Python não sobe (a mensagem dele); o contrato é outro. **Decidido (juiz) na v0.7:** o diagnóstico também é um comando, com a saída copiável. Não há modo degradado que leia o CSV sem o incisa (R-02).
**Status:** decidido (juiz). **Origem:** rodadas 1 e 5; o ajuste das capacidades é do juiz na v0.7.

### ARQ-03 — A vista do arquivo
A vista estende o **`FileView`**, não o `TextFileView`, que grava o arquivo ao fechar (F-01). O modelo de dados fica separado da interface, para testar sem o Obsidian. Teste de regressão: abrir, editar, fechar, reabrir; o `op.history` só tem a gravação do incisa. Fechar com uma gravação pendente guarda o rascunho e confere o `request.status` (ARQ-11).
**Status:** decidido (juiz). **Origem:** F-01; rodadas 1, 6.

### ARQ-05 — O lote
É a DEC-17. Até o G-158, colar 50 células custa 50 pedidos (~8,5 s) e 50 undos. Preencher pelo `where` + `all` foi rejeitado: o `where` escolhe pelos valores, não pela seleção. Nunca simulado por 500 gravações seguidas. Ao G-158 se pede: refazer as conferências ao gravar (a prévia não autoriza, GRA-04) e a recusa listar **todas** as células inválidas, não só a primeira; a tela leva direto a cada uma. O reenvio com o mesmo `request_id` não grava duas vezes (S-20).
**Status:** aceito; depende do incisa. **Origem:** S-20; rodadas 3, 6.

### ARQ-06 — Muitas linhas
A grade **virtualizada** desenha só as linhas visíveis; seleção e foco guardam a linha (o nome, ou o hash e a posição) e a coluna, não o elemento da tela. O TanStack Virtual é candidato (MIT; verificar o tamanho e o teclado). Sem o G-162, a primeira tela não chega antes (o `limit` analisa o arquivo inteiro do mesmo jeito): **decidido (juiz) na v0.7**, a espera mostra o tamanho e a data do arquivo (`TFile.stat`) com progresso, e a navegação só abre quando a leitura fecha, sem estado parcial. Com o G-162, a leitura em pedaços segue a ordem do arquivo.
**Status:** decidido (juiz); `medir` a leitura. **Origem:** rodadas 1, 3, 4, 5.

### ARQ-07 — A cadeia de construção
TypeScript e esbuild, como o modelo oficial; versões fixadas num `package-lock.json` versionado; a SheetJS pelo endereço exato, com hash. O plugin instalado é um `main.js` pronto; nenhuma máquina de uso precisa de `npm`. A instalação do `npm` aguarda a permissão do Stein.
**Status:** decidido (juiz). **Origem:** rodada 1.

### ARQ-08 — Os testes
O `node:test`, em três camadas: (1) puros (`ValueCodec`, tipos, fórmulas, ordem, séries, filtro); (2) o protocolo contra um **incisa falso** (`divergence`, resposta perdida, processo que não termina) e contra o **incisa real** em `mktemp -d`, com os **testes cruzados**: o filtro local contra o `record.query` e o resumo contra o `record.aggregate`, sobre casos gerados, com os **casos-limite** (número escrito como texto, vazio e ausente, listas, maiúsculas e acentos, datas, valores inválidos) e comparando as `ref` devolvidas; (3) um roteiro de fumaça no Obsidian real, no Flatpak (abrir, eventos, foco, colar, teclado). As fórmulas contra o LibreOffice (GRA-09).
**Status:** decidido (juiz). **Origem:** rodadas 1 e 5.

### ARQ-01 — O transporte
`child_process.spawn` do `incisa --protocol`, caminho absoluto, sem shell; envelope pela entrada padrão; resposta lida em fluxo; `caller` `tabularium`; `request_id` pelo `crypto.randomUUID()`, repetido só numa nova tentativa; resposta perdida conferida pelo `request.status`. Um **número de geração** por coleção descarta uma leitura velha que chega depois de uma nova. **Tempo limite por tipo de pedido**, folgado sobre o medido (`medir`), com progresso e cancelar; cancelar uma gravação consulta o `request.status`, e o arquivo nunca fica pela metade (o incisa troca o arquivo de uma vez).
**Decidido (juiz) na v0.7:** as **gravações** do tabularium num mesmo CSV vão numa **fila**, uma de cada vez; a seguinte usa o hash que a anterior devolveu. A S-17 mostrou que o incisa já serializa (nenhuma gravação se perde); a fila evita a recusa injusta quando duas vistas gravam na mesma linha em sequência. As leituras nunca esperam a fila. A próxima gravação só sai depois de a resposta da anterior atualizar a leitura compartilhada; uma resposta mais velha que a leitura atual não a sobrescreve (a geração vale também para isso).
**Rodada 7 (decidido, juiz):** são **duas coisas com nomes diferentes**: a **fila de gravação**, por CSV (esta), e o **limitador de processos**, global, que vale para todo pedido ao incisa (EMB-02). As leituras não esperam a fila, mas disputam o limitador.
**Status:** decidido (juiz). **Origem:** S-17; rodadas 1, 3, 5, 6, 7.

---

## A grade e o uso (GRD)

### GRD-01 — O teclado
Os atalhos do LibreOffice: setas; Enter e F2 editam (F2 sem apagar); Esc cancela; Tab e Enter como lá; Ctrl+setas, Home, End, Ctrl+Home, Ctrl+End; Shift+setas; Delete esvazia (prévia se grande); Ctrl+A, C, V, Z; Ctrl+D copia a de cima; Ctrl+; a data, Ctrl+Shift+; a data e a hora (só em coluna desse tipo). Navegação, edição e seleção são estados separados. **Toda ação que faz sentido sozinha é um comando** (`addCommand`, "Tabularium:", atalho configurável no Obsidian); operações internas não poluem a paleta. Nada só no mouse. O `scope` da vista chama os mesmos comandos; sem grade ativa, ficam desligados; Vim como comandos sem atalho padrão. Com o foco na grade, ela ganha o atalho; **no editor de uma célula, o campo de texto ganha tudo** (Ctrl+A, Ctrl+V, Ctrl+Z), e o Esc volta (verificar a precedência do `Scope`).
**Status:** decidido (juiz). **Origem:** DEC-16; rodadas 1, 4, 5, 6.

### GRD-02 — A coluna do nome
Num CSV com `@document-title`, a coluna do nome fica congelada à esquerda, com um rótulo da vista ("Livro", "Item"). O nome é único (S-04) e é a identidade da linha; a renomeação pelo tabularium devolve o `ref` novo.
**Status:** decidido (juiz). **Origem:** S-04; rodadas 1, 2.

### GRD-03 — Criar um CSV zerado
É a DEC-12: o incisa cria o CSV vazio (`record.add` numa pasta), e a grade mostra o estado "coleção vazia". Na grade vazia, **Tab no cabeçalho cria uma coluna de intenção e pede o nome pelo teclado**. O nome do arquivo é validado pelo incisa (a recusa vem dele), nunca por uma regra própria. **Pela DEC-40**, a tela de novo CSV vem com "as linhas têm nome" marcado: a coluna do nome nasce como coluna de intenção (DEC-19), congelada à esquerda (GRD-02), e se materializa com o nome da primeira linha.
**Status:** decidido (juiz), sob a DEC-40. **Origem:** rodadas 1, 5.

### GRD-04 — Colar de outra planilha
A fonte é o **texto separado por tabulações**; cada valor pelo `ValueCodec`; um valor que não cabe recusa o lote inteiro, com a célula e o motivo (DEC-17). A prévia é uma **grade de antes e depois**, navegável pelo teclado (setas nas recusas, Enter grava, Esc cancela); acima de 200 células, o resumo e "ver só as recusas". Uma área de transferência só com HTML é recusada com "copie de novo como texto"; o HTML fica fora da v1.
**Status:** decidido (juiz); verificar o que o LibreOffice põe na área de transferência no X11 e no Wayland, e uma célula com tabulação ou quebra de linha dentro. **Origem:** rodadas 1, 4, 5.

### GRD-05 — Preencher para baixo
É a DEC-13: números pelo passo das células escolhidas; datas ISO por dia ou pelo passo, inclusive **dias da semana** (sem sábado e domingo, como a série do LibreOffice; feriado é domínio e fica de fora); meses e dias por extenso do locale, depois. Nunca numa coluna de texto; sempre com prévia; a alça grava **ao soltar**, num lote; uma seleção que cruza tipos recusa o lote inteiro. As bordas (o dia 31, o passo negativo) seguem o LibreOffice, conferidas pela GRA-09. **Pelo teclado:** além do Ctrl+D, um comando "preencher série até…" pede o passo e a última linha.
**Status:** decidido (juiz). **Origem:** rodadas 1, 4, 5.

### GRD-06 — A coluna de intenção
É a DEC-19. Três estados: pendente (só na configuração), materializada (o incisa a cria no fim, L-4; a grade a mostra onde a pessoa a pôs) e em conflito. Uma coluna de mesmo nome criada por fora **é** a intenção materializada, adotada sozinha, com um aviso discreto (DEC-41). Rejeitado perguntar mostrando os valores (rodada 6): mesma grafia é a mesma coluna, como uma propriedade de nota. A comparação de nomes é a do `collection.fields`. Uma fórmula que cita uma coluna de intenção ainda pendente vê **vazio**, não `#REF!` (que é para a coluna que sumiu).
**Status:** aceito (DEC-19, DEC-41). **Origem:** rodadas 1, 5, 6.

### GRD-07 — A ordem lembrada
É a DEC-10 e a DEC-30: a ordem de colunas é lembrada; a de linhas é uma regra. Uma coluna desconhecida aparece no fim, destacada (GRD-11). Guarda-se a **regra**, nunca o resultado. Uma regra que não se aplica (a coluna sumiu) fica guardada e marcada, para a pessoa corrigir; um valor fora da lista de valores vai para um grupo no fim, marcado.
**Status:** aceito; detalhes do juiz na v0.8.

### GRD-08 — Apagar e renomear
**Apagar uma coluna:** um pedido só (`record.edit` com `where` `exists`, `all`, `unset`; S-09), com prévia das linhas com valor e das fórmulas e vistas que a citam. **Renomear uma coluna:** pedido ao incisa (G-164); feita pelo tabularium, as vistas e fórmulas são remapeadas sozinhas, pela estrutura; feita por fora, `#REF!` e o aviso de esquema (GRD-11). Um programa que ainda grava pelo nome antigo recria a coluna velha (S-10): observação no G-164.
**Status:** decidido (juiz); depende do G-164. **Origem:** S-09, S-10; rodadas 1, 4.

### GRD-09 — O LibreOffice aberto
É a DEC-31. O LibreOffice grava o arquivo inteiro ao salvar, e o hash não protege disso: por isso a grade fica só para leitura enquanto o `.~lock` existir. O `.~lock` é indício, não trava: o aviso diz "o arquivo pode estar aberto em outro programa", e o diagnóstico mostra o caminho e o conteúdo do `.~lock`; nunca se apaga um `.~lock` sozinho.
**Status:** aceito.

### GRD-10 — Navegar
O link `[[Compras.csv]]`; o seletor rápido; buscar no CSV aberto (FRO-04); "Buscar nos CSVs" (PC-15). **Uma vista com nome:** garantido pelo bloco com `view:` (EMB-01); `[[Livros.csv#Emprestados]]` se o subcaminho chegar (F-05, `medir`); o comando "Abrir vista…" (`FuzzySuggestModal`). **Ir para a linha** (Ctrl+G): o mesmo modal, com os nomes da leitura em memória; sem nome, o número com o conteúdo (`medir` 30 mil nomes no Celeron). A vista de cada painel fica no **estado da folha** (`getState`/`setState`). Precedência: o subcaminho, o estado da folha, a vista padrão.
**Status:** decidido (juiz); `medir` o subcaminho. **Origem:** F-04, F-05; rodadas 1 a 5.

### GRD-11 — A mudança de esquema
Quando a estrutura muda por fora (coluna nova, sumida, renomeada, intenção materializada), um aviso próprio, separado do de conteúdo, numa mensagem só por releitura: o que mudou, quantas linhas têm valor na coluna nova e o tipo inferido, as vistas e fórmulas afetadas, e "apontar para outra coluna" (pelo modal difuso), que troca a coluna nelas. A coluna nova aparece no fim, destacada.
**Status:** decidido (juiz). **Origem:** rodadas 1 a 3, 5.

### GRD-12 — A acessibilidade e o tema
A grade usa as **variáveis CSS do tema do Obsidian**, não cores próprias. Segue o **padrão de grade da ARIA**: uma só parada de Tab (a célula ativa), setas movem, F2/Enter editam, Esc volta. A célula ativa tem uma descrição: a coluna, a linha e o **estado** (do arquivo, calculado, rascunho, desatualizado, em conflito, só leitura), sem anunciar cada movimento. Nada depende só de cor. Com a virtualização (ARQ-06), o foco é da célula lógica e passa adiante antes de o elemento sair da tela.
**Rodada 7 (decidido, juiz):** os estados ganham o **"em confirmação"** (ARQ-11) e vêm do locale. O passe com o Orca tem um roteiro escrito antes, um cenário por estado, e roda a cada versão que mude grade, foco ou virtualização (ARQ-14).
**Status:** decidido (juiz); `medir` com o Orca numa grade de 30 mil linhas; os atributos ARIA certos não bastam. **Origem:** rodada 6.

---

## Valores (VAL)

### VAL-01 — A inferência de tipo
A cada abertura, sobre **todos** os valores não vazios: a coluna é data (ISO), data-hora (ISO, com ou sem segundos e fuso, todos na mesma forma), número, sim/não ou lista só se todos couberem; senão, texto. Um zero à esquerda (`0012`), um separador de milhar ou um número que só tem sentido num locale fazem a coluna ser texto. A correção da pessoa vale sempre (viaja no `data.json`). A inferência decide **só como mostrar e qual editor abrir**; nunca converte o que vai ser gravado, nunca muda o fuso. O tipo aparece discreto, com "inferido" ou "corrigido". Rejeitado o cache da inferência: custa pouco perto da leitura; sem medida, é complexidade sem ganho. O mesmo passo dá o perfil da coluna (GRA-16).
**Status:** decidido (juiz). **Origem:** rodadas 1, 3, 5.

### VAL-02 — O locale de exibição
No primeiro uso, o tabularium sugere o idioma do Obsidian e pede a confirmação (GRD-13); nada fica preso ao código; o locale fica na configuração da vault. Rejeitado o perfil de entrada por arquivo: quem digita é a pessoa, sempre no locale dela; o CSV de outra origem entra pela conversão (FRO-03).
**Status:** decidido (juiz). **Origem:** rodada 1.

### VAL-03 — A entrada pelo locale
Em pt-BR, `1.500` é mil e quinhentos, seja qual for a coluna (o arquivo guarda o canônico; o locale só existe na entrada e na tela). Recusa-se o que não cabe na gramática do locale (`1.50.0`) ou no tipo da coluna.
**Status:** decidido (juiz). **Origem:** rodada 1.

### VAL-04 — Listas
É a DEC-09. Etiquetas; acrescentar e tirar viram `add` e `remove`; a lista se edita e se copia como o JSON do arquivo; JSON malformado aparece como texto. Clique na etiqueta filtra (E); Ctrl+clique soma (OU); botão direito abre o menu; **pelo teclado, um comando abre o mesmo menu** com a célula escolhida. Arrastar etiquetas, depois da v1.
**Status:** decidido (juiz). **Origem:** rodadas 1, 2, 5.

### VAL-05 — Vazio e ausente
A grade mostra os dois iguais; gravar `""` e o `unset` esvaziam (D-334 do incisa). Nas fórmulas, a célula vazia é a do LibreOffice; espaços são texto. Conferido pela GRA-09.
**Status:** decidido (juiz). **Origem:** rodada 1.

### VAL-06 — Números nas fórmulas
O requisito é dar **o mesmo resultado que o LibreOffice** na bateria da GRA-09, inclusive as somas longas (S-07, S-08); o motor que não passar é eliminado (ARQ-09). Rejeitada a aritmética decimal exata: o LibreOffice calcula em binário com correções, e a promessa é o número dele (DEC-26). O valor calculado completo, sem o arredondamento da tela, está a um atalho.
**Status:** decidido (juiz); `medir` com o motor. **Origem:** S-07, S-08; rodadas 1, 3.

---

## Fórmulas (FOR)

### FOR-01 — A coluna de fórmula
É a DEC-22. Referências pelo nome da coluna (FOR-05), resolvidas contra o `collection.fields` atual; a que não resolve mostra `#REF!` e nunca some; um ciclo mostra `Err:522`, como o LibreOffice. **Pelo teclado:** digitar `=` no cabeçalho de uma coluna nova abre o editor de fórmula, em vez de criar uma coluna de intenção chamada "=".
**Status:** decidido (juiz). **Origem:** rodadas 1, 5.

### FOR-02 — O rodapé
É a DEC-22; a semântica está na R-05.
**Status:** aceito.

### FOR-03 — A sintaxe do LibreOffice e a língua
A fórmula é guardada na **forma canônica do ODF** (inglesa, com `;` e ponto decimal: `SUM(0.1;0.2)`, S-07) e mostrada e aceita na forma do locale; guarda-se junto a versão do analisador. Rejeitada a AST como forma guardada (seria formato próprio, contra a DEC-26).
**Status:** decidido (juiz). **Origem:** S-07; rodada 1.

### FOR-06 — As fórmulas fora do arquivo
É a DEC-22: o Alfred não vê os resultados; o `data.json` guarda as fórmulas (R-01). Um comando exporta e importa as configurações (vistas, fórmulas, tipos, intenções) num JSON com versão, com restauração por CSV.
**Status:** decidido (juiz). **Origem:** rodada 1.

### FOR-07 — Converter para o LibreOffice e o Excel
O tabularium grava o arquivo derivado (DEC-32) com a SheetJS (F-03), que escreve e não calcula; as fórmulas vão em `A1` (FOR-05). A **leitura** de `.xlsx` e `.ods` (GRA-07) vem antes da exportação com fórmulas vivas.
**Status:** decidido (juiz). **Origem:** F-03, DEC-32; rodada 1.

### FOR-05 — Como uma fórmula aponta uma célula
**Decidido (juiz):** dentro do tabularium, só as **referências estruturadas** do Excel (`[@preço]*[@quantidade]`, `SOMA([preço])`; nome com espaço ou acento: `[@[preço unitário]]`), a única forma que não quebra quando o Alfred grava uma linha; o `A1` não existe dentro do tabularium. A **S-16** mostrou que o LibreOffice 26.8 reconhece essa forma, mas não a calcula, e o `.ods` a estraga: por isso **a exportação traduz cada referência para o `A1` absoluto da linha**, na **ordem do arquivo** (não a da vista), e a GRA-09 confere o arquivo exportado no LibreOffice, ponta a ponta. A compatibilidade da DEC-26 fica no resultado e na exportação.
**Aberto:** repetir a S-16 com o intervalo definido pela interface (Dados > Definir intervalo); conferir o exportado depois de inserir e apagar linhas no LibreOffice.
**Rodada 7 (decidido, juiz):** o tradutor (estruturado → `A1`, na ordem do arquivo) é um **módulo puro**: entram a fórmula e o mapa das linhas, sai o texto; roda no roteiro de release (ARQ-14) contra o LibreOffice, sem Obsidian.
**Status:** decidido (juiz). **Origem:** F-02, S-16; rodadas 1, 4, 5.

---

## Vistas e configurações (VIS)

### VIS-01 — Onde fica cada coisa
É a DEC-11. O armazenamento local é público desde a 1.8.7, por vault, e não viaja (F-01). Um adaptador só para os dois, testável com um dublê.
**Status:** aceito.

### VIS-02 — O que espelhar do Bases
O Bases é a referência de comportamento e vocabulário, não uma dependência. Na v1: vistas com nome, filtros com E, OU e NÃO, ordem (com lista de valores, DEC-10), agrupamento por uma coluna do arquivo **ou por uma coluna de fórmula** (o mês de uma data-hora: `=ESQUERDA([@momento];7)`), colunas visíveis, fórmulas e resumos (também por grupo, que é a tabela dinâmica simples). Cartões (DEC-35) e "seguir" (DEC-37), depois da v1.
**Status:** decidido (juiz). **Origem:** F-04, F-05; rodadas 1 a 3.

### VIS-03 — A configuração órfã
Renomeação dentro do Obsidian: o evento `rename` traz o caminho antigo (F-01). Pelo incisa: o `op.history` (verificar se traz o caminho antigo e o novo). Sem evidência inequívoca, a configuração fica órfã, guardada, e a pessoa a liga ao arquivo novo; nunca por ter o mesmo conteúdo.
**Status:** decidido (juiz); verificar o `op.history`. **Origem:** rodadas 1, 2.

### VIS-05 — Várias vistas do mesmo CSV ao mesmo tempo
As vistas de um CSV compartilham a leitura em memória e a coluna de fórmula (calculada uma vez por CSV); o rodapé e o estado da vista são de cada painel. Uma edição confirmada numa vista aparece nas outras **sem pedido ao incisa**; um rascunho aberto na mesma linha noutra vista segue a SIN-02. As gravações passam pela fila da ARQ-01.
**Status:** decidido (juiz). **Origem:** rodadas 1, 3, 5.

---

## O bloco embutido (EMB)

### EMB-01 — Uma tabela de CSV dentro de uma nota
É a DEC-06: um bloco ` ```tabularium ` só para leitura, com a sintaxe do bloco ` ```base ` onde couber (`source:`, `view:`, `filter:`, `columns:`). Os filtros são os mesmos das vistas; o filtro aceita `this.<propriedade>`, como no Bases (F-04): `filter: autor == this.autor`; `{{propriedade}}` não existe no Obsidian e foi rejeitado. Os blocos do mesmo CSV compartilham a leitura (VIS-05); o bloco se atualiza quando o CSV muda; um CSV ausente mostra o motivo. Um comando abre o CSV do bloco sob o cursor, na vista citada.
**Status:** decidido (juiz). **Origem:** F-04; rodadas 1, 2, 5.

---

## Sincronização, conflitos e undo (SIN)

### SIN-01 — A mudança externa com a grade aberta
É a DEC-21 e a ARQ-04.
**Status:** aceito.

### SIN-03 — O LibreOffice aberto
É a DEC-31.
**Status:** aceito.

### SIN-05 — O undo
O undo do incisa é uma pilha por arquivo (S-05): o Ctrl+Z desfaz só a última operação do próprio tabularium (`authorship`), e a recusa diz o motivo. Recusado o undo, a tela oferece **"reverter as minhas células"**, uma edição comum protegida pelo hash, que mostra antes, **campo a campo**, o valor atual e o que vai voltar; uma reversão com recusas nunca aparece como inteira. O G-165 é o caminho melhor. O histórico (GRA-01) marca o que se desfaz e o que só se reverte.
**Status:** decidido (juiz). **Origem:** S-05, S-06; rodadas 1, 3 a 6.
### SIN-02 — A mudança externa no meio de uma edição
Quando a gravação volta `divergence`, a **mesclagem de três vias** (a linha lida, a atual que a `divergence` traz, S-03, e o rascunho): campos diferentes, grava só o da pessoa, com o hash novo, e diz o que aconteceu; o mesmo campo, a pessoa escolhe, vendo os dois. O rascunho guarda os **campos tocados** pela pessoa, não só os valores: um campo editado de volta ao valor antigo é intenção, e não some na comparação. **Não mescla** quando a linha sumiu, o cabeçalho mudou, ou a linha não tem nome e o número de linhas mudou: o rascunho fica guardado e é mostrado. Toda a comparação se faz pelo teclado (setas escolhem o lado por campo, Enter aplica, Esc guarda o rascunho).
**Status:** decidido (juiz). **Origem:** S-03; rodadas 1, 3, 5, 6.

### SIN-04 — O conflito do Syncthing
Uma `Compras.sync-conflict-*.csv` ao lado do CSV aberto marca o original como em conflito (não aparece como outra planilha) e o deixa só para leitura; as duas versões são comparadas lado a lado (linhas a mais, a menos e diferentes), e a pessoa escolhe ou copia linhas pela grade, por gravações comuns do incisa. Nada é apagado sem a pessoa pedir. A leitura de pasta do incisa conta a cópia como mais uma coleção (livro geral). **O limite, dito sem disfarce:** o hash protege do que chegou a esta máquina, não do que a outra ainda não mandou; a ausência de cópia de conflito não prova que as máquinas estão iguais. O tabularium não imita o Syncthing nem tenta saber o estado dele: edita normalmente (inclusive sem rede), e "gravado" na tela quer dizer gravado **aqui**, nunca "sincronizado".
**Rodada 7 (decidido, juiz):** a marca "em conflito" sai quando a leitura da pasta não vê mais a cópia; até lá, a tela diz "ainda há uma cópia de conflito na pasta". O padrão `*.sync-conflict-*` é uma constante nomeada (verificar se o Syncthing deixa mudá-lo). A cópia é lida como uma coleção comum.
**Status:** decidido (juiz). **Origem:** rodadas 1, 6.

