# tabularium — Diário de Decisões Vivo

> **Versão do documento:** 0.7 · **Criado em:** 2026-11-11 · **Atualizado em:** 2026-11-11 · **Autor e decisor:** Stein · **Juiz/consolidador:** Claude
> **Idioma do documento:** PT-BR (identificadores de código em inglês)
> **O que é:** o documento em que o tabularium, o plugin do Obsidian que abre, mostra e edita os CSVs da vault, é discutido por várias IAs até chegar a um consenso de qualidade. É **vivo**: cada rodada de revisão é consolidada numa versão nova, e a revisão seguinte opina também sobre as opiniões anteriores, até que cada item convirja (seção 0.8).
> **Precedência:** ainda não há especificação. As regras do ecossistema (seção 3) valem acima de tudo; depois, as regras invioláveis (seção 4, aceitas na DEC-39); depois, as decisões do autor (seção 5). O resto deste diário é proposta.
> **Pendências:** `docs/pendencias.md` (P-nn). **Prompts dos revisores:** `docs/prompts-revisao.md`. **O caminho da discussão até a v0.6**, com todas as linhas "Consolidado na v0.x": `docs/historico/tabularium-diario-v0.6.md`.

---

## 0. INSTRUÇÕES PARA A IA QUE ESTÁ LENDO (leia antes de tudo)

Você foi convidada a **revisar e contribuir** com o **tabularium**, um plugin do Obsidian para planilhas CSV, parte do ecossistema pessoal de um assistente chamado Alfred. Este documento é lido por várias IAs, cada uma no papel de uma **persona** que usa planilhas de um jeito diferente (o prompt que você recebeu junto com este documento diz qual é a sua). Um juiz (Claude) consolida as contribuições, e o autor (Stein) decide. Ainda não há código. Respostas genéricas, elogios vazios ou propostas que ignoram as regras abaixo serão descartadas.

**A divisão do trabalho (DEC-25).** O autor cuida das **regras de negócio**: o que o cliente quer e as regras invioláveis (seções 4 e 5); você pode contestá-las com argumento. **O seu trabalho, e o do juiz, é o resto:** (1) desempenho; (2) estratégias de implementação; (3) resolver os pontos fracos e cegos; (4) enxergar o que não está sendo discutido; (5) **enxergar ferramentas e possibilidades que vêm de graça com o que já está sendo feito** (seção 18). O item 5 é o mais importante para o autor. As decisões técnicas são do juiz, não do autor: não devolva ao autor uma escolha técnica; proponha a sua, com o porquê.

**Pense junto, e não só responda.** Para cada item, traga a sua solução e as **perguntas** que ninguém fez ainda: uma pergunta boa, que abre uma ideia melhor, vale mais que uma resposta pronta.

### 0.1 Como ler e responder

1. **Comece pela seção 0.7**, o mapa do potencial de trabalho: responda de cima para baixo; o topo é onde a sua resposta mais vale.
2. **Responda item por item, na ordem do documento**, citando o ID (`R-03`, `FOR-02`, `PC-07`…), no modelo da seção 21. Toda resposta tem pelo menos "Posição", "Cena de uso" e "Perguntas que este item levanta"; nos demais campos, "—" quando não houver nada relevante.
3. **Não gaste um item resolvido.** Um item `aceito`, `rejeitado`, `adiado`, `convergido` ou `decidido (juiz)` sem objeção nova **não precisa de resposta**: pule-o. Responder "concordo" a ele não conta. Se tiver um argumento novo, responda; se não, use o espaço num `NOVO-n` sobre algo que ninguém abriu.
4. **Fale como a sua persona e como engenheira.** A "Cena de uso" é a persona num momento concreto do dia; o resto é análise técnica.
5. **Aponte pontos fracos e cegos novos**, sempre com uma sugestão para resolvê-los.
6. **Itens novos** vão no fim, com ID provisório `NOVO-1`, `NOVO-2`…, indicando a seção. Toda resposta traz pelo menos um `NOVO-n` do tipo "vem de graça" ou "ninguém está discutindo".
7. **Autocrítica é obrigatória** em cada proposta nova sua.
8. **Verifique a consistência interna:** contradições entre itens e IDs errados valem tanto quanto ideias novas.
9. **Mude de ângulo:** a pessoa que nunca sai do teclado; quem vem do Excel; o Alfred gravando no mesmo CSV com a grade aberta; duas máquinas sincronizando; um CSV de 50 mil linhas; a vault daqui a dois anos; o dia em que o Obsidian mudar a API.
10. Termine com **"Top 3"** (os três apontamentos que, ignorados, mais prejudicariam o tabularium) e **"3 perguntas para o autor"** — só perguntas de negócio que o documento ainda não respondeu (confira a seção 5 e a 17 antes).

### 0.2 Regras de conduta

- **Respeite o ambiente da seção 2:** Celeron com 3,7 GB de RAM, Linux, Obsidian em Flatpak, offline, um usuário só. Proposta que exija nuvem, servidor, conta online ou GPU é descartada.
- **Respeite as regras do ecossistema (seção 3) e as invioláveis (seção 4).** Pode contestá-las; não pode propor algo que as viole sem antes contestar a regra.
- **Não invente fatos sobre a API do Obsidian, o Bases, bibliotecas e licenças.** Sem certeza, escreva "verificar". Um número de desempenho sem a máquina em que foi medido vale como "verificar".
- **Prefira o que já existe e é maduro.** Construir do zero precisa de justificativa.
- **Seja concreto:** "colar `1.500` é recusado, porque no pt-BR é mil e quinhentos e no en-US é um e meio" ajuda; "melhore a colagem" não.
- **Você não altera o status de nenhum item.** Só o autor aprova. Você propõe.

### 0.3 Critérios do juiz

- **Entra:** contradição real; ponto fraco ou cego com exemplo e caminho de solução; proposta que melhora a experiência ou protege os dados de forma verificável; pergunta que muda o desenho; ferramenta verificável que cumpre a seção 2; simplificação.
- **Sai como ruído:** generalidade; elogio; repetição do que já está no documento; afirmação sobre API ou biblioteca sem fonte nem "verificar".
- **Sai como fora do escopo:** o que é do incisa (a forma do CSV, a gravação, o undo), do Alfred ou do Obsidian (seção 19). O que precisa do incisa entra como pedido ao incisa, nunca como regra de CSV no tabularium.
- **Sai como *overengineering*:** complexidade para um problema que o autor não tem (vários usuários, servidor, sincronização própria, banco de dados, macros).
- **Toda objeção técnica testável é testada pelo juiz antes de consolidada** (as sondagens S-nn, seção 0.5).
- Revisores de **famílias de modelo diferentes** que convergem contam como sinal forte. Concordar com tudo não conta.

### 0.4 Legenda de status e prefixos de ID

| Status | Significado |
|---|---|
| `aceito` | Decidido pelo autor. Pode ser contestado com argumento novo |
| `proposto` | Sugestão do juiz ou de um revisor, ainda não aprovada |
| `aberto` | Pergunta sem resposta |
| `medir` | A decisão depende de um número de um protótipo |
| `convergido` | Duas rodadas seguidas, de famílias diferentes, sem objeção nova (seção 0.8); aguarda o autor |
| `decidido (juiz)` | Decisão técnica do juiz por delegação do autor (DEC-25). Contestável com argumento técnico |
| `rejeitado` | Descartado, com o motivo |
| `adiado` | Fica para uma versão posterior, com o ID mantido |

Prefixos: **R** regras invioláveis (4) · **DEC** decisões do autor (5) · **FRO** fronteiras (7) · **ARQ** arquitetura (8) · **GRD** a grade e o uso (9) · **VAL** valores (10) · **FOR** fórmulas (11) · **VIS** vistas (12) · **EMB** bloco embutido (13) · **SIN** sincronização e undo (14) · **PF** pontos fracos (15) · **PC** pontos cegos (16) · **Q** perguntas (17) · **GRA** o que vem de graça (18).

**Forma de um item resolvido** (desde a v0.7, para o documento não crescer): o texto diz o estado atual, em poucas linhas, e a **Origem** cita as decisões, as sondagens e as rodadas de onde veio. O caminho da discussão está no histórico (cabeçalho) e nas respostas cruas.

### 0.5 Revisões recebidas, sondagens e fontes

| Rodada | Modelo | Persona | Arquivo (`docs/revisoes/`) | Consolidada na | Contribuição (1 a 5) |
|---|---|---|---|---|---|
| 1 | GPT-6 | o contador doméstico | `rodada1-gpt-contador.md` | v0.3 | 4 |
| 2 | Qwen3.7-Plus | a colecionadora | `rodada2-qwen-colecionadora.md` | v0.4 | 3 |
| 3 | DeepSeek (versão não encontrada) | o pesquisador | `rodada3-deepseek-pesquisador.md` | v0.5 | 4 |
| 4 | Grok (versão não informada) | a veterana do Excel | `rodada4-grok-veterana.md` | v0.6 | 3 |
| 5 | Kimi (versão não informada) | o usuário de teclado | `rodada5-kimi-teclado.md` | v0.7 | 4 |

As respostas cruas nunca são editadas. **O nome do modelo vem do Stein**, ao salvar o arquivo: o Qwen e o DeepSeek escreveram "Claude", o único nome de modelo do documento (o do juiz), porque o prompt não lhes dizia qual modelo eram (o pensamento do DeepSeek mostra a causa); por isso a seção 21 não pede o nome.

**A nota de contribuição** é do juiz, pedida pelo Stein para escolher a ordem dos revisores nas próximas aplicações: vale o que sobreviveu à consolidação (achados confirmados por teste, propostas acolhidas, "de graça" verdadeiro), menos os erros de fato e as propostas contra o documento.
- **GPT-6, 4:** objeções testáveis que mudaram o desenho (precisão do motor, SheetJS, mesclagem de três vias, identidade de linha). Contra: supôs um undo por linha, pediu aritmética decimal contra a DEC-26, longo demais.
- **Qwen3.7-Plus, 3:** um defeito real (S-10) e o caminho da GRA-08. Contra: quatro "vem de graça" falsos.
- **DeepSeek, 4:** a leitura que não relê o que não mudou; o argumento que mudou a SIN-05; as condições para não mesclar. Contra: dois medos desmentidos (S-14, troca atômica) e duas propostas inviáveis.
- **Grok, 3:** atalhos da veterana, a prévia como grade, a pergunta que levou à S-16. Contra: muito "concordo", propostas já decididas, perguntas ao autor já respondidas.
- **Kimi, 4:** o tabularium inteiro pelo teclado com o que a API já dá (`addCommand`, `FuzzySuggestModal`, estado da folha), a coerência entre a grade e o terminal (o filtro com a gramática do `where`, testes cruzados), a concorrência entre vistas (S-17). Contra: dezenas de blocos "concordo" vazios; o cache de inferência é complexidade sem medida.

**As sondagens do juiz** (2026-11-11, Celeron N4020, vault inventada em `mktemp -d`, incisa 1.99.0, LibreOffice 26.8.1.1 em Flatpak sem interface):

| ID | O que foi testado | Resultado |
|---|---|---|
| S-01 | `record.query` | cada item traz `ref`, `hash` da linha e `fields`; **não vem o hash do arquivo** (G-163) |
| S-02 | CSV com `;` e CRLF, em UTF-8 | lido sem problema; o incisa recusa a **codificação**, não o separador (FRO-03) |
| S-03 | `record.edit` com hash velho | `divergence` com o hash e os **`fields` atuais**: os três lados da mesclagem (SIN-02) |
| S-04 | `record.add` com nome repetido | `already_exists`: **o nome de uma linha é único** |
| S-05 | undo depois de o Alfred gravar outra linha | recusado: **o undo do incisa é por arquivo**, uma pilha (SIN-05) |
| S-06 | `op.history` | `operation_id`, `caller`, `operation`, `ref` **do arquivo**, `at`, `undoable`; sem valores de antes e depois |
| S-07 | LibreOffice, fórmulas em pt-BR | guarda `of:=SUM(0.1;0.2;-0.3)` (forma canônica inglesa); `0,1+0,2=0,3`; 100 mil × `0,01` = `1000` exato |
| S-08 | as mesmas contas no `Number` do JavaScript | `0.30000000000000004`; 100 mil × `0,01` = `999.9999999992356`: **o JS ingênuo não dá o número do LibreOffice** |
| S-09 | `record.edit` com `where` `exists`, `all`, `unset` | uma operação: a coluna sai do arquivo (GRD-08); o `exists` exige o booleano `true` |
| S-10 | coluna renomeada por fora, depois `set` na antiga | `committed`: **a coluna antiga é recriada no fim, em silêncio** (R-03, G-166) |
| S-11 | `set` em `@ordem` | recusado: **o `@` é do incisa** |
| S-12 | lista na célula | chega já lida: `["ficcao","policial"]` |
| S-13 | LibreOffice com uma linha escondida por filtro (10, 20 escondida, 30) | `SOMA` 60; `SUBTOTAL(9)` e `SUBTOTAL(109)` 40 (R-05) |
| S-14 | número numa coluna de números | casas misturadas: grava como veio; todas com 2 casas: **completa** (`0.4` → `0.40`) e **nunca arredonda** (D-331 do incisa); a resposta não traz o texto gravado (G-167) |
| S-15 | `record.query` com `offset` | `unknown key`: não há leitura de uma parte (G-162) |
| S-16 | LibreOffice, referências estruturadas (`T1[@qtd]`, `SOMA(T1[qtd])`, `T1[[#Esta linha];[preco]]`) num intervalo de banco de dados com cabeçalho, por macro Python; exportar para `.ods` e `.xlsx` | **nenhuma calcula** (`Err:507`; o controle `SOMA(B2:B3)` dá 7); o `.ods` estraga a forma. Intervalo criado pela API; pela interface, não testado (FOR-05) |
| S-17 | dois `record.edit` **simultâneos** no mesmo CSV, em linhas diferentes, 5 vezes | 10 de 10 `committed`, nenhuma gravação perdida: **o incisa serializa** as gravações no mesmo arquivo (ARQ-01) |
| S-18 | `record.query` com `where` em OU; o manifesto | `where must be a list of filters`: **o `where` é só E** (uma lista); o `record.query` aceita `sort`, `limit` e `fields` (FRO-04) |

**As fontes conferidas pelo juiz** (documentação oficial, lida em 2026-11-11):

| ID | Fonte | O que diz |
|---|---|---|
| F-01 | `obsidian.d.ts` | `loadLocalStorage`/`saveLocalStorage` públicos desde a 1.8.7, por vault; o `TextFileView` grava ao fechar, o `FileView` não guarda texto; `on('modify')` não diz se vale para mudança por fora; `onExternalSettingsChange` (1.5.7); `registerBasesView` (1.10) aceita vistas, **não fonte de dados** |
| F-02 | HyperFormula 3.5.0 | `Number` com `precisionRounding` e `precisionEpsilon`; GPLv3 ou comercial; nomes localizados sem `ptBR` (pacote próprio possível); **sem referências estruturadas** |
| F-03 | SheetJS CE 0.20.3 | Apache 2.0; lê e grava `.xlsx`/`.ods` com fórmulas como texto, **não calcula**; só no CDN da SheetJS (o `npm` parou na 0.18.5) |
| F-04 | ajuda do Obsidian | no Bases, `this` são as propriedades da nota que embute; vistas tabela, lista, cartões, kanban, mapa; resumos sobre o resultado da vista; `![[X.base#Vista]]`; `^id` só letras latinas, números e hífens; **não existe `{{propriedade}}`** |
| F-05 | `obsidian.d.ts`, 2ª leitura | `setEphemeralState` e `OpenViewState.eState`, mas o subcaminho de `[[x.csv#algo]]` até a vista não é documentado (`medir`); **sem API para a busca global**; cartões e tabela do Bases não exportados; há `registerObsidianProtocolHandler` e `registerHoverLinkSource` |

### 0.6 Curadoria do documento (para o juiz)

- Todo tópico tem um **potencial de trabalho de 0 a 10**, que nasce em 10 e é reavaliado a cada rodada (0.7). Abaixo de 3, o tópico é consolidado e sai do mapa; entra outro, que tinha ficado de fora por ser menos prioritário.
- Um item resolvido fica curto: o estado atual e a **Origem**. As linhas "Consolidado na v0.x" só aparecem na versão da rodada que as gerou e são incorporadas ao texto na versão seguinte.
- O documento não cresce de uma versão para a outra: o que está resolvido encolhe para dar lugar ao que está aberto e aos pontos novos.
- Uma objeção testável só entra depois de testada; o teste vira uma linha S-nn.
- Toda versão ganha uma linha no histórico (seção 20).

### 0.7 O que está aberto e os pedidos da rodada 6

**O potencial de trabalho.** Todo tópico nasce com potencial **10/10**. A cada rodada, o juiz o reavalia: argumento novo, achado testado, proposta acolhida mantêm o potencial; respostas repetidas e "concordo" vazio o derrubam. Abaixo de 3, o tópico é **consolidado** (vira o estado atual e a Origem) e sai deste mapa, dando lugar a um tópico novo, que entra com 10/10. **Responda de cima para baixo:** o topo é onde a sua resposta mais vale; os tópicos fora do mapa não precisam de resposta.

| Potencial | Tópico | Por quê |
|---|---|---|
| 10 | **ARQ-10** — o plugin não pesar ao abrir o Obsidian | novo na v0.7 |
| 10 | **GRD-12** — a acessibilidade e o tema da grade | novo na v0.7 |
| 10 | **GRD-13** — o primeiro uso | novo na v0.7 |
| 10 | **EMB-02** — muitos blocos numa nota | novo na v0.7 |
| 10 | **PF-08** — a API do Obsidian mudando | novo na v0.7 |
| 9 | **PF-07** — o CSV grande (11 s para editar uma célula com 30 mil linhas) | o maior risco medido; falta o **número**: como montar, com o menor código, o protótipo que mede abrir, editar e reler no Celeron, dentro do Flatpak? |
| 9 | **ARQ-09** — o motor de fórmulas | a bateria está definida e não rodou; HyperFormula (GPLv3) ou outro? `SUBTOTAL` com linhas escondidas, que o motor não conhece |
| 7 | **FOR-05** — as referências depois da S-16 | há como o LibreOffice calcular `[@coluna]` (repetir pela interface)? Algum caso que a tradução para `A1` quebra? |
| 7 | **F-05 e ARQ-04** — o subcaminho `[[x.csv#vista]]` e o `modify` dentro do Flatpak | ambos `medir`: qual o menor plugin de sondagem que responde os dois? |
| 6 | **FOR-04** — a forma escrita da referência a outro CSV | a recomendação mudou com a S-16; ninguém opinou ainda |
| 6 | **GRA-03, GRA-06** — a pasta e o CSV juntos; a tabela Markdown na grade | propostos desde a rodada 1, quase sem resposta |
| 5 | **GRD-01, GRA-14** — toda ação como comando com atalho configurável | decidido na v0.7 (rodada 5); falta outra família contestar |
| 5 | **FRO-04** — o filtro com a semântica do `where` e testes cruzados | decidido na v0.7; o OU e o NÃO vão além do incisa (S-18) |
| 5 | **SIN-04** — o conflito do Syncthing | proposto desde a rodada 1; só "concordo" desde então |
| 5 | **PC-05, PF-02, VIS-04** — `medir` pequenos (outro plugin com `csv`; o runtime do Flatpak; o evento do `data.json`) | precisam de uma sondagem, não de opinião |
| 4 | **ARQ-01** — a fila de gravação por CSV | decidido na v0.7; a S-17 já mostrou que o incisa serializa |
| 4 | **GRA-12, GRA-13** — o número com procedência; a prévia ao passar o mouse | propostos; uma rodada de opinião cada |
| 3 | **SIN-05** — o undo e a reversão | resolvido; três rodadas seguidas confirmando |

**Consolidados (abaixo de 3, fora do mapa):** R-01 a R-07 (`aceito`, DEC-39); FRO-01 a FRO-03; ARQ-02, ARQ-03, ARQ-05 a ARQ-08; GRD-02 a GRD-11; VAL-01 a VAL-06; FOR-01 a FOR-03, FOR-06, FOR-07; VIS-01 a VIS-03, VIS-05; EMB-01; SIN-01 a SIN-03; GRA-01, GRA-02, GRA-04, GRA-05, GRA-07 a GRA-11. Só responda a um deles com argumento novo.

**Pedido de sempre:** o que vem de graça (seção 18) e o que ninguém está discutindo, como `NOVO-n`: ele entra no mapa com 10/10.

### 0.8 Como a discussão converge

- Cada rodada gera uma versão. O juiz consolida, testa as objeções testáveis e marca o que foi acolhido e rejeitado.
- **Um item converge** quando passa **duas rodadas seguidas**, com famílias diferentes, sem objeção nova nem proposta nova acolhida. O juiz o marca `convergido` e o leva ao autor.
- **A discussão termina** quando todo item está `aceito`, `rejeitado`, `adiado` ou `medir`. O `medir` vai para um protótipo.
- **O protótipo manda mais que o consenso:** numa questão mensurável, um experimento reprodutível vale mais que qualquer número de concordâncias.

---

## 1. VISÃO

O tabularium abre os arquivos `.csv` da vault **dentro do Obsidian**, numa grade que se edita e se consulta como uma planilha, e faz com os CSVs o que o Bases faz com as notas: vistas, filtros, ordenação, fórmulas e resumos.

**Por que existe.** No ecossistema do Alfred, um CSV é uma **coleção de itens sem corpo**: notas sem a burocracia de um `.md` cada, só com os campos. O Alfred grava nesses CSVs pelo incisa. O Obsidian não abre CSV, e a pessoa precisa sair para o LibreOffice. As dores, na ordem do autor (DEC-03): (1) ter de sair do Obsidian; (2) o LibreOffice estragando os dados (`001` vira `1`; `1.500` vira mil e quinhentos).

**O que o tabularium é:** a apresentação e a edição. **O que ele não é:** um leitor ou gravador de CSV; isso é do incisa (R-02, DEC-18).

**O que o diferencia dos plugins de CSV que já existem** (Rich CSV, Table CSV, CSV Table, Tabula; verificar o que cada um faz): nenhum byte fora da célula editada muda; a gravação respeita a trava que o Alfred também usa; nada é gravado por cima de uma mudança que a grade não viu; cada edição tem undo e histórico, com autoria.

---

## 2. AMBIENTE (restrições reais)

| O quê | Situação | Fonte |
|---|---|---|
| Obsidian | 1.14.5 em **Flatpak**, com acesso à pasta pessoal, sem `flatpak-spawn --host` | sondagem, 2026-11-11 |
| incisa dentro do Flatpak | roda (`--manifest` respondeu: incisa 1.99.0, contrato 1) | sondagem, 2026-11-11 |
| Custo de uma chamada | ~170 ms num CSV pequeno, quase tudo a partida do Python; **cresce com o CSV** (abaixo) | sondagem, fora do Flatpak, Celeron |
| Máquinas | todas as do ecossistema (DEC-28): a mais fraca é o Celeron N4020 (3,7 GB); a do Alfred, um i5 650 sem AVX | DEC-28 |
| Tamanho dos CSVs | **sem limite** (DEC-29) | DEC-29 |
| Sincronização | Syncthing, com o `.obsidian` junto; backup no MEGA | DEC-14 |
| Rede, usuário, plataforma | offline; um usuário; só desktop na v1 | DEC-15 |
| Ferramentas | Node 22.22.1, **sem `npm`** (ARQ-07) | sondagem |
| LibreOffice | 26.8.1.1 em Flatpak; sem interface, serve de referência das fórmulas (GRA-09) | sondagem |

**O incisa num CSV grande** (Celeron, fora do Flatpak, 5 colunas, gerado por script):

| Linhas | `record.query` (tudo) | `record.edit` de uma linha | Memória |
|---|---|---|---|
| 1.000 | 0,38 s | 0,58 s | 27 MB |
| 5.000 | 0,97 s | 1,85 s | 37 MB |
| 30.000 | 5,29 s | 11,24 s | 91 MB |

Com 30 mil linhas, `limit: 100` levou 4,91 s; o `record.aggregate`, 5,63 s; o JSON inteiro tem 7,4 MB. Cada pedido analisa o arquivo inteiro (PF-07).

---

## 3. O ECOSSISTEMA (vale acima deste diário)

### 3.1 O Alfred e o contrato

O Alfred entende frases em português e chama as aplicações, que falam entre si **só pelo protocolo** (um JSON pela entrada padrão, um pela saída). O contrato: `~/dev/alfred/docs/02-contrato-alfred-aplicacoes.md`. O tabularium **não é chamado pelo Alfred**: é um cliente do incisa. Vale para ele o lado de quem chama: o envelope (`contract_version`, `request_id`, `caller`, `capability`, `params`), o `caller` `tabularium`, o `ref` e o `hash`, a recusa `divergence` e a autoria do undo (`authorship`).

Regras do ecossistema: **nenhuma língua presa ao código** (textos, nomes de função, meses vêm de arquivos de locale); **nada de domínio no código**; **recusar em vez de adivinhar**.

### 3.2 O incisa: o que oferece e o que não faz

O incisa lê e grava, de forma exata, um `.md` ou `.csv` da vault por invocação; é o guardião das regras do CSV (RFC 4180, só UTF-8, nenhum byte fora da região alterada muda). Fonte da verdade: `~/dev/incisa/docs/especificacao.md`, seções 4.2 e 9.2. Um CSV é uma **coleção**: cada linha um item sem corpo; `@document-title`, quando existe, é o nome; todo valor é texto; lista em JSON na célula. `ref`: `/vault/Compras.csv/Pão` (com nome) ou `/vault/Compras.csv:12` (sem nome).

| Capacidade | O que faz |
|---|---|
| `collection.fields` | as colunas, na ordem do cabeçalho |
| `record.query` | os itens, com `where` (lista de filtros em E: `eq`, `ne`, `contains`, `gt`, `lt`, `gte`, `lte`, `exists`), `sort`, `limit`, `fields` |
| `record.aggregate` | `sum`, `count`, `avg`, `median`, `min`, `max`, `count_distinct`, com `where` e `group_by` |
| `record.add` | uma linha nova; numa pasta, um CSV vazio |
| `record.edit` | células de uma linha (`set`, `unset`, `add`, `remove`), com o hash; ou várias linhas com `where` + `all`, o mesmo valor |
| `record.delete`, `record.rename` | apagar; renomear uma linha ou um CSV (corrige os links da vault) |
| `op.undo`, `op.redo`, `op.history` | desfazer, refazer, listar, com autoria |
| `request.status`, `dry_run` | o desfecho de uma resposta perdida; a prévia sem gravar |

**Limites de hoje:** L-1 um processo por pedido; L-2 sem valores diferentes em várias linhas numa operação (G-158); L-3 coluna vazia não existe; L-4 coluna nova vai para o fim; L-5 não reordena; L-6 só UTF-8 (quebras misturadas ou colunas repetidas: só leitura); L-7 não converte valores, e um número segue o formato da coluna (S-14).

### 3.3 O Obsidian

- **O Obsidian é soberano nas regras dele.** O link é `[[Compras.csv]]`; **não existe link para uma linha**, e o tabularium não inventa um (DEC-36).
- **O Obsidian não abre CSV.** Um plugin que registra a extensão `csv` faz o Obsidian listá-lo e vigiá-lo (dois plugins com a mesma extensão: PC-05).
- **O Bases** é o modelo (DEC-05). Se um dia ler CSV, o tabularium perde o sentido, com festa (DEC-24). **O Bases não aceita fonte de dados de um plugin** (F-01): o tabularium espelha o Bases, não o estende.

---

## 4. REGRAS INVIOLÁVEIS

**Status de todas: `aceito`** pelo Stein na DEC-39 (Q-17), depois de convergirem em cinco rodadas, de quatro famílias. Contestáveis só com argumento novo.

### R-01 — O arquivo é a verdade
O tabularium não guarda cópia dos dados que valha mais que o arquivo. Três coisas separadas: o **dado** (o CSV, do incisa); a **configuração** (vistas, fórmulas, tipos corrigidos, colunas de intenção, no `data.json`, com versão de esquema, cópia antes de migrar, validação por entrada com quarentena e "restaurar da cópia anterior"); o **estado de passagem** (rascunho, leitura em memória, seleção). O rascunho guarda o hash e os campos de quando nasceu, e fica **só na máquina** onde foi feito (a tela diz isso). A grade distingue à vista o valor do arquivo do calculado.
**Origem:** rodadas 1 a 5.

### R-02 — Toda leitura e toda gravação passam pelo incisa
O tabularium não lê nem grava bytes de um `.csv`. A leitura em memória é **derivada** e descartável. Ler o tamanho e a data do arquivo pelo `TFile.stat` não é ler o CSV: serve de sinal para pedir só a cauda, que só é pedida quando o hash do cabeçalho e o da última linha conhecida continuam iguais (G-162, G-163).
**Origem:** S-01, S-15; rodadas 1, 3, 4.

### R-03 — Nunca gravar por cima de uma mudança que o tabularium não viu
Toda edição leva o `hash` da linha; se a linha mudou, `divergence`, e nunca se repete às cegas. O hash do arquivo inteiro em toda edição foi rejeitado (cada linha do Alfred recusaria a pessoa). Contra o cabeçalho trocado por fora (S-10), o pedido G-166: o `record.edit` recebe a lista de colunas lida, na ordem, e recusa se mudou, **devolvendo o cabeçalho atual** para a tela oferecer "apontar para outra coluna" (GRD-11) sem outro pedido.
**Origem:** S-10; rodadas 1, 2, 3, 5.

### R-04 — Conversão só pelo locale declarado; nunca adivinhar
A entrada (digitar, colar, preencher, buscar) é interpretada **só** pelo locale configurado, por um serviço único, o `ValueCodec`, de texto a texto canônico, sem passar pelo `Number`, com gramática estrita (`1.50.0` recusado); a validação é **ao confirmar**, não por caractere (digitar `1.` antes do `5` é livre). A exibição também trabalha sobre o texto (um inteiro como está escrito; separador de milhar só em coluna com casas). Quando o texto gravado difere do digitado (`0.4` → `0.40`, S-14), a célula fica marcada por um instante; o valor do arquivo de **qualquer** célula está a um atalho. Rejeitada a lista de padrões de "parece número" (ISBN, CPF), que seria domínio.
**Origem:** S-14; rodadas 1 a 5.

### R-05 — O tabularium apresenta; o incisa guarda
A forma, a gravação, o undo e o histórico são do incisa; filtrar, ordenar e calcular sobre o que foi lido é do tabularium. O rodapé tem o **resumo** (sem fórmula, como os do Bases, sobre as linhas visíveis, com um clique para o total do arquivo) e a **fórmula** escrita, com a semântica do LibreOffice (`SOMA` conta todas; `SUBTOTAL`, só as visíveis, S-13). Ao lado do número: o escopo ("128 de 30.000 linhas") e a hora da leitura; quando o arquivo muda por fora, o número fica marcado "desatualizado", nunca escondido nem recalculado em silêncio.
**Origem:** S-13; rodadas 1 a 3.

### R-06 — Nada de domínio no código
O tabularium não conhece nenhum CSV, coluna ou uso. Nenhuma heurística pelo nome da coluna; o tipo vem dos valores ou da pessoa. Todo campo começado em `@` é do incisa (S-11); o tabularium só reconhece o `@document-title`.
**Origem:** S-11; rodadas 1, 2.

### R-07 — A v1 é só desktop
`isDesktopOnly: true`; o celular é a v2 (P-01). Desktop inclui o Celeron e o i5 sem AVX: só JavaScript puro, sem módulo nativo, e o teste é o do pacote final instalado.
**Origem:** rodada 1.

---

## 5. DECISÕES DO AUTOR

Todas de 2026-11-11, `aceito`.

| ID | Decisão |
|---|---|
| DEC-01 | O nome é **tabularium**, o arquivo de Roma das *tabulae*; "tabula" já é de um plugin da loja. Verificar o `id` antes de publicar (P-02) |
| DEC-02 | Um plugin do Obsidian, **cliente do incisa** pelo protocolo; não é chamado pelo Alfred |
| DEC-03 | As dores, em ordem: (1) sair do Obsidian; (2) o LibreOffice estragando os dados. Um CSV é uma coleção de itens sem corpo |
| DEC-04 | **Editor e visualizador.** As fórmulas não são do CSV, mas são da aplicação |
| DEC-05 | **Espelhar o Bases** para os CSVs |
| DEC-06 | O **bloco embutido** numa nota é só leitura, com atalho para o editor (EMB-01) |
| DEC-07 | Tipos de coluna por **inferência**, com a correção da pessoa (VAL-01) |
| DEC-08 | O arquivo guarda o que o incisa guarda; **a tela segue o locale** de exibição |
| DEC-09 | Listas na célula aparecem como **etiquetas** clicáveis |
| DEC-10 | **Ordenar é vista**; o tabularium lembra a ordem sem reescrever o arquivo (a de linhas é uma regra, DEC-30) |
| DEC-11 | O que é da vault (vistas, ordem, tipos, intenções, fórmulas) fica no `data.json`, que viaja; o que é da máquina (o caminho do `incisa`), no armazenamento local |
| DEC-12 | **Criar um CSV novo, zerado**, sem modelo |
| DEC-13 | **Preencher para baixo** (números e datas em sequência) e **colar** do LibreOffice e do Excel |
| DEC-14 | O MEGA é o backup; o Syncthing sincroniza, com o `.obsidian` junto |
| DEC-15 | A loja e o celular ficam para a **v2**; uso pessoal na v1 |
| DEC-16 | **Teclado primeiro**; o mouse logo em seguida |
| DEC-17 | Colar ou preencher muitas células é **um** pedido ao incisa, com valores diferentes, e um undo (G-158: tudo ou nada, a recusa aponta a célula, `request_id` idempotente, `dry_run`) |
| DEC-18 | **A fronteira:** o que grava é do incisa; o que lê ou mostra é do tabularium, salvo se o Alfred também precisar. Exceção: o arquivo derivado (DEC-32) |
| DEC-19 | **A coluna de intenção:** criada na grade, vazia, só o tabularium a conhece, até o primeiro valor |
| DEC-20 | O aviso do **LibreOffice aberto** (o `.~lock`); mudada pela DEC-31 |
| DEC-21 | **A atualização ao vivo:** mudança por fora aparece na grade quase na hora (ARQ-04) |
| DEC-22 | **As fórmulas:** por linha, numa coluna no fim só do tabularium; por coluna, num rodapé; sintaxe do LibreOffice; nada vai para o CSV |
| DEC-23 | **A dependência entre linhas é visual:** ver várias linhas ao mesmo tempo, não uma regra entre elas (confirmada pela DEC-36) |
| DEC-24 | Se o Bases passar a ler CSV, o tabularium fica obsoleto, e isso é bom |
| DEC-25 | **O autor decide o negócio; o juiz decide a técnica** (`decidido (juiz)`) |
| DEC-26 | **A sintaxe usual, nunca uma inventada.** A compatibilidade é de **resultado**, medida contra o LibreOffice (GRA-09), num subconjunto declarado de funções; fora dele, recusa com o motivo |
| DEC-27 | O CSV que o incisa não entende: o que dá para converter, o incisa converte (G-161); o resto abre só para leitura ou dá erro (FRO-03) |
| DEC-28 | Roda em **todas as máquinas** do ecossistema |
| DEC-29 | **Sem limite de tamanho.** Um CSV grande continua usável; metas de tempo por ação, medidas por script (`medir`); meta não cumprida é defeito, nunca recusa |
| DEC-30 | A ordem de linhas lembrada é uma **regra de ordenação**, sem coluna técnica no CSV (resposta à Q-10) |
| DEC-31 | Com o `.~lock` do LibreOffice, a grade abre **só para leitura**, com "editar assim mesmo" (Q-09) |
| DEC-32 | O **arquivo derivado** (`.xlsx`, `.ods` exportado) é gravado pelo tabularium; o CSV continua do incisa (Q-08) |
| DEC-33 | O **fechamento verificável** fica para depois da v1 (P-03, Q-12) |
| DEC-34 | Na v1, a referência a outro CSV é só a uma **coluna inteira**; a uma célula, depois (P-04, Q-11) |
| DEC-35 | A **vista de cartões** fica para depois da v1 (P-05, Q-13) |
| DEC-36 | A DEC-23 continua: **não há link para uma linha** (Q-14) |
| DEC-37 | O **modo "seguir"** fica para depois da v1 (P-06, Q-15) |
| DEC-38 | **A ordem dos pedidos ao incisa:** G-167 e G-163; depois G-158; por último G-162 (Q-16) |
| DEC-39 | As **regras invioláveis R-01 a R-07** são aceitas como estão na v0.7 (Q-17) |
| DEC-40 | **Um CSV novo nasce com a coluna do nome** (`@document-title`): na tela de novo CSV, "as linhas têm nome" vem marcado, e a pessoa pode desmarcar (Q-18) |

**Notas do juiz sobre as decisões** (decididas sob elas):
- **DEC-10, a regra de ordenação:** a ordem "na mão" (favoritos no topo) vem de graça com uma coluna comum (`prioridade`), que o Alfred e o LibreOffice entendem. **Decidido (juiz) na v0.7:** a regra também aceita uma **lista de valores** (`alta, média, baixa`), como as listas de ordenação do LibreOffice, guardada na vista. Uma regra que cita uma coluna que sumiu volta à ordem do arquivo, com o aviso e o "apontar para outra coluna" (GRD-11).
- **DEC-31:** o aviso de só leitura que aparece com a grade aberta **não tira o foco**: a grade continua navegável, a edição é recusada com o motivo, e o "editar assim mesmo" é um comando.

---

## 6. GLOSSÁRIO

| Termo | Significado |
|---|---|
| coleção | um CSV, para o incisa; também uma pasta de notas |
| item, linha | uma linha de dados do CSV, com `ref` e `hash` |
| nome do item | o valor da coluna `@document-title` |
| vista | a forma de mostrar um CSV: colunas, ordem, filtros, fórmulas, tipos corrigidos |
| coluna de intenção | coluna criada na grade, ainda vazia, só do tabularium (DEC-19) |
| coluna de fórmula, rodapé | a coluna e a linha no fim, só do tabularium (DEC-22) |
| leitura em memória | o resultado do último `record.query`, derivado e descartável (R-02) |
| `ValueCodec` | o serviço único que interpreta, valida, formata e produz o texto canônico (R-04) |
| formato da coluna | como os números de uma coluna estão escritos; o incisa grava um número novo nele (S-14) |
| lote | várias células num pedido só, com um undo (DEC-17) |

---

## 7. FRONTEIRAS (FRO)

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
**Decidido (juiz) na v0.7:** cada comparação do filtro (`eq`, `contains`, `gt`…) tem **a semântica do `where` do incisa**, e os testes cruzados comparam o filtro local com o `record.query` real (ARQ-08): a grade e o terminal mostram as mesmas linhas. A vista vai além do `where` com **OU** e **NÃO** (como o Bases), que o incisa não tem (S-18): a equivalência vale para cada comparação, não para o filtro composto.
**Status:** decidido (juiz). **Origem:** PF-07, S-12, S-18; rodadas 1 a 5.

---

## 8. ARQUITETURA (ARQ)

### ARQ-01 — O transporte
`child_process.spawn` do `incisa --protocol`, caminho absoluto, sem shell; envelope pela entrada padrão; resposta lida em fluxo; `caller` `tabularium`; `request_id` pelo `crypto.randomUUID()`, repetido só numa nova tentativa; resposta perdida conferida pelo `request.status`. Um **número de geração** por coleção descarta uma leitura velha que chega depois de uma nova. **Tempo limite por tipo de pedido**, folgado sobre o medido (`medir`), com progresso e cancelar; cancelar uma gravação consulta o `request.status`, e o arquivo nunca fica pela metade (o incisa troca o arquivo de uma vez).
**Decidido (juiz) na v0.7:** as **gravações** do tabularium num mesmo CSV vão numa **fila**, uma de cada vez; a seguinte usa o hash que a anterior devolveu. A S-17 mostrou que o incisa já serializa (nenhuma gravação se perde); a fila evita a recusa injusta quando duas vistas gravam na mesma linha em sequência. As leituras nunca esperam a fila.
**Status:** decidido (juiz). **Origem:** S-17; rodadas 1, 3, 5.

### ARQ-02 — Encontrar o incisa
O caminho absoluto fica por máquina (DEC-11); um lançador fixo (`~/.local/bin/incisa`, como no speculum) dá um caminho estável. O `--manifest` roda ao **primeiro uso** (ARQ-10) e depois de uma falha de transporte, e confere a versão do contrato e **as capacidades de que o tabularium precisa**: uma capacidade ausente desliga só a função que depende dela, com o motivo (o lote, quando vier o G-158, por exemplo); um contrato de outra versão bloqueia a edição. A tela de diagnóstico separa: o executável não existe; o Python não sobe (a mensagem dele); o contrato é outro. **Decidido (juiz) na v0.7:** o diagnóstico também é um comando, com a saída copiável. Não há modo degradado que leia o CSV sem o incisa (R-02).
**Status:** decidido (juiz). **Origem:** rodadas 1 e 5; o ajuste das capacidades é do juiz na v0.7.

### ARQ-03 — A vista do arquivo
A vista estende o **`FileView`**, não o `TextFileView`, que grava o arquivo ao fechar (F-01). O modelo de dados fica separado da interface, para testar sem o Obsidian.
**Status:** decidido (juiz). **Origem:** F-01; rodada 1.

### ARQ-04 — A atualização ao vivo
A grade escuta `modify`, `rename`, `delete` e `create`; o evento é sinal, não prova: eventos seguidos se juntam, com um atraso que cresce enquanto continuam chegando; a releitura passa pela geração (ARQ-01) e troca só os dados lidos: o rascunho segue a SIN-02, e **o foco, a célula escolhida e a rolagem ficam onde estavam**. A própria gravação não precisa de releitura quando a resposta trouxer a linha (G-167); um arquivo que só cresceu pede só a cauda (R-02).
**Status:** decidido (juiz); `medir` se o `modify` chega para uma gravação feita por fora, **dentro do Flatpak** e com o Syncthing, e com que atraso. **Origem:** rodadas 1, 3, 5.

### ARQ-05 — O lote
É a DEC-17. Até o G-158, colar 50 células custa 50 pedidos (~8,5 s) e 50 undos. Preencher pelo `where` + `all` foi rejeitado: o `where` escolhe pelos valores, não pela seleção.
**Status:** aceito; depende do incisa. **Origem:** rodada 3.

### ARQ-06 — Muitas linhas
A grade **virtualizada** desenha só as linhas visíveis; seleção e foco guardam a linha (o nome, ou o hash e a posição) e a coluna, não o elemento da tela. O TanStack Virtual é candidato (MIT; verificar o tamanho e o teclado). Sem o G-162, a primeira tela não chega antes (o `limit` analisa o arquivo inteiro do mesmo jeito): **decidido (juiz) na v0.7**, a espera mostra o tamanho e a data do arquivo (`TFile.stat`) com progresso, e a navegação só abre quando a leitura fecha, sem estado parcial. Com o G-162, a leitura em pedaços segue a ordem do arquivo.
**Status:** decidido (juiz); `medir` a leitura. **Origem:** rodadas 1, 3, 4, 5.

### ARQ-07 — A cadeia de construção
TypeScript e esbuild, como o modelo oficial; versões fixadas num `package-lock.json` versionado; a SheetJS pelo endereço exato, com hash. O plugin instalado é um `main.js` pronto; nenhuma máquina de uso precisa de `npm`. A instalação do `npm` aguarda a permissão do Stein.
**Status:** decidido (juiz). **Origem:** rodada 1.

### ARQ-08 — Os testes
O `node:test`, em três camadas: (1) puros (`ValueCodec`, tipos, fórmulas, ordem, séries, filtro); (2) o protocolo contra um **incisa falso** (`divergence`, resposta perdida, processo que não termina) e contra o **incisa real** em `mktemp -d`, com os **testes cruzados**: o filtro local contra o `record.query` e o resumo contra o `record.aggregate`, sobre casos gerados; (3) um roteiro de fumaça no Obsidian real, no Flatpak (abrir, eventos, foco, colar, teclado). As fórmulas contra o LibreOffice (GRA-09).
**Status:** decidido (juiz). **Origem:** rodadas 1 e 5.

### ARQ-09 — O motor de fórmulas
A escolha é por **prova eliminatória**: uma bateria gerada por script, calculada pelo LibreOffice sem interface e por cada candidato; ganha quem der o mesmo resultado em todas, com tempo e memória medidos no Celeron com 30 mil linhas. A bateria tem as contas da S-07, somas longas, divisão, arredondamento, média, datas, vazios, `SOMASE`, `CONT.SE`, `PROCV` (exata e aproximada), `SUBTOTAL` com linhas escondidas, séries do preencher e o arquivo exportado (FOR-05).
- **HyperFormula:** `Number` com `precisionEpsilon` (o teste dirá se basta); GPLv3 (serve para a v1; na loja, o plugin seria GPLv3); sem `ptBR`, mas com pacote de idioma próprio (os nomes viriam do locale do tabularium) e o separador de argumentos configurável (verificar `functionArgSeparator`); sem referências estruturadas (o tabularium traduz `[@preço]` antes de calcular).
- **formula.js:** só funções, sem analisador nem recálculo.
- **`SUBTOTAL`:** o motor não sabe quais linhas a vista esconde. O resumo do rodapé não depende disso (o tabularium passa as visíveis); a `SUBTOTAL` escrita pela pessoa precisa saber: verificar se o HyperFormula tem linhas escondidas; senão, o tabularium calcula a `SUBTOTAL` sobre as visíveis.
- **`PROCV` aproximada:** fica se o motor a calcula como o LibreOffice na bateria; senão, é recusada com o motivo (DEC-26).
- Rejeitado o Python como "segundo oráculo" na tela: a autoridade é o LibreOffice (DEC-26).

**Status:** `medir`. **Origem:** F-02, S-07, S-08, S-13; rodadas 1 a 5.

### ARQ-10 — O plugin não pesa ao abrir o Obsidian (novo, juiz, v0.7)
Ao carregar, o plugin só registra a extensão, a vista e os comandos: não chama o incisa, não lê CSV, não carrega o motor de fórmulas. O `--manifest`, o motor e a SheetJS são carregados no **primeiro uso** (a primeira grade aberta, o primeiro bloco embutido visível, a primeira exportação). O Celeron abre o Obsidian com outros plugins; o tabularium não pode somar segundos a isso.
**Status:** proposto (juiz); `medir` o tempo de carga do plugin com e sem o motor.

---

## 9. A GRADE E O USO (GRD)

### GRD-01 — O teclado
**O mínimo:** setas; Enter e F2 editam (F2 sem apagar; digitar direto substitui); Esc cancela; Tab e Enter como no LibreOffice (Tab na última coluna vai para a linha seguinte; Enter confirma e desce); Ctrl+setas até a borda; Home, End, Ctrl+Home, Ctrl+End; Shift+setas ampliam a seleção; Delete esvazia (com prévia se for grande); Ctrl+A a região de dados; Ctrl+C, Ctrl+V, Ctrl+Z; Ctrl+D copia a célula de cima; Ctrl+; a data de hoje (ISO) numa coluna de data; Ctrl+Shift+; a data e a hora numa coluna de data-hora (noutra coluna, recusa com o motivo). Navegação, edição e seleção são três estados separados.
**Decidido (juiz) na v0.7 — toda ação é um comando:** cada ação da grade (filtrar, ordenar, criar coluna, novo CSV, apagar linha, abrir vista, ir para a linha, menu da etiqueta, histórico, próxima alterada, conferir com o incisa, diagnosticar…) é um **comando do Obsidian** (`Plugin.addCommand`), com o prefixo "Tabularium:" na paleta e **atalho configurável** na tela de atalhos do próprio Obsidian. Nenhuma ação existe só no mouse ou no menu de contexto. Os atalhos acima são os padrões; o `scope` da vista chama os mesmos comandos (um atalho, um caminho). Comandos que precisam de uma grade ficam desligados sem uma grade ativa. Atalhos ao estilo do Vim (`hjkl`, `gg`, `G`) existem como comandos sem atalho padrão; não há modo modal. **Vem de graça:** o conflito com um atalho do Obsidian (Ctrl+F, Ctrl+G, Ctrl+P) se resolve no mecanismo nativo; com o foco na grade, a grade ganha; fora dela, nunca. **Dentro do editor de uma célula, o campo de texto ganha tudo** (Ctrl+A seleciona o texto, Ctrl+V cola texto), e o Esc devolve à grade (verificar a precedência do `Scope` com o foco num campo).
**Status:** decidido (juiz). **Origem:** DEC-16; rodadas 1, 4, 5.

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
É a DEC-19. Três estados: pendente (só na configuração), materializada (o incisa a cria no fim, L-4; a grade a mostra onde a pessoa a pôs) e em conflito. Uma coluna de mesmo nome criada pelo Alfred **é** a intenção materializada. A comparação de nomes é a do `collection.fields`. Uma fórmula que cita uma coluna de intenção ainda pendente vê **vazio**, não `#REF!` (que é para a coluna que sumiu).
**Status:** decidido (juiz). **Origem:** rodadas 1, 5.

### GRD-07 — A ordem lembrada
É a DEC-10 e a DEC-30: a ordem de colunas é lembrada; a de linhas é uma regra. Uma coluna desconhecida aparece no fim, destacada (GRD-11).
**Status:** aceito.

### GRD-08 — Apagar e renomear
**Apagar uma coluna:** um pedido só (`record.edit` com `where` `exists`, `all`, `unset`; S-09), com prévia das linhas com valor e das fórmulas e vistas que a citam. **Renomear uma coluna:** pedido ao incisa (G-164); feita pelo tabularium, as vistas e fórmulas são remapeadas sozinhas, pela estrutura; feita por fora, `#REF!` e o aviso de esquema (GRD-11). Um programa que ainda grava pelo nome antigo recria a coluna velha (S-10): observação no G-164.
**Status:** decidido (juiz); depende do G-164. **Origem:** S-09, S-10; rodadas 1, 4.

### GRD-09 — O LibreOffice aberto
É a DEC-31. O LibreOffice grava o arquivo inteiro ao salvar, e o hash não protege disso: por isso a grade fica só para leitura enquanto o `.~lock` existir.
**Status:** aceito.

### GRD-10 — Navegar
A ordem: o link `[[Compras.csv]]`; o seletor rápido; buscar no CSV aberto (FRO-04); "Buscar nos CSVs" como comando (PC-15). **Abrir uma vista com nome:** o caminho **garantido** é o bloco embutido com `view:` (EMB-01); o atalho é `[[Livros.csv#Emprestados]]`, a convenção do Bases (F-04), se o subcaminho chegar à vista (F-05, `medir`); o comando "Abrir vista…" usa o `FuzzySuggestModal` da API. **Ir para a linha** (Ctrl+G, configurável): o mesmo modal, com os nomes das linhas da leitura em memória e uma prévia; sem `@document-title`, o número da linha com o conteúdo (`medir` o modal com 30 mil nomes no Celeron). **Vem de graça:** a vista ativa de cada painel fica no **estado da folha** (`getState`/`setState`): ao reabrir o Obsidian, cada painel volta na vista em que estava. Precedência: o subcaminho do link, depois o estado da folha, depois a vista padrão.
**Status:** decidido (juiz); `medir` o subcaminho. **Origem:** F-04, F-05; rodadas 1 a 5.

### GRD-11 — A mudança de esquema
Quando a estrutura muda por fora (coluna nova, sumida, renomeada, intenção materializada), um aviso próprio, separado do de conteúdo, numa mensagem só por releitura: o que mudou, quantas linhas têm valor na coluna nova e o tipo inferido, as vistas e fórmulas afetadas, e "apontar para outra coluna" (pelo modal difuso), que troca a coluna nelas. A coluna nova aparece no fim, destacada.
**Status:** decidido (juiz). **Origem:** rodadas 1 a 3, 5.

### GRD-12 — A acessibilidade e o tema (novo, juiz, v0.7)
Ninguém discutiu ainda. **Proposto (juiz):** a grade usa as **variáveis CSS do tema do Obsidian** (cores, fonte, tamanho), e não cores próprias: o tema escuro, o claro e os da comunidade vêm de graça, e o contraste é o do tema. A grade segue o padrão ARIA de grade (`role="grid"`, a célula ativa anunciada), para um leitor de tela funcionar; o foco é sempre visível. A diferença entre o valor do arquivo e o calculado (R-01) não depende só de cor.
**Status:** proposto; verificar as variáveis CSS documentadas do Obsidian e se a virtualização (ARQ-06) atrapalha o leitor de tela.

### GRD-13 — O primeiro uso (novo, juiz, v0.7)
Ninguém discutiu ainda. Na primeira abertura de um CSV, o que a pessoa precisa fazer antes de editar: confirmar o locale (VAL-02), achar o incisa (ARQ-02). **Proposto (juiz):** uma tela só, com os dois passos, que aparece uma vez por máquina para o incisa e uma vez por vault para o locale; tudo pelo teclado. Até ela ser concluída, a grade abre **só para leitura**, nunca bloqueada.
**Status:** proposto.

---

## 10. VALORES (VAL)

### VAL-01 — A inferência de tipo
A cada abertura, sobre **todos** os valores não vazios: a coluna é data (ISO), data-hora (ISO, com ou sem segundos e fuso, todos na mesma forma), número, sim/não ou lista só se todos couberem; senão, texto. Um zero à esquerda (`0012`), um separador de milhar ou um número que só tem sentido num locale fazem a coluna ser texto. A correção da pessoa vale sempre (viaja no `data.json`). A inferência decide **só como mostrar e qual editor abrir**; nunca converte o que vai ser gravado, nunca muda o fuso. O tipo aparece discreto, com "inferido" ou "corrigido". Rejeitado na v0.7 o cache da inferência pelos hashes de linha: a inferência sobre a leitura em memória custa pouco perto da leitura (5,3 s com 30 mil linhas); sem uma medida que mostre o contrário, é complexidade sem ganho.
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

## 11. FÓRMULAS (FOR)

### FOR-01 — A coluna de fórmula
É a DEC-22. Referências pelo nome da coluna (FOR-05), resolvidas contra o `collection.fields` atual; a que não resolve mostra `#REF!` e nunca some; um ciclo mostra `Err:522`, como o LibreOffice. **Pelo teclado:** digitar `=` no cabeçalho de uma coluna nova abre o editor de fórmula, em vez de criar uma coluna de intenção chamada "=".
**Status:** decidido (juiz). **Origem:** rodadas 1, 5.

### FOR-02 — O rodapé
É a DEC-22; a semântica está na R-05.
**Status:** aceito.

### FOR-03 — A sintaxe do LibreOffice e a língua
A fórmula é guardada na **forma canônica do ODF** (inglesa, com `;` e ponto decimal: `SUM(0.1;0.2)`, S-07) e mostrada e aceita na forma do locale; guarda-se junto a versão do analisador. Rejeitada a AST como forma guardada (seria formato próprio, contra a DEC-26).
**Status:** decidido (juiz). **Origem:** S-07; rodada 1.

### FOR-04 — Referência a outro CSV
Na v1, só a uma **coluna inteira** (DEC-34). Caminho relativo à vault (DEC-28). A fórmula acompanha a renomeação do outro CSV pelo mesmo caminho das vistas (VIS-03); sem evidência, `#REF!`, e o aviso de esquema diz qual fórmula cita um arquivo ausente. **Aberto:** a forma escrita (a do LibreOffice, `'file:///…/Compras.csv'#$Compras.B2`, adaptada à coluna inteira, ou a estruturada, `Compras[categoria]`); depois da S-16, a recomendação do juiz é a estruturada dentro do tabularium, traduzida na exportação, como na FOR-05.
**Status:** aceito na regra; a forma, `proposto`. **Origem:** DEC-34; rodadas 1, 4, 5.

### FOR-05 — Como uma fórmula aponta uma célula
**Decidido (juiz):** dentro do tabularium, só as **referências estruturadas** do Excel (`[@preço]*[@quantidade]`, `SOMA([preço])`; nome com espaço ou acento: `[@[preço unitário]]`), a única forma que não quebra quando o Alfred grava uma linha; o `A1` não existe dentro do tabularium. A **S-16** mostrou que o LibreOffice 26.8 reconhece essa forma, mas não a calcula, e o `.ods` a estraga: por isso **a exportação traduz cada referência para o `A1` absoluto da linha**, na **ordem do arquivo** (não a da vista), e a GRA-09 confere o arquivo exportado no LibreOffice, ponta a ponta. A compatibilidade da DEC-26 fica no resultado e na exportação.
**Aberto:** repetir a S-16 com o intervalo definido pela interface (Dados > Definir intervalo).
**Status:** decidido (juiz). **Origem:** F-02, S-16; rodadas 1, 4, 5.

### FOR-06 — As fórmulas fora do arquivo
É a DEC-22: o Alfred não vê os resultados; o `data.json` guarda as fórmulas (R-01). Um comando exporta e importa as configurações (vistas, fórmulas, tipos, intenções) num JSON com versão, com restauração por CSV.
**Status:** decidido (juiz). **Origem:** rodada 1.

### FOR-07 — Converter para o LibreOffice e o Excel
O tabularium grava o arquivo derivado (DEC-32) com a SheetJS (F-03), que escreve e não calcula; as fórmulas vão em `A1` (FOR-05). A **leitura** de `.xlsx` e `.ods` (GRA-07) vem antes da exportação com fórmulas vivas.
**Status:** decidido (juiz). **Origem:** F-03, DEC-32; rodada 1.

---

## 12. VISTAS E CONFIGURAÇÕES (VIS)

### VIS-01 — Onde fica cada coisa
É a DEC-11. O armazenamento local é público desde a 1.8.7, por vault, e não viaja (F-01). Um adaptador só para os dois, testável com um dublê.
**Status:** aceito.

### VIS-02 — O que espelhar do Bases
O Bases é a referência de comportamento e vocabulário, não uma dependência. Na v1: vistas com nome, filtros com E, OU e NÃO, ordem (com lista de valores, DEC-10), agrupamento por uma coluna do arquivo **ou por uma coluna de fórmula** (o mês de uma data-hora: `=ESQUERDA([@momento];7)`), colunas visíveis, fórmulas e resumos (também por grupo, que é a tabela dinâmica simples). Cartões (DEC-35) e "seguir" (DEC-37), depois da v1.
**Status:** decidido (juiz). **Origem:** F-04, F-05; rodadas 1 a 3.

### VIS-03 — A configuração órfã
Renomeação dentro do Obsidian: o evento `rename` traz o caminho antigo (F-01). Pelo incisa: o `op.history` (verificar se traz o caminho antigo e o novo). Sem evidência inequívoca, a configuração fica órfã, guardada, e a pessoa a liga ao arquivo novo; nunca por ter o mesmo conteúdo.
**Status:** decidido (juiz); verificar o `op.history`. **Origem:** rodadas 1, 2.

### VIS-04 — Conflito do `data.json`
Antes de gravar a configuração, procurar um `data.sync-conflict-*.json`; se houver, parar e mostrar a diferença: ficar com a principal, com a cópia, ou juntar à mão. Sem junção automática (sem a versão comum, "a mais nova vence" apaga mudança sem a pessoa ver). O `onExternalSettingsChange` relê a configuração quando o Syncthing a troca (GRA-10).
**Status:** decidido (juiz); `medir` se o evento dispara com o Syncthing (senão, conferir a data do arquivo antes de gravar). **Origem:** F-01; rodadas 1 a 3.

### VIS-05 — Várias vistas do mesmo CSV ao mesmo tempo
As vistas de um CSV compartilham a leitura em memória e a coluna de fórmula (calculada uma vez por CSV); o rodapé e o estado da vista são de cada painel. Uma edição confirmada numa vista aparece nas outras **sem pedido ao incisa**; um rascunho aberto na mesma linha noutra vista segue a SIN-02. As gravações passam pela fila da ARQ-01.
**Status:** decidido (juiz). **Origem:** rodadas 1, 3, 5.

---

## 13. O BLOCO EMBUTIDO (EMB)

### EMB-01 — Uma tabela de CSV dentro de uma nota
É a DEC-06: um bloco ` ```tabularium ` só para leitura, com a sintaxe do bloco ` ```base ` onde couber (`source:`, `view:`, `filter:`, `columns:`). Os filtros são os mesmos das vistas; o filtro aceita `this.<propriedade>`, como no Bases (F-04): `filter: autor == this.autor`; `{{propriedade}}` não existe no Obsidian e foi rejeitado. Os blocos do mesmo CSV compartilham a leitura (VIS-05); o bloco se atualiza quando o CSV muda; um CSV ausente mostra o motivo. Um comando abre o CSV do bloco sob o cursor, na vista citada.
**Status:** decidido (juiz). **Origem:** F-04; rodadas 1, 2, 5.

### EMB-02 — Muitos blocos numa nota, muitas notas abertas (novo, juiz, v0.7)
Ninguém discutiu ainda. Uma nota de painel com cinco blocos de cinco CSVs grandes custaria cinco leituras de vários segundos ao abri-la, e o modo de leitura do Obsidian desenha a nota inteira. **Proposto (juiz):** um bloco só lê quando fica **visível** na tela (verificar se o Obsidian já adia o desenho de blocos fora da tela no modo de leitura e no de edição ao vivo); os pedidos ao incisa passam por uma fila com no máximo dois processos ao mesmo tempo, para não esgotar o Celeron; enquanto lê, o bloco mostra o tamanho do arquivo e o progresso (ARQ-06).
**Status:** proposto; `medir` uma nota com cinco blocos de 5 mil linhas no Celeron.

---

## 14. SINCRONIZAÇÃO, CONFLITOS E UNDO (SIN)

### SIN-01 — A mudança externa com a grade aberta
É a DEC-21 e a ARQ-04.
**Status:** aceito.

### SIN-02 — A mudança externa no meio de uma edição
Quando a gravação volta `divergence`, a **mesclagem de três vias** (a linha lida, a atual que a `divergence` traz, S-03, e o rascunho): campos diferentes, grava só o da pessoa, com o hash novo, e diz o que aconteceu; o mesmo campo, a pessoa escolhe, vendo os dois. **Não mescla** quando a linha sumiu, o cabeçalho mudou, ou a linha não tem nome e o número de linhas mudou: o rascunho fica guardado e é mostrado. Toda a comparação se faz pelo teclado (setas escolhem o lado por campo, Enter aplica, Esc guarda o rascunho).
**Status:** decidido (juiz). **Origem:** S-03; rodadas 1, 3, 5.

### SIN-03 — O LibreOffice aberto
É a DEC-31.
**Status:** aceito.

### SIN-04 — O conflito do Syncthing
Uma `Compras.sync-conflict-*.csv` ao lado do CSV aberto marca o original como em conflito (não aparece como outra planilha) e o deixa só para leitura; as duas versões são comparadas lado a lado (linhas a mais, a menos e diferentes), e a pessoa escolhe ou copia linhas pela grade, por gravações comuns do incisa. Nada é apagado sem a pessoa pedir. A leitura de pasta do incisa conta a cópia como mais uma coleção (livro geral).
**Status:** proposto (juiz). **Origem:** rodada 1.

### SIN-05 — O undo
O undo do incisa é **uma pilha por arquivo** (S-05). O Ctrl+Z desfaz só a última operação do próprio tabularium, nunca a do Alfred (`authorship`); uma recusa diz o motivo ("o Alfred gravou neste arquivo depois da sua edição") e não tira a operação da pilha. O caminho melhor é o G-165 (desfazer fora do topo quando nada posterior tocou as mesmas linhas). Quando o undo é recusado, a tela oferece **"reverter as minhas células"**: uma **edição comum**, pelo incisa, com histórico e protegida pelo hash, que **sempre** mostra antes o valor atual e o que vai voltar (nunca de uma tecla só); um pedido por linha até o G-158, depois um lote. A tela distingue "desfazer" de "reverter"; o histórico (GRA-01) marca a única operação que ainda se desfaz e oferece "reverter" nas outras.
**Status:** decidido (juiz). **Origem:** S-05, S-06; rodadas 1, 3, 4, 5 (a reversão mudou a posição do juiz na rodada 3).

---

## 15. PONTOS FRACOS (conhecidos), com a resolução proposta

| ID | Ponto fraco | Resolução | Estado |
|---|---|---|---|
| PF-01 | Um processo por pedido (~170 ms; L-1) | O lote (DEC-17); `medir` dentro do Flatpak, com 1 mil, 5 mil e 30 mil linhas | `medir` |
| PF-02 | O incisa precisa do Python dentro do Flatpak; uma atualização do runtime pode quebrá-lo | ARQ-02 (lançador fixo, diagnóstico que confere uma operação de verdade); medir o que a atualização quebra antes de empacotar Python à parte | `medir` |
| PF-03 | CSVs que o incisa recusa (codificação; L-6) | FRO-03 | resolvido |
| PF-04 | A coluna vazia não existe (L-3) | A coluna de intenção (DEC-19) | resolvido |
| PF-05 | O motor é uma segunda regra de número | A bateria compara **valores**, não a representação (`4257.7` = `4.257,70`); PC-13 | resolvido |
| PF-06 | Sem `npm` | ARQ-07 | aguarda a permissão |
| **PF-07** | **O incisa lento num CSV grande:** cada pedido analisa o arquivo inteiro; 30 mil linhas = 5,3 s por consulta e 11,2 s por edição; o `limit` não ajuda | Do incisa, na ordem da DEC-38: a linha gravada na resposta (G-167) e o estado barato do arquivo (G-163); o lote (G-158); a cauda (G-162). Antes de mudar a arquitetura do incisa, **perfilar** onde vai o tempo (editar custa o dobro de consultar); o processo residente por último. **Falta o número:** o protótipo que mede abrir, editar e reler no Celeron, dentro do Flatpak (0.7) | `medir` |
| PF-08 | **A API do Obsidian muda** (novo, juiz, v0.7). O plugin depende do `FileView`, do `registerExtensions`, do `Scope`, dos eventos do `vault`, do estado da folha | **Proposto (juiz):** só a API pública e documentada do `obsidian.d.ts`, nunca a interna; `minAppVersion` no manifesto; a camada que fala com o Obsidian é fina e separada do modelo (ARQ-03), e o roteiro de fumaça (ARQ-08) roda a cada versão nova do Obsidian antes de atualizar o Flatpak nas máquinas | proposto |

---

## 16. PONTOS CEGOS, com a resolução proposta

| ID | Ponto cego | Resolução | Estado |
|---|---|---|---|
| PC-01, PC-09 | O LibreOffice aberto; o conflito do Syncthing | DEC-31; SIN-04 | resolvido |
| PC-02, PC-06 | O undo de quem; a mudança no meio de uma edição | SIN-05; SIN-02 | resolvido |
| PC-03 | Não há link para uma linha | Limite aceito (DEC-23, DEC-36) | aceito |
| PC-04 | O Bases passar a ler CSV | DEC-24 | aceito |
| PC-05 | Outro plugin registra `csv` | `medir` com dois plugins de teste; o comando "Abrir no tabularium" funciona mesmo quando o outro fica com o clique | `medir` |
| PC-07 | **A linha sem nome não tem identidade:** `caminho:linha` muda com uma inserção acima | A ordem é uma regra (DEC-30); a mesclagem não roda quando o número de linhas mudou (SIN-02); só uma linha com nome pode ser citada (P-04). Criar a coluna do nome num CSV existente com milhares de linhas não é prático; o CSV novo nasce com ela (DEC-40) | resolvido |
| PC-08, PC-12 | A entrada no locale; séries que dependem da língua | R-04, FRO-02; do locale (GRD-05) | resolvido |
| PC-10, PC-18 | A coluna nova vai para o fim; a coluna criada por fora | A ordem é da vista; o aviso de esquema (GRD-11) | resolvido |
| PC-11 | Fórmulas que buscam em outro CSV | FOR-04 | ver FOR-04 |
| PC-13 | Duas contas para a mesma soma (o motor e o `record.aggregate`) | Tudo no motor (DEC-26); a bateria compara com o `record.aggregate`; "conferir com o incisa" sob pedido (GRA-02) | resolvido |
| PC-14 | O ponto flutuante | VAL-06 | `medir` com o motor |
| PC-15 | A busca e o grafo do Obsidian não veem o CSV | Sem API para a busca global (F-05). Comando "Buscar nos CSVs": sob pedido, com progresso, cancelável, resultados parciais, a pessoa escolhe a pasta; nada indexado ao abrir | resolvido |
| PC-16 | O JSON de 7,4 MB de uma leitura grande | Pedir só os `fields` da vista; a leitura em memória guarda os valores **por coluna**, não um objeto por linha; medir à parte o custo do incisa e o do transporte | `medir` |
| PC-17 | Atualização do runtime do Flatpak | PF-02 | `medir` |

---

## 17. PERGUNTAS EM ABERTO (Q)

As Q-01 a Q-18 foram respondidas pelo Stein: são as DEC-25 a DEC-40 (seção 5). Nenhuma está aberta.

| ID | Pergunta | Para quem |
|---|---|---|
| Q-17 | As regras invioláveis R-01 a R-07, `convergido`, são aceitas? | **Respondida (v0.7):** sim (DEC-39) |
| Q-18 | Um CSV novo nasce com a coluna do nome? | **Respondida (v0.7):** sim, marcada e desmarcável (DEC-40) |

---

## 18. O QUE VEM DE GRAÇA (GRA)

| ID | O quê | De onde | Estado |
|---|---|---|---|
| GRA-01 | Painel de histórico: quem, quando, a operação e o arquivo (o `op.history` não traz a linha nem os valores, S-06); mudança do LibreOffice aparece "de fora, sem autor"; um comando, navegável pelo teclado; marca o que se desfaz e o que só se reverte (SIN-05) | `op.history` | decidido (juiz) |
| GRA-02 | Resumo por grupo (a tabela dinâmica simples), calculado pelo motor na leitura em memória; "conferir com o incisa" roda o `record.aggregate` uma vez, sob pedido | o motor; `record.aggregate` | decidido (juiz) |
| GRA-03 | A pasta e o CSV de mesmo nome abertos juntos | a coleção unida do incisa | proposto |
| GRA-04 | A prévia de um lote (a grade de antes e depois, GRD-04); a prévia não autoriza: o incisa refaz as conferências ao gravar | `dry_run` | decidido (juiz) |
| GRA-05 | Renomear um CSV corrige os links da vault | `record.rename` | aceito |
| GRA-06 | Abrir uma tabela Markdown na grade, só para ler; copiar dela é uma colagem | `note.tables` | proposto |
| GRA-07 | Abrir `.xlsx` e `.ods` só para ler (qual aba; nunca executa fórmula nem macro) e copiar valores para um CSV; antes da exportação com fórmulas | SheetJS (F-03) | decidido (juiz) |
| GRA-08 | "O que mudou desde a última abertura": os hashes da última abertura, por máquina, no armazenamento local (16 caracteres); linhas novas e alteradas destacadas; comandos "próxima/anterior alterada". Quem mudou depende do G-163. Rejeitado guardar no `data.json` (conflitos do Syncthing) | os hashes de toda leitura | decidido (juiz) |
| GRA-09 | **O LibreOffice como oráculo das fórmulas:** sem interface, calcula a bateria gerada por script (ARQ-09) e o arquivo exportado (FOR-05); a promessa da DEC-26 vira teste automático. Por macro Python dentro do processo (S-16), também testa o que só a API alcança | o LibreOffice 26.8, já instalado | decidido (juiz) |
| GRA-10 | A configuração relida quando o Syncthing troca o `data.json` (VIS-04) | `onExternalSettingsChange` (F-01) | `medir` |
| GRA-11 | O fechamento verificável de um período | os hashes de linha | adiado (DEC-33, P-03) |
| GRA-12 | O número com procedência: "copiar com procedência" (`média = 0,4237 (n = 720; 720 de 720 linhas; leitura 14:02; arquivo a1b2c3)`) | o motor, a leitura, o incisa (o hash: G-163) | proposto |
| GRA-13 | A prévia de um CSV ao passar o mouse sobre `[[Compras.csv]]`: as primeiras linhas da vista padrão; pelo teclado, um comando sobre o link sob o cursor | `registerHoverLinkSource`, `HoverPopover` (verificar se a prévia de página chama o plugin para `.csv`) | proposto |
| GRA-14 | **Tudo pelo teclado sem código de atalho próprio** (v0.7): os comandos com atalho configurável (GRD-01), o modal difuso de "Abrir vista…" e "Ir para a linha" (GRD-10), a vista de cada painel lembrada pelo estado da folha | `addCommand`, `FuzzySuggestModal`, `getState`/`setState` | decidido (juiz) |
| GRA-15 | **O tema e a acessibilidade** (v0.7): as variáveis CSS do Obsidian dão o tema escuro e os da comunidade sem código (GRD-12) | o tema do Obsidian | proposto |

Rejeitados (com o motivo, para não voltarem): a busca global do Obsidian (sem API, F-05); `{{propriedade}}` (não existe, F-04); `this.` dentro da coluna de fórmula (o resultado é compartilhado entre as vistas, VIS-05); o Python como segundo oráculo na tela (DEC-26).

---

## 19. FORA DO ESCOPO DO TABULARIUM

| O quê | De quem |
|---|---|
| A forma do CSV, a gravação segura, a trava, o undo, o histórico, a codificação | incisa |
| Entender frases, perguntar à pessoa, agendar | Alfred |
| Converter um documento em PDF | composita |
| Vários usuários, servidor, nuvem, banco de dados, macros | ninguém (seção 0.3) |

**Pedidos do tabularium ao incisa** (no livro geral, `~/dev/pendencias-gerais.md`): G-158 o lote; G-159; G-161 a conversão de codificação; G-162 a cauda; G-163 a versão do arquivo e o estado barato; G-164 renomear coluna; G-165 desfazer fora do topo; G-166 a condição do cabeçalho; G-167 a linha gravada na resposta.

---

## 20. HISTÓRICO DE ALTERAÇÕES

| Versão | Data | Mudança |
|---|---|---|
| 0.1 | 2026-11-11 | Criação: DEC-01 a DEC-24, R-01 a R-07, os itens iniciais e as sondagens do ambiente |
| 0.2 | 2026-11-11 | Q-01 a Q-05 respondidas (DEC-25 a DEC-29); a divisão do trabalho (DEC-25); a medição do CSV grande (PF-07) |
| 0.3 | 2026-11-11 | Rodada 1 (GPT-6, o contador). S-01 a S-09, F-01 a F-03. Undo por arquivo; motor por prova contra o LibreOffice; mesclagem de três vias. DEC-30 a DEC-34 |
| 0.4 | 2026-11-11 | Rodada 2 (Qwen3.7-Plus, a colecionadora). S-10 a S-13, F-04, F-05. A coluna recriada em silêncio (G-166); o `@` é do incisa; `this.` no bloco. DEC-35, DEC-36 |
| 0.5 | 2026-11-11 | Rodada 3 (DeepSeek, o pesquisador). S-14, S-15. A reversão como edição (SIN-05); a leitura que não relê o que não mudou (G-162, G-163, G-167). DEC-37, DEC-38. A seção 21 deixa de pedir o nome do modelo |
| 0.6 | 2026-11-11 | Rodada 4 (Grok, a veterana do Excel). S-16: o LibreOffice não calcula referências estruturadas; a exportação traduz para `A1` (FOR-05). Ctrl+D, Ctrl+;; a prévia como grade; a alça grava ao soltar |
| 0.7 | 2026-11-11 | Rodada 5 (Kimi, o usuário de teclado). S-17 (o incisa serializa as gravações) e S-18 (o `where` é só E). **Reorganização a pedido do Stein:** os itens resolvidos encolheram para o estado atual e a origem (o caminho completo da discussão ficou em `docs/historico/tabularium-diario-v0.6.md`); a seção 0.7 passou a mostrar o que está aberto; as R-01 a R-07 foram marcadas `convergido` (Q-17). Decididos pelo juiz: todas as ações como comandos com atalho configurável (GRD-01, GRA-14); a semântica do filtro igual à do `where`, com testes cruzados (FRO-04, ARQ-08); a fila de gravação por CSV (ARQ-01); a ordem por lista de valores (DEC-10); a validação ao confirmar (R-04); a espera da leitura com o tamanho do arquivo (ARQ-06); o diagnóstico como comando (ARQ-02); o "ir para a linha" e a vista no estado da folha (GRD-10); `=` no cabeçalho abre o editor de fórmula (FOR-01); a série pelo teclado e por dias da semana (GRD-05). Rejeitado: o cache da inferência (VAL-01). Novos do juiz: ARQ-10, GRD-12, GRD-13, EMB-02, PF-08, GRA-14, GRA-15, Q-18. O G-166 passa a pedir o cabeçalho atual na recusa. Respostas do Stein: DEC-39 (as regras invioláveis aceitas) e DEC-40 (o CSV novo nasce com a coluna do nome) |

---

## 21. MODELO DE RESPOSTA (use exatamente este formato)

```markdown
# Resposta como <persona> — <data> — sobre o documento v<versão>

## <ID do item>   (só os itens em que você tem algo a dizer; ver 0.1)
- **Posição:** concordo | concordo com ressalvas | discordo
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
