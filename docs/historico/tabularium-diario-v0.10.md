# tabularium — Diário de Decisões Vivo

> **Versão do documento:** 0.10 · **Criado em:** 2026-11-11 · **Atualizado em:** 2026-11-11 · **Autor e decisor:** Stein · **Juiz/consolidador:** Claude
> **Idioma do documento:** PT-BR (identificadores de código em inglês)
> **O que é:** o documento em que o tabularium, o plugin do Obsidian que abre, mostra e edita os CSVs da vault, é discutido por várias IAs até chegar a um consenso de qualidade. É **vivo**: cada rodada de revisão é consolidada numa versão nova, e a revisão seguinte opina também sobre as opiniões anteriores, até que cada item convirja (seção 0.8).
> **Precedência:** ainda não há especificação. As regras do ecossistema (seção 3) valem acima de tudo; depois, as regras invioláveis (seção 4, aceitas na DEC-39); depois, as decisões do autor (seção 5). O resto deste diário é proposta.
> **Pendências:** `docs/pendencias.md` (P-nn). **Prompts dos revisores:** `docs/prompts-revisao.md`. **O caminho da discussão:** as versões anteriores em `docs/historico/` (a v0.6 tem todas as linhas "Consolidado na v0.x").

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
9. **Mude de ângulo:** a sua persona, não as das rodadas anteriores (0.5).
10. Termine com **"Top 3"** (os três apontamentos que, ignorados, mais prejudicariam o tabularium) e **"3 perguntas para o autor"** — só perguntas de negócio que o documento ainda não respondeu (confira a seção 5 e a 17 antes).

### 0.2 Regras de conduta

- **Respeite o ambiente da seção 2:** Celeron com 3,7 GB de RAM, Linux, Obsidian em Flatpak, offline, um usuário só. Proposta que exija nuvem, servidor, conta online ou GPU é descartada.
- **Respeite as regras do ecossistema (seção 3) e as invioláveis (seção 4).** Pode contestá-las; não pode propor algo que as viole sem antes contestar a regra.
- **Não invente fatos sobre a API do Obsidian, o Bases, bibliotecas e licenças.** Sem certeza, escreva "verificar". Um número de desempenho sem a máquina em que foi medido vale como "verificar".
- **Prefira o que já existe e é maduro.** Construir do zero precisa de justificativa.
- **Seja concreto:** um caso com valores, não "melhore a colagem".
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
| `convergido` | Duas rodadas seguidas sem objeção nova (0.8); aguarda o autor |
| `decidido (juiz)` | Decisão técnica do juiz por delegação (DEC-25); contestável |
| `rejeitado` | Descartado, com o motivo |
| `adiado` | Fica para uma versão posterior, com o ID mantido |

Prefixos: **R** regras invioláveis (4) · **DEC** decisões do autor (5) · **FRO** fronteiras (7) · **ARQ** arquitetura (8) · **GRD** a grade e o uso (9) · **VAL** valores (10) · **FOR** fórmulas (11) · **VIS** vistas (12) · **EMB** bloco embutido (13) · **SIN** sincronização e undo (14) · **PF** pontos fracos (15) · **PC** pontos cegos (16) · **Q** perguntas (17) · **GRA** o que vem de graça (18).

### 0.5 Revisões recebidas, sondagens e fontes

| Rodada | Modelo | Persona | Arquivo (`docs/revisoes/`) | Consolidada na | Contribuição (1 a 5) |
|---|---|---|---|---|---|
| 1 | GPT-6 | o contador doméstico | `rodada1-gpt-contador.md` | v0.3 | 4 |
| 2 | Qwen3.7-Plus | a colecionadora | `rodada2-qwen-colecionadora.md` | v0.4 | 3 |
| 3 | DeepSeek (versão não encontrada) | o pesquisador | `rodada3-deepseek-pesquisador.md` | v0.5 | 4 |
| 4 | Grok (versão não informada) | a veterana do Excel | `rodada4-grok-veterana.md` | v0.6 | 3 |
| 5 | Kimi (versão não informada) | o usuário de teclado | `rodada5-kimi-teclado.md` | v0.7 | 4 |
| 6 | ChatGPT (versão não informada) | o auditor adversário | `rodada6-gpt-auditor.md` | v0.8 | 4 |
| 7 | Mistral (versão não informada) | a mantenedora daqui a dois anos | `rodada7-mistral-mantenedora.md` | v0.9 | 4 |
| 8 | DeepSeek (versão não informada) | quem vive pelo Alfred | `rodada8-deepseek-alfred.md` | v0.10 | 3 |

As respostas cruas nunca são editadas. **O nome do modelo vem do Stein**, ao salvar o arquivo: o Qwen e o DeepSeek escreveram "Claude", o único nome de modelo do documento (o do juiz), porque o prompt não lhes dizia qual modelo eram (o pensamento do DeepSeek mostra a causa); por isso a seção 21 não pede o nome.

**A nota de contribuição** (1 a 5) é do juiz: vale o que sobreviveu à consolidação, menos os erros de fato e as propostas contra o documento. Os motivos de cada nota: `docs/historico/notas-dos-revisores.md`.

**As sondagens do juiz** (2026-11-11, Celeron N4020, vault inventada em `mktemp -d`, incisa 1.99.0, LibreOffice 26.8.1.1 em Flatpak sem interface):

| ID | O que foi testado | Resultado |
|---|---|---|
| S-01 | `record.query` | cada item traz `ref`, `hash` da linha e `fields`; **não vem o hash do arquivo** (G-163) |
| S-02 | CSV com `;` e CRLF, em UTF-8 | lido sem problema; o incisa recusa a **codificação**, não o separador (FRO-03) |
| S-03 | `record.edit` com hash velho | `divergence` com o hash e os **`fields` atuais**: os três lados da mesclagem (SIN-02) |
| S-04 | `record.add` com nome repetido | `already_exists`: **o nome de uma linha é único** |
| S-05 | undo depois de o Alfred gravar outra linha | recusado: **o undo do incisa é por arquivo**, uma pilha (SIN-05) |
| S-06 | `op.history` | `operation_id`, `caller`, `operation`, `ref` **do arquivo**, `at`, `undoable`; sem valores de antes e depois |
| S-07 | LibreOffice, fórmulas em pt-BR | guarda a forma canônica inglesa (`of:=SUM(0.1;0.2;-0.3)`); `0,1+0,2=0,3`; 100 mil × `0,01` = `1000` exato |
| S-08 | as mesmas contas no `Number` do JS | `0.30000000000000004`; `999.9999999992356`: **o JS ingênuo não dá o número do LibreOffice** |
| S-09 | `record.edit` com `where` `exists`, `all`, `unset` | uma operação: a coluna sai do arquivo (GRD-08); o `exists` exige o booleano `true` |
| S-10 | coluna renomeada por fora, depois `set` na antiga | `committed`: **a coluna antiga é recriada no fim, em silêncio** (R-03, G-166) |
| S-11 | `set` em `@ordem` | recusado: **o `@` é do incisa** |
| S-12 | lista na célula | chega já lida: `["ficcao","policial"]` |
| S-13 | LibreOffice com uma linha escondida por filtro (10, 20 escondida, 30) | `SOMA` 60; `SUBTOTAL(9)` e `SUBTOTAL(109)` 40 (R-05) |
| S-14 | número numa coluna de números | o incisa **completa** as casas da coluna (`0.4` → `0.40`) e **nunca arredonda**; a resposta não traz o texto gravado (G-167) |
| S-15 | `record.query` com `offset` | `unknown key`: não há leitura de uma parte (G-162) |
| S-16 | LibreOffice, referências estruturadas (`T1[@qtd]`, `SOMA(T1[qtd])`) por macro Python; exportar `.ods` e `.xlsx` | **nenhuma calcula** (`Err:507`; o controle dá 7); o `.ods` estraga a forma. Pela interface, não testado (FOR-05) |
| S-17 | dois `record.edit` simultâneos no mesmo CSV, 5 vezes | 10 de 10 `committed`: **o incisa serializa** (ARQ-01) |
| S-19 | linha sem nome: uma linha entra no topo e outra sai (mesma contagem); editar pela `ref` e o hash antigos; duas linhas idênticas | **o incisa reencontra a linha pelo hash** (`:4` → `:5`); com duas idênticas, grava numa delas, e o arquivo é o mesmo (PC-07) |
| S-20 | o mesmo `record.edit` duas vezes, mesmo `request_id`; `request.status` | a segunda **não grava de novo**; `committed` com o `operation_id`; `not_found` para um id nunca enviado (ARQ-11) |
| S-21 | `request.status` de um id antigo, de outro processo (leitura da especificação do incisa, seção 9.2, D-239, e do diretório de estado da S-20) | os pedidos ficam em `<estado>/requests.jsonl`, em disco, entre processos e reinícios; só o `state.clear` os apaga. O reenvio devolve `"replayed": true`. Os nomes dos erros estão na mesma seção (ARQ-11, ARQ-12) |
| S-22 | o Alfred grava a linha; depois o tabularium edita com o hash velho; `request.status` do pedido recusado; reenvio com o mesmo id | `divergence` com os campos atuais; **o pedido recusado não fica guardado**: `request.status` dá `not_found`, e o reenvio é avaliado de novo (outra recusa). O `not_found` quer dizer "não gravou ou nunca chegou" (ARQ-11) |
| S-18 | `where` em OU | `where must be a list of filters`: **o `where` é só E** (FRO-04) |

**As fontes conferidas pelo juiz** (documentação oficial, lida em 2026-11-11):

| ID | Fonte | O que diz |
|---|---|---|
| F-01 | `obsidian.d.ts` | `loadLocalStorage`/`saveLocalStorage` por vault (1.8.7); o `TextFileView` grava ao fechar, o `FileView` não; `onExternalSettingsChange` (1.5.7); `registerBasesView` aceita vistas, **não fonte de dados** |
| F-02 | HyperFormula 3.5.0 | `Number` com `precisionRounding` e `precisionEpsilon`; GPLv3 ou comercial; nomes localizados sem `ptBR` (pacote próprio possível); **sem referências estruturadas** |
| F-03 | SheetJS CE 0.20.3 | Apache 2.0; `.xlsx`/`.ods` com fórmulas como texto, **não calcula**; só no CDN da SheetJS |
| F-04 | ajuda do Obsidian | no Bases, `this` são as propriedades da nota que embute; `![[X.base#Vista]]`; `^id` só letras latinas, números e hífens; **não existe `{{propriedade}}`** |
| F-05 | `obsidian.d.ts`, 2ª leitura | o subcaminho de `[[x.csv#algo]]` até a vista não é documentado (`medir`); **sem API para a busca global**; há `registerHoverLinkSource` |

### 0.6 Curadoria do documento (para o juiz)

- Todo tópico tem um **potencial de trabalho de 0 a 10**, que nasce em 10 e é reavaliado a cada rodada (0.7). Abaixo de 3, o tópico é consolidado: **sai do diário para o relatório consolidado** (`docs/tabularium-relatorio-consolidado.md`), e entra outro, que tinha ficado de fora por ser menos prioritário.
- Quando todas as rodadas e personas terminarem, **o relatório é o diário consolidado**: deixa de ser vivo.
- Um item resolvido fica curto: o estado atual e a **Origem**. As linhas "Consolidado na v0.x" só aparecem na versão da rodada que as gerou e são incorporadas ao texto na versão seguinte.
- Uma objeção testável só entra depois de testada; o teste vira uma linha S-nn.
- Toda versão ganha uma linha no histórico (seção 20).

### 0.7 O que está aberto e os pedidos da rodada 7

O **potencial de trabalho** de cada tópico (0.6): nasce em 10; argumento novo e achado testado o mantêm, "concordo" o derruba; abaixo de 3, sai do mapa. **Responda de cima para baixo**; fora do mapa, só com argumento novo.

| Potencial | Tópico | Por quê |
|---|---|---|
| 10 | **SIN-06** — de onde vêm os valores para reverter | novo na v0.10 (rodada 8): uma lacuna real da SIN-05 |
| 8 | **ARQ-14, ARQ-13** — o roteiro de release; o incisa falso | uma rodada; decididos na v0.10 |
| 7 | **PF-07** — o CSV grande | falta rodar o protocolo (metas: DEC-42) |
| 7 | **ARQ-11** — a operação pendente | a S-22 fechou o sentido do `not_found` |
| 6 | **VIS-06** — os exemplos do `data.json` | decidido na v0.10 |
| 6 | **ARQ-09** — o motor | recálculo só com a leitura nova; falta rodar a bateria |
| 5 | **GRA-08** — o resumo do que mudou | o resumo e o filtro entraram; quem mudou depende do G-163 |
| 5 | **ARQ-12** — o erro dito à pessoa | três rodadas; só ajustes |
| 4 | **GRD-13, PF-08, ARQ-10** — degradação | nada novo nesta rodada |
| 4 | **FOR-04** — a renomeação reescreve as fórmulas | sem resposta |
| 4 | **ARQ-04, F-05** — o plugin de sondagem | só falta rodar |
| 3 | **EMB-02, VIS-04, GRA-16** | sem objeção nova |
| 3 | **PC-05, PF-02** — `medir` pequenos | ninguém tem opinião nova |

**Consolidados (abaixo de 3, fora do mapa):** saíram do diário para `docs/tabularium-relatorio-consolidado.md` (cada seção diz quais). Ficam aqui as regras R-01 a R-07 (`aceito`, DEC-39) e as decisões do autor, que valem como referência. Só responda a um consolidado com argumento novo.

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

**O que o diferencia dos plugins de CSV que já existem** (verificar): nenhum byte fora da célula editada muda; a gravação respeita a trava que o Alfred também usa; nada é gravado por cima de uma mudança que a grade não viu; cada edição tem undo e histórico, com autoria.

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
Toda edição leva o `hash` da linha; se a linha mudou, `divergence`, e nunca se repete às cegas. O hash do arquivo inteiro em toda edição foi rejeitado (cada linha do Alfred recusaria a pessoa). Contra o cabeçalho trocado por fora (S-10), o pedido G-166: o `record.edit` recebe a lista de colunas lida, na ordem, e recusa se mudou, **devolvendo o cabeçalho atual** para a tela oferecer "apontar para outra coluna" (GRD-11) sem outro pedido. A conferência acontece **dentro da gravação protegida do incisa**, não antes dela.
**Origem:** S-10; rodadas 1, 2, 3, 5, 6.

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
| DEC-41 | **A coluna de mesmo nome criada por fora é a intenção materializada**, adotada sozinha, com um aviso discreto ("a coluna `status` agora existe no arquivo"). A coluna de intenção não tem valor, logo não existe para o incisa nem para o Alfred; se eles a criaram, ela tem valores, e a mesma grafia é a mesma coluna, como uma propriedade de nota (Q-19) |
| DEC-42 | **As metas de tempo da DEC-29**, no Celeron, dentro do Flatpak, pela mediana (o p95 até o dobro). **Editar uma célula**, a ação que mais importa: 0,5 s com 1 mil linhas, 1 s com 5 mil, 2 s com 30 mil; a grade nunca trava esperando (a célula fica "em confirmação", ARQ-11). **Abrir:** 1 s, 2 s e 5 s, com progresso acima de 1 s. **Filtrar e ordenar** (na leitura em memória): 0,1 s com 5 mil, 0,5 s com 30 mil. Hoje, editar 5 mil (1,85 s) e 30 mil (11,2 s) estão fora: são defeitos, e o caminho é o da DEC-38 (Q-20) |
| DEC-43 | **O plugin é simples, de uso doméstico, sem pagamento.** Uma licença GPL serve, se é ela que deixa simples: o HyperFormula (GPLv3) pode ser o motor, e o plugin na loja (v2) seria GPLv3. Nada pago, nenhuma licença comercial (Q-21) |
| DEC-44 | **Outro programa grava com a grade aberta:** a linha aparece na hora (DEC-21), destacada, e um contador discreto na barra de status ("1 linha mudou por fora") leva até ela com um clique. Nenhum aviso que aparece e some (Q-22) |

**Notas do juiz sobre as decisões** (decididas sob elas):
- **DEC-10, a regra de ordenação:** a ordem "na mão" vem de graça com uma coluna comum (`prioridade`); a regra aceita uma **lista de valores** (`alta, média, baixa`). Os detalhes estão na GRD-07.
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

> **Consolidados, no relatório** (`docs/tabularium-relatorio-consolidado.md`): FRO-01 a FRO-04. Só responda a eles com argumento novo.

---

## 8. ARQUITETURA (ARQ)

> **Consolidados, no relatório** (`docs/tabularium-relatorio-consolidado.md`): ARQ-01 a ARQ-03, ARQ-05 a ARQ-08. Só responda a eles com argumento novo.

### ARQ-04 — A atualização ao vivo
A grade escuta `modify`, `rename`, `delete` e `create`; o evento é sinal, não prova: eventos seguidos se juntam, com um atraso que cresce enquanto continuam chegando, **até um teto** (depois relê de todo jeito); a releitura passa pela geração (ARQ-01) e troca só os dados lidos: o rascunho segue a SIN-02, e **o foco, a célula escolhida e a rolagem ficam onde estavam**. A própria gravação não precisa de releitura quando a resposta trouxer a linha (G-167); um arquivo que só cresceu pede só a cauda (R-02).
**Rodada 7 (decidido, juiz):** o mesmo plugin de sondagem responde também o `onExternalSettingsChange` com o Syncthing (GRA-10, VIS-04) e se a prévia ao passar o mouse chama o plugin para `.csv` (GRA-13). O resultado vira a fonte F-06, e o plugin é apagado em seguida.
**Rodada 8 (decidido, juiz):** a sondagem distingue a gravação do próprio tabularium (a resposta já trouxe o hash, G-167; o evento com esse hash não pede releitura) da gravação de fora, e confere que duas gravações seguidas de fora aparecem as duas. O incisa troca o arquivo inteiro de uma vez, então o `modify` deve chegar (medir).
**Status:** decidido (juiz); `medir`, com **um plugin de sondagem só, descartável**, que registra o caminho, o subcaminho (F-05) e cada evento com a hora, para gravações do incisa, do LibreOffice e do Syncthing, dentro do Flatpak. **Origem:** rodadas 1, 3, 5, 6.

### ARQ-09 — O motor de fórmulas
A escolha é por **prova eliminatória**: uma bateria gerada por script, calculada pelo LibreOffice sem interface e por cada candidato; ganha quem der o mesmo resultado em todas, com tempo e memória medidos no Celeron com 30 mil linhas. A bateria tem as contas da S-07, somas longas, divisão, arredondamento, média, datas, vazios, `SOMASE`, `CONT.SE`, `PROCV` (exata e aproximada), `SUBTOTAL` com linhas escondidas, séries, o exportado (FOR-05) e o mesmo resultado na mesma linha depois de ordenar, inserir ou materializar uma coluna. O motor recebe uma representação derivada e um **mapa explícito** entre a linha (nome ou hash), a posição no arquivo e a no motor, refeito a cada releitura; nunca a ordem da vista.
- **HyperFormula:** `Number` com `precisionEpsilon` (o teste dirá se basta); GPLv3, aceita pela DEC-43 (na loja, o plugin seria GPLv3); sem `ptBR`, mas com pacote de idioma próprio (os nomes viriam do locale do tabularium) e o separador de argumentos configurável (verificar `functionArgSeparator`); sem referências estruturadas (o tabularium traduz `[@preço]` antes de calcular).
- **formula.js:** só funções, sem analisador nem recálculo.
- **`SUBTOTAL`:** o motor não sabe quais linhas a vista esconde. O resumo do rodapé não depende disso (o tabularium passa as visíveis); a `SUBTOTAL` escrita pela pessoa precisa saber: verificar se o HyperFormula tem linhas escondidas; senão, o tabularium calcula a `SUBTOTAL` sobre as visíveis.
- **`PROCV` aproximada:** fica se o motor a calcula como o LibreOffice na bateria; senão, é recusada com o motivo (DEC-26).
- Rejeitado o Python como "segundo oráculo" na tela: a autoridade é o LibreOffice (DEC-26).

**Rodada 7 (decidido, juiz):** a bateria vira o **portão de atualização** do motor: a versão fica fixa, e atualizar só depois de a bateria e a exportação passarem; um motor abandonado se troca por outro que passe. O código que conhece o motor cabe em **um módulo**; a tradução das referências é outro módulo, puro (FOR-05). Rodar a bateria na versão escolhida e na seguinte; anotar com data a saúde do projeto (lançamentos, quem responde). Se o `functionArgSeparator` não existir, a troca do `;` é do módulo de tradução.
**Rodada 8 (decidido, juiz):** o motor recalcula **uma vez, quando a leitura nova chega**, nunca a cada evento; até lá, o resultado é o da leitura anterior, marcado desatualizado com a hora (ARQ-11).
**Status:** `medir`. **Origem:** F-02, S-07, S-08, S-13; rodadas 1 a 6.

### ARQ-10 — O plugin não pesa ao abrir o Obsidian
Ao carregar, o plugin só registra a extensão, a vista e os comandos: não chama o incisa nem lê CSV. Carrega por **capacidade**, uma instância por vault, compartilhada pelas vistas: o adaptador do incisa e o `--manifest` na primeira grade ou bloco; o motor na primeira vista **com fórmula** (uma vista sem fórmula não o paga); a SheetJS na primeira exportação. Uma carga que falhou se tenta de novo sem reiniciar o Obsidian, sem travar a tela.
**Rodada 7 (decidido, juiz):** o carregador mantém um **registro das capacidades** (carregada, falhou, não tentada; versão; tempo; motivo), mostrado no diagnóstico. Uma capacidade que falha desliga só a sua parte: o motor falhou, as colunas de fórmula dizem "indisponível" com o motivo (ARQ-12), e a grade segue. Teste com uma carga que falha.
**Status:** decidido (juiz); `medir` o tempo e a memória com registro mínimo, com o adaptador e com tudo, no Celeron, com os outros plugins. **Origem:** rodada 6.

### ARQ-11 — A leitura com identidade; a operação de resultado desconhecido (novo, rodada 6)
**A leitura.** Toda leitura compartilhada tem uma **identidade**: o arquivo, o cabeçalho lido, a geração (ARQ-01), a hora e os hashes. Fórmulas, resumos, prévias, rascunhos e vistas dizem de qual leitura vieram; o que veio de uma velha aparece desatualizado. Não é cópia nem histórico: some com a leitura (R-01).
**A operação.** Uma gravação está preparada, enviada, confirmada, recusada ou **de resultado desconhecido** (a resposta não chegou). A desconhecida não aparece como sucesso nem como falha: o tabularium consulta o `request.status` com o mesmo `request_id` (S-20) e guarda só esse id, no armazenamento local, até saber o resultado, mesmo que a vista feche. Nunca reenvia com um id novo.
**Rodada 7 (decidido, juiz):** (1) os ids pendentes são conferidos **também ao carregar o plugin**, não só com a vista aberta; (2) a célula com gravação pendente tem o estado **"em confirmação"** (GRD-12); (3) o `not_found` só é ambíguo se alguém rodou o `state.clear` (S-21): mesmo assim, o tabularium **lê a linha** e mostra o estado do arquivo, e gravar de novo é decisão da pessoa, nunca automática; o id sai do armazenamento local com `committed` ou a recusa, e o `not_found` vira uma linha datada no diagnóstico.
**Rodada 8 (decidido, juiz):** a S-22 mostrou que um pedido recusado não fica guardado no incisa: o `not_found` cobre "recusado" e "nunca chegou", e a resposta certa continua sendo **ler a linha**. Se o Alfred gravou a mesma linha antes, a leitura mostra o valor dele e o rascunho segue a mesclagem (SIN-02). A célula em confirmação mostra há quanto tempo espera; um pendente conferido ao carregar aparece no diagnóstico ("1 operação conferida em Compras.csv").
**Status:** decidido (juiz). **Origem:** S-20; rodada 6 (NOVO-2, NOVO-3), 7, 8.

### ARQ-12 — O erro do incisa dito à pessoa (novo, juiz, v0.8)
Ninguém discutiu ainda. O incisa recusa com códigos (`divergence`, `locked`, `schema_mismatch`…) e uma mensagem que não nomeia o tabularium. **Proposto (juiz):** cada código vira **uma frase da tela**, que diz o que aconteceu e o que fazer ("o arquivo está travado por outra gravação; tentar de novo"), com a mensagem original copiável no diagnóstico (ARQ-02). Um código desconhecido aparece com a mensagem do incisa, nunca como erro genérico.
**Rodada 7 (decidido, juiz):** cada código vira uma **chave**, e a frase vem do arquivo de locale (R-10 do Alfred); a tabela código → chave → comando (o `locked` aponta o "editar assim mesmo" da DEC-31) é dado e é testada: todo código da seção 9.2 da especificação do incisa tem frase (S-21), e um inventado cai na mensagem original.
**Rodada 8 (decidido, juiz):** o `divergence` (que traz os campos atuais, S-03) leva direto à mesclagem da SIN-02, que já mostra os dois lados; os códigos sem campos não oferecem comparação.
**Status:** decidido (juiz). **Origem:** juiz (v0.8); rodada 7.

### ARQ-13 — As respostas guardadas do incisa (novo, rodada 7)
Cada pedido que o tabularium faz tem uma **resposta guardada** (pedido → resposta real), tirada das sondagens (S-01 a S-21) e do incisa de verdade em `mktemp -d`. Um **incisa falso**, que só repete essas respostas (o da ARQ-08), roda os testes sem o incisa. O roteiro de release (ARQ-14) compara o incisa de verdade com as respostas guardadas: um campo, um código ou uma forma nova aparece no diagnóstico, e a função que depende dela fica desligada com o motivo, em vez de quebrar no meio de uma grade. As respostas guardadas são a referência de mudança; a verdade é o incisa (R-02). Os erros de transporte (JSON partido, processo morto) são casos à parte do falso.
**Rodada 8 (decidido, juiz):** o incisa falso tem **atraso configurável** (para o atraso crescente da ARQ-04 ser exercitado), uma resposta cortada no meio (resultado desconhecido) e o caso de outro `caller` gravando a mesma linha enquanto o pedido do tabularium está pendente.
**Status:** decidido (juiz). **Origem:** S-01 a S-21; rodada 7 (NOVO-1), 8.

### ARQ-14 — O roteiro de release (novo, rodada 7)
Um script do repositório, rodado a cada versão do plugin, junta o que hoje está espalhado em `medir`: o protocolo do PF-07 (mediana e p95 por máquina, guardados ao lado da versão), a bateria do motor (ARQ-09) e a exportação (FOR-05) contra o LibreOffice, as respostas guardadas do incisa (ARQ-13), os exemplos do `data.json` (VIS-06), o roteiro de fumaça no Obsidian (ARQ-08), o teste de degradação (PF-08) e, quando a versão mexer na grade, o passe do Orca (GRD-12). Uma medida pior que a meta da DEC-42 é defeito (DEC-29). Rodar duas vezes na mesma máquina antes de comparar máquinas.
**Rodada 8 (decidido, juiz):** dois roteiros: o **rápido** (sem Obsidian, com o incisa falso, a cada mudança) e o **completo** (com o Obsidian real, antes de cada versão). O completo tem um teste de **gravação concorrente**: um script grava pelo incisa com outro `caller` enquanto a grade está aberta, 10 vezes, exigindo 10 de 10 (como a S-17); mede o tempo até a grade mostrar a mudança, com 50, 1 mil e 30 mil linhas.
**Status:** decidido (juiz). **Origem:** rodada 7, 8.

---

## 9. A GRADE E O USO (GRD)

> **Consolidados, no relatório** (`docs/tabularium-relatorio-consolidado.md`): GRD-01 a GRD-12. Só responda a eles com argumento novo.

### GRD-13 — O primeiro uso
Uma sequência de diagnóstico, não um formulário: achar o incisa; `--manifest`; conferir o contrato e as capacidades (ARQ-02); **uma leitura de verdade** do CSV aberto, que nada grava; confirmar o locale (VAL-02); abrir a grade. A tela separa três casos: o incisa não existe; existe e não atende o contrato; funciona e **este** CSV é recusado (não é falha de instalação). Uma vez por máquina para o incisa, uma por vault para o locale; não se repete a cada atualização. Até concluir, a grade abre só para leitura.
**Rodada 7 (decidido, juiz):** o diagnóstico guarda a **impressão do manifesto** (versão, `contract_version`, capacidades); a primeira grade de cada sessão já roda o `--manifest` (ARQ-10) e compara: mudou, a sequência inteira roda de novo, com a grade só para leitura até acabar. O primeiro uso grava o que viu, com data, no diagnóstico.
**Rodada 8 (decidido, juiz):** rejeitado verificar o Alfred no diagnóstico: o tabularium não conhece o Alfred, só o incisa; quem gravou aparece pelo `caller` do histórico (GRA-01).
**Status:** decidido (juiz). **Origem:** rodada 6.

---

## 10. VALORES (VAL)

> **Consolidados, no relatório** (`docs/tabularium-relatorio-consolidado.md`): VAL-01 a VAL-06. Só responda a eles com argumento novo.

---

## 11. FÓRMULAS (FOR)

> **Consolidados, no relatório** (`docs/tabularium-relatorio-consolidado.md`): FOR-01 a FOR-03, FOR-05 a FOR-07. Só responda a eles com argumento novo.

### FOR-04 — Referência a outro CSV
Na v1, só a uma **coluna inteira** (DEC-34). Caminho relativo à vault (DEC-28). A fórmula acompanha a renomeação do outro CSV pelo mesmo caminho das vistas (VIS-03); sem evidência, `#REF!`, e o aviso de esquema diz qual fórmula cita um arquivo ausente. **Aberto:** a forma escrita (a do LibreOffice, `'file:///…/Compras.csv'#$Compras.B2`, adaptada à coluna inteira, ou a estruturada, `Compras[categoria]`); depois da S-16, a recomendação do juiz é a estruturada dentro do tabularium, traduzida na exportação, como na FOR-05. Cada CSV citado tem a sua leitura (ARQ-11): se uma está velha, o resultado aparece desatualizado, nunca recalculado com leituras de momentos diferentes. Sem ciclos entre arquivos.
**Rodada 7 (decidido, juiz):** a forma escrita é a **estruturada**, `Compras[categoria]` (como a FOR-05). Renomear o CSV, pelo incisa ou pelo Obsidian, **reescreve o texto das fórmulas** que o citam, no evento `rename` da vault, e a troca fica no registro de migração da configuração. A coluna renomeada (G-164) segue o mesmo caminho.
**Status:** aceito (DEC-34); a forma e a renomeação, decidido (juiz). **Origem:** DEC-34; rodadas 1, 4, 5, 6.

---

## 12. VISTAS E CONFIGURAÇÕES (VIS)

> **Consolidados, no relatório** (`docs/tabularium-relatorio-consolidado.md`): VIS-01 a VIS-03, VIS-05. Só responda a eles com argumento novo.

### VIS-04 — Conflito do `data.json`
Antes de gravar a configuração, procurar um `data.sync-conflict-*.json`; se houver, parar e mostrar a diferença: ficar com a principal, com a cópia, ou juntar à mão. Sem junção automática (sem a versão comum, "a mais nova vence" apaga mudança sem a pessoa ver). O `onExternalSettingsChange` relê a configuração quando o Syncthing a troca (GRA-10).
Imediatamente antes de gravar, confere se o `data.json` mudou desde que foi carregado; se mudou, é conflito, nunca "o último vence".
**Rodada 7 (decidido, juiz):** a cópia antes de migrar fica ao lado do `data.json`, com a versão no nome, e só é apagada depois de a migração passar na validação. A quarentena da R-01 é por **entrada**: a vista abre sem a entrada inválida, com aviso. A migração é provada pelos exemplos de cada versão (VIS-06).
**Status:** decidido (juiz); `medir` se o evento dispara com o Syncthing. **Origem:** F-01; rodadas 1 a 3, 6.

### VIS-06 — Os exemplos do `data.json` de cada versão (novo, rodada 7)
A cada versão, o próprio plugin gera um `data.json` de exemplo com tudo o que a versão sabe guardar (vistas, tipos, fórmulas, colunas de intenção, ordens), com as mesmas funções do código, nunca escrito à mão. O exemplo entra no repositório. O roteiro de release (ARQ-14) migra **todos os exemplos de versões anteriores** para a atual e os valida; "restaurar da cópia anterior" também é testado. Um defeito corrigido vira caso do exemplo seguinte.
**Rodada 8 (decidido, juiz):** os exemplos cobrem uma coluna criada por fora e adotada (DEC-41), uma coluna de intenção pendente, uma ordem lembrada e um filtro; e um exemplo **inválido**, que abre sem a entrada estragada e com aviso (R-01). Um exemplo por capacidade, para continuarem legíveis.
**Status:** decidido (juiz). **Origem:** rodada 7 (NOVO-3), 8.

---

## 13. O BLOCO EMBUTIDO (EMB)

> **Consolidados, no relatório** (`docs/tabularium-relatorio-consolidado.md`): EMB-01. Só responda a eles com argumento novo.

### EMB-02 — Muitos blocos numa nota, muitas notas abertas
A unidade é o **CSV**, não o bloco: cinco blocos de três CSVs fazem três leituras. Cada CSV tem uma leitura compartilhada (ARQ-11); cada bloco guarda só a sua vista (filtro, colunas, ordem) e é avisado quando a leitura muda. Um bloco lê quando fica visível; sair da tela cancela a sua espera, não a leitura que outros usam. Os pedidos ao incisa passam por uma fila global; quantos processos ao mesmo tempo (um ou dois) é `medir` no Celeron.
**Rodada 7 (decidido, juiz):** a "fila global" é o **limitador de processos** da ARQ-01, não outra fila. Um bloco numa nota sem foco não lê; "visível" é rolar até ele ou focar o painel (verificar se o Obsidian avisa a visibilidade do painel).
**Status:** decidido (juiz); `medir` com cinco blocos de três CSVs de 5 mil linhas (processos, memória, tempo até a primeira tabela). **Origem:** rodada 6.

---

## 14. SINCRONIZAÇÃO, CONFLITOS E UNDO (SIN)

> **Consolidados, no relatório** (`docs/tabularium-relatorio-consolidado.md`): SIN-01 a SIN-05. Só responda a eles com argumento novo.

### SIN-06 — De onde vêm os valores para reverter (novo, rodada 8)
A SIN-05 (no relatório) oferece "reverter as minhas células", mostrando o valor atual e o que vai voltar. Mas o `op.history` não traz valores (S-06), e o tabularium não guarda cópia de dados (R-01): **de onde vem o valor antigo?** A rodada 8 propôs um registro local das operações, por máquina. **Decidido (juiz):** histórico é do incisa (seção 19). Enquanto a grade está aberta, o valor de antes de cada gravação do próprio tabularium fica na memória, como estado de passagem (R-01): reverter vale para a sessão. Para reverter depois de fechar, o pedido G-168: o `op.history` devolver, para as operações do próprio `caller`, os valores de antes e depois. Sem o G-168, o histórico (GRA-01) mostra a operação antiga sem "reverter". Rejeitado o "reverter a sessão inteira" de uma vez: é a mesma reversão, operação por operação, pela lista do histórico.
**Status:** decidido (juiz); depende do G-168. **Origem:** S-05, S-06; rodada 8 (NOVO-2, NOVO-5).

---

## 15. PONTOS FRACOS (conhecidos), com a resolução proposta

| ID | Ponto fraco | Resolução | Estado |
|---|---|---|---|
| PF-01 | Um processo por pedido (~170 ms; L-1) | O lote (DEC-17); `medir` dentro do Flatpak, com 1 mil, 5 mil e 30 mil linhas | `medir` |
| PF-02 | O incisa precisa do Python dentro do Flatpak; uma atualização do runtime pode quebrá-lo | ARQ-02 (lançador fixo, diagnóstico que confere uma operação de verdade pelo mesmo `spawn` do plugin, dentro do Flatpak); medir o que a atualização quebra antes de empacotar Python à parte | `medir` |
| PF-03 | CSVs que o incisa recusa (codificação; L-6) | FRO-03 | resolvido |
| PF-04 | A coluna vazia não existe (L-3) | A coluna de intenção (DEC-19) | resolvido |
| PF-05 | O motor é uma segunda regra de número | A bateria compara **valores**, não a representação (`4257.7` = `4.257,70`); PC-13 | resolvido |
| PF-06 | Sem `npm` | ARQ-07 | aguarda a permissão |
| **PF-07** | **O incisa lento num CSV grande:** cada pedido analisa o arquivo inteiro; 30 mil linhas = 5,3 s por consulta e 11,2 s por edição; o `limit` não ajuda **Rodada 7 (decidido, juiz):** o protocolo entra no roteiro de release (ARQ-14); variante a medir: desenhar as primeiras linhas antes de o JSON inteiro chegar (lido em fluxo, ARQ-01). As metas são a DEC-42. **Rodada 8:** o protocolo mede também o caminho "outro grava → a grade mostra", com 50 linhas, e registra a versão do runtime e o commit do Flatpak. | Do incisa, na ordem da DEC-38: a linha gravada na resposta (G-167) e o estado barato do arquivo (G-163); o lote (G-158); a cauda (G-162). Antes de mudar a arquitetura do incisa, **perfilar** onde vai o tempo (editar custa o dobro de consultar); o processo residente por último. **O protocolo (rodada 6):** um comando de medição no Obsidian real, no Flatpak; CSVs de 1, 5 e 30 mil linhas; cada etapa medida à parte (subir, ler, JSON, colunas, desenhar, gravar, atualizar); 30 repetições, mediana, p95, memória. A DEC-29 quer dizer **sem limite artificial**: se a memória não aguenta, a falha é explícita e o arquivo fica intacto | `medir` |
| PF-08 | **A API do Obsidian muda** (novo, juiz, v0.7). O plugin depende do `FileView`, do `registerExtensions`, do `Scope`, dos eventos do `vault`, do estado da folha **Rodada 7:** o desligamento é testado (um ambiente falso sem um dos pontos usados: a função desliga com o motivo e a grade segue); a versão testada e o commit do Flatpak dela ficam anotados na versão do plugin e aparecem no diagnóstico. | **Proposto (juiz):** só a API pública e documentada do `obsidian.d.ts`, nunca a interna; `minAppVersion` no manifesto; a camada que fala com o Obsidian é fina e separada do modelo (ARQ-03), e o roteiro de fumaça (ARQ-08) roda a cada versão nova do Obsidian antes de atualizar o Flatpak nas máquinas; a volta é `flatpak update --commit=<anterior>`. A camada fina cobre só os pontos usados, sem reproduzir a API; um recurso obrigatório ausente desliga a função com o motivo. O manifesto guarda a versão mínima e a testada. Rejeitado manter dois ambientes de Obsidian | decidido (juiz) |

---

## 16. PONTOS CEGOS, com a resolução proposta

| ID | Ponto cego | Resolução | Estado |
|---|---|---|---|
| PC-01, PC-09 | O LibreOffice aberto; o conflito do Syncthing | DEC-31; SIN-04 | resolvido |
| PC-02, PC-06 | O undo de quem; a mudança no meio de uma edição | SIN-05; SIN-02 | resolvido |
| PC-03 | Não há link para uma linha | Limite aceito (DEC-23, DEC-36) | aceito |
| PC-04 | O Bases passar a ler CSV | DEC-24 | aceito |
| PC-05 | Outro plugin registra `csv` | `medir` com dois plugins de teste; o comando "Abrir no tabularium" funciona mesmo quando o outro fica com o clique | `medir` |
| PC-07 | **A linha sem nome não tem identidade:** `caminho:linha` muda com uma inserção acima | A ordem é uma regra (DEC-30); a mesclagem não roda quando o número de linhas mudou (SIN-02); só uma linha com nome pode ser citada (P-04); o CSV novo nasce com a coluna do nome (DEC-40). **A S-19** mostrou que o incisa reencontra pelo hash uma linha que mudou de lugar; duas linhas idênticas dão o mesmo arquivo, qualquer que seja a gravada. O tabularium nunca associa uma linha por parecer igual | resolvido |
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

As Q-01 a Q-22 foram respondidas pelo Stein: são as DEC-25 a DEC-44 (seção 5). Nenhuma está aberta.

| ID | Pergunta | Para quem |
|---|---|---|
| Q-17 | As regras invioláveis R-01 a R-07, `convergido`, são aceitas? | **Respondida (v0.7):** sim (DEC-39) |
| Q-18 | Um CSV novo nasce com a coluna do nome? | **Respondida (v0.7):** sim, marcada e desmarcável (DEC-40) |
| Q-19 | A coluna de mesmo nome criada por fora: adotar sozinho ou perguntar? | **Respondida (v0.8):** adotar, com aviso discreto (DEC-41) |
| Q-20 | As metas de tempo da DEC-29 | **Respondida (v0.9):** as do juiz (DEC-42) |
| Q-21 | **A licença na loja (v2, DEC-15).** O HyperFormula é GPLv3 ou pago: na loja, o plugin inteiro seria GPLv3. Isso serve? | **Respondida (v0.9):** sim; simples, doméstico, sem pagamento (DEC-43) |
| Q-22 | Avisar quando outro programa grava com a grade aberta? | **Respondida (v0.10):** destaque e contador na barra de status, sem aviso que aparece e some (DEC-44) |

---

## 18. O QUE VEM DE GRAÇA (GRA)

| ID | O quê | De onde | Estado |
|---|---|---|---|
| GRA-01 | Painel de histórico (quem, quando, a operação; sem valores, S-06); "de fora, sem autor" para o LibreOffice; marca o que se desfaz e o que só se reverte (SIN-05) | `op.history` | decidido (juiz) |
| GRA-02 | Resumo por grupo (a tabela dinâmica simples), calculado pelo motor na leitura em memória; "conferir com o incisa" roda o `record.aggregate` uma vez, sob pedido | o motor; `record.aggregate` | decidido (juiz) |
| GRA-03 | A pasta e o CSV de mesmo nome abertos juntos, lado a lado, nunca na mesma grade; só pelo caminho e nome exatos | a coleção unida do incisa | proposto |
| GRA-04 | A prévia de um lote (a grade de antes e depois, GRD-04); a prévia não autoriza: o incisa refaz as conferências ao gravar | `dry_run` | decidido (juiz) |
| GRA-05 | Renomear um CSV corrige os links da vault | `record.rename` | aceito |
| GRA-06 | Abrir uma tabela Markdown na grade, só para ler; copiar dela é uma colagem | `note.tables` | proposto |
| GRA-07 | Abrir `.xlsx`/`.ods` só para ler (nunca executa fórmula nem macro) e copiar valores para um CSV | SheetJS (F-03) | decidido (juiz) |
| GRA-08 | "O que mudou desde a última abertura": hashes por máquina no armazenamento local; linhas novas e alteradas destacadas, com "próxima/anterior alterada"; quem mudou depende do G-163 **Rodada 8 (decidido, juiz):** ao abrir, um resumo discreto ("4 linhas mudaram desde a sua última abertura") que filtra a vista para elas; o que mudou vem dos hashes de linha, quem mudou do `op.history` ("de fora" quando não houver). Continua por máquina: o que conta é o que se viu nesta máquina, e o `data.json` daria conflito no Syncthing. | os hashes de toda leitura | decidido (juiz) |
| GRA-09 | **O LibreOffice como oráculo:** sem interface, calcula a bateria (ARQ-09) e o exportado (FOR-05); a DEC-26 vira teste automático; por macro Python (S-16) | o LibreOffice 26.8 | decidido (juiz) |
| GRA-10 | A configuração relida quando o Syncthing troca o `data.json` (VIS-04) | `onExternalSettingsChange` (F-01) | `medir` |
| GRA-11 | O fechamento verificável de um período | os hashes de linha | adiado (DEC-33, P-03) |
| GRA-12 | O número com procedência: "copiar com procedência" (`média = 0,4237 (n = 720; 720 de 720 linhas; filtro: status = pago; leitura 14:02; arquivo a1b2c3)`), com o filtro e o escopo da vista | o motor, a leitura, o incisa (o hash: G-163) | proposto |
| GRA-13 | A prévia de um CSV ao passar o mouse sobre `[[Compras.csv]]`: as primeiras linhas da vista padrão; pelo teclado, um comando sobre o link sob o cursor | `registerHoverLinkSource`, `HoverPopover` (verificar se a prévia de página chama o plugin para `.csv`); usa a leitura em memória quando houver, e diz se está desatualizada | proposto |
| GRA-14 | **Tudo pelo teclado sem código de atalho próprio** (v0.7): os comandos com atalho configurável (GRD-01), o modal difuso de "Abrir vista…" e "Ir para a linha" (GRD-10), a vista de cada painel lembrada pelo estado da folha | `addCommand`, `FuzzySuggestModal`, `getState`/`setState` | decidido (juiz) |
| GRA-15 | **O tema e a acessibilidade** (v0.7): as variáveis CSS do Obsidian dão o tema escuro e os da comunidade sem código (GRD-12) | o tema do Obsidian | decidido (juiz) |
| GRA-16 | **O perfil da coluna** (rodada 6): a inferência já percorre todos os valores; no mesmo passo, sem outra leitura, conta preenchidos, vazios e incompatíveis com o tipo, e dá o menor e o maior. Só descreve, nunca chama um valor de erro; contar os distintos só se a memória aguentar (`medir`) **Rodada 7 (decidido, juiz):** o perfil tem a identidade da leitura (ARQ-11) e fica desatualizado com ela; é sempre do arquivo inteiro, com o escopo escrito; os distintos com teto fixo ("mais de 10 mil"); conta também os valores que discordam do tipo corrigido. Rejeitado (rodada 8) mostrar "última mudança no arquivo por" no perfil: o `op.history` é por arquivo, e a frase enganaria sobre a coluna; quem mudou fica no histórico. | VAL-01 | decidido (juiz) |

Rejeitados (com o motivo, para não voltarem): a busca global do Obsidian (sem API, F-05); `{{propriedade}}` (não existe, F-04); `this.` dentro da coluna de fórmula (o resultado é compartilhado entre as vistas, VIS-05); o Python como segundo oráculo na tela (DEC-26).

---

## 19. FORA DO ESCOPO DO TABULARIUM

| O quê | De quem |
|---|---|
| A forma do CSV, a gravação segura, a trava, o undo, o histórico, a codificação | incisa |
| Entender frases, perguntar à pessoa, agendar | Alfred |
| Converter um documento em PDF | composita |
| Vários usuários, servidor, nuvem, banco de dados, macros | ninguém (seção 0.3) |

**Pedidos do tabularium ao incisa** (no livro geral, `~/dev/pendencias-gerais.md`): G-158 o lote; G-159; G-161 a conversão de codificação; G-162 a cauda; G-163 a versão do arquivo e o estado barato; G-164 renomear coluna; G-165 desfazer fora do topo; G-166 a condição do cabeçalho; G-167 a linha gravada na resposta; G-168 os valores de antes e depois no histórico.

---

## 20. HISTÓRICO DE ALTERAÇÕES

| Versão | Data | Mudança |
|---|---|---|
| 0.1 | 2026-11-11 | Criação: DEC-01 a DEC-24, R-01 a R-07, as sondagens do ambiente |
| 0.2 | 2026-11-11 | Q-01 a Q-05 (DEC-25 a DEC-29); a medição do CSV grande (PF-07) |
| 0.3 | 2026-11-11 | Rodada 1 (GPT-6). S-01 a S-09, F-01 a F-03. Undo por arquivo; motor por prova; mesclagem de três vias. DEC-30 a DEC-34 |
| 0.4 | 2026-11-11 | Rodada 2 (Qwen3.7-Plus). S-10 a S-13, F-04, F-05. A coluna recriada em silêncio (G-166). DEC-35, DEC-36 |
| 0.5 | 2026-11-11 | Rodada 3 (DeepSeek). S-14, S-15. A reversão (SIN-05); G-162, G-163, G-167. DEC-37, DEC-38 |
| 0.6 | 2026-11-11 | Rodada 4 (Grok). S-16: a exportação traduz para `A1` (FOR-05) |
| 0.7 | 2026-11-11 | Rodada 5 (Kimi). S-17, S-18. **Reorganização a pedido do Stein:** itens resolvidos encolhidos, mapa de potencial (0.7). Toda ação é comando; o filtro com a semântica do `where`; a fila por CSV. Novos do juiz: ARQ-10, GRD-12, GRD-13, EMB-02, PF-08. DEC-39, DEC-40 |
| 0.8 | 2026-11-11 | Rodada 6 (ChatGPT, o auditor adversário). S-19 (o incisa reencontra a linha pelo hash), S-20 (o `request_id` não grava duas vezes). Decididos pelo juiz: o cabeçalho conferido dentro da gravação (R-03); os campos tocados (SIN-02); carga por capacidade (ARQ-10); a leitura por CSV (EMB-02); a grade ARIA (GRD-12); o primeiro uso (GRD-13); o limite do Syncthing (SIN-04); PF-07, PF-08. Novos: ARQ-11, ARQ-12, GRA-16, Q-19. Resposta do Stein: DEC-41 (a coluna de mesmo nome é adotada, com aviso). **Os tópicos consolidados saíram do diário para o relatório consolidado** |
| 0.9 | 2026-11-11 | Rodada 7 (Mistral, a mantenedora daqui a dois anos). S-21 (os pedidos do incisa ficam em disco). Decididos pelo juiz: os pendentes conferidos ao carregar e o estado "em confirmação" (ARQ-11); as frases do erro no locale (ARQ-12); o portão de atualização do motor (ARQ-09); o registro das capacidades (ARQ-10); o re-diagnóstico quando o manifesto muda (GRD-13); a renomeação que reescreve fórmulas (FOR-04); a fila e o limitador (ARQ-01, EMB-02); os dois casadores (FRO-04). Novos: ARQ-13, ARQ-14, VIS-06, Q-20, Q-21. Rejeitados: levar o diário ao repositório (já está em `docs/`) e a pergunta sobre o Bases (a DEC-24 responde). Para o relatório: ARQ-01, SIN-02, FRO-04, FOR-05. Respostas do Stein: DEC-42 (as metas de tempo, como o juiz recomendou) e DEC-43 (simples, doméstico, sem pagamento; a GPL serve) |
| 0.10 | 2026-11-11 | Rodada 8 (DeepSeek, quem vive pelo Alfred). S-22 (o pedido recusado não fica guardado). Novo: SIN-06 (de onde vêm os valores para reverter; G-168). Decididos pelo juiz: o incisa falso com atraso e concorrência (ARQ-13); os roteiros rápido e completo, com gravação concorrente (ARQ-14); os exemplos com coluna adotada e um inválido (VIS-06); o resumo do que mudou (GRA-08); recálculo só com a leitura nova (ARQ-09). Rejeitados: o Alfred no diagnóstico, "quem mudou" no perfil da coluna, reverter a sessão inteira. Q-22. Para o relatório: GRD-12, SIN-04. Resposta do Stein: DEC-44 (destaque e contador, sem aviso que some) |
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
