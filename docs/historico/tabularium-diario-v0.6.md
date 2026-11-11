# tabularium — Diário de Decisões Vivo

> **Versão do documento:** 0.6 · **Criado em:** 2026-11-11 · **Atualizado em:** 2026-11-11 · **Autor e decisor:** Stein · **Juiz/consolidador:** Claude
> **Idioma do documento:** PT-BR (identificadores de código em inglês)
> **O que é:** o documento em que o tabularium, o plugin do Obsidian que abre, mostra e edita os CSVs da vault, é discutido por várias IAs até chegar a um consenso de qualidade. É **vivo**: cada rodada de revisão é consolidada numa versão nova, e a revisão seguinte opina também sobre as opiniões anteriores, até que cada item convirja (seção 0.8).
> **Precedência:** ainda não há especificação. As regras do ecossistema (seção 3) valem acima de tudo; depois, as regras invioláveis (seção 4), quando aceitas; depois, as decisões do autor (seção 5). O resto deste diário é proposta.
> **Pendências:** `docs/pendencias.md` (P-nn). **Prompts dos revisores:** `docs/prompts-revisao.md`.

---

## 0. INSTRUÇÕES PARA A IA QUE ESTÁ LENDO (leia antes de tudo)

Você foi convidada a **revisar e contribuir** com o **tabularium**, um plugin do Obsidian para planilhas CSV, parte do ecossistema pessoal de um assistente chamado Alfred. Este documento é lido por várias IAs, cada uma no papel de uma **persona** que usa planilhas de um jeito diferente (o prompt que você recebeu junto com este documento diz qual é a sua). Um juiz (Claude) consolida as contribuições, e o autor (Stein) decide. Ainda não há código. Respostas genéricas, elogios vazios ou propostas que ignoram as regras abaixo serão descartadas.

**A divisão do trabalho (DEC-25).** O autor cuida das **regras de negócio**: o que o cliente quer e as regras invioláveis. Isso já está decidido nas seções 4 e 5, e você pode contestar com argumento. **O seu trabalho, e o do juiz, é o resto, e é o que mais vale nesta revisão:**

1. **desempenho**;
2. **estratégias de implementação**;
3. **resolver os pontos fracos e os pontos cegos**;
4. **enxergar o que não está sendo discutido**;
5. **enxergar ferramentas e possibilidades que ninguém cogitou, mas que vêm de graça com o que já está sendo feito.**

O item 5 é **importantíssimo** para o autor. Uma capacidade que o incisa, o Obsidian, o Bases ou uma biblioteca já escolhida oferecem quase sem custo, e que ninguém viu, vale mais que uma proposta nova (seção 18). As decisões técnicas são do juiz, e não do autor: não devolva ao autor uma escolha técnica; proponha a sua, com o porquê.

**O que o autor mais quer desta revisão** é que você **pense junto, e não só responda**. Para cada item, traga a sua solução, mas traga também as **perguntas** que o item levanta e que ninguém fez ainda: uma pergunta boa, que abre uma ideia melhor que a do próprio item, vale mais que uma resposta pronta. O autor quer uma aplicação de primeira, inclusive com o que ele mesmo não pensou.

### 0.1 Como ler e responder

1. **Responda enquanto lê, item por item, na ordem do documento.** Ao terminar de ler um item, escreva logo o bloco de resposta dele.
2. **Todo item tem um ID** (`R-03`, `FOR-02`, `PC-07`…). Sempre cite o ID.
3. **Use exatamente o modelo de resposta da seção 21.** Toda resposta tem pelo menos os campos "Posição", "Cena de uso" e "Perguntas que este item levanta". Nos demais, escreva "—" quando não tiver nada **relevante**. Um "—" honesto vale mais que enchimento.
4. **Fale como a sua persona e como engenheira.** A "Cena de uso" é a persona usando o tabularium num momento concreto do dia dela; o resto é a análise técnica.
5. **Campo ausente num item significa "ainda não analisado"**, não "não existe". É um convite para você preenchê-lo.
6. **Opine sobre as opiniões anteriores.** A partir da segunda rodada, os itens trazem linhas "**Consolidado na v0.x (Revisor X)**". Diga se concorda com cada uma, com argumento.
7. **Aponte outros pontos fracos e outros pontos cegos**, além dos das seções 15 e 16, **sempre com uma sugestão para eliminá-los ou mitigá-los**.
8. **Itens novos** vão no fim da sua resposta, com ID provisório `NOVO-1`, `NOVO-2`…, indicando a seção em que se encaixam. **Funcionalidades que vêm de graça** (seção 18) são especialmente bem-vindas: o que o incisa, o Obsidian ou o Bases já permitem fazer quase sem custo a mais.
9. **Autocrítica é obrigatória:** para cada proposta nova sua, aponte os pontos fracos e cegos dela mesma e uma resolução.
10. **"Concordo" sozinho só vale para itens `aceito` ou `rejeitado`.** Em itens `proposto`, `aberto` ou `medir`, a posição vem com resposta, proposta ou motivo.
11. **Verifique a consistência interna:** contradições entre itens e referências a IDs errados valem tanto quanto ideias novas.
12. **Mude de ângulo.** Leia o projeto também como: a pessoa que nunca sai do teclado; quem vem do Excel e espera que tudo funcione igual; o Alfred gravando no mesmo CSV enquanto a grade está aberta; duas máquinas sincronizando o mesmo arquivo; um CSV de 50 mil linhas; a vault daqui a dois anos; o dia em que o Obsidian mudar a API de plugins.
13. **Não gaste um item resolvido.** Se um item já está `aceito`, `rejeitado` ou `convergido` e não tem mais para onde evoluir, não o repita: troque-o por um tópico relevante que ninguém abriu, registrado como `NOVO-n`, dizendo de qual item partiu.
14. Termine com **"Top 3"**: os três apontamentos que, se ignorados, mais prejudicariam o tabularium, e **"3 perguntas para o autor"**: as três perguntas que você faria ao Stein para entender melhor a intenção dele.

### 0.2 Regras de conduta

- **Respeite o ambiente da seção 2.** Uma máquina fraca (Celeron, 3,7 GB de RAM), Linux, o Obsidian em Flatpak, offline, um usuário só. Proposta que exija nuvem, servidor, conta online ou GPU é descartada.
- **Respeite as regras do ecossistema (seção 3) e as invioláveis (seção 4).** Você pode contestá-las, e deve, se enxergar falha. Não pode propor algo que as viole sem antes contestar a regra.
- **Não invente fatos sobre a API do Obsidian, o Bases, bibliotecas e licenças.** Se não tiver certeza de que um método da API existe, de que uma biblioteca é mantida ou de que a licença serve, escreva "verificar". Um número de desempenho sem a máquina em que foi medido vale como "verificar".
- **Prefira o que já existe, tem qualidade comprovada e é aceito pela comunidade** (a API do Obsidian, o que o Bases já faz, bibliotecas maduras de grade e de fórmulas: verificar cada uma). Construir do zero precisa de justificativa.
- **Seja concreto.** "Melhore a experiência de colar" não ajuda. "Colar `1.500,00` de uma célula do LibreOffice numa coluna gravada como `1500.00` grava `1500.00`; colar `1.500` é recusado, porque no locale pt-BR é mil e quinhentos e no en-US é um e meio" ajuda.
- **Pergunte "e depois…?":** daqui a 6 meses, com a loja de plugins, com o celular, com o Alfred gravando mais.
- **Você não altera o status de nenhum item.** Só o autor aprova. Você propõe.

### 0.3 Critérios do juiz (o que é consolidado e o que é descartado)

- **Entra:** contradição real; ponto fraco ou cego com exemplo concreto e caminho de solução; proposta que **melhora a experiência ou protege os dados de forma verificável**; pergunta que muda o desenho; ferramenta verificável que cumpre a seção 2; simplificação.
- **Sai como ruído:** generalidade sem ação; elogio; repetição do que já está no documento; afirmação sobre a API do Obsidian ou sobre uma biblioteca sem fonte nem "verificar".
- **Sai como fora do escopo:** o que é do incisa (a forma do arquivo CSV, as aspas, o separador, a gravação segura, o undo), do Alfred (entender frases, falar com a pessoa) ou do próprio Obsidian (seção 19). Uma proposta que precisa de algo do incisa entra como pedido ao incisa, nunca como regra de CSV dentro do tabularium.
- **Sai como *overengineering*:** complexidade que resolve um problema que o autor não tem (vários usuários editando ao mesmo tempo, servidor, sincronização própria, banco de dados, macros, linguagem de script).
- **Toda objeção técnica testável é testada pelo juiz antes de consolidada.**
- Pontos em que revisores de **famílias de modelo diferentes** convergem contam como sinal forte. Uma revisão que concorda com tudo sem apontamento é registrada, mas **não conta como sinal**.

### 0.4 Legenda de status e prefixos de ID

| Status | Significado |
|---|---|
| `aceito` | Decidido pelo autor. Pode ser contestado com argumento novo |
| `proposto` | Sugestão do juiz ou de um revisor, ainda não aprovada |
| `aberto` | Pergunta sem resposta |
| `medir` | A decisão depende de um número de um protótipo |
| `convergido` | Duas rodadas seguidas sem objeção nova (seção 0.8); aguarda o autor |
| `decidido (juiz)` | Decisão técnica tomada pelo juiz por delegação do autor (DEC-25). Pode ser contestada com argumento técnico; o juiz muda se o argumento for melhor |
| `rejeitado` | Descartado pelo autor, com o motivo |
| `adiado` | Fica para uma versão posterior, com o ID mantido |

| Prefixo | Assunto |
|---|---|
| R | Regras invioláveis (seção 4) |
| DEC | Decisões do autor (seção 5) |
| FRO | Fronteiras entre o tabularium, o incisa, o Alfred e o Obsidian (seção 7) |
| ARQ | Arquitetura (seção 8) |
| GRD | A grade e o uso (seção 9) |
| VAL | Valores: tipos, locale, listas (seção 10) |
| FOR | Fórmulas (seção 11) |
| VIS | Vistas e configurações (seção 12) |
| EMB | O bloco embutido numa nota (seção 13) |
| SIN | Sincronização, conflitos e undo (seção 14) |
| PF | Pontos fracos (seção 15) |
| PC | Pontos cegos (seção 16) |
| Q | Perguntas em aberto (seção 17) |
| GRA | O que vem de graça (seção 18) |

### 0.5 Revisões recebidas

| Rodada | Revisor | Modelo | Persona | Arquivo | Consolidada na | Contribuição (1 a 5) |
|---|---|---|---|---|---|---|
| 1 | GPT | GPT-6 | o contador doméstico | `rodada1-gpt-contador.md` | v0.3 | 4 |
| 2 | Qwen | Qwen3.7-Plus (o cabeçalho da resposta diz "Claude") | a colecionadora | `rodada2-qwen-colecionadora.md` | v0.4 | 3 |
| 3 | DeepSeek | DeepSeek (versão não encontrada; o cabeçalho da resposta diz "Claude") | o pesquisador | `rodada3-deepseek-pesquisador.md` | v0.5 | 4 |
| 4 | Grok | Grok (versão não informada) | a veterana do Excel | `rodada4-grok-veterana.md` | v0.6 | 3 |

As respostas cruas ficam em `docs/revisoes/`, com o nome `rodadaN-<modelo>-<persona>.md`, e nunca são editadas.

**O nome do modelo vem do Stein, não da resposta** (decidido (juiz), v0.5). O Qwen (rodada 2) e o DeepSeek (rodada 3) escreveram "Claude" no lugar do nome do modelo. O pensamento do DeepSeek, copiado pelo Stein no arquivo cru, mostra a causa: o prompt não diz ao revisor qual modelo ele é, e o único nome de modelo no documento é o do juiz ("Juiz/consolidador: Claude", no cabeçalho). O revisor preencheu o campo `<seu nome (modelo)>` com esse nome. Por isso o modelo de resposta (seção 21) não pede mais o nome do modelo: o Stein o registra ao salvar o arquivo (`rodadaN-<modelo>-<persona>.md`) e na tabela acima.

**A nota de contribuição** (pedido do Stein, 2026-11-11, para escolher a ordem dos revisores nas próximas aplicações) é do juiz, de 1 a 5, pelo que sobreviveu à consolidação: achados confirmados por teste, propostas acolhidas, o que veio de graça de verdade, menos os erros de fato e as propostas que contrariam o documento. O porquê de cada nota:
- **GPT-6 (rodada 1), 4:** muitas objeções concretas e testáveis; acertos que mudaram o desenho (a precisão como critério eliminatório do motor, a SheetJS conferida, a mesclagem de três vias, a identidade de linha como problema central); a semântica do rodapé. Contra: supôs o undo por linha (a S-05 mostrou o contrário), pediu a aritmética decimal contra a DEC-26, resposta muito longa.
- **Qwen3.7-Plus (rodada 2), 3:** achou um defeito real (S-10, a coluna recriada em silêncio) e o caminho de graça da GRA-08; casos de uso concretos de quem cataloga. Contra: várias afirmações erradas sobre o que vem de graça (o `{{propriedade}}`, o `@ordem`, a busca global, a vista de cartões do Bases), e o nome do modelo trocado pelo da persona.
- **DeepSeek (rodada 3), 4:** a leitura que não relê o que não mudou (o estado barato do arquivo, a cauda, a linha gravada na resposta), o caminho da reversão que fez o juiz mudar de posição (SIN-05), as condições para não mesclar (SIN-02), a data-hora ISO, a hora da leitura no rodapé. Contra: temeu um arquivo lido pela metade (a troca do incisa é atômica) e um arredondamento que o incisa não faz (S-14); propôs o preencher pelo `where` e o oráculo do script na tela; o nome do modelo trocado de novo.
- **Grok (rodada 4), 3:** o primeiro a seguir o modelo de resposta sem o nome trocado; os atalhos que a veterana do Excel testa primeiro (Ctrl+D, Ctrl+;); a prévia como uma grade de antes e depois; e a pergunta que levou à S-16 (o LibreOffice não calcula as referências estruturadas). Contra: muitos itens só concordam; várias propostas já estavam decididas (as bordas do preencher, o escopo do rodapé); duas perguntas ao autor já respondidas (DEC-34, SIN-05); o `this.` nas fórmulas contraria a VIS-05.

**As sondagens do juiz na v0.3 (S-01 a S-09), na v0.4 (S-10 a S-13), na v0.5 (S-14 e S-15) e na v0.6 (S-16)** (2026-11-11, Celeron N4020, com uma vault inventada numa pasta de `mktemp -d` e o estado do incisa numa pasta temporária; o incisa 1.99.0 e o LibreOffice 26.8.1.1 em Flatpak, sem interface). As objeções testáveis da rodada 1 foram testadas antes de consolidadas (seção 0.3):

| ID | O que foi testado | Resultado |
|---|---|---|
| S-01 | `record.query` num CSV com nome | Cada item traz `ref`, `hash` (da linha) e `fields`. **O hash do arquivo inteiro não vem**: a grade não tem como saber de que versão do arquivo é a leitura |
| S-02 | Um CSV com `;` e quebras de linha do Windows (CRLF), em UTF-8 | Lido sem problema: o separador é decidido pelo parser. O valor `1.500,00` vem como texto. **O exemplo da FRO-03 estava errado**: o que o incisa recusa é a codificação, não o `;` nem o CRLF |
| S-03 | `record.edit` com um hash de linha velho | `divergence`, com `details.ref`, `current_hash` **e os `fields` atuais da linha**. A mesclagem da SIN-02 tem os três lados de que precisa |
| S-04 | `record.add` com um nome de linha que já existe | `already_exists`, com a linha. **O nome de uma linha é único no CSV, pelo contrato** |
| S-05 | O tabularium edita, o Alfred edita outra linha do mesmo CSV, o tabularium pede `op.undo` da própria operação | Recusado: `divergence`, `the operation is no longer the last one of its file`. O `op.history` marca a operação `undoable: false`. **O undo do incisa é por arquivo, não por linha** (SIN-05) |
| S-06 | `op.history` | Cada operação traz `operation_id`, `caller`, `operation` (`update-row`), `ref` **do arquivo, não da linha**, `at` e `undoable`. Não traz os valores de antes e depois (GRA-01, GRA-08) |
| S-07 | O LibreOffice 26.8, com as fórmulas digitadas em pt-BR (`=SOMA(0,1;0,2;-0,3)`), exportado em ODF plano | O arquivo guarda `of:=SUM(0.1;0.2;-0.3)`: **a forma canônica do ODF é a inglesa, com `;` e ponto decimal** (FOR-03). `0,1+0,2` dá `0.3`; `SE(0,1+0,2=0,3;1;0)` dá `1`; `(0,1+0,2)-0,3`, `1,1*1,1-1,21` e `SOMA(0,1;0,2;-0,3)` dão `0`; a soma de 100 mil parcelas de `0,01` dá `1000` exato |
| S-08 | As mesmas contas no Node 22, com o `Number` do JavaScript, somando em laço | `0.30000000000000004`; `false`; `5.55e-17`; `2.22e-16`; a soma de 100 mil parcelas de `0,01` dá `999.9999999992356`. **O JavaScript ingênuo não dá o número do LibreOffice** (VAL-06, PC-14) |
| S-09 | `record.edit` com `where` `[{"field": "b", "op": "exists", "value": true}]`, `all: true` e `unset: ["b"]` | `committed`, uma operação só: a coluna `b` sai do cabeçalho e de todas as linhas (GRD-08). O valor do `exists` é o booleano `true` (o texto `"true"` é recusado). A resposta de uma gravação em várias linhas traz o hash do arquivo inteiro |
| S-10 | Uma coluna renomeada por fora (`generos` vira `tags` no cabeçalho), depois `record.edit` de uma linha com nome, com o hash lido antes da renomeação, `set` em `generos` | `committed`: o hash da linha não mudou, e o incisa **criou de novo a coluna `generos` no fim**, em silêncio. O cenário da revisão 2 (R-03) é real. O `record.edit` não aceita uma condição sobre o arquivo inteiro (`expected_file_hash` é `unknown key`) |
| S-11 | `record.edit` com `set` em `@ordem` | Recusado: `a field starting with @ is reserved for incisa`. O `@` é do incisa, não uma convenção de apresentação (DEC-10, R-06) |
| S-12 | `record.query` num CSV com uma lista na célula | A lista chega já lida: `"generos": ["ficcao", "policial"]` (FRO-04) |
| S-13 | O LibreOffice 26.8 com uma linha escondida por filtro (`table:visibility="filter"`), valores 10, 20 (escondida) e 30 | `SOMA` dá `60`; `SUBTOTAL(9;…)` e `SUBTOTAL(109;…)` dão `40`. A semântica da R-05 está confirmada |
| S-14 | `record.edit` de um número numa coluna de números: (a) com casas misturadas (`0.42`, `0.50`, `1.5`); (b) com todas as outras em duas casas (`0.50`, `1.25`) | (a) grava como foi escrito (`0.4237`, `0.4`, `7`). (b) completa as casas da coluna (`0.4` vira `0.40`, `7` vira `7.00`) e **nunca arredonda** (`0.4237` fica `0.4237`): é a D-331 do incisa, a L-7. A resposta do `record.edit` traz só o `ref` e o hash: **a grade não sabe o texto gravado** sem reler (G-167) |
| S-15 | `record.query` com `offset` | `invalid_params`, `unknown key: offset`: não há como ler só uma parte (PF-07, G-162) |
| S-16 | LibreOffice 26.8.1.1 (Flatpak, sem interface, por uma macro Python): um intervalo de banco de dados `T1` com cabeçalho (`ContainsHeader` verdadeiro), fórmulas digitadas como uma pessoa digitaria em pt-BR: `T1[[#Esta linha];[preco]]`, `T1[@qtd]`, `SOMA(T1[qtd])`, `SOMA(T1[[#Dados];[qtd]])`, `SOMASE(T1[qtd];">3";T1[preço unitário])`; controle `SOMA(B2:B3)`; depois, exportar para `.ods` e `.xlsx` e reabrir | **Nenhuma referência estruturada calcula:** todas dão `Err:507`, e o controle dá 7. O LibreOffice reconhece a forma (reescreve `#Esta linha` como `#esta linha`), mas não a resolve. A exportação para `.ods` a estraga (`of:=SUM([.T1]qtd)`); a de `.xlsx` grava a tabela (`xl/tables/table1.xml`, com as colunas), e a reabertura continua em erro. Feita com um intervalo criado pela API; a definição pela interface não foi testada |

**As fontes conferidas pelo juiz na v0.3 e na v0.4** (documentação oficial, lida em 2026-11-11):

| ID | Fonte | O que diz |
|---|---|---|
| F-01 | `obsidian.d.ts` (repositório `obsidianmd/obsidian-api`) | `App.loadLocalStorage` e `App.saveLocalStorage` são públicos desde a 1.8.7, "vault-specific" (VIS-01). O `TextFileView` guarda o texto em `data` e grava ao fechar; o `requestSave` grava com 2 s de atraso (ARQ-03). O `FileView` é a vista de um arquivo sem texto em memória. O `registerExtensions` não diz o que acontece com uma extensão já registrada (PC-05). O `on('modify')` do `Vault` não diz se vale para uma mudança feita por fora (ARQ-04). O `Plugin.onExternalSettingsChange` (1.5.7) avisa quando o `data.json` muda no disco por fora (VIS-04). O Bases aceita vistas novas de um plugin (`registerBasesView`, 1.10.0), mas **não aceita uma fonte de dados**: cada linha do Bases é um `TFile` |
| F-02 | Documentação do HyperFormula (3.5.0) | Calcula com o `Number` do JavaScript e arredonda a saída a 10 algarismos (`precisionRounding`); `precisionEpsilon` (1e-13) zera somas e subtrações quase nulas, como o LibreOffice. Licença GPLv3 ou comercial. Nomes de função localizados: há `ptPT`, **não há `ptBR`** (um pacote próprio é possível). **Não tem referências estruturadas** ("Tables"), as da FOR-05 |
| F-03 | Documentação da SheetJS Community Edition (0.20.3) | Licença Apache 2.0. Lê e grava `.xlsx` e `.ods`, com as fórmulas como texto, sempre com os nomes em inglês e `,`; **não calcula as fórmulas**. A versão atual só está no CDN da SheetJS: o registro público do `npm` parou na 0.18.5 |
| F-04 | Ajuda oficial do Obsidian (páginas do Bases, dos links, dos embutidos e dos Modelos, lidas na v0.4) | No Bases, `this` aponta as propriedades da **nota que embute** a base (`this.file.name`; `author == this`). As vistas do Bases são tabela, lista, cartões, kanban (1.14) e mapa; o agrupamento é por uma propriedade só. Os resumos padrão (soma, média, mínimo, máximo, vazios, preenchidos, únicos…) correm sobre o resultado da vista. Uma base embutida escolhe a vista pelo subcaminho: `![[Arquivo.base#Vista]]`. O identificador de bloco (`^id`) só aceita letras latinas, números e hífens. O plugin Modelos só tem `{{title}}`, `{{date}}` e `{{time}}`: **não existe `{{propriedade}}` no Obsidian** |
| F-05 | `obsidian.d.ts`, segunda leitura (v0.4) | O `View` tem `setEphemeralState`, e o `openLinkText` recebe um `OpenViewState` com `eState`, mas **a API não documenta como o subcaminho de um link (`[[x.csv#algo]]`) chega à vista** de um arquivo que não é Markdown: `medir`. **Não há API para pôr conteúdo na busca global do Obsidian.** As vistas de cartões e de tabela do Bases **não** são exportadas para plugins. Há `registerObsidianProtocolHandler` (`obsidian://`) e `registerHoverLinkSource` (a prévia ao passar o mouse) |

### 0.6 Curadoria do documento (para o juiz)

- Ao consolidar, cada item tocado ganha uma linha "**Consolidado na v0.x (Revisor X, persona):** …", com o que foi acolhido, o que foi rejeitado e por quê.
- Um item novo acolhido ganha um ID definitivo na seção certa, e a linha diz de que `NOVO-n` veio.
- Uma objeção testável só entra depois de testada; o teste fica descrito no item.
- Toda versão ganha uma linha no histórico (seção 20).

### 0.7 Pedidos para esta rodada (rodada 5)

- **A S-16:** o LibreOffice não calcula as referências estruturadas. Opine sobre a decisão da FOR-05 (a forma estruturada dentro do tabularium, traduzida para `A1` na exportação). Se souber de um jeito de fazê-lo calcular, diga qual, para a S-16 ser repetida.

- **Opine sobre os consolidados da rodada 3** (linhas "Consolidado na v0.5"): a mudança de posição do juiz na SIN-05 (a reversão), os pedidos de leitura incremental (PF-07) e os rejeitados (o oráculo do script na tela, os hashes no `data.json`).
- **As sondagens S-14 e S-15.** O incisa nunca arredonda, mas a grade não sabe o texto gravado (G-167); não há leitura de uma parte do arquivo (G-162).

- **Opine sobre os consolidados da rodada 2** (linhas "Consolidado na v0.4"), sobretudo os rejeitados: os padrões de "texto que parece número" (R-04), a junção automática da configuração por seção (VIS-04), o `{{propriedade}}` no bloco embutido (EMB-01) e a busca global (PC-15).
- **As sondagens S-10 a S-13 e as fontes F-04 e F-05.** O cabeçalho trocado por fora recria uma coluna em silêncio (R-03, G-166); o subcaminho de um link para um CSV não é documentado (F-05).

Os pedidos das rodadas anteriores, que continuam valendo:

- **Opine sobre os consolidados da rodada 1** (linhas "Consolidado na v0.3"), sobretudo onde o juiz rejeitou uma proposta do revisor: a AST como forma guardada da fórmula (FOR-03), a precisão decimal exata (VAL-06) e o perfil de entrada por arquivo (VAL-02).
- **As sondagens S-01 a S-08 e as fontes F-01 a F-03 (seção 0.5) mudaram o desenho.** O undo do incisa é por arquivo (SIN-05); o HyperFormula não tem referências estruturadas (ARQ-09, FOR-05); o LibreOffice não calcula como o JavaScript (VAL-06). Proponha caminhos.
- **O que continua valendo da rodada 1:**

- **O que vem de graça (seção 18) e o que ninguém está discutindo** são o pedido número um do autor (DEC-25). Toda resposta deve trazer pelo menos um `NOVO-n` desse tipo.
- **O desempenho num CSV grande (PF-07)** é o maior risco medido até agora: com 30 mil linhas, editar uma célula leva 11 s. O autor não quer limite de tamanho (DEC-29).
- **Conteste as regras invioláveis (seção 4):** elas ainda são `proposto`. Uma regra fraca agora vira dívida para sempre.
- **Procure as fronteiras erradas (seção 7):** o que o tabularium está assumindo que deveria ser do incisa, e o contrário.
- **As fórmulas (seção 11) e a sincronização (seção 14)** são as partes menos maduras e as mais arriscadas.
- **A sua persona é a lente:** o que ela faria no primeiro dia, no primeiro mês, e o que a faria voltar ao LibreOffice.

### 0.8 Como a discussão converge

- Cada rodada gera uma versão nova. O juiz consolida as respostas, testa as objeções testáveis e marca, em cada item, o que foi acolhido, o que foi rejeitado e por quê.
- **A revisão seguinte opina sobre os palpites anteriores**, item a item, e traz os seus.
- **Um item converge** quando passa **duas rodadas seguidas**, com revisores de famílias diferentes, sem objeção nova nem proposta nova que o juiz acolha. O juiz o marca `convergido` e o leva ao autor.
- **A discussão termina** quando todo item está `aceito`, `rejeitado`, `adiado` ou `medir`. O que é `medir` vai para um protótipo: um número resolve o que nenhuma rodada resolve.
- **O protótipo manda mais que o consenso:** numa questão mensurável, um experimento reprodutível vale mais que qualquer número de concordâncias. A contagem de revisores não é uma votação.

---

## 1. VISÃO

O tabularium abre os arquivos `.csv` da vault do Obsidian **dentro do Obsidian**, numa grade que se edita e se consulta como uma planilha, e faz com os CSVs o que o Bases, o recurso nativo do Obsidian, faz com as notas: vistas, filtros, ordenação, fórmulas e resumos.

**Por que existe.** No ecossistema do Alfred, um CSV é uma **coleção de itens sem corpo**: notas que não precisam da burocracia de um arquivo `.md` cada, só com os campos (o equivalente ao front-matter). O Alfred grava nesses CSVs pelo incisa (agenda, compras, registros do dia a dia). O Obsidian não abre CSV: a pessoa precisa sair para o LibreOffice. As duas dores, na ordem do autor (DEC-03):

1. **Ter de sair do Obsidian.** Tudo concentrado num ponto só; navegar dentro da própria aplicação é o que mais importa.
2. **O LibreOffice estragando os dados.** Ao salvar com as opções padrão em pt-BR, ele apaga zeros à esquerda (`001` vira `1`) e lê `1.500` como mil e quinhentos.

**O que o tabularium é:** a apresentação e a edição. **O que ele não é:** um leitor ou gravador de CSV. A forma do arquivo, a gravação segura, o undo e o histórico são do incisa, que o tabularium chama pelo protocolo (R-02, DEC-18).

**O que o diferencia dos plugins de CSV que já existem** (Rich CSV, Table CSV, CSV Table e o Tabula, na loja do Obsidian; verificar o que cada um faz): nenhum byte fora da célula editada muda; a gravação respeita a trava que o Alfred também usa; nada é gravado por cima de uma mudança que a grade não viu; cada edição tem undo e fica no histórico, com quem a fez.

**O nome.** O Tabularium era o arquivo de Roma onde ficavam as *tabulae*, os registros públicos (DEC-01).

---

## 2. AMBIENTE (restrições reais)

| O quê | Situação | Fonte |
|---|---|---|
| Obsidian | 1.14.5, instalado como **Flatpak** (`md.obsidian.Obsidian`), com acesso à pasta pessoal e sem `flatpak-spawn --host` | sondagem do juiz, 2026-11-11 |
| incisa dentro do Flatpak | roda: `incisa --manifest` respondeu de dentro da caixa de areia do Obsidian (incisa 1.99.0, contrato 1) | sondagem do juiz, 2026-11-11 |
| Custo de uma chamada ao incisa | cerca de 170 ms por `incisa --protocol` num CSV pequeno, quase tudo a partida do Python; **cresce com o tamanho do CSV** (tabela abaixo) | sondagem do juiz, 2026-11-11, fora do Flatpak, Celeron N4020 |
| Máquinas | **todas as máquinas em que o ecossistema do Alfred roda** (DEC-28). A mais fraca medida é o Celeron N4020 (2 núcleos, 3,7 GB de RAM); a do Alfred é um i5 650, sem AVX. Linux | DEC-28; catálogo do Alfred |
| Tamanho dos CSVs | **sem limite** (DEC-29) | DEC-29 |
| Sincronização | Syncthing entre as máquinas, com o `.obsidian` junto; backup no MEGA | DEC-14 |
| Rede | offline; nada depende de rede | regra do ecossistema |
| Usuário | um só, de uso pessoal | DEC-15 |
| Plataforma | só desktop na v1; o celular é a v2 | R-07, DEC-15 |
| Ferramentas | Node 22.22.1, sem `npm` na máquina (verificar a cadeia de construção, ARQ-07) | sondagem do juiz, 2026-11-11 |
| LibreOffice | 26.8.1.1, em Flatpak; roda sem interface (`--headless`) e serve de referência para as fórmulas (GRA-09) | sondagem do juiz, 2026-11-11 |

**O incisa num CSV grande** (sondagem do juiz, 2026-11-11, Celeron N4020, fora do Flatpak, CSV de 5 colunas gerado por script, estado do incisa numa pasta temporária):

| Linhas | `record.query` (tudo) | `record.edit` de uma linha | Memória do processo |
|---|---|---|---|
| 1.000 | 0,38 s | 0,58 s | 27 MB |
| 5.000 | 0,97 s | 1,85 s | 37 MB |
| 30.000 | 5,29 s | 11,24 s | 91 MB |

Com 30 mil linhas, o `record.query` com `limit: 100` levou 4,91 s, e o `record.aggregate` (`avg`), 5,63 s; o JSON da consulta inteira tem 7,4 MB. O tempo cresce de forma linear: cada pedido lê e analisa o arquivo inteiro. Ver o PF-07.

---

## 3. O ECOSSISTEMA (vale acima deste diário)

### 3.1 O Alfred e o contrato

O Alfred é o assistente pessoal do Stein: entende frases em português, confirma e chama as aplicações, que fazem o trabalho. As aplicações falam entre si **só pelo protocolo** (um JSON pela entrada padrão, um JSON pela saída), nunca importando o código umas das outras. O contrato está em `~/dev/alfred/docs/02-contrato-alfred-aplicacoes.md`.

O tabularium **não é chamado pelo Alfred**: ele é um cliente do incisa, como o Alfred. Do contrato, vale para ele o lado de quem chama: o envelope (`contract_version`, `request_id`, `caller`, `capability`, `params`), o `caller` próprio (`tabularium`), o `ref` e o `hash` de cada item, a recusa `divergence` quando o item mudou, e a autoria do undo (desfazer a operação de outro chamador é recusado com `authorship`).

Regras do ecossistema que valem aqui:
- **Nenhuma língua presa ao código:** os textos da interface, os nomes das funções de fórmula e os meses e dias das séries vêm de arquivos de locale.
- **Nada de domínio no código:** o tabularium não sabe o que é "agenda" ou "compras".
- **Recusar em vez de adivinhar:** diante de ambiguidade, a aplicação recusa com o motivo; nunca corrige em silêncio.

### 3.2 O incisa: o que ele oferece e o que ele não faz

O incisa lê e grava, de forma exata, um `.md` ou um `.csv` da vault por invocação. Ele é o guardião das regras do CSV no ecossistema (RFC 4180, só UTF-8, separador decidido pelo parser, quebras de linha e BOM preservados, nenhum byte fora da região alterada muda). A especificação dele é a fonte da verdade (`~/dev/incisa/docs/especificacao.md`, seções 4.2 e 9.2).

**Como o incisa vê um CSV:** uma **coleção**, como uma pasta de notas. Cada linha é um item sem corpo; a coluna `@document-title`, quando existe, é o nome do item. Todo valor é texto; uma lista vai na célula em JSON (`["a","b"]`). Cada item tem um `ref` (`/vault/Compras.csv/Pão`, para a linha com nome, ou `/vault/Compras.csv:12`, para a sem nome) e um `hash` do texto da linha.

**Capacidades que interessam ao tabularium** (manifesto do incisa 1.99.0):

| Capacidade | O que faz |
|---|---|
| `collection.fields` | as colunas, na ordem do cabeçalho |
| `record.query` | os itens, com `where` (filtros `eq`, `ne`, `contains`, `gt`, `lt`, `gte`, `lte`, `exists`), `sort`, `limit` e `fields` |
| `record.aggregate` | `sum`, `count`, `avg`, `median`, `min`, `max`, `count_distinct`, com `where` e `group_by` |
| `record.add` | uma linha nova; ou, numa pasta, um CSV vazio novo |
| `record.edit` | muda células de uma linha (`set`, `unset`, `add`, `remove` numa lista), com o hash; ou de várias linhas com `where` + `all`, **o mesmo valor em todas**; devolve o hash novo |
| `record.delete` | apaga uma linha, ou várias com `where` + `all` |
| `record.rename` | troca o nome de uma linha ou de um CSV; corrige os links `[[Compras.csv]]` da vault |
| `op.undo`, `op.redo`, `op.history` | desfaz, refaz e lista as operações, com a autoria |
| `request.status` | o desfecho de um pedido cuja resposta se perdeu |
| `dry_run` (em toda gravação) | a prévia, sem gravar |

**O que o incisa não faz hoje** (limites que o desenho do tabularium precisa respeitar ou pedir):

- **L-1:** um processo por pedido, cerca de 170 ms cada (seção 2).
- **L-2:** não grava valores diferentes em várias linhas numa operação só. O pedido já foi decidido (DEC-17) e está no livro geral para o incisa.
- **L-3:** uma coluna vazia não existe: a coluna nasce com o primeiro valor e some quando perde o último.
- **L-4:** uma coluna nova vai para o fim do cabeçalho; não há posição.
- **L-5:** não reordena linhas nem colunas no arquivo.
- **L-6:** só UTF-8. Um CSV com quebras de linha misturadas ou com nomes de coluna repetidos fica só para leitura; um com número diferente de campos por linha é recusado.
- **L-7:** não converte valores: grava o texto que recebe, e um número segue o formato da coluna.

### 3.3 O Obsidian

- **O Obsidian é soberano nas regras dele.** O tabularium pode fazer mais que o Obsidian, nunca contradizê-lo. Um link do Obsidian é `[[Compras.csv]]`; **não existe link para uma linha** (`[[Compras.csv/Pão]]` não é um link do Obsidian), e o tabularium não inventa um.
- **O Obsidian não abre CSV.** A opção "Detectar todas as extensões de arquivo" só lista o arquivo; o clique o abre no programa padrão do sistema. Um plugin que registra a extensão `csv` faz o Obsidian listá-lo e vigiá-lo (verificar como o Obsidian trata dois plugins que registram a mesma extensão, PC-05).
- **O Bases** (nativo desde a 1.9) é o modelo: vistas sobre as propriedades das notas, com filtros, ordenação, fórmulas e resumos. O tabularium espelha o Bases para os CSVs (DEC-05). Não há compromisso público do Obsidian de o Bases ler CSV (busca do juiz, 2026-11-11; verificar o roteiro). Se um dia ler, o tabularium perde o sentido, e isso é aceito com festa (DEC-24).
- **O Bases não aceita uma fonte de dados de um plugin** (F-01, conferido na v0.3): um plugin pode registrar uma vista nova do Bases (`registerBasesView`, 1.10.0), mas cada linha do Bases é um arquivo (`BasesEntry.file: TFile`). Mostrar as linhas de um CSV dentro do próprio Bases não é possível pela API pública. O tabularium espelha o Bases; não o estende.

---

## 4. REGRAS INVIOLÁVEIS

Todas estão `proposto`, aguardando o Stein. Conteste-as (seção 0.7).

### R-01 — O arquivo é a verdade
O tabularium não guarda cópia dos dados que valha mais que o arquivo. O que a grade mostra é o que o incisa leu; o que a grade tem e o arquivo não tem (uma coluna de intenção, DEC-19; uma fórmula, DEC-22) é configuração do tabularium, nunca dado.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido. A regra passa a separar três coisas: o **dado** (o CSV, do incisa); a **configuração** (vistas, fórmulas, tipos corrigidos, colunas de intenção, no `data.json`); o **estado de passagem** (o rascunho, a leitura em memória, a seleção). A configuração não é dado, mas perdê-la custa trabalho. Por isso, o `data.json` ganha uma versão de esquema, uma cópia antes de cada migração, e uma configuração ilegível é mostrada como erro, nunca trocada em silêncio por uma vazia (**decidido (juiz)**). A grade distingue à vista o valor lido do arquivo do valor calculado (coluna de fórmula e rodapé com outro fundo).
**Consolidado na v0.4 (Qwen, colecionadora):** acolhidos dois reparos. **Decidido (juiz):** (1) a tela do erro de configuração oferece "restaurar da cópia anterior", e não só o aviso; (2) a validação é por entrada (cada CSV, cada vista, cada fórmula): uma entrada ilegível fica de quarentena, com o aviso, e as outras carregam. A separação em três arquivos foi descartada pela própria revisora (três conflitos possíveis no Syncthing em vez de um).
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhido: todo rascunho guarda o hash da linha e os campos de quando nasceu (os três lados da SIN-02 já pedem isso); ao reabrir, se a linha mudou, o rascunho aparece como "de uma versão anterior", sem tentar a gravação que seria recusada.
**Consolidado na v0.6 (Grok, veterana do Excel):** a dúvida do revisor (uma configuração restaurada que cita colunas renomeadas) já tem resposta na FOR-01: a referência que não resolve mostra `#REF!` e nunca some; a pessoa a corrige pelo "apontar para outra coluna" da GRD-11.

### R-02 — Toda leitura e toda gravação passam pelo incisa
O tabularium não tem regra própria de CSV: não lê nem grava bytes de um `.csv`. Se uma necessidade do tabularium exige gravar, ela é pedida ao incisa (DEC-18).
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido, como consequência explícita: a leitura em memória é **derivada** de uma resposta do incisa, descartável, e nunca vale mais que o arquivo. Para saber se ela ainda é a do arquivo, a resposta precisa dizer de que versão do arquivo é. A S-01 mostrou que o `record.query` não traz o hash do arquivo inteiro: o pedido vai ao incisa (G-163). Até lá, a leitura é invalidada pelo evento do Obsidian (ARQ-04).
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhido: a leitura em memória precisa saber se o arquivo só **cresceu** (linhas no fim) para pedir só a cauda. A S-15 mostrou que o `record.query` não tem `offset`. **Pedidos ao incisa:** o estado barato do arquivo (G-163, item 3) e a leitura da cauda a partir de uma linha conhecida, conferida pelo hash dela e não só pelo número, porque o número mente se uma linha acima sair (G-162). **Vem de graça do Obsidian:** o `TFile.stat` dá o tamanho e a data do arquivo sem ler o conteúdo; o tamanho que só cresce é o sinal para pedir a cauda. Ler a data e o tamanho não é ler o CSV, então não fere esta regra.
**Consolidado na v0.6 (Grok, veterana do Excel):** o revisor pergunta se o tamanho basta para decidir que o arquivo "só cresceu", e se o Syncthing pode trocá-lo por uma versão antiga. Não basta, e por isso a cauda só é pedida quando o hash do cabeçalho e o da última linha conhecida continuam iguais (G-162, G-163); qualquer outra diferença é releitura inteira.

### R-03 — Nunca gravar por cima de uma mudança que o tabularium não viu
Toda edição leva o `hash` da linha como o tabularium a viu. Se a linha mudou (o Alfred, a sincronização, o LibreOffice), o incisa recusa com `divergence`, e o tabularium nunca repete a gravação às cegas.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** em parte.
- **Acolhido:** o lote é tudo ou nada, com a recusa apontando a célula (já está no pedido do lote, G-158, agora com esse detalhe).
- **Rejeitado:** exigir em toda edição o hash do arquivo inteiro. Cada linha nova que o Alfred grava mudaria esse hash, e toda edição da pessoa seria recusada sem que a linha dela tivesse mudado. O hash da linha é a granularidade certa para gravar; o hash do arquivo serve para saber se a leitura em memória está velha (R-02, G-163).
- **A pergunta que fica:** o hash da linha não protege contra uma troca do cabeçalho (uma coluna renomeada por fora entre a leitura e a gravação). O incisa grava pelo nome da coluna; se ela não existe mais, o `set` cria uma coluna nova. A grade evita o caso ao reler quando o arquivo muda (ARQ-04); a proteção completa seria o hash do arquivo como condição opcional, que o incisa já aceita em outras capacidades (D-344 do incisa). Fica para a rodada 2.
**Consolidado na v0.4 (Qwen, colecionadora):** a revisora levantou o mesmo buraco com um caso concreto, e a **S-10 o confirmou**: com a coluna `generos` renomeada para `tags` no LibreOffice, a edição de uma célula de `generos` foi gravada e recriou a coluna `generos` no fim, em silêncio. A correção proposta (mandar o hash do arquivo) não existe no `record.edit` (S-10), e o hash do arquivo inteiro em toda edição já foi rejeitado acima. **Decidido (juiz):** pedir ao incisa uma condição sobre o **cabeçalho**: o `record.edit` recebe as colunas que quem chama leu e recusa se o cabeçalho mudou; uma coluna nova continua possível quando é pedida de propósito (a coluna de intenção, DEC-19). Pedido G-166. A recusa leva ao aviso de esquema (GRD-11).
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhido: a condição é a lista de colunas inteira, na ordem (cobre a renomeada, a a mais e a a menos); um script que só acrescenta linhas nunca é recusado por ela. Acrescentado ao G-166.

### R-04 — Conversão só pelo locale declarado; nunca adivinhar
A tela pode formatar um valor pelo locale de exibição (DEC-08). A entrada (digitar, colar, preencher) é interpretada **só** pelo locale configurado e gravada no formato da coluna, de forma determinística. O que não cabe no locale nem na coluna é recusado, com o motivo; nunca é adivinhado. O que a pessoa vê depois de gravar é o que está no arquivo.
**Status:** proposto (reescrito pelo PC-08).
**Consolidado na v0.3 (GPT, contador):** acolhido. Quatro coisas independentes: o locale de entrada, o locale de exibição, o tipo da coluna (VAL-01) e o texto guardado no arquivo (do incisa, L-7). A inferência de tipo nunca autoriza uma conversão: `0012` continua `0012`. **Decidido (juiz):**
- um serviço só, o `ValueCodec`, interpreta, valida, formata e produz o texto canônico para digitar, colar e preencher (FRO-02), para não nascerem três regras;
- a entrada é lida por uma gramática estrita por locale, que recusa o agrupamento de milhar malformado (`1.50.0`); o `Intl.NumberFormat` só formata, porque não interpreta texto;
- o número da entrada nunca passa pelo `Number` do JavaScript: vai de texto a texto canônico.
**Consolidado na v0.4 (Qwen, colecionadora):** em parte.
- **Rejeitado:** uma lista de padrões de "texto que parece número" (ISBN, CPF, CEP, código de barras). É conhecimento de domínio no código (R-06), e a regra do zero à esquerda (VAL-01) e a correção da pessoa já cobrem o caso. O ISBN com hífens já é texto.
- **Ponto cego achado pelo juiz a partir do exemplo dela:** um ISBN só de dígitos (`9788535914849`) é inferido como número, e a tela o mostraria como `9.788.535.914.849`; um código de 17 dígitos passaria do limite do `Number` do JavaScript (2^53) e mostraria outros dígitos. **Decidido (juiz):** a exibição de um número também trabalha sobre o texto, nunca pelo `Number`; um inteiro é mostrado como está escrito, e o separador de milhar só entra numa coluna com casas decimais (a de dinheiro).
**Consolidado na v0.5 (DeepSeek, pesquisador):** o revisor temeu que o "formato da coluna" arredondasse `0.4237` para `0.42` em silêncio. A S-14 mostrou que não: o incisa completa as casas, mas nunca arredonda (D-331). O que sobra é outra coisa: depois de gravar `0.4`, o arquivo tem `0.40`, e a grade só sabe disso relendo. Pedido G-167 (a linha gravada na resposta). Até lá, a célula gravada é mostrada como enviada e corrigida na releitura do `modify`.
**Consolidado na v0.6 (Grok, veterana do Excel):** **decidido (juiz):** quando o texto gravado difere do digitado (`0.4` gravado como `0.40`, S-14), a célula fica marcada por um instante, e o valor do arquivo está a um atalho (VAL-01). Depende de a grade saber o texto gravado (G-167).

### R-05 — O tabularium apresenta; o incisa guarda
O que é regra do arquivo (a forma, a gravação, o undo, o histórico) é do incisa. O que é da vista, sobre o que já foi lido, é do tabularium: filtrar, ordenar, calcular as fórmulas. Nas fórmulas, a semântica é a do LibreOffice (DEC-26).
**Status:** proposto.
**Revisto na v0.2 (juiz):** na v0.1, a regra mandava pedir ao incisa o filtro, a ordem e a agregação. Com a medição do PF-07, isso é inviável: 5 s por filtro num CSV de 30 mil linhas. E o rodapé precisa dar o mesmo número que o LibreOffice daria para a mesma fórmula (DEC-26), não o do incisa (PC-13).
**Consolidado na v0.3 (GPT, contador):** acolhido. "O resultado do LibreOffice" precisa dizer **sobre quais linhas**. **Decidido (juiz), pela DEC-26:** a semântica é a do LibreOffice com filtro automático: `SOMA` conta todas as linhas da coleção, inclusive as que o filtro esconde; `SUBTOTAL` conta só as visíveis. O rodapé mostra, ao lado do valor, o escopo e o número de linhas consideradas ("128 de 30.000 linhas"), para a pessoa nunca confundir o total do filtro com o total do arquivo. Verificar no LibreOffice 26.8 a semântica exata de cada função com linhas filtradas (GRA-09).
**Consolidado na v0.4 (Qwen, colecionadora):** a S-13 confirmou a semântica (`SOMA` 60, `SUBTOTAL` 40). A revisora pede que a pessoa não precise saber qual fórmula usar. **Decidido (juiz):** o rodapé tem duas coisas. O **resumo** (sem fórmula escrita, como os resumos padrão do Bases: soma, média, mínimo, máximo, vazios, preenchidos, únicos) corre sobre as linhas visíveis, como no Bases (F-04), com um clique para o total do arquivo. A **fórmula** escrita pela pessoa segue o LibreOffice.
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhido em parte. **Decidido (juiz):** o rodapé diz a hora da leitura e, quando o arquivo muda por fora, marca o número como "desatualizado" até a releitura; nunca o esconde, nunca o recalcula sobre uma leitura velha sem dizer. O hash curto do arquivo entra quando o incisa o der (G-163). O "copiar com procedência" é a GRA-12.

### R-06 — Nada de domínio no código
O tabularium não conhece nenhum CSV, coluna ou uso em particular.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido. A regra vale também para o nome das colunas: nenhuma heurística dá sentido a uma coluna pelo nome (`valor`, `data`, `cpf`). O tipo vem dos valores (VAL-01) ou da correção da pessoa.
**Consolidado na v0.4 (Qwen, colecionadora):** a dúvida dela sobre o `@` foi respondida pela S-11: todo campo começado em `@` é reservado ao incisa; o tabularium só reconhece o `@document-title`, que é regra do arquivo, não de domínio.

### R-07 — A v1 é só desktop
O manifesto do plugin declara `isDesktopOnly: true`. O celular é a v2 (P-01).
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido. Desktop não quer dizer máquina forte: o que vale é o Celeron e o i5 sem AVX (DEC-28). **Decidido (juiz):** só dependências em JavaScript puro, sem módulo nativo, e o teste é o do pacote final instalado, não o do ambiente de desenvolvimento.

---

## 5. DECISÕES DO AUTOR

Todas de 2026-11-11, `aceito`.

### DEC-01 — O nome é tabularium
O arquivo de Roma onde ficavam as *tabulae*. O nome "tabula", a primeira escolha, já é de um plugin de CSV na loja do Obsidian. Verificar se o `id` `tabularium` está livre antes de publicar (P-02).

### DEC-02 — Um plugin do Obsidian, cliente do incisa
O tabularium usa o incisa pelo protocolo, em vez de ter regras próprias de CSV. Ele não é chamado pelo Alfred.

### DEC-03 — As dores, em ordem
1. Ter de sair do Obsidian; navegar dentro da própria aplicação.
2. O LibreOffice estragando os dados.

No ecossistema, um CSV é uma coleção de itens sem corpo, só com campos.

### DEC-04 — Editor e visualizador
O tabularium edita e consulta. As fórmulas não fazem parte do CSV, mas fazem parte da aplicação (DEC-22).

### DEC-05 — Espelhar o Bases
O que o Bases faz com as notas, o tabularium faz com os CSVs.

### DEC-06 — O bloco embutido é só leitura
Um bloco numa nota mostra uma tabela de um CSV, só para ler, com um atalho para abrir o editor (EMB-01).

### DEC-07 — Os tipos de coluna: inferência, com a correção da pessoa
O tabularium infere o tipo de cada coluna; a pessoa corrige explicitamente quando a inferência erra. A forma da inferência é a VAL-01.

### DEC-08 — O arquivo guarda o que o incisa guarda; a tela segue o locale
O valor fica no arquivo como o incisa o lê e grava. O tabularium tem uma configuração de locale para mostrar números e datas como a pessoa está acostumada (`1.500,00`, `11/11/2026`).

### DEC-09 — Listas na célula como etiquetas
Uma célula com uma lista (JSON, no arquivo) aparece como etiquetas clicáveis.

### DEC-10 — Ordenar é vista; o tabularium lembra a ordem
O incisa não guarda ordem, porque apresentação não é dele. O tabularium lembra a ordem de linhas e colunas que a pessoa escolheu, sem reescrever o arquivo. A ordem de linhas é uma regra de ordenação (DEC-30).
**Consolidado na v0.4 (Qwen, colecionadora):** a revisora quer a ordem "na mão" (os favoritos no topo) e propôs uma coluna `@ordem`. A S-11 a recusa: o `@` é do incisa. **Vem de graça com a DEC-30:** a pessoa cria uma coluna comum (`ordem`, `prioridade`), com os números que quiser, e a regra da vista ordena por ela. É dado da pessoa, que o Alfred e o LibreOffice veem e entendem, e não uma coluna técnica.
**Consolidado na v0.6 (Grok, veterana do Excel):** **decidido (juiz):** uma regra de ordenação que cita uma coluna que sumiu do arquivo não dá erro na grade: a vista mostra a ordem do arquivo, avisa qual regra parou e oferece "apontar para outra coluna" (GRD-11).

### DEC-11 — Onde ficam as configurações
O que é da vault (vistas, ordem, tipos corrigidos, colunas de intenção, fórmulas) fica no `data.json` do plugin, que viaja com o `.obsidian` pelo Syncthing. O que é de cada máquina (o caminho do `incisa`) fica no armazenamento local do Obsidian, por aparelho.

### DEC-12 — Criar um CSV novo, zerado
Como no Excel: um CSV vazio, sem modelo pré-definido.

### DEC-13 — Preencher para baixo e colar de outras planilhas
A alça de preencher para baixo, com números e datas em sequência. Colar colunas copiadas do LibreOffice e do Excel.

### DEC-14 — Sincronização
O MEGA é o backup; o Syncthing sincroniza as máquinas, com o `.obsidian` junto.

### DEC-15 — A loja e o celular ficam para a v2
Uso pessoal na v1.

### DEC-16 — Teclado primeiro
A v1 se usa toda pelo teclado; o mouse vem logo em seguida.

### DEC-17 — A gravação em lote é do incisa
Colar ou preencher muitas células vira **um** pedido ao incisa, com valores diferentes por linha, e um undo só. O pedido está no livro geral, na seção do incisa.
**Consolidado na v0.3 (GPT, contador):** o pedido G-158 ganhou os detalhes: tudo ou nada; a recusa aponta cada célula; o mesmo `request_id` não grava duas vezes; o `dry_run` passa pelas mesmas conferências. O incisa já tem a forma para apagar várias linhas (`record.delete` com `refs`, D-357 do incisa): o lote de edição pode seguir o mesmo desenho.

### DEC-18 — A fronteira
Tudo o que grava o arquivo é do incisa, mesmo que só o tabularium precise. Tudo o que só lê ou mostra é do tabularium, a menos que o Alfred também precise.
**Contestada na v0.3 (GPT, contador):** a regra seria ampla demais para um arquivo **derivado**: um `.xlsx` ou `.ods` exportado para fora da coleção, que ninguém edita na grade (FOR-07). A proposta: o CSV da vault, a conversão dele, o histórico e o undo continuam do incisa; a exportação de um arquivo derivado seria do tabularium. Opinião do juiz: o argumento é bom, porque o incisa não conhece outros formatos e não deveria aprender um formato de planilha só para isso. É uma regra do autor: vai a ele como a Q-08. **Decidido pelo Stein na DEC-32:** exceção para o arquivo derivado.

### DEC-19 — A coluna de intenção
Uma coluna criada na grade, ainda vazia, não existe para o incisa. O tabularium guarda a intenção ("a pessoa quer uma coluna aqui") e a mostra toda vez que o CSV é aberto. A coluna se solidifica no arquivo quando recebe o primeiro valor. Para o Alfred, nada muda.

### DEC-20 — O aviso do LibreOffice aberto
Quando existe o `.~lock.<nome>.csv#` ao lado do CSV, o tabularium avisa que o LibreOffice está com o arquivo aberto.
**Comentado na v0.3 (GPT, contador):** a trava do LibreOffice é um indício, não uma proteção; a proteção é o hash. O revisor propõe ir além do aviso: a grade fica só para leitura enquanto a trava existir, com a opção de editar assim mesmo. Muda a DEC-20: vai ao autor (Q-09). **Decidido pelo Stein na DEC-31:** só leitura, com "editar assim mesmo".

### DEC-21 — A atualização ao vivo
Uma mudança feita por fora (o Alfred, a sincronização) aparece na grade quase na hora, como o Obsidian já faz com as notas.
**Comentado na v0.3 (GPT, contador):** a forma está na ARQ-04.

### DEC-22 — As fórmulas
- **Por linha:** o tabularium acrescenta uma coluna no fim, que é só dele, onde funcionam as fórmulas de cada linha.
- **Por coluna:** acrescenta uma linha no fim, o rodapé, onde funcionam as fórmulas de cada coluna.
- **Sintaxe:** a do LibreOffice.
- **Fora do arquivo:** as fórmulas e os resultados não vão para o CSV.

**Comentado na v0.3 (GPT, contador):** a forma está na R-01 (a configuração com versão e cópia), na R-05 (o escopo do rodapé) e na FOR-06 (exportar e importar as configurações).

### DEC-23 — A dependência entre linhas é visual
Quando uma linha depende de outra, a necessidade é **ver** várias linhas ao mesmo tempo, não uma regra de lógica entre elas.
**Contestada na v0.4 (Qwen, colecionadora):** a revisora quer ligar a nota da resenha à linha do catálogo (`[[Livros.csv#^o-nome-da-rosa]]`), e chama isso de link para a linha. É o item número um dela. Mexe na DEC-23 e na PC-03 (o Obsidian não tem link para linha, e o tabularium não inventa um): vai ao autor como a Q-14, com os fatos da PC-03. **Decidido pelo Stein na DEC-36:** a DEC-23 continua.

### DEC-24 — O tabularium tapa um buraco do Obsidian
Se o Bases passar a trabalhar com CSV, o tabularium se torna obsoleto, e isso é bom.

### DEC-25 — O autor decide o negócio; o juiz decide a técnica
O autor fica nas regras de negócio, no que o cliente quer e nas regras invioláveis. As escolhas técnicas são do juiz: o mais fácil, o mais leve e o que melhor atenda, registradas como `decidido (juiz)`. O foco do juiz e dos revisores é o desempenho, as estratégias de implementação, os pontos fracos e cegos, o que não está sendo discutido e as ferramentas que vêm de graça com o que já está sendo feito.

### DEC-26 — A sintaxe usual, nunca uma inventada
Para as fórmulas e as referências entre planilhas, o tabularium usa a sintaxe que o LibreOffice, o Excel e as outras planilhas já usam, para ser compatível com elas, pelo menos na conversão para um formato que essas ferramentas aceitam. O tabularium trabalha sempre com o que já é usado e funciona, e não inventa sintaxe.
**Comentado na v0.3 (GPT, contador):** a compatibilidade prometida é a de resultado, medida contra o LibreOffice (GRA-09), num subconjunto de funções declarado; uma função fora do subconjunto é recusada com o motivo, nunca calculada errado. A pergunta do revisor ao autor (exatidão decimal ou o resultado do LibreOffice?) já está respondida por esta decisão: o resultado do LibreOffice. A S-07 mostrou que, nas contas de dinheiro testadas, o LibreOffice dá o número exato (VAL-06).

### DEC-27 — O CSV que o incisa não entende
Se o arquivo puder ser aberto e convertido para o que o incisa entende, ótimo. Senão, ele abre só para leitura, ou dá erro, conforme a estrutura dele. Pela DEC-18, a conversão grava, logo é do incisa.
**Comentado na v0.3 (GPT, contador):** a forma está na FRO-03.

### DEC-28 — Todas as máquinas do ecossistema
O tabularium roda em todas as máquinas em que o ecossistema do Alfred roda.

### DEC-29 — Sem limite de tamanho
O tabularium não cria regra que limite o tamanho de um CSV. Um CSV grande precisa continuar usável; como, é um problema de desempenho (PF-07), não uma regra.
**Comentado na v0.3 (GPT, contador):** acolhido: "sem limite" não quer dizer "qualquer espera". **Decidido (juiz):** metas de tempo por ação (abrir, filtrar, editar, colar), medidas no Celeron e no i5 com 1 mil, 5 mil, 30 mil e 100 mil linhas, por um script de medição; as metas em si entram quando houver o primeiro número do protótipo (`medir`). Uma meta não cumprida é defeito de desempenho, nunca motivo para recusar o arquivo.

### DEC-30 — A ordem de linhas lembrada é uma regra
Resposta do Stein à Q-10 (2026-11-11). A ordem de linhas que a vista lembra (DEC-10) é uma **regra de ordenação** ("por data, depois por valor"), e não uma posição escolhida linha a linha. Não há coluna técnica de identidade no CSV: o arquivo que o Alfred e o LibreOffice veem não muda (PC-07).

### DEC-31 — Com o LibreOffice aberto, a grade fica só para leitura
Resposta do Stein à Q-09 (2026-11-11); muda a DEC-20. Enquanto existir o `.~lock.<nome>.csv#` ao lado do CSV, a grade abre só para leitura, com o aviso e um botão "editar assim mesmo" (a trava pode ter sobrado de uma queda do LibreOffice).

### DEC-32 — O arquivo derivado é gravado pelo tabularium
Resposta do Stein à Q-08 (2026-11-11); exceção à DEC-18. Um arquivo **derivado**, exportado para abrir em outro programa (o `.xlsx` ou o `.ods` com as fórmulas vivas, FOR-07), é gravado pelo próprio tabularium. O CSV da vault, a conversão dele, o undo e o histórico continuam sempre do incisa. O arquivo derivado não é editado na grade.

### DEC-33 — O fechamento verificável fica para depois da v1
Resposta do Stein à Q-12 (2026-11-11). O fechamento verificável (GRA-11) é aceito como ideia e fica para depois da v1 (P-03).

### DEC-34 — Na v1, a referência a outro CSV é só a uma coluna inteira
Resposta do Stein à Q-11 (2026-11-11). Na v1, uma fórmula pode buscar numa **coluna inteira** de outro CSV (procurar a categoria numa lista de categorias). A referência a uma célula de outro CSV fica para depois da v1 (P-04), porque depende da identidade de linha, do recálculo entre arquivos e da detecção de ciclos (FOR-04).

### DEC-35 — A vista de cartões fica para depois da v1
Resposta do Stein à Q-13 (2026-11-11). A vista de cartões (VIS-02) é aceita como ideia e fica para depois da v1 (P-05).

### DEC-36 — A DEC-23 continua: não há link para uma linha
Resposta do Stein à Q-14 (2026-11-11). A contestação da rodada 2 não reabre a DEC-23 nem a PC-03: o tabularium não cria link de uma nota para uma linha de um CSV.

### DEC-37 — O modo "seguir" fica para depois da v1
Resposta do Stein à Q-15 (2026-11-11). Na v1, as linhas novas aparecem pela atualização ao vivo (DEC-21); a grade presa no fim, que rola sozinha para mostrá-las, fica para depois (P-06).

### DEC-38 — A ordem dos pedidos ao incisa
Resposta do Stein à Q-16 (2026-11-11), como o juiz recomendou: primeiro a linha gravada na resposta (G-167) e o estado barato do arquivo (G-163), que valem para um CSV de qualquer tamanho; depois o lote (G-158, colar e preencher); por último a leitura só das linhas novas do fim (G-162), que só pesa nos CSVs grandes.

---

## 6. GLOSSÁRIO

| Termo | Significado |
|---|---|
| coleção | um CSV, para o incisa: um conjunto de itens; também uma pasta de notas |
| item, linha | uma linha de dados do CSV; tem `ref` e `hash` |
| nome do item | o valor da coluna `@document-title`, quando o CSV a tem |
| `ref` | o endereço de um item no protocolo: `/vault/Compras.csv/Pão` (com nome) ou `/vault/Compras.csv:12` (sem nome) |
| `hash` | o `sha256` do texto da linha; muda quando a linha muda |
| vista | a forma de mostrar um CSV: colunas visíveis, ordem, filtros, fórmulas, tipos corrigidos |
| coluna de intenção | uma coluna criada na grade, ainda sem valor, que só o tabularium conhece (DEC-19) |
| coluna de fórmula | a coluna no fim, só do tabularium, com as fórmulas de cada linha (DEC-22) |
| rodapé | a linha no fim, só do tabularium, com as fórmulas de cada coluna (DEC-22) |
| bloco embutido | um bloco de código numa nota que mostra uma tabela de um CSV (DEC-06) |
| locale de exibição | a configuração que diz como mostrar e como interpretar números e datas (DEC-08, R-04) |
| formato da coluna | como os números de uma coluna estão escritos no arquivo; o incisa grava um número novo nesse formato |
| lote | várias células gravadas num pedido só, com um undo só (DEC-17) |

---

## 7. FRONTEIRAS (FRO)

### FRO-01 — Gravação é do incisa; apresentação é do tabularium
É a DEC-18. Os casos conhecidos:
- **Incisa:** o lote (DEC-17); a conversão de um CSV que o incisa recusa (FRO-03), se for feita.
- **Tabularium:** a inferência de tipo, as fórmulas, a coluna de intenção, as vistas, a ordem lembrada e o locale de exibição.

**Status:** aceito.

### FRO-02 — Interpretar a entrada pelo locale é do tabularium
Quem chama traduz a língua e o locale; o incisa recebe valores canônicos. É assim também com o Alfred (R-08 do Alfred). Exemplo: digitar `1,5` numa coluna escrita como `1.50` faz o tabularium mandar `1.5`, e o incisa grava `1.50`, no formato da coluna.
**Status:** proposto. É a ideia do Stein, endossada pelo juiz.
**Consolidado na v0.3 (GPT, contador):** acolhido: um serviço só, o `ValueCodec`, para digitar, colar e preencher (R-04). O texto canônico de um número é com ponto decimal e sem separador de milhar, o que o incisa recebe.

### FRO-03 — O CSV que o incisa recusa
Um extrato de banco em Windows-1252 é recusado (L-6). **Corrigido na v0.3 pela S-02:** o `;` e as quebras de linha do Windows não são problema, o incisa os lê; o que ele recusa é a codificação, e fica só para leitura o CSV com quebras de linha **misturadas** ou colunas de nome repetido. Opções:
- (a) o tabularium mostra a recusa com o motivo, e mais nada;
- (b) o incisa ganha uma conversão para UTF-8, que grava um arquivo novo;
- (c) fica fora do escopo.

Pela DEC-18, se houver conversão, ela é do incisa.
**Status:** aceito pela DEC-27: o que dá para converter é convertido pelo incisa (pedido no livro geral, G-161); o resto abre só para leitura ou dá erro.
- A codificação é **declarada**, nunca adivinhada (R-04): o padrão vem do locale (Windows-1252 para pt-BR), e a pessoa pode trocar.
- A conversão grava um arquivo novo ao lado, com undo; o original fica intocado. **decidido (juiz)**, a confirmar com o incisa.

**Consolidado na v0.3 (GPT, contador):** acolhido o fluxo de importação: escolher a codificação (o padrão do locale é só a sugestão; Windows-1252 e ISO-8859-1 diferem em alguns bytes); ver uma amostra decodificada antes de gravar (o `dry_run` da conversão); gravar com nome que não sobrescreve nada (`already_exists`); conferir o número de linhas antes e depois. O relatório separa a codificação, o separador, as quebras de linha e as linhas inválidas. Acrescentado ao pedido G-161.

### FRO-04 — Filtrar e ordenar: pelo incisa ou na tela?
Pela R-05, o filtro e a ordem vêm do incisa. Mas filtrar enquanto se digita, a cada tecla, custaria um processo por tecla (L-1). Opções:
- (a) a grade filtra e ordena na tela os itens que já leu, e o incisa só entra nas agregações;
- (b) tudo pelo incisa, com atraso;
- (c) a tela filtra só por texto, e os filtros tipados vão ao incisa.

Ver o PC-13.
**Status:** decidido (juiz), opção (a). O tabularium lê o CSV uma vez pelo incisa e filtra, ordena e calcula na tela, sobre o que leu. Ele relê pelo incisa quando o arquivo muda (ARQ-04). Motivos:
- a medição do PF-07;
- a R-05 revista;
- o Bases também filtra na vista.

O filtro da vista não grava nada, então não duplica uma regra do arquivo.

**Consolidado na v0.3 (GPT, contador):** concordou. O caminho fica escrito: incisa → leitura em memória → filtros, ordem e fórmulas → desenho. O incisa só é chamado ao abrir, quando a leitura fica velha (ARQ-04) e para gravar; nunca por tecla. **Decidido (juiz):** a busca na grade casa tanto o valor do arquivo quanto o mostrado (`4257.70` e `4.257,70` acham a mesma célula), sem diferença de maiúsculas e acentos. A memória de uma coleção larga é `medir`.
**Consolidado na v0.4 (Qwen, colecionadora):** acolhido: a busca casa também dentro das listas ("policial" acha `["ficcao","policial"]`); as listas já chegam lidas do incisa (S-12).
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhido: a vista (filtro, ordem, seleção) sobrevive à releitura e é reaplicada à leitura nova.

---

## 8. ARQUITETURA (ARQ)

### ARQ-01 — O transporte
Cada pedido sobe um `incisa --protocol` (pelo `child_process` do Node, disponível no desktop), com o envelope pela entrada padrão. O `caller` é `{"id": "tabularium"}`, e o `request_id` é um UUID novo por pedido, repetido só numa nova tentativa do mesmo pedido. Uma resposta perdida é conferida pelo `request.status`.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido. **Decidido (juiz):**
- `child_process.spawn` com o caminho absoluto e sem shell; o envelope pela entrada padrão; a saída padrão é o protocolo, e a de erro, o diagnóstico;
- tempo limite por pedido, com o processo encerrado e a resposta conferida pelo `request.status` quando o pedido gravava;
- a resposta lida em fluxo, sem o limite de memória do `exec`;
- um número de geração por coleção: a resposta de uma leitura mais antiga que chega depois de uma mais nova é descartada;
- o `request_id` pelo `crypto.randomUUID()`.
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhido: um tempo limite por tipo de pedido, folgado sobre o medido (a leitura e a gravação de 30 mil linhas levam 5,3 s e 11,2 s), com o progresso na tela e o botão de cancelar. Cancelar uma gravação encerra o processo e consulta o `request.status`; o arquivo nunca fica pela metade, porque o incisa grava a intenção antes e troca o arquivo de uma vez (D-177 do incisa, seção 7 da especificação dele). Os valores dos limites são `medir`.

### ARQ-02 — Encontrar o incisa
- O caminho absoluto do executável fica por máquina (DEC-11), porque o Obsidian aberto pelo menu não herda o `PATH` do terminal.
- Um lançador fixo, como o do speculum (`~/.local/bin/incisa`, que roda o Python do incisa com `-I`), dá um caminho que não muda.
- Ao abrir, o tabularium roda `incisa --manifest` e confere a `version` e o `contract_version`. Se o incisa não for achado, ou for de outra versão do contrato, aparece uma tela que bloqueia e diz o que fazer. **Não há modo degradado**, para não duplicar as regras (R-02).

**Status:** proposto. Ver o PF-02.
**Consolidado na v0.3 (GPT, contador):** acolhido. **Decidido (juiz):** o `--manifest` roda ao carregar o plugin e de novo só depois de uma falha de transporte. A tela de diagnóstico separa os casos: o executável não existe; existe, mas o Python não sobe (a mensagem de erro dele); o contrato é outro. A edição fica bloqueada, o Obsidian continua de pé.

### ARQ-03 — A vista do arquivo
O plugin registra a extensão `csv` e uma vista própria. A vista **não** usa o `TextFileView` da API do Obsidian, que guarda o texto em memória e salva sozinho, por cima do incisa (verificar). Usa uma vista que lê e grava só pelo protocolo.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador; F-01):** o risco foi confirmado na API: o `TextFileView` guarda o texto em `data` e grava o arquivo ao fechar a vista. **Decidido (juiz):** a vista estende o `FileView`, que é a vista de um arquivo sem texto em memória (o GPT propôs o `ItemView`, de que o `FileView` descende; o `FileView` já traz o vínculo com o arquivo aberto). O modelo de dados fica separado da interface, para testar filtros, fórmulas, colagem e conflitos sem o Obsidian. Duas vistas do mesmo CSV: VIS-05.

### ARQ-04 — A atualização ao vivo
Quando o Obsidian avisa que o arquivo mudou por fora (o evento `modify` do `vault`, para uma extensão registrada; verificar se o observador de arquivos do Obsidian em Flatpak percebe uma gravação do incisa), a grade relê pelo `record.query` (DEC-21).
**Status:** proposto, `medir` o atraso.
**Consolidado na v0.3 (GPT, contador):** acolhido. **Decidido (juiz):**
- o evento é um sinal, não uma prova: os eventos seguidos são juntados (300 ms, a medir), e a releitura passa pela regra de geração da ARQ-01;
- a grade escuta `modify`, `rename`, `delete` e `create` (F-01: o `rename` traz o caminho antigo);
- a gravação do próprio tabularium também gera `modify`. Ela é reconhecida comparando o hash do arquivo com o que o tabularium acabou de gravar, o que pede o G-163; até lá, uma releitura a mais;
- o estado da grade tem quatro partes: os dados lidos, os rascunhos, a seleção e a vista (filtros, ordem). A releitura troca só os dados lidos; o rascunho segue a SIN-02.

A F-01 não diz se o `modify` vale para uma gravação feita por fora do Obsidian: continua `medir`, dentro do Flatpak e com o Syncthing.
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhidos: o atraso que cresce quando os eventos continuam chegando (um script que grava 24 linhas não causa 3 releituras); a leitura só da cauda quando o arquivo só cresceu (R-02); nenhuma releitura depois da própria gravação quando a resposta trouxer a linha (G-167). **Rejeitado:** o medo de ler um arquivo pela metade: o incisa troca o arquivo inteiro de uma vez, e o Syncthing também grava num temporário antes de trocar.

### ARQ-05 — O lote
É a DEC-17. Até o incisa ter o lote, colar 50 células custa 50 pedidos, cerca de 8,5 s, e 50 undos.
**Status:** aceito; depende do incisa.
**Consolidado na v0.5 (DeepSeek, pesquisador):** rejeitado o atalho de preencher com o mesmo valor pelo `where` + `all`: o `where` escolhe as linhas pelos valores, não pela seleção da pessoa na grade, e só coincidiria por acaso. O lote (G-158) é o caminho.

### ARQ-06 — Muitas linhas
Uma grade com milhares de linhas desenha só as que aparecem (virtualização), e isso é **decidido (juiz)**. O que falta é ler sem esperar o arquivo inteiro: ver o PF-07.
**Status:** decidido (juiz) na grade; `medir` na leitura.
**Consolidado na v0.3 (GPT, contador):** acolhido. A virtualização só resolve o desenho; a leitura é o PF-07. A seleção e o foco precisam de uma identidade de linha estável, que depende da PC-07. O TanStack Virtual é candidato (verificar a licença, o tamanho e o teclado).
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhida a primeira tela antes do fim da leitura ("primeiras 500 de 30.000, lendo"), com o filtro e o rodapé marcados como parciais até o fim. Depende de o incisa ler aos pedaços (G-162): `medir`.

### ARQ-07 — A cadeia de construção
O modelo oficial de plugin usa TypeScript e esbuild, pelo `npm`, que não está instalado na máquina. Instalar pede permissão.
**Status:** decidido (juiz) na v0.3; a instalação aguarda a permissão do Stein.
**Consolidado na v0.3 (GPT, contador):** acolhido. A construção é separada da execução: o plugin instalado é um `main.js` pronto, e nenhuma máquina de uso precisa de `npm`. **Decidido (juiz):** TypeScript e esbuild, como o modelo oficial; versões exatas fixadas num `package-lock.json` versionado; a versão do Node e do `npm` registrada. Uma dependência baixada fora do registro público (a SheetJS, F-03) entra pelo endereço exato do pacote, com o hash no lockfile.

### ARQ-08 — Os testes
O `node:test`, do próprio Node, sem dependência a mais: o mesmo motivo do `unittest` no speculum. O `vitest` só entra se o `node:test` não der conta de testar código que usa a API do Obsidian (a API pode ser substituída por um dublê nos testes; verificar).
**Status:** decidido (juiz).
**Consolidado na v0.3 (GPT, contador):** acolhido, em três camadas. **Decidido (juiz):**
1. testes puros (o `ValueCodec`, os tipos, as fórmulas, a ordem, as séries), com o `node:test`;
2. testes do protocolo contra um **incisa falso** (um executável que responde o que o teste manda: `divergence`, resposta perdida, processo que não termina) e contra o **incisa real** numa vault de `mktemp -d`;
3. um roteiro de fumaça no Obsidian real, dentro do Flatpak, antes de cada versão (abrir, eventos, foco, colar).

As fórmulas são conferidas contra o LibreOffice sem interface (GRA-09). Os arquivos de teste cobrem codificação, separador, vazios, zeros à esquerda e valores em dinheiro.

### ARQ-09 — O motor de fórmulas
Candidatos:
- **HyperFormula:** compatível com Excel; licença GPL-3.0 ou comercial; verificar o tamanho e os nomes de função localizados.
- **formula.js:** funções do Excel em JavaScript, licença MIT; verificar.
- **Um motor próprio:** precisa de justificativa (seção 0.2).

**Status:** aberto; `medir`.
**Consolidado na v0.3 (GPT, contador; F-02, S-07, S-08):** acolhido: a escolha é por prova eliminatória, e não pela lista de funções. O que já se sabe do HyperFormula:
- calcula com o `Number` do JavaScript, mas com o `precisionEpsilon` zera somas e subtrações quase nulas, o mesmo tipo de cuidado que o LibreOffice tem (S-07). Se isso basta para dar o número do LibreOffice é o teste;
- não tem `ptBR` (tem `ptPT`; um pacote próprio é possível, com os nomes vindos do locale do tabularium);
- **não tem referências estruturadas**, a forma escolhida na FOR-05. Com ele, o tabularium teria de traduzir `[@preço]` para um endereço de célula antes de calcular: um tradutor pequeno, mas próprio;
- a licença é GPLv3: serve para o uso pessoal da v1; para a loja (P-02), o plugin teria de ser GPLv3.

O formula.js é só uma biblioteca de funções, sem analisador de fórmula nem recálculo: teria de ser completado por código próprio.

**A prova (decidida pelo juiz):** uma bateria de fórmulas, gerada por script, calculada pelo LibreOffice sem interface (GRA-09) e por cada candidato; ganha quem der o mesmo resultado em todas, com o tempo e a memória medidos no Celeron com 30 mil linhas. Inclui as contas da S-07, somas longas, divisão, arredondamento, datas e células vazias.
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhida a **média** na bateria. Rejeitado o Python como segundo oráculo **na tela** ("o seu script diria…"): o tabularium não sabe que script escreveu o CSV nem como ele soma, e a autoridade já está decidida (DEC-26: o LibreOffice). Nos testes, a comparação com um cálculo em Python já existe: o `record.aggregate` do incisa (PC-13).
**Consolidado na v0.6 (Grok, veterana do Excel):** acolhidas na bateria as funções que a veterana usa todo dia: `SOMASE`, `CONT.SE` e `PROCV` numa coluna inteira de outro CSV (DEC-34), além da alça de preencher com datas (GRD-05).

---

## 9. A GRADE E O USO (GRD)

### GRD-01 — O teclado
O mínimo de uma planilha:
- setas para andar;
- Enter e F2 para editar;
- Esc para cancelar;
- Tab para ir à próxima célula;
- Ctrl+setas para ir à borda;
- Ctrl+C e Ctrl+V;
- Ctrl+Z;
- a paleta de comandos do Obsidian para o resto.

O mouse vem logo depois (DEC-16).
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhidos os atalhos que faltavam: Home e End (início e fim da linha); Ctrl+Home e Ctrl+End (início e fim da grade); Shift+setas (ampliar a seleção); Delete (esvaziar a seleção, com prévia se for grande); Ctrl+A (a região de dados, não a página do Obsidian); F2 edita sem apagar o conteúdo, e digitar direto substitui. **Decidido (juiz):** a navegação, a edição da célula e a seleção são três estados separados; com o foco na grade, os atalhos dela valem antes dos do Obsidian, e fora dela, nunca. Tab na última coluna vai para a primeira da linha seguinte, e Enter confirma e desce, como no LibreOffice.
**Consolidado na v0.6 (Grok, veterana do Excel):** acolhidos:
- **Ctrl+D** preenche a seleção com o valor da célula de cima, como no LibreOffice;
- **Ctrl+;** grava a data de hoje numa coluna de data, em ISO (VAL-01);
- **Ctrl+Shift+;** grava a data e a hora de agora numa coluna de data-hora ISO;
- numa coluna de outro tipo, os dois são recusados com o motivo; nunca gravam texto solto.

**Vem de graça:** o `scope` da vista do Obsidian (a classe `Scope`) registra os atalhos da grade só enquanto ela tem o foco; o Ctrl+P e o resto do Obsidian continuam valendo, porque a grade não os registra (verificar a precedência com o foco num campo de edição). O foco e a seleção sobrevivem à rolagem da grade virtual (ARQ-06), porque guardam a linha (o nome, ou o hash e a posição) e a coluna, não o elemento da tela.

### GRD-02 — A coluna do nome
Num CSV com `@document-title`, a coluna do nome fica congelada à esquerda, com o título da coluna mostrado de forma legível (verificar o rótulo). Uma linha sem nome continua possível.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** a dúvida do revisor (o nome é único?) foi respondida pela S-04: **o incisa garante que o nome de uma linha é único no CSV** (`already_exists`). O nome é a identidade da linha com nome; uma renomeação feita pelo tabularium devolve o `ref` novo (`record.rename`), e a configuração acompanha. Uma renomeação feita por fora é a PC-07.
**Consolidado na v0.4 (Qwen, colecionadora):** acolhido: o rótulo da coluna do nome ("Livro", "Item") é da vista, não do arquivo.

### GRD-03 — Criar um CSV zerado
É a DEC-12. O incisa cria um CSV vazio (`record.add` com `name` `NOME.csv` numa pasta). Ele começa sem colunas, e cada coluna nova é uma coluna de intenção até o primeiro valor (DEC-19).
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido: a grade mostra um estado próprio, "coleção vazia", para não parecer um arquivo estragado, e as colunas de intenção aparecem como tais.

### GRD-04 — Colar de outra planilha
O LibreOffice e o Excel põem na área de transferência texto separado por tabulações (e HTML; verificar).
1. O tabularium interpreta cada valor pelo locale (R-04).
2. Confere o tipo da coluna.
3. Mostra a prévia (`dry_run`) quando o lote é grande.
4. Grava num lote só (DEC-17).

Um valor que não cabe recusa o lote inteiro, com a célula e o motivo.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido. A prévia mostra, por célula, o valor copiado e o texto que será gravado (`0012` fica `0012`; `1.500,00` vira `1500.00`; o ambíguo é recusado). **Decidido (juiz):** a fonte é o texto separado por tabulações; o HTML da área de transferência fica de fora na v1, porque traz a aparência da célula, não o valor, e abriria uma segunda interpretação. Verificar o que o LibreOffice põe na área de transferência (no X11 e no Wayland) e como vem uma célula com tabulação ou quebra de linha dentro.
**Consolidado na v0.6 (Grok, veterana do Excel):** **decidido (juiz):** a prévia é uma grade pequena, com o valor atual e o que será gravado lado a lado, e a célula recusada marcada, com o motivo. Acima de 200 células, a prévia mostra o resumo e um "ver só as recusas".

### GRD-05 — Preencher para baixo
É a DEC-13.
- **Números:** a série segue o passo das células escolhidas (`1, 2` → `3, 4`).
- **Datas:** +1 dia, ou o passo escolhido.
- **Meses e dias da semana por extenso:** vêm do locale, nunca do código.

Grava num lote.
**Status:** proposto. Ver o PC-12.
**Consolidado na v0.3 (GPT, contador):** acolhido. **Decidido (juiz):** primeiro os números e as datas ISO; depois os meses e os dias por extenso. A série nunca roda numa coluna de texto, e sempre mostra a prévia. As regras de borda (o dia 31 que vira o último dia do mês seguinte, o passo negativo, os decimais) seguem o LibreOffice, conferidas por ele (GRA-09).
**Consolidado na v0.6 (Grok, veterana do Excel):** **decidido (juiz):** arrastar a alça grava uma vez, ao soltar, num lote só; nunca célula a célula durante o arrasto. As bordas (o dia 31, o passo negativo) já seguem o LibreOffice (consolidado da v0.3). Uma seleção que cruza colunas de tipos diferentes recusa o lote inteiro, com o motivo por célula, como o colar.

### GRD-06 — A coluna de intenção
É a DEC-19. Fica no `data.json`, com a posição que a pessoa escolheu. Quando recebe o primeiro valor, o incisa a cria no fim do cabeçalho (L-4), e a grade continua a mostrá-la onde a pessoa a pôs (DEC-10).
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido. A intenção tem três estados: pendente (só na configuração), materializada (a coluna existe no arquivo) e em conflito. Uma coluna de mesmo nome criada pelo Alfred **é** a intenção materializada: nada é duplicado. A comparação de nomes é a do incisa (`collection.fields` diz o que existe), nunca uma regra própria de maiúsculas ou acentos. Quando uma coluna some do arquivo (perdeu o último valor), a vista a mantém como intenção pendente; a pessoa a tira da vista se quiser.

### GRD-07 — A ordem lembrada
É a DEC-10. Uma coluna nova, criada pelo Alfred ou pelo LibreOffice, que a vista não conhece, aparece no fim. Uma linha nova aparece onde a ordem da vista a puser. Ver o PC-07, a identidade de uma linha sem nome.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido o alerta: a ordem das colunas se lembra sem dificuldade; a ordem das **linhas** só se lembra com uma identidade estável. **Decidido pelo Stein na DEC-30:** a ordem de linhas lembrada é uma regra de ordenação, que não precisa de identidade de linha. Uma linha nova aparece onde a regra a puser.
**Consolidado na v0.4 (Qwen, colecionadora):** acolhido o destaque das linhas novas e alteradas desde a última abertura; é a GRA-08, que passa a vir de graça (ver lá).

### GRD-08 — Apagar e renomear
| Ação | Capacidade do incisa |
|---|---|
| Apagar uma linha | `record.delete` |
| Renomear uma linha | `record.rename` |
| Apagar uma coluna | esvaziar a coluna em todas as linhas (`record.edit` com `where` + `all` + `unset`); a coluna sai do arquivo quando perde o último valor |
| Renomear uma coluna | não existe no incisa |

Pedir a renomeação de coluna ao incisa é gravação, logo é do incisa (DEC-18).
**Status:** aberto.
**Consolidado na v0.3 (GPT, contador):** acolhido. **Decidido (juiz):**
- **apagar uma coluna** é um pedido só: `record.edit` com `where` `{coluna existe}`, `all` e `unset`, com um undo só. Antes, a prévia (`dry_run`) diz quantas linhas têm valor e quais fórmulas e vistas do tabularium citam a coluna;
- **renomear uma coluna** é pedido ao incisa (G-164), com o undo e a recusa de um nome que já existe, sem a sequência improvisada de criar, copiar e apagar. Depois de renomear, o tabularium corrige as fórmulas pela estrutura delas, nunca por troca de texto (FOR-06).
**Consolidado na v0.6 (Grok, veterana do Excel):** **decidido (juiz):** uma coluna renomeada **pelo tabularium** é remapeada sozinha em todas as vistas e fórmulas, porque ele sabe o nome antigo e o novo; o "apontar para outra coluna" (GRD-11) é só para a renomeação feita por fora. O revisor levanta um ponto cego: depois da renomeação, um programa que ainda grava pelo nome antigo (o Alfred, um script) recria a coluna velha em silêncio (S-10). A proteção do G-166 vale só para quem a pede; o pedido vai ao incisa, como observação no G-164.

### GRD-09 — O LibreOffice aberto
É a DEC-20. O aviso aparece ao abrir e quando o `.~lock` surge com a grade aberta. O LibreOffice grava o arquivo inteiro ao salvar: o que a grade mudou nesse meio tempo se perde quando ele salva, e o hash não protege disso.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** a trava é um indício, não uma garantia: pode sobrar depois de uma queda do LibreOffice, e outro programa pode editar sem ela. **Decidido pelo Stein na DEC-31:** a grade fica só para leitura enquanto a trava existe, com "editar assim mesmo".

### GRD-10 — Navegar
- Um link `[[Compras.csv]]` numa nota abre o CSV no tabularium.
- O seletor rápido do Obsidian acha o arquivo pelo nome.
- **O conteúdo do CSV não entra na busca do Obsidian** (verificar). Uma busca pelo conteúdo, dentro do tabularium ou em todos os CSVs, pede o `text.find` ou o `record.query` do incisa.

**Status:** aberto. É a dor nº 1 (DEC-03).
**Consolidado na v0.3 (GPT, contador):** acolhida a ordem: abrir pelo link; o seletor rápido; buscar no CSV aberto (na leitura em memória, FRO-04); buscar em todos os CSVs, depois, como um comando explícito (PC-15), nunca uma varredura ao abrir o Obsidian.
**Consolidado na v0.4 (Qwen, colecionadora):** a revisora quer abrir o CSV direto numa vista com nome. **Proposto (juiz):** `[[Livros.csv#Emprestados]]` abre na vista "Emprestados". É a mesma convenção do Bases, em que o subcaminho de um `.base` é o nome da vista (`![[Arquivo.base#Vista]]`, F-04): não é sintaxe nova. Depende de o subcaminho chegar à vista (F-05: `medir`). O seletor rápido não aceita subcaminho; para ele, um comando "Abrir vista…".
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhido: o caminho **garantido** para uma nota que mostra uma vista é o bloco embutido com `view:` (EMB-01), que não depende do subcaminho; o link com subcaminho é o atalho, se a medição o confirmar.

### GRD-11 — A mudança de esquema
Veio do NOVO-3 do GPT (rodada 1), a partir da PC-18. Quando a estrutura do CSV muda por fora (coluna nova, coluna que sumiu, coluna renomeada, coluna de intenção materializada), a grade mostra um aviso próprio, separado do aviso de mudança de conteúdo, e diz quais vistas e fórmulas foram afetadas. As mudanças de uma releitura vêm numa mensagem só. A coluna nova aparece no fim e destacada até a pessoa a ver.
**Consolidado na v0.4 (Qwen, colecionadora):** acolhido: o aviso oferece "apontar para outra coluna", que troca a coluna nas vistas e nas fórmulas que a citam (o tabularium sabe quais são, pelo `data.json`).
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhido: o aviso diz quantas linhas têm valor na coluna nova e o tipo inferido dela.
**Status:** proposto.

---

## 10. VALORES (VAL)

### VAL-01 — A inferência de tipo
É a DEC-07, na forma proposta pelo juiz:
- A cada abertura, o tabularium olha **todos** os valores não vazios da coluna.
- A coluna vira data, número, sim/não ou lista só se **todos** couberem no tipo; senão, é texto.
- A correção da pessoa vale sempre.
- **A inferência decide só como mostrar e qual editor abrir; nunca converte o que vai ser gravado.** Um palpite errado custa a aparência, nunca o dado.

**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido o aperto da regra. "Todos cabem no tipo" não basta: `0012`, `0013` cabem como número e não são números. **Decidido (juiz):**
- um valor com zero à esquerda (`0012`; não `0` nem `0.5`) faz a coluna ser texto;
- um número com separador de milhar, ou que só tem sentido num locale (`1.500`, `1,500`), faz a coluna ser texto até a correção da pessoa;
- data é inferida só no formato ISO (`2026-11-11`); `01/02/2026` é texto até a correção;
- a correção da pessoa vale sempre e não é refeita a cada abertura;
- a grade mostra, discreta, o tipo de cada coluna e se ele foi inferido ou corrigido, e o valor do arquivo de qualquer célula está a um atalho.
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhido: a **data-hora ISO** (`2026-11-10T00:00`, com ou sem segundos, com ou sem fuso `Z` ou `+00:00`) também é inferida, quando todos os valores da coluna têm a mesma forma. O texto nunca é convertido para o fuso da máquina: o que se vê é o que está escrito.

### VAL-02 — O locale de exibição
É a DEC-08: números e datas mostrados como a pessoa está acostumada. O padrão vem do idioma do Obsidian ou é obrigatório na configuração? Ver as regras do ecossistema, que proíbem um idioma padrão preso ao código.
**Status:** decidido (juiz) na v0.3.
**Consolidado na v0.3 (GPT, contador):** em parte.
- **Acolhido:** no primeiro uso, o tabularium sugere o idioma do Obsidian e pede a confirmação; nada fica preso ao código. O locale fica na configuração da vault (a pessoa é uma só, em todas as máquinas, DEC-11).
- **Rejeitado:** um perfil de entrada por arquivo, para digitar. Quem digita é a pessoa, sempre no locale dela; como o número fica escrito no arquivo é do incisa (L-7). O CSV de outra origem entra pela conversão (FRO-03), com a origem declarada ali. Um perfil por arquivo seria uma segunda configuração de locale sem caso de uso que a primeira não resolva.

### VAL-03 — A entrada pelo locale
É a FRO-02 e a R-04. O caso ambíguo é recusado:
- Em pt-BR, `1.500` é mil e quinhentos.
- Numa coluna em que os números estão escritos com ponto decimal (`1.50`), digitar `1.500` é ambíguo e é recusado.

**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido em parte. O revisor lembra que o `1.50` do arquivo não prova que a coluna "é en-US": o arquivo guarda o texto canônico, e o locale só existe na entrada e na tela. Com isso, o segundo exemplo acima cai: em pt-BR, `1.500` é mil e quinhentos, seja qual for a coluna. A recusa fica para o que não cabe na gramática do locale (`1.50.0`, `1,5,0`) ou no tipo da coluna. **O que é "o formato da coluna"** é do incisa (L-7); o tabularium só manda o texto canônico.

### VAL-04 — Listas
É a DEC-09. A célula guarda JSON (`["a","b"]`); a grade mostra etiquetas, e acrescentar ou tirar uma etiqueta vira o `add` e o `remove` do `record.edit`.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido: uma lista também se edita e se copia como o JSON do arquivo; um JSON malformado aparece como texto, sem reparo.
**Consolidado na v0.4 (Qwen, colecionadora):** **proposto (juiz):** o clique numa etiqueta filtra a vista por ela (E com os outros filtros); Ctrl+clique soma ao filtro (OU); o botão direito abre o menu (filtrar, tirar a etiqueta, copiar). Pelo teclado (DEC-16), o mesmo menu numa tecla com a célula escolhida. O clique fora da etiqueta escolhe a célula. Arrastar etiquetas entre células fica para depois da v1.

### VAL-05 — Vazio e ausente
Para o incisa, uma célula vazia vale como ausente (os `fields` de uma linha não trazem as vazias). A grade mostra os dois do mesmo jeito.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido. Pelo contrato do incisa, gravar `""` esvazia a célula, e o `unset` também (D-334 do incisa): não há diferença a guardar. Nas fórmulas, a célula vazia é a célula vazia do LibreOffice (`SOMA` a ignora, `CONT.VALORES` não a conta); uma célula com espaços é texto. Conferido pela bateria da GRA-09.

### VAL-06 — Números nas fórmulas
Um motor de fórmulas em JavaScript calcula com ponto flutuante (`0,1 + 0,2` dá `0,30000000000000004`). O incisa soma texto decimal com precisão. Ver o PC-14.
**Status:** `medir` (era aberto).
**Consolidado na v0.3 (GPT, contador; S-07, S-08):** o revisor tem razão em que a precisão é critério de escolha do motor, e não detalhe para depois: acolhido. Mas a proposta dele, aritmética decimal exata, foi **rejeitada**, por duas razões:
- a referência é o LibreOffice (DEC-26), e o LibreOffice **não** calcula em decimal: calcula em binário, com correções. A S-07 mostra que ele dá `0` para `(0,1+0,2)-0,3` e `1000` exato para 100 mil parcelas de `0,01`; uma conta decimal pura daria o mesmo nesses casos, mas outro número em casos como `=1/3*3`, e a promessa é o número do LibreOffice;
- o JavaScript ingênuo erra (S-08): dá `999.9999999992356` na mesma soma longa.

**Decidido (juiz):** o requisito é dar o mesmo resultado que o LibreOffice na bateria da GRA-09, inclusive as somas longas. O motor que não passar é eliminado (ARQ-09).
**Consolidado na v0.5 (DeepSeek, pesquisador):** a pergunta do revisor ao autor (a verdade é o script ou o LibreOffice?) já está respondida pela DEC-26: o LibreOffice. Acolhido: o valor calculado completo, sem o arredondamento da tela, está a um atalho, como o valor do arquivo (VAL-01).

---

## 11. FÓRMULAS (FOR)

### FOR-01 — A coluna de fórmula
É a DEC-22. Uma coluna no fim, só do tabularium, com uma fórmula por linha (exemplo: `=[preço]*[quantidade]`). O resultado aparece na grade e nunca vai para o CSV.
**Status:** aceito na forma; a sintaxe das referências é a FOR-05.
**Consolidado na v0.3 (GPT, contador):** acolhido. As referências são pelo nome da coluna, resolvidas contra o `collection.fields` atual; uma que não resolve mostra `#REF!`, como o LibreOffice, e nunca some. Uma fórmula pode citar outra coluna de fórmula; um ciclo mostra o erro de referência circular do LibreOffice (`Err:522`).

### FOR-02 — O rodapé
É a DEC-22. Uma linha no fim, só do tabularium, com uma fórmula por coluna (exemplo: `=SOMA(...)` da coluna `preço`).
**Status:** aceito na forma; ver o PC-13.
**Consolidado na v0.3 (GPT, contador):** acolhido: o rodapé mostra o escopo e o número de linhas, e o total das linhas visíveis está a um clique, sem a pessoa escrever outra fórmula. A semântica está na R-05.

### FOR-03 — A sintaxe do LibreOffice e a língua
No LibreOffice em pt-BR, as funções têm nome em português (`SOMA`, `MÉDIA`, `SE`) e os argumentos se separam por `;`. Em en-US, `SUM`, `AVERAGE`, `IF` e `,`.

Proposta: guardar a fórmula na forma canônica, inglesa, como o formato ODF guarda (`SUM`, `;`), e mostrar e aceitar a forma do locale. Assim, a fórmula não quebra quando o locale muda.
**Status:** decidido (juiz) na v0.3.
**Consolidado na v0.3 (GPT, contador; S-07):** a S-07 confirmou a premissa: o LibreOffice em pt-BR recebe `=SOMA(0,1;0,2)` e guarda `of:=SUM(0.1;0.2)`. O revisor propôs guardar uma árvore sintática (AST) versionada, em vez do texto. **Rejeitado:** a AST seria um formato próprio do tabularium, o contrário da DEC-26; o texto canônico do ODF é o formato que o LibreOffice já usa, lê e exporta, e a árvore se refaz dele a cada abertura. **Acolhido:** a configuração guarda, junto da fórmula, a versão do analisador, para uma migração futura.

### FOR-04 — Referência a outro CSV, como no LibreOffice
As fórmulas podem buscar valores de outro CSV, como o LibreOffice e o Excel ligam planilhas, **com a mesma sintaxe deles** (DEC-26). A sintaxe tem de sobreviver à conversão para um formato que essas ferramentas abrem (FOR-07).

Em aberto, para os revisores:
- **Qual das duas formas usuais?** A do LibreOffice (`'file:///…/Compras.csv'#$Compras.B2`) ou a do Excel (`[Compras.csv]Compras!B2`)? Recomendação do juiz: a do LibreOffice, que é a do pedido do autor e a do formato ODF, com a do Excel aceita ao colar (verificar se o motor da ARQ-09 entende as duas).
- **Caminho relativo ou absoluto?** Um caminho absoluto quebra entre máquinas com a vault em lugares diferentes (DEC-28).
- **O endereço de outro CSV muda** quando o Alfred grava uma linha nova.

**Status:** aceito na regra (DEC-26); na v1, só a coluna inteira (DEC-34); a forma está aberta.
**Consolidado na v0.3 (GPT, contador):** o revisor recomenda **adiar a referência entre CSVs para depois da v1**: ela precisa de caminho relativo à vault, de identidade estável de linha (PC-07), de detecção de ciclos entre arquivos, de recálculo quando o outro CSV muda e de uma regra para o arquivo ausente. Opinião do juiz: concordo; a referência a uma **coluna inteira** de outro CSV (`PROCV` numa lista de categorias) não depende da identidade de linha e poderia ficar na v1. Adiar é decisão do autor: Q-11. **Decidido pelo Stein na DEC-34:** na v1, só a coluna inteira; a referência a uma célula fica para depois (P-04).
**Consolidado na v0.6 (Grok, veterana do Excel):** acolhido: a fórmula que cita outro CSV acompanha a renomeação dele pelo mesmo caminho das vistas (o evento `rename` do Obsidian, ou o `op.history` do incisa, VIS-03); sem evidência inequívoca, mostra `#REF!`.

### FOR-05 — Como uma fórmula aponta uma célula
Numa planilha, `B2` é a coluna B da linha 2. Num CSV com a ordem lembrada pela vista (DEC-10), "linha 2" é a do arquivo ou a da tela? Uma linha nova gravada pelo Alfred desloca todas as outras. Opções:
- (a) referências pelo nome da coluna, na mesma linha (`[preço]`, como as tabelas estruturadas do Excel), e intervalos pela coluna inteira (`SOMA([preço])`), sem `B2`;
- (b) `A1` sobre a ordem da tela;
- (c) `A1` sobre a ordem do arquivo.

Recomendação do juiz: (a). A FOR-04 entre CSVs também precisa de uma forma estável, como o nome do item (`@document-title`).

**Revisto na v0.2 (juiz), pela DEC-26:** a opção (a) não é sintaxe inventada. São as **referências estruturadas** das tabelas do Excel: `[@preço]*[@quantidade]` na linha, `SOMA(Tabela[preço])` na coluna. O LibreOffice Calc as aceita em intervalos de banco de dados (verificar a compatibilidade e se a exportação as preserva). Assim, a fórmula da linha usa uma forma usual e estável, e o `A1` fica para o que o LibreOffice e o Excel exigem na conversão.
**Status:** proposto (juiz): (a), na forma das referências estruturadas.
**Consolidado na v0.3 (GPT, contador; F-02):** o revisor concorda com (a) e pede a prova da compatibilidade. A F-02 trouxe um problema: o HyperFormula **não tem** referências estruturadas. Com ele, o tabularium traduziria `[@preço]` para o endereço da célula antes de calcular (ARQ-09). Fica para a rodada 2: verificar se o LibreOffice 26.8 calcula `[@coluna]` numa tabela de banco de dados e se a exportação para `.xlsx` e `.ods` preserva a forma (GRA-09). Nome de coluna com espaço, colchete ou acento entra na mesma verificação.
**Consolidado na v0.6 (Grok, veterana do Excel):** o revisor pediu a prova da compatibilidade, e a **S-16** a negou: o LibreOffice 26.8 reconhece as referências estruturadas, mas não as calcula (`Err:507`), e a exportação para `.ods` as estraga. Consequências, **decididas (juiz)**:
- a forma (a) continua a das fórmulas no tabularium (`[@preço]*[@quantidade]`, `SOMA([preço])`), porque é a única que não quebra quando o Alfred grava uma linha, e é a sintaxe usual do Excel; um nome com espaço ou acento segue a regra do Excel (`[@[preço unitário]]`);
- na v1, a coluna de fórmula e o rodapé aceitam **só** essa forma; o `A1` não existe dentro do tabularium;
- a exportação (FOR-07) traduz cada referência para o endereço `A1` da linha, porque só essa forma o LibreOffice calcula;
- a bateria da GRA-09 compara o resultado do tabularium com o do LibreOffice sobre as fórmulas já traduzidas para `A1`.

A compatibilidade da DEC-26 fica no resultado e na exportação, não na forma escrita das referências. Repetir a S-16 com o intervalo definido pela interface (Dados > Definir intervalo), para descartar um defeito da API.

### FOR-07 — Converter para o LibreOffice e o Excel
A compatibilidade da DEC-26 aparece na conversão: o CSV, mais a coluna de fórmula e o rodapé, exportado como `.ods` ou `.xlsx`, com as fórmulas vivas, para abrir no LibreOffice ou no Excel e dar o mesmo resultado.

Em aberto:
- **Quem grava esse arquivo?** Pela DEC-18, gravar é do incisa, mas o incisa só conhece `.md` e `.csv`, e um `.ods` não é da vault do Obsidian. É uma aplicação nova, uma capacidade nova do incisa, ou uma exceção à DEC-18 para arquivos fora dos dois formatos?
- **Ferramenta candidata:** SheetJS, que lê e grava `.xlsx` e `.ods` em JavaScript (verificar a licença da edição comunitária e se ela grava fórmulas no `.ods`).

**Status:** aberto.
**Consolidado na v0.3 (GPT, contador; F-03):** a SheetJS CE foi conferida: Apache 2.0; grava `.xlsx` e `.ods` com as fórmulas como texto, que o LibreOffice recalcula ao abrir; não calcula. O tabularium calcula, e a SheetJS só escreve: os papéis não se sobrepõem. O revisor propõe adiar a exportação com fórmulas vivas para depois da primeira versão, e pôr antes a leitura de `.xlsx` e `.ods` (GRA-07). Quem grava o arquivo é o próprio tabularium (DEC-32).

### FOR-06 — As fórmulas fora do arquivo
É a DEC-22. Consequências:
- o Alfred não vê os resultados;
- uma fórmula não sobrevive se o `data.json` se perder;
- uma coluna renomeada no arquivo quebra as fórmulas que a citam.

**Status:** aceito; as consequências estão abertas.
**Consolidado na v0.3 (GPT, contador):** acolhido. **Decidido (juiz):** um comando exporta e importa as configurações do tabularium (vistas, fórmulas, tipos, intenções) num arquivo JSON com versão, com restauração por CSV. Uma coluna renomeada **pelo tabularium** (G-164) corrige as fórmulas pela estrutura; uma renomeada por fora mostra `#REF!` e o aviso de esquema (GRD-11), e a pessoa aponta a coluna nova.

---

## 12. VISTAS E CONFIGURAÇÕES (VIS)

### VIS-01 — Onde fica cada coisa
É a DEC-11: o `data.json`, sincronizado, para o que é da vault; o armazenamento local do Obsidian (`app.saveLocalStorage`; verificar) para o que é da máquina.
**Status:** aceito.
**Consolidado na v0.3 (GPT, contador; F-01):** o revisor duvidou de que o `app.saveLocalStorage` fosse público. A F-01 confirmou: `App.loadLocalStorage` e `App.saveLocalStorage` são públicos desde a 1.8.7, por vault, e o `localStorage` não viaja com o Syncthing, então é por máquina. **Decidido (juiz):** o acesso aos dois armazenamentos passa por um adaptador só, testável com um dublê.

### VIS-02 — O que espelhar do Bases
Vistas com nome, filtros, ordenação, colunas visíveis, fórmulas e resumos no rodapé (verificar a lista atual de recursos do Bases). A vista de cartões do Bases teria sentido para um CSV?
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido: o Bases é a referência de comportamento e de vocabulário, não uma dependência (F-01: ele não aceita outra fonte de dados). Primeiro o subconjunto que serve a um CSV: vistas com nome, filtros com E, OU e NÃO, ordem, agrupamento, colunas visíveis, fórmulas e resumos. A vista de cartões espera um caso de uso.
**Consolidado na v0.4 (Qwen, colecionadora):** a revisora traz o caso de uso: o catálogo de livros, com a capa e as etiquetas. A F-05 mostra que a vista de cartões do Bases não é exportada: o tabularium teria de fazer a própria. Entrar na v1 é a Q-13. **Decidido pelo Stein na DEC-35:** depois da v1 (P-05). O agrupamento entra no subconjunto, por uma propriedade, como no Bases (F-04); a proposta de calculá-lo pelo `record.aggregate` foi rejeitada (PC-13, GRA-02). A tabela dinâmica (o resumo por grupo como uma vista inteira) é uma vista agrupada com os resumos de cada grupo: vem do mesmo agrupamento.
**Consolidado na v0.5 (DeepSeek, pesquisador):** o revisor quer agrupar uma data-hora por mês. **Vem de graça:** agrupar por uma **coluna de fórmula** (`=ESQUERDA([@momento];7)` dá `2026-11`) dá o mês sem conceito novo (verificar se o Bases também agrupa por uma fórmula). **Decidido (juiz):** a vista agrupa por uma coluna do arquivo ou por uma coluna de fórmula. O modo "seguir" (a grade presa no fim, mostrando as linhas novas que chegam) é a Q-15. **Decidido pelo Stein na DEC-37:** depois da v1 (P-06).

### VIS-05 — Várias vistas do mesmo CSV ao mesmo tempo
Veio do NOVO-2 do GPT (rodada 1). Duas ou três vistas do mesmo CSV abertas em painéis diferentes do Obsidian ("Todos", "Novembro", "Por categoria"), cada uma com filtro, ordem e colunas próprios. **Decidido (juiz):** as vistas de um mesmo CSV compartilham uma leitura em memória e um cálculo de fórmulas; só o estado da vista é de cada painel. Uma edição numa vista aparece nas outras sem pedido novo ao incisa. Vem de graça com os painéis do Obsidian.
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhido: a coluna de fórmula também é calculada uma vez por CSV e compartilhada (o resultado de uma linha não depende do filtro); só o rodapé é de cada vista.
**Status:** decidido (juiz).

### VIS-03 — A configuração órfã
O `data.json` guarda as vistas pelo caminho do CSV. Se o CSV muda de nome dentro do Obsidian, o plugin recebe o evento e acompanha. Se muda por fora (o Alfred pelo `record.rename`, o terminal), o Obsidian vê um arquivo sumir e outro aparecer, e as vistas ficam órfãs.
**Status:** aberto.
**Consolidado na v0.3 (GPT, contador):** acolhido. **Decidido (juiz):** a renomeação feita dentro do Obsidian chega pelo evento `rename`, com o caminho antigo (F-01). A feita pelo incisa aparece no `op.history` como uma renomeação do arquivo: o tabularium a procura quando uma configuração fica sem arquivo. Sem evidência inequívoca, a configuração fica órfã, guardada, e a pessoa a liga ao arquivo novo. Nunca se liga uma configuração a outro arquivo por ter o mesmo conteúdo. Verificar se o `op.history` traz o caminho antigo e o novo de uma renomeação.
**Consolidado na v0.4 (Qwen, colecionadora):** rejeitado guardar os últimos nomes de cada CSV no `data.json`: os nomes antigos não dizem qual é o novo; quem sabe é o `op.history` do incisa (para a renomeação pelo incisa) ou o evento `rename` (dentro do Obsidian).

### VIS-04 — Conflito do `data.json`
Editar vistas em duas máquinas antes de o Syncthing sincronizar gera uma cópia de conflito do `data.json`, e o plugin lê uma das duas.
**Status:** aberto.
**Consolidado na v0.3 (GPT, contador; F-01):** acolhido: nunca escolher uma cópia em silêncio. **Decidido (juiz):**
- antes de gravar a configuração, o tabularium procura um `data.sync-conflict-*.json` ao lado e, se achar, para e mostra a diferença, com três saídas: ficar com a principal, ficar com a cópia, ou juntar à mão;
- a junção automática fica de fora na v1;
- **vem de graça:** o `Plugin.onExternalSettingsChange` (1.5.7) avisa quando o Syncthing troca o `data.json` com o Obsidian aberto; o tabularium relê a configuração em vez de gravar por cima dela com a versão velha que tem na memória.
**Consolidado na v0.4 (Qwen, colecionadora):** rejeitada a junção automática por seção, com "a mais nova vence": sem a versão comum de antes do conflito, a mais nova pode apagar uma mudança da outra máquina sem a pessoa ver. A validação por entrada (R-01) reduz o estrago; a escolha continua com a pessoa.
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhida a dúvida: se o `onExternalSettingsChange` dispara quando o Syncthing troca o `data.json` é `medir`. Se não disparar, o adaptador (VIS-01) confere a data do `data.json` antes de gravar.

---

## 13. O BLOCO EMBUTIDO (EMB)

### EMB-01 — Uma tabela de CSV dentro de uma nota
É a DEC-06. Um bloco de código numa nota, só para leitura, com um atalho para abrir o editor:

````
```tabularium
source: Compras.csv
filter: mes >= 2026-11
columns: [item, preço]
```
````

Proposta: a mesma sintaxe do bloco ` ```base ` do Bases, onde ela couber (verificar a sintaxe atual), para a pessoa não aprender duas.
**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido. O bloco pode citar uma vista com nome (`view: Novembro`) em vez de repetir os filtros; os filtros do bloco são os mesmos das vistas, sem uma segunda linguagem. Os blocos do mesmo CSV, em várias notas abertas, usam a mesma leitura em memória (VIS-05). O bloco se atualiza quando o CSV muda, e um CSV que não existe mostra o motivo no lugar da tabela.
**Consolidado na v0.4 (Qwen, colecionadora):** acolhida a ideia ("outros livros do mesmo autor" numa resenha), **rejeitada a sintaxe**: `{{autor}}` não existe no Obsidian (F-04; os Modelos só têm `{{title}}`, `{{date}}` e `{{time}}`). **Vem de graça do Bases:** nos filtros dele, `this` aponta as propriedades da nota que embute a base (F-04). **Decidido (juiz):** o filtro do bloco aceita `this.<propriedade>`, como no Bases: `filter: autor == this.autor`.

---

## 14. SINCRONIZAÇÃO, CONFLITOS E UNDO (SIN)

### SIN-01 — A mudança externa com a grade aberta
É a DEC-21 e a ARQ-04.
**Status:** aceito; a forma está na ARQ-04.

### SIN-02 — A mudança externa no meio de uma edição
A pessoa está digitando numa célula, e o Alfred grava na mesma linha. A gravação dela é recusada (`divergence`). Perder o que ela digitou é o pior desfecho.

Proposta:
1. Guardar o rascunho.
2. Mostrar a linha nova e o que ela digitou.
3. Deixar a pessoa decidir: aplicar por cima, com o hash novo, ou descartar.

**Status:** proposto.
**Consolidado na v0.3 (GPT, contador; S-03):** acolhido o reparo: "aplicar por cima" pode desfazer, sem a pessoa ver, o que o Alfred acabou de gravar. **Proposto (juiz), mesclagem de três vias,** possível porque a `divergence` devolve os campos atuais da linha (S-03):
- os três lados são a linha como a grade a leu, a linha atual e o rascunho;
- se a pessoa mudou `categoria` e o Alfred mudou `descricao`, o tabularium grava só a `categoria`, com o hash novo, e mostra o que aconteceu;
- se os dois mudaram o mesmo campo, a pessoa escolhe, vendo os dois valores;
- se a linha sumiu ou o cabeçalho mudou, nada é mesclado: o rascunho fica guardado e é mostrado;
- o rascunho sobrevive ao fechamento do Obsidian (estado de passagem, no armazenamento local).

Numa linha sem nome, a `divergence` aponta a linha pelo número; se uma linha foi inserida acima, a "linha atual" pode ser outra. Nesse caso, a mesclagem automática não roda (PC-07).
**Consolidado na v0.5 (DeepSeek, pesquisador):** acolhidas as condições para **não** mesclar: o cabeçalho mudou (G-166); a linha não tem nome e o número de linhas mudou (o `caminho:linha` pode apontar outra linha). Nesses casos, o rascunho é guardado e mostrado, e a pessoa decide.

### SIN-03 — O LibreOffice aberto
É a DEC-20 e a GRD-09.
**Status:** aceito.

### SIN-04 — O conflito do Syncthing
Cada máquina tem a sua trava, e o Syncthing não respeita nenhuma. Se as duas máquinas editam o mesmo CSV antes de sincronizar, nasce um `Compras.sync-conflict-<data>-<id>.csv`.
- O tabularium avisa quando um desses arquivos aparece ao lado do CSV aberto.
- A leitura de pasta do incisa conta esse arquivo como mais uma coleção; isso está no livro geral, para o incisa.

**Status:** proposto.
**Consolidado na v0.3 (GPT, contador):** acolhido. A cópia de conflito marca o CSV original como em conflito, e não aparece como outra planilha. **Proposto (juiz):** enquanto houver cópia de conflito, a grade do original fica só para leitura; as duas versões são comparadas lado a lado (as linhas a mais, a menos e diferentes), e a pessoa escolhe a que fica, ou copia linhas de uma para a outra pela grade, por gravações comuns do incisa. Os dois arquivos nunca são apagados pelo tabularium sem a pessoa pedir. A junção automática por linha depende da identidade estável (PC-07).

### SIN-05 — O undo
Questões em aberto:
- O Ctrl+Z da grade desfaz a última operação do tabularium (`op.undo`, com o `caller` `tabularium`).
- Se o Alfred gravou depois, desfazer uma operação anterior do tabularium funciona? E desfazer a do Alfred é recusado (`authorship`): o que a tela mostra?
- O undo do próprio Obsidian não sabe nada disso.
- O `op.history` permite mostrar quem mudou o quê (GRA-01).

O Stein pediu que este item seja trabalhado com carinho.
**Status:** aberto.
**Consolidado na v0.3 (GPT, contador; S-05, S-06):** o revisor desenhou o Ctrl+Z supondo que o tabularium pudesse desfazer a própria operação depois de uma gravação do Alfred. **A S-05 mostrou que não pode:** o undo do incisa é uma pilha **por arquivo**; uma operação só se desfaz enquanto é a última do arquivo, e a gravação do Alfred numa outra linha já a torna `divergence` (`undoable: false` no histórico). Num CSV em que o Alfred grava todo dia, o Ctrl+Z da grade falharia com frequência.

Acolhido do revisor:
- o Ctrl+Z desfaz só a última operação do próprio tabularium, nunca a do Alfred;
- uma recusa é mostrada com o motivo, e a operação não some da pilha da grade como se tivesse sido desfeita;
- a tela distingue "desfazer a minha operação" de "voltar o arquivo ao que era";
- não há um segundo mecanismo de undo no tabularium.

**Proposto (juiz):** pedir ao incisa o undo de uma operação que não está no topo **quando nenhuma gravação posterior tocou as mesmas linhas** (G-165). A gravação do Alfred numa linha nova não toca a linha que a pessoa editou; desfazer a edição dela continua seguro. Quem decide a forma é o incisa. Até lá, a recusa diz o que aconteceu ("o Alfred gravou neste arquivo depois da sua edição") e oferece abrir o histórico (GRA-01). A alternativa descartada é o tabularium gravar os valores antigos por conta própria: seria um segundo undo, sem histórico de undo.
**Consolidado na v0.5 (DeepSeek, pesquisador):** **o juiz muda de posição, e o argumento novo é este:** a "reversão" não é um segundo undo, é uma **edição comum**, pedida pela pessoa, que passa pelo incisa, entra no histórico e é protegida pelo hash da linha como qualquer outra. **Proposto (juiz):** quando o `op.undo` é recusado, a tela oferece "reverter as minhas células": mostra o valor atual e o anterior de cada célula que a operação tocou e grava os anteriores com um `record.edit`, com o hash da linha de depois da operação. Se a linha mudou desde então, é `divergence`, e nada é gravado por cima. A tela distingue "desfazer" (o undo do incisa) de "reverter" (uma gravação nova). O G-165 continua sendo o caminho melhor; a reversão é para quando ele não puder.
**Consolidado na v0.6 (Grok, veterana do Excel):** acolhidos: o histórico (GRA-01) marca a única operação que ainda pode ser desfeita (a do topo da pilha do arquivo) e mostra "reverter" nas outras. **Decidido (juiz):** a reversão de várias células grava um pedido por linha (as células de uma linha num `record.edit` só) até o incisa ter o lote (G-158); com ele, um lote só, e um undo só. Antes de gravar, ela sempre mostra o valor atual e o que vai voltar.

---

## 15. PONTOS FRACOS (conhecidos), com a resolução proposta

| ID | Ponto fraco | Resolução proposta |
|---|---|---|
| PF-01 | Um processo por pedido ao incisa (cerca de 170 ms; L-1). Abrir, editar e reler somam processos | O lote (DEC-17) para colar e preencher; `medir` a abertura e a edição dentro do Flatpak |
| PF-02 | O tabularium não funciona sem o incisa, e o incisa precisa do Python dentro do Flatpak do Obsidian. A sondagem funcionou, mas o Python do pyenv usa bibliotecas do runtime do Flatpak, e uma atualização do runtime pode quebrá-lo | ARQ-02: caminho por máquina, lançador fixo, diagnóstico pelo `--manifest`, tela que explica. Verificar se vale um Python próprio, empacotado para não depender do runtime |
| PF-03 | CSVs que o incisa recusa (Latin-1, `;`, quebras misturadas; L-6) | FRO-03 |
| PF-04 | A coluna vazia não existe para o incisa (L-3) | A coluna de intenção (DEC-19) |
| PF-05 | O motor de fórmulas é uma segunda regra de número, ao lado da do incisa | PC-13 e PC-14 |
| PF-06 | Sem `npm` na máquina | ARQ-07 |
| PF-07 | **O incisa fica lento num CSV grande.** Cada pedido lê e analisa o arquivo inteiro: 30 mil linhas custam 5,3 s numa consulta e 11,2 s para editar uma célula, linearmente (seção 2). O `limit` não ajuda (4,9 s com `limit: 100`), e não há como ler aos pedaços. Com o "sem limite" da DEC-29, é o maior risco medido | Do incisa (pedido no livro geral, G-162). Caminhos, sem escolha ainda: (a) **perfilar** o incisa e achar onde vai o tempo (a análise, a conferência depois de gravar, o histórico) antes de mudar a arquitetura; (b) **um incisa residente**, que guarda a coleção analisada e só relê quando o arquivo muda (pelo tamanho e pela data, ou pelo hash); (c) **ler aos pedaços** (`offset` ou cursor no `record.query`), para a grade mostrar as primeiras linhas antes do resto. Do lado do tabularium: ler uma vez e filtrar na tela (FRO-04) e reler só quando o arquivo muda (ARQ-04). **O tabularium não lê o CSV sozinho para ganhar tempo:** isso violaria a R-02 |

**Consolidado na v0.3 (GPT, contador):**
- **PF-07:** acolhida a ordem, que é a do caminho (a): perfilar primeiro; depois, otimizar dentro do incisa; depois, ler aos pedaços com um marcador da versão lida (paginar com um `record.query` que relê tudo a cada página só multiplicaria o custo); o processo residente por último. O revisor nota que editar custa o dobro de consultar (11,2 s contra 5,3 s): há trabalho a mais no caminho da gravação (a conferência, o histórico, o undo). Para saber se uma leitura guardada ainda vale, nunca o tamanho e a data do arquivo: o hash (G-163). Toda otimização roda antes os testes de bytes, `divergence`, undo e histórico do incisa. Acrescentado ao G-162. A decisão é do incisa.
- **PF-02:** acolhido: o diagnóstico confere uma operação de verdade, e não só a existência do executável (ARQ-02). Antes de empacotar o Python à parte, medir o que a atualização do runtime do Flatpak quebra.
- **PF-05:** acolhido: o diagnóstico de uma diferença separa a **representação** (`4257.7` e `4.257,70` são o mesmo número) do **valor** (`4257.70` e `4257.71` não são). A bateria da GRA-09 compara os valores.
**Consolidado na v0.5 (DeepSeek, pesquisador):**
- **PF-07:** o revisor acrescenta o caminho mais barato, que o juiz acolhe: **não reler o que não mudou**. São três pedidos ao incisa, pequenos: o estado barato do arquivo (G-163), a leitura da cauda (G-162, com a S-15) e a linha gravada na resposta (G-167). O processo residente continua por último. A ordem entre esses pedidos e o lote (G-158) é a Q-16. **Decidido pelo Stein na DEC-38:** G-167 e G-163, depois G-158, por último G-162.
  **Consolidado na v0.6 (Grok, veterana do Excel):** rejeitada a primeira tela com "as primeiras 500 de ~30.000" antes da leitura aos pedaços: o `record.query` com `limit` analisa o arquivo inteiro do mesmo jeito (4,9 s com 30 mil linhas, seção 2), e a primeira tela não chega antes. Depende do G-162.

---

## 16. PONTOS CEGOS (o que ainda não sabemos se é problema), com a resolução proposta

| ID | Ponto cego | Resolução proposta |
|---|---|---|
| PC-01 | O LibreOffice aberto ao mesmo tempo | Resolvido pela DEC-20 (o aviso) |
| PC-02 | O undo de quem | SIN-05 |
| PC-03 | Não existe link para uma linha no Obsidian | Aceito como limite: a dependência entre linhas é visual (DEC-23) |
| PC-04 | O Bases passar a ler CSV | Aceito (DEC-24) |
| PC-05 | Outro plugin que também registra a extensão `csv` | Verificar o que o Obsidian faz (erro, ou o último ganha); avisar na tela de diagnóstico |
| PC-06 | A mudança externa no meio de uma edição | SIN-02 |
| PC-07 | **A identidade de uma linha sem nome.** O `ref` dela é `caminho:linha`, que muda quando uma linha acima é inserida ou apagada. A ordem lembrada (DEC-10) e as fórmulas perdem a linha | Aberto. Um CSV com `@document-title` não tem o problema; sem ele, a vista lembra a ordem por quê? |
| PC-08 | A entrada no locale é uma conversão | Resolvido pela reescrita da R-04 e pela FRO-02 |
| PC-09 | O conflito do Syncthing | SIN-04 |
| PC-10 | A coluna nova vai para o fim no arquivo (L-4) | Aceito: a ordem é da vista (DEC-10); no LibreOffice, a coluna aparece no fim |
| PC-11 | Fórmulas que buscam valores em outro CSV | FOR-04 |
| PC-12 | Séries que dependem da língua (`jan, fev`; `seg, ter`) | Do locale, nunca do código (GRD-05) |
| PC-13 | **Duas contas para a mesma soma.** O rodapé calculado pelo motor de fórmulas e o `record.aggregate` do incisa podem dar resultados diferentes (o vazio fora da conta, a dízima, o formato do número). A R-05 manda pedir ao incisa o que ele sabe fazer | **Decidido (juiz) na v0.2: tudo no motor de fórmulas.** O rodapé precisa dar o que o LibreOffice daria para a mesma fórmula (DEC-26), e o `record.aggregate` leva 5,6 s num CSV de 30 mil linhas (PF-07). A soma do incisa continua sendo a do Alfred e a do terminal. Se as duas discordarem no mesmo dado, é um defeito a investigar, não uma escolha. Opção descartada: dividir as funções entre o incisa e o motor |
| PC-14 | O ponto flutuante nas fórmulas | Aberto. Verificar se o motor escolhido tem aritmética decimal |
| PC-15 | A busca e o grafo do Obsidian não veem o conteúdo de um CSV | GRD-10 |
| PC-16 | Um CSV grande: o `record.query` devolve tudo num JSON | Medido na v0.2: 7,4 MB de JSON para 30 mil linhas. Ver o PF-07 |
| PC-17 | Uma atualização do runtime do Flatpak quebra o Python do incisa | PF-02 |
| PC-18 | Uma coluna criada por fora, que a vista lembrada não conhece | No fim (GRD-07), com o aviso de esquema (GRD-11) |

**Consolidado na v0.3 (GPT, contador):**
- **PC-05:** a F-01 não diz o que acontece com uma extensão já registrada: continua `medir`, com dois plugins de teste. **Decidido (juiz):** o tabularium tem um comando próprio, "Abrir no tabularium", que funciona mesmo quando outro plugin fica com o clique.
- **PC-07:** é o problema de estrutura mais sério do projeto, segundo o revisor, e o juiz concorda. O `caminho:linha` é endereço; o hash é conteúdo; nenhum dos dois é identidade. O nome **é** identidade: a S-04 mostrou que o incisa o garante único. O revisor propõe pedir ao incisa uma identidade técnica para cada linha, guardada numa coluna reservada e escondida na grade. Ela mudaria o CSV que o Alfred e o LibreOffice veem: foi levada ao autor (Q-10). **Decidido pelo Stein na DEC-30:** sem coluna técnica; a ordem lembrada é uma regra. O raciocínio do juiz, que levou à recomendação: O que precisa de identidade é a ordem manual de linhas sem nome; se a ordem lembrada for uma regra (ordenar por uma ou mais colunas), e não uma lista de posições, ela não precisa de identidade nenhuma, e a linha que precisar ser apontada tem nome.
- **PC-13:** acolhido: o resultado da tela vem só do motor, mas a bateria de testes o compara também com o `record.aggregate`, com as mesmas linhas e a mesma regra para o vazio.
- **PC-14:** respondido pela VAL-06: a referência é o LibreOffice, e o JavaScript ingênuo não a atinge.
- **PC-15:** acolhido: um comando "Buscar nos CSVs", que consulta sob pedido e abre a linha na grade; nada é indexado ao abrir o Obsidian.
- **PC-16:** acolhido: a leitura pede só os `fields` que a vista mostra, quando isso reduzir a resposta; medir separadamente o custo dentro do incisa e o do transporte.
**Consolidado na v0.4 (Qwen, colecionadora):**
- **PC-03:** a revisora discorda de aceitar o limite. Os fatos: o Obsidian só documenta o identificador de bloco (`^id`) em notas, com letras latinas, números e hífens (F-04), o que não cabe num nome como "O Nome da Rosa"; a API não documenta como o subcaminho chega à vista de um CSV (F-05, `medir`); no Bases, o subcaminho de um arquivo é o nome da vista (F-04), e o tabularium usaria o mesmo para as vistas (GRD-10); a renomeação de uma linha pelo incisa (`record.rename`) não corrige um link para ela, e o Alfred não o conhece. Q-14. **Decidido pelo Stein na DEC-36:** o limite continua aceito.
- **PC-07:** acolhido para quando houver referência a uma linha (P-04): só uma linha com nome pode ser citada.
- **PC-15:** rejeitado o NOVO-4 (pôr os CSVs na busca global do Obsidian): a API não tem como (F-05). Fica o comando "Buscar nos CSVs".
**Consolidado na v0.5 (DeepSeek, pesquisador):**
- **PC-15:** acolhido: a busca nos CSVs mostra o progresso, pode ser cancelada e dá os resultados que já achou; a pessoa escolhe a pasta.
- **PC-16:** **decidido (juiz):** a leitura em memória guarda os valores por coluna (uma lista por coluna), e não um objeto por linha, para gastar menos memória no Celeron.

---

## 17. PERGUNTAS EM ABERTO (Q)

| ID | Pergunta | Para quem |
|---|---|---|
| Q-01 | Os testes: `node:test` ou `vitest` (ARQ-08)? | **Respondida (v0.2):** técnica, decidida pelo juiz (DEC-25): `node:test` |
| Q-02 | Na FOR-04, o que é "a conversão"? | **Respondida (v0.2):** a sintaxe usual do LibreOffice e do Excel, para ser compatível na conversão para um formato que eles aceitam (DEC-26, FOR-07) |
| Q-03 | O CSV que o incisa recusa (FRO-03)? | **Respondida (v0.2):** converter para o que o incisa entende, se der; senão, só leitura ou erro (DEC-27) |
| Q-04 | Em quais máquinas o Obsidian roda? | **Respondida (v0.2):** em todas as do ecossistema (DEC-28). Fica para verificar se todas usam o Obsidian em Flatpak |
| Q-05 | Quantas linhas têm os maiores CSVs? | **Respondida (v0.2):** sem limite (DEC-29); o desempenho é o PF-07 |
| Q-06 | O rodapé: pelo incisa, pelo motor ou dividido (PC-13)? | **Respondida (v0.2):** técnica, decidida pelo juiz: o motor (PC-13) |
| Q-07 | O arquivo `.ods` ou `.xlsx` da conversão (FOR-07): quem grava? | **Respondida (v0.3):** o próprio tabularium, por ser um arquivo derivado (DEC-32) |
| Q-08 | A DEC-18 abre uma exceção para um arquivo derivado, gravado pelo tabularium? | **Respondida (v0.3):** sim (DEC-32) |
| Q-09 | Com o LibreOffice aberto, a grade só avisa ou fica só para leitura? | **Respondida (v0.3):** só leitura, com "editar assim mesmo" (DEC-31) |
| Q-10 | A ordem de linhas lembrada é uma regra ou uma posição escolhida linha a linha (que exigiria uma coluna técnica no CSV)? | **Respondida (v0.3):** uma regra; sem coluna técnica (DEC-30) |
| Q-11 | A referência a outro CSV nas fórmulas entra na v1? | **Respondida (v0.3):** só a uma coluna inteira; a uma célula, depois da v1 (DEC-34) |
| Q-12 | O fechamento verificável (GRA-11) entra? | **Respondida (v0.3):** depois da v1 (DEC-33) |
| Q-13 | A vista de cartões entra na v1? | **Respondida (v0.4):** depois da v1 (DEC-35) |
| Q-14 | Reabrir a DEC-23 e a PC-03 (link para uma linha)? | **Respondida (v0.4):** não; a DEC-23 continua (DEC-36) |
| Q-15 | O modo "seguir" entra na v1? | **Respondida (v0.5):** depois da v1 (DEC-37) |
| Q-16 | Que pedido ao incisa vem primeiro? | **Respondida (v0.5):** G-167 e G-163, depois G-158, por último G-162 (DEC-38) |

---

## 18. O QUE VEM DE GRAÇA (GRA)

| ID | O quê | De onde |
|---|---|---|
| GRA-01 | Um painel de histórico do CSV: quem mudou o quê e quando (o Alfred, o tabularium, o terminal) | `op.history` do incisa |
| GRA-02 | Um resumo por grupo, como uma tabela dinâmica simples (soma de `preço` por `mês`) | `record.aggregate` com `group_by` |
| GRA-03 | Uma pasta de notas e um CSV de mesmo nome mostrados juntos | a coleção unida do incisa |
| GRA-04 | A prévia de um lote antes de gravar (preencher 500 linhas mostra a diferença) | `dry_run` |
| GRA-05 | Renomear um CSV corrige os links `[[Compras.csv]]` da vault | `record.rename` |
| GRA-06 | Abrir uma tabela Markdown de uma nota na grade, só para ler | `note.tables` do incisa |
| GRA-07 | Abrir um `.xlsx` ou `.ods` na grade, só para ler, e copiar dele para um CSV | a mesma biblioteca da conversão (FOR-07), se for a SheetJS (verificar) |
| GRA-08 | Uma vista "o que mudou desde a última vez que abri" (as linhas que o Alfred gravou, destacadas) | o `op.history` do incisa, mais a data da última abertura guardada pelo tabularium |
| GRA-09 | **O LibreOffice como referência dos testes de fórmula.** O LibreOffice instalado roda sem interface (`--headless`), importa um CSV com fórmulas em pt-BR e exporta em ODF plano, com o resultado de cada célula (S-07). Uma bateria gerada por script é calculada por ele e pelo motor do tabularium, e as duas respostas são comparadas: a promessa da DEC-26 vira um teste automático. Vale também para as séries (GRD-05), o vazio (VAL-05) e o filtro (R-05) | o LibreOffice 26.8 em Flatpak, já instalado (sondagem do juiz, v0.3) |
| GRA-10 | **A configuração relida quando o Syncthing a troca.** O `Plugin.onExternalSettingsChange` avisa quando o `data.json` muda no disco por fora do Obsidian (VIS-04) | API do Obsidian, 1.5.7 (F-01) |
| GRA-11 | **O fechamento verificável** (do NOVO-1 do GPT, rodada 1). A pessoa marca um período como conferido ("novembro"); o tabularium guarda o filtro, o número de linhas, o total do motor e os hashes das linhas do período. Ao reabrir, diz se algo mudou desde o fechamento e o quê (linhas alteradas, novas, apagadas; a diferença no total). Não trava o CSV. Os hashes de linha já vêm em toda leitura; sem identidade estável, uma linha sem nome alterada aparece como "uma saiu, outra entrou". **Adiado** para depois da v1 (DEC-33, P-03). Autocrítica do revisor: um fechamento por hash do arquivo inteiro acusaria mudança a cada linha nova de outro mês; por isso, o fechamento é pelas linhas do período, não pelo arquivo | os hashes de linha e o `record.query` do incisa |
| GRA-12 | **O número com procedência** (do NOVO-3 do DeepSeek, rodada 3). Todo número calculado (rodapé, coluna de fórmula, resumo) tem "copiar com procedência": `média = 0,4237 (n = 720; 720 de 720 linhas; leitura 14:02; arquivo a1b2c3)`. É o irmão leve do fechamento (GRA-11). **Proposto (juiz)**; o hash do arquivo depende do G-163 | o motor (o `n`), a leitura (a hora), o incisa (o hash) |

**Consolidado na v0.3 (GPT, contador; S-06):**
- **GRA-01:** a S-06 mostrou o que o `op.history` traz: quem, quando, a operação (`update-row`) e o arquivo; não traz a linha nem os valores de antes e depois. O painel mostra exatamente isso. Uma mudança feita pelo LibreOffice não está no histórico; aparece como "mudança de fora, sem autor", nunca atribuída ao Alfred.
- **GRA-02:** acolhido: o resumo por grupo é calculado na leitura em memória, pelo motor das fórmulas (PC-13), e não pelo `record.aggregate` a cada filtro.
- **GRA-04:** acolhido: a prévia mostra a grade com o valor antigo, o novo e o motivo de cada recusa. Uma prévia não autoriza a gravação: o incisa refaz todas as conferências ao gravar, e uma mudança no meio é recusada.
- **GRA-07:** acolhido, com prioridade sobre a exportação com fórmulas vivas: a SheetJS lê `.xlsx` e `.ods` (F-03); a importação mostra qual aba, nunca executa fórmula nem macro, e copia valores por gravações comuns do incisa.
- **GRA-08:** **não vem de graça.** Sem a linha no `op.history` (S-06), a vista não sabe quais linhas o Alfred gravou. Fica dependente do G-163. Separar "a última abertura" de "a última conferência" (GRA-11).
**Consolidado na v0.4 (Qwen, colecionadora):**
- **GRA-08:** **vem de graça, em parte.** A revisora mostrou o caminho: toda leitura já traz o hash de cada linha; o tabularium guarda os hashes da última abertura e, na seguinte, marca as linhas novas e as alteradas, sem o `op.history`. **Decidido (juiz):** os hashes ficam no armazenamento local (a última abertura é de cada máquina), encurtados para 16 caracteres; numa linha sem nome, uma edição aparece como "saiu uma, entrou outra". Quem mudou continua dependendo do G-163. Rejeitado guardar só as linhas visíveis: uma linha nova fora do filtro de ontem sumiria do aviso.
- **GRA-03:** acolhido como proposta: a pasta e o CSV de mesmo nome abertos juntos, a grade do CSV e a lista das notas da pasta.
- **GRA-06:** acolhido: copiar linhas de uma tabela Markdown para um CSV é uma colagem (GRD-04), com o lote.
**Consolidado na v0.5 (DeepSeek, pesquisador):**
- **GRA-08:** rejeitado guardar os hashes no `data.json`, para a marcação ser a mesma nas duas máquinas: cada abertura gravaria o `data.json`, que o Syncthing sincroniza, e os conflitos dele (VIS-04) ficariam frequentes; 30 mil linhas somam cerca de 0,5 MB por CSV. A marcação continua por máquina.
- **GRA-09:** acolhida a média na bateria (ARQ-09).
- **GRA-09 (v0.6):** acolhidas `SOMASE`, `CONT.SE` e `PROCV` na bateria; as fórmulas vão ao LibreOffice já traduzidas para `A1` (S-16, FOR-05).
- **GRA-13 (v0.6), proposto (juiz):** a prévia de um CSV ao passar o mouse sobre um link `[[Compras.csv]]` numa nota: as primeiras linhas da vista padrão e um "abrir". O `registerHoverLinkSource` e a `HoverPopover` são da API pública (verificar se a prévia de página do Obsidian chama o plugin para um arquivo `.csv`). Só as primeiras linhas, para não ler um CSV grande a cada passada do mouse.
- **Rejeitado na v0.6:** o `this.<propriedade>` dentro da coluna de fórmula. O resultado da coluna de fórmula é calculado uma vez por CSV e compartilhado pelas vistas (VIS-05); com o `this`, ele dependeria da nota onde o bloco está. A ligação entre a nota e as linhas já existe no filtro do bloco embutido (EMB-01).
- **GRA-02:** acolhido: um botão "conferir com o incisa", sob pedido, roda o `record.aggregate` uma vez sobre as mesmas linhas e mostra a diferença, sem virar a fonte da tela (PC-13).

---

## 19. FORA DO ESCOPO DO TABULARIUM (atribuições de outras aplicações)

| O quê | De quem |
|---|---|
| A forma do arquivo CSV (aspas, separador, codificação, quebras de linha), a gravação segura, a trava, o undo, o histórico | incisa |
| Entender frases, perguntar à pessoa, agendar | Alfred |
| Converter um documento em PDF | composita |
| Vários usuários, colaboração em tempo real, servidor, nuvem, banco de dados, macros | ninguém (seção 0.3) |

---

## 20. HISTÓRICO DE ALTERAÇÕES

| Versão | Data | Mudança |
|---|---|---|
| 0.1 | 2026-11-11 | Criação, a partir da conversa do Stein com o juiz: as decisões DEC-01 a DEC-24, as regras R-01 a R-07 (propostas), os itens iniciais de cada seção e as sondagens do ambiente (o incisa dentro do Flatpak do Obsidian; 170 ms por pedido) |
| 0.2 | 2026-11-11 | As respostas do Stein às Q-01 a Q-05: as DEC-25 a DEC-29. A divisão do trabalho, frisada na seção 0 (o autor no negócio; o juiz e os revisores no desempenho, na implementação, nos pontos fracos e cegos e no que vem de graça); o status `decidido (juiz)`. A medição do incisa num CSV grande (seção 2) e o PF-07. Decididos pelo juiz: o filtro na tela (FRO-04), o `node:test` (ARQ-08), a virtualização (ARQ-06), o rodapé pelo motor (PC-13). Revistos: a R-05, a FRO-03 e a FOR-05 (as referências estruturadas do Excel). Novos: a FOR-07 (a conversão para `.ods` e `.xlsx`), a Q-07, a GRA-07 e a GRA-08 |
| 0.3 | 2026-11-11 | Consolidada a rodada 1: o GPT-6, como o contador doméstico. As objeções testáveis foram testadas (S-01 a S-08) e as fontes conferidas (F-01 a F-03), na seção 0.5. Os achados que mudam o desenho: o undo do incisa é por arquivo (SIN-05, G-165); o `record.query` não diz a versão do arquivo e o `op.history` não diz a linha (G-163); o `;` e o CRLF não são problema, só a codificação (FRO-03); o LibreOffice não calcula como o JavaScript, e a referência das fórmulas vira um teste contra ele (VAL-06, GRA-09); o HyperFormula não tem referências estruturadas (ARQ-09, FOR-05); o nome de uma linha é único pelo contrato (GRD-02). Decididos pelo juiz: R-04 (o `ValueCodec`), ARQ-01, ARQ-03 (`FileView`), ARQ-04, ARQ-07, ARQ-08, VAL-01, VAL-02, VAL-06, FOR-03, GRD-01, GRD-08, VIS-04, VIS-05. Rejeitados: a AST guardada (FOR-03), a aritmética decimal exata (VAL-06), o perfil de entrada por arquivo (VAL-02), o hash do arquivo em toda edição (R-03). Novos: GRD-11, VIS-05, GRA-09 a GRA-11, Q-08 a Q-12; pedidos ao incisa G-163 a G-165. Decisões do Stein: DEC-30 (a ordem de linhas é uma regra), DEC-31 (com o LibreOffice aberto, só leitura) e DEC-32 (o arquivo derivado é do tabularium), DEC-33 (o fechamento verificável depois da v1) e DEC-34 (na v1, a referência a outro CSV só a uma coluna inteira), respostas às Q-10, Q-09, Q-08, Q-12 e Q-11 |
| 0.4 | 2026-11-11 | Consolidada a rodada 2: a colecionadora (o Qwen3.7-Plus). Sondagens S-10 a S-13 e fontes F-04 e F-05. Os achados: uma coluna renomeada por fora é recriada em silêncio por uma edição (R-03, pedido G-166 ao incisa); o `@` é do incisa (DEC-10); o LibreOffice confirma `SOMA` sobre tudo e `SUBTOTAL` sobre as visíveis (R-05); o `this` do Bases dá os filtros dinâmicos do bloco embutido (EMB-01); a GRA-08 vem de graça pelos hashes de linha guardados; não há API de busca global (PC-15). Decididos pelo juiz: R-01 (restaurar a cópia; validação por entrada), R-03, R-04 (exibição sem `Number`), R-05 (o resumo sobre as visíveis), EMB-01 (`this`), GRA-08. Propostos: o clique na etiqueta filtra (VAL-04), abrir numa vista pelo link (GRD-10). Rejeitados: os padrões de domínio (R-04), `@ordem` (DEC-10), `{{propriedade}}` (EMB-01), a junção automática por seção (VIS-04), os nomes antigos guardados (VIS-03), a busca global (PC-15). Respostas do Stein: DEC-35 (a vista de cartões depois da v1) e DEC-36 (a DEC-23 continua; sem link para uma linha). A nota de contribuição de cada revisor, na seção 0.5 |
| 0.5 | 2026-11-11 | Consolidada a rodada 3: o DeepSeek, como o pesquisador. Sondagens S-14 (o incisa completa as casas e nunca arredonda; a resposta não traz o texto gravado) e S-15 (sem `offset`). O juiz mudou de posição na SIN-05: a reversão como edição comum, quando o undo é recusado. Decididos pelo juiz: R-05 (a hora da leitura; "desatualizado"), VAL-01 (a data-hora ISO), VIS-02 (agrupar por coluna de fórmula), PC-16 (valores por coluna). Acolhidos: o rascunho com a linha de origem (R-01), a condição do cabeçalho pela lista inteira (R-03, G-166), os tempos limite por pedido (ARQ-01), o atraso adaptativo (ARQ-04), as condições para não mesclar (SIN-02). Rejeitados: o arquivo pela metade (ARQ-04), o preencher pelo `where` (ARQ-05), o oráculo do script na tela (ARQ-09), os hashes no `data.json` (GRA-08). Novos: GRA-12, Q-15, Q-16; pedido G-167; G-162, G-163 e G-166 atualizados. Respostas do Stein: DEC-37 (o modo "seguir" depois da v1) e DEC-38 (a ordem dos pedidos ao incisa). O modelo de resposta não pede mais o nome do modelo: os revisores escreviam "Claude", o nome do juiz no cabeçalho (seção 0.5) |
| 0.6 | 2026-11-11 | Consolidada a rodada 4: o Grok, como a veterana do Excel. Sondagem S-16: o LibreOffice 26.8 não calcula as referências estruturadas (`Err:507`) e a exportação para `.ods` as estraga. Decididos pelo juiz: FOR-05 (a forma estruturada só dentro do tabularium; `A1` na exportação), GRD-01 (Ctrl+D, Ctrl+;, Ctrl+Shift+;, pelo `scope` da vista), GRD-04 (a prévia como grade de antes e depois), GRD-05 (a alça grava ao soltar), GRD-08 (o remapeamento da renomeação feita pelo tabularium), DEC-10 (a regra de ordenação órfã), R-04 (a célula marcada quando o texto gravado difere), SIN-05 (a reversão por linha até o lote). Rejeitados: a primeira tela parcial antes do G-162 (PF-07), o `this.` na coluna de fórmula. Novo: GRA-13. O G-164 ganhou a observação do nome antigo |

---

## 21. MODELO DE RESPOSTA (use exatamente este formato)

```markdown
# Resposta como <persona> — <data> — sobre o documento v<versão>

## <ID do item>   (ex.: R-03, FOR-05, PC-07)
- **Posição:** concordo | concordo com ressalvas | discordo
- **Sobre os consolidados anteriores (se houver):** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## Itens novos
### NOVO-1 — <título>
- **Seção sugerida:**
- **Descrição:**
- **Cena de uso:**
- **Como verificar ou medir:**
- **Autocrítica (fracos, cegos, resolução):**

## Top 3
1.
2.
3.

## 3 perguntas para o autor
1.
2.
3.
```
