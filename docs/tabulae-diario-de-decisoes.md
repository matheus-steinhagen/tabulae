# tabulae — Diário de Decisões Consolidado

> **Versão do documento:** 1.37 (consolidado) · **Criado em:** 2026-11-11 · **Encerrado em:** 2026-11-11 · **Autor e decisor:** Stein · **Juiz/consolidador:** Claude
> **Idioma do documento:** PT-BR (identificadores de código em inglês)
> **O que é:** o diário de decisões do tabulae, o plugin do Obsidian que abre, mostra e edita os CSVs da vault. Foi **vivo** de 2026-11-11 até a v0.10: oito rodadas de revisão por sete famílias de modelo, cada uma com uma persona, consolidadas por um juiz. As rodadas foram encerradas pelo Stein; **deixou de ser vivo**. Junta os tópicos do diário e os do relatório consolidado, todos trabalhados.
> **Precedência:** ainda não há especificação. As regras do ecossistema (seção 3) valem acima de tudo; depois, as regras invioláveis (seção 4, DEC-39); depois, as decisões do autor (seção 5); depois, as decisões técnicas do juiz (DEC-25). Quando houver `docs/especificacao.md`, ela manda no que construir, e este diário explica a origem.
> **O que falta:** os `medir` (um protótipo, que precisa do `npm`, ARQ-07) e os pedidos ao incisa (seção 19). **Pendências:** `docs/pendencias.md`. **O caminho da discussão:** as respostas cruas em `docs/revisoes/`, as versões vivas e os motivos das notas em `docs/historico/`.
---

## 0. COMO LER

### 0.1 Legenda de status e prefixos de ID

| Status | Significado |
|---|---|
| `aceito` | Decidido pelo autor. Pode ser contestado com argumento novo |
| `proposto` | Sugestão do juiz ou de um revisor, ainda não aprovada |
| `aberto` | Pergunta sem resposta |
| `medir` | A decisão depende de um número de um protótipo |
| `decidido (juiz)` | Decisão técnica do juiz por delegação (DEC-25); contestável |
| `rejeitado` | Descartado, com o motivo |
| `adiado` | Fica para uma versão posterior, com o ID mantido |

Prefixos: **R** regras invioláveis (4) · **DEC** decisões do autor (5) · **FRO** fronteiras (7) · **ARQ** arquitetura (8) · **GRD** a grade e o uso (9) · **VAL** valores (10) · **FOR** fórmulas (11) · **VIS** visualizações (12) · **EMB** bloco embutido (13) · **SIN** sincronização e undo (14) · **PF** pontos fracos (15) · **PC** pontos cegos (16) · **Q** perguntas (17) · **GRA** o que vem de graça (18).

### 0.2 Revisões recebidas, sondagens e fontes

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
| S-22 | o Alfred grava a linha; depois o tabulae edita com o hash velho; `request.status` do pedido recusado; reenvio com o mesmo id | `divergence` com os campos atuais; **o pedido recusado não fica guardado**: `request.status` dá `not_found`, e o reenvio é avaliado de novo (outra recusa). O `not_found` quer dizer "não gravou ou nunca chegou" (ARQ-11) |
| S-23 | **A medição da fase 1** (`npm run bench`, especificação 1.9; 30 repetições; CSVs gerados de 5 colunas; resultados em `bench/results/intel-celeron-n4020-2026-11-11-*-r1.json`). Abrir (`record.query`) e editar uma célula (`record.edit`), direto e dentro do Flatpak (estimativa: descontado o `flatpak run` vazio, 161 ms, D-007) | ver a tabela da S-23, abaixo; o Flatpak **não acrescenta custo**; o `JSON.parse` de 30 mil linhas leva ~0,1 s dos ~5,5 s: o tempo é do incisa |
| S-24 | **O estado do incisa dentro do Flatpak** (fase 2): `flatpak run --command=sh md.obsidian.Obsidian -c 'echo $XDG_STATE_HOME'` | `/home/steinfer/.var/app/md.obsidian.Obsidian/.local/state`: sem correção, o incisa chamado pelo plugin guardaria o histórico, o desfazer e os pedidos longe do incisa do Alfred (`~/.local/state`). Decidido (juiz): o plugin passa o `XDG_STATE_HOME` da pasta pessoal (D-016) |
| S-25 | **A forma das respostas que a grade usa** (fase 2, incisa 1.99.0): `collection.fields` e `record.query` num CSV com nome; `record.edit` confirmado e recusado | o `@document-title` não vem nos `fields`: o nome da linha vem só na `ref` (`…/Livros.csv/Duna`), e a grade o tira de lá; uma lista vem como lista JSON; o `record.edit` confirmado traz `operation_id` no topo e a `ref` e o `hash` novos em `data`; a recusa por hash velho é `divergence`, com o hash e os campos atuais em `details` |
| S-26 | **A medição no Obsidian** (comando "Medir este CSV", especificação 2.9; 10 repetições; Obsidian 1.14.5 no Flatpak, vault de teste; `.tabulae-medicao.jsonl`). 30 mil linhas medido na terceira tentativa, sozinho (as duas primeiras pararam na troca de aba ou correram junto com outra medição; agora a medição para na troca de aba e só roda uma por vez). Uma das 10 aberturas de 30 mil linhas levou ~61 s no desenho, contra 10 ms de mediana: o Chromium pausa o quadro de desenho com a janela fora da visualização; o p95 dessa linha não é custo do tabulae | ver a tabela da S-26, abaixo |
| S-27 | **As gravações da fase 3** (incisa 1.99.0, sondagem de 2026-11-11 numa pasta temporária) | `record.add` com `name` e sem `fields` grava a linha com nome; **sem nome, `fields` vazio é recusado** (`fields must be a non-empty map`, D-017); `record.rename` devolve a `ref` nova; `record.edit` com `where` `exists`, `all` e `unset` esvazia a coluna e **a tira do cabeçalho** (L-3); `record.delete` e `record.edit` sem mudança (`data.unchanged`) **não trazem `hash`**; `op.undo` e `op.redo` recebem **só o `operation_id`** (`target` é `unknown key`); a `divergence` de uma linha com nome traz a `ref` **pelo número da linha** (`…:2`) e o nome em `fields["@document-title"]` (G-171) |
| S-28 | **O que a fase 4 usa do incisa** (incisa 1.99.0, sondagem e testes cruzados de 2026-11-11 numa pasta temporária) | `record.edit` com `set` numa coluna que o CSV não tem acrescenta a coluna no fim do cabeçalho; `record.add` com um campo novo também (é como a coluna de intenção se materializa, DEC-19). O `where` do protocolo **só aceita número ou data** em `gt`, `lt`, `gte` e `lte` (`the value of the lt filter of nota is not valid: 'z'`): a ordem por texto existe na linha de comando, não no protocolo, e a visualização segue o protocolo. Um campo que não existe no `where` é `schema_mismatch`. Os testes cruzados (20 filtros, 5 ordens) dão as mesmas linhas, na mesma ordem, na visualização e no `record.query` (D-023) |
| S-29 | **O que as fases 5 a 7 usam** (incisa 1.99.0 e LibreOffice 26.8.1.1 do Flatpak; sondagem de 2026-11-11 numa pasta temporária) | `record.add` com `target` numa **pasta** e `name: "Novo.csv"` cria o arquivo de 0 bytes (operação `create-collection`); `record.add` num CSV que não existe é `not_found`; a primeira linha com nome cria o cabeçalho `@document-title`. O `op.history` devolve `data.operations` com `operation_id`, `caller`, `operation`, `ref`, `at` e `undoable`. O LibreOffice do Flatpak calcula um `.fods` sem interface (`--headless --convert-to csv`, cerca de 5 s) desde que o arquivo fique dentro da pasta pessoal (a caixa de areia não vê o `/tmp`); no locale C, o número sai com ponto e 15 algarismos. A bateria da D-029 mostrou duas divergências do HyperFormula: o texto `TRUE` numa conta e o ano antes de 1900 em `DATE`; com `precisionRounding` 15, as demais casam. Os nomes pt-BR das funções estão na tradução do próprio LibreOffice (`for.mo`, `sca.mo`) |
| S-30 | **O motor das fórmulas no Celeron** (`npm run bench:formulas`, `bench/results/intel-celeron-n4020-2026-11-12-formulas.json`; 5 repetições; três colunas de fórmula e um rodapé sobre os dados da medição, sem o incisa) | Primeira medição: calcular 30 mil linhas, mediana 3,9 s, rodapé 1,0 s, com todas as colunas do arquivo no motor e uma fórmula por linha. Depois de levar ao motor só as colunas citadas e de trocar a fórmula célula a célula por uma fórmula de matriz da coluna (L-02 e L-03 de `formula/engine.ts`): calcular 30 mil linhas, mediana 1,36 s; ler os 90 mil valores, 0,31 s; rodapé, 0,40 s; ~25 MB; carregar o motor, ~0,3 s, só no primeiro CSV com fórmula (D-029). Soma-se ao abrir (S-26) só num CSV com fórmula |
| S-18 | `where` em OU | `where must be a list of filters`: **o `where` é só E** (FRO-04) |

**A tabela da S-23** (mediana e p95, Celeron N4020; metas da DEC-42: abrir 1/2/5 s e editar 0,5/1/2 s com 1 mil/5 mil/30 mil linhas; 50 linhas com as metas de 1 mil):

| Linhas | Abrir, direto | Abrir, Flatpak | Editar, direto | Editar, Flatpak |
|---|---|---|---|---|
| 50 | 0,25 s (p95 0,30) | 0,25 s (p95 0,35) | 0,36 s (p95 0,48) | 0,36 s (p95 0,80) |
| 1000 | 0,41 s (p95 0,64) | 0,37 s (p95 0,40) | 0,65 s (p95 0,84) | 0,61 s (p95 0,66) |
| 5000 | 1,00 s (p95 1,21) | 0,99 s (p95 1,12) | 1,86 s (p95 2,19) | 1,84 s (p95 2,16) |
| 30000 | 5,46 s (p95 6,61) | 5,46 s (p95 6,89) | 11,53 s (p95 15,14) | 11,61 s (p95 13,71) |

**Cumpre a DEC-42:** abrir até 5 mil linhas; editar só com 50. **Não cumpre:** editar com 1 mil, 5 mil e 30 mil; abrir com 30 mil (por pouco). Há um **custo fixo** de cerca de 0,25 s por consulta e 0,36 s por edição, mesmo com 50 linhas (a partida do Python, L-1), e o resto cresce com o arquivo; editar custa perto do dobro de consultar (PF-07).

**A tabela da S-26** (mediana; "abrir" é o `collection.fields` e o `record.query` em paralelo, a montagem das colunas e o primeiro desenho; "gravar" é o `record.edit`, até a célula sair de "em confirmação"; "até mostrar relido" soma a releitura e o desenho; a fase 1 é a S-23, direto):

| Linhas | Abrir | `record.query` | `collection.fields` | Montar | Desenhar | Abrir, fase 1 | Gravar | Gravar, fase 1 | Até mostrar relido |
|---|---|---|---|---|---|---|---|---|---|
| 1000 | 0,53 s (p95 0,66) | 0,49 s | 0,43 s | 2 ms | 13 ms | 0,41 s | 0,65 s (p95 0,70) | 0,65 s | 1,18 s |
| 5000 | 1,16 s (p95 1,37) | 1,09 s | 0,98 s | 11 ms | 14 ms | 1,00 s | 1,86 s (p95 2,33) | 1,86 s | 3,03 s |
| 30000 | 5,95 s (p95 67,96) | 5,78 s | 4,87 s | 67 ms | 10 ms | 5,46 s | 11,20 s (p95 11,27) | 11,53 s | 17,49 s |

**Leitura:** o custo do tabulae é pequeno (montar e desenhar ficam abaixo de 30 ms até 5 mil linhas; com 30 mil, montar leva ~0,07 s); a gravação custa o mesmo que na fase 1; abrir custa ~0,12 s a mais, porque o `collection.fields` roda em paralelo e disputa os dois núcleos do Celeron com o `record.query` (G-170). O que a pessoa espera depois de editar é o "gravar"; a releitura vem depois, com a célula já mostrando o valor.

**As fontes conferidas pelo juiz** (documentação oficial, lida em 2026-11-11):

| ID | Fonte | O que diz |
|---|---|---|
| F-01 | `obsidian.d.ts` | `loadLocalStorage`/`saveLocalStorage` por vault (1.8.7); o `TextFileView` grava ao fechar, o `FileView` não; `onExternalSettingsChange` (1.5.7); `registerBasesView` aceita visualizações, **não fonte de dados** |
| F-02 | HyperFormula 3.5.0 | `Number` com `precisionRounding` e `precisionEpsilon`; GPLv3 ou comercial; nomes localizados sem `ptBR` (pacote próprio possível); **sem referências estruturadas** |
| F-03 | SheetJS CE 0.20.3 | Apache 2.0; `.xlsx`/`.ods` com fórmulas como texto, **não calcula**; só no CDN da SheetJS |
| F-04 | ajuda do Obsidian | no Bases, `this` são as propriedades da nota que embute; `![[X.base#Visualização]]`; `^id` só letras latinas, números e hífens; **não existe `{{propriedade}}`** |
| F-05 | `obsidian.d.ts`, 2ª leitura | o subcaminho de `[[x.csv#algo]]` até a visualização não é documentado (`medir`); **sem API para a busca global**; há `registerHoverLinkSource` |
| F-06 | A sondagem da fase 2 (`.tabulae-sondagem.jsonl` da vault de teste, Obsidian 1.14.5 no Flatpak, 2026-11-11; especificação 2.8) | **o `modify` chega** em 4 a 21 ms para as quatro gravações de fora: o incisa, a regravação no lugar, a troca de arquivo como o Syncthing e a troca com trava como o LibreOffice (esta dá também `create` e `delete` do temporário). Nenhum evento duplicado. **O `onExternalSettingsChange` chega** em ~55 ms, tanto na troca do `data.json` quanto na regravação no lugar. **O subcaminho chega:** abrir `[[Livros.csv#visualizacao-teste]]` entrega à grade `setEphemeralState({subpath: "#visualizacao-teste"})` logo depois do `setState({file})`; o link sem subcaminho entrega `{}`. **O `hover-link` dispara** sobre links de `.csv`, no editor (com o subcaminho no `linktext`) e no explorador de arquivos. **Mas a prévia não aparece:** o Stein passou o mouse e clicou; o clique abre a grade e nenhuma janela de prévia surge. A prévia de página do Obsidian não desenha `.csv`; para haver prévia, o plugin teria de ouvir o `hover-link` e desenhar a própria janela (GRA-13) |

---

## 1. VISÃO

O tabulae abre os arquivos `.csv` da vault **dentro do Obsidian**, numa grade que se edita e se consulta como uma planilha, e faz com os CSVs o que o Bases faz com as notas: visualizações, filtros, ordenação, fórmulas e resumos.

**Por que existe.** No ecossistema do Alfred, um CSV é uma **coleção de itens sem corpo**: notas sem a burocracia de um `.md` cada, só com os campos. O Alfred grava nesses CSVs pelo incisa. O Obsidian não abre CSV, e a pessoa precisa sair para o LibreOffice. As dores, na ordem do autor (DEC-03): (1) ter de sair do Obsidian; (2) o LibreOffice estragando os dados (`001` vira `1`; `1.500` vira mil e quinhentos).

**O que o tabulae é:** a apresentação e a edição. **O que ele não é:** um leitor ou gravador de CSV; isso é do incisa (R-02, DEC-18).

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

O Alfred entende frases em português e chama as aplicações, que falam entre si **só pelo protocolo** (um JSON pela entrada padrão, um pela saída). O contrato: `~/dev/alfred/docs/02-contrato-alfred-aplicacoes.md`. O tabulae **não é chamado pelo Alfred**: é um cliente do incisa. Vale para ele o lado de quem chama: o envelope (`contract_version`, `request_id`, `caller`, `capability`, `params`), o `caller` `tabulae`, o `ref` e o `hash`, a recusa `divergence` e a autoria do undo (`authorship`).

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

- **O Obsidian é soberano nas regras dele.** O link é `[[Compras.csv]]`; o link para uma linha (DEC-47) usa o subcaminho, sem contradizer o Obsidian; a sintaxe está em aberto (P-11).
- **O Obsidian não abre CSV.** Um plugin que registra a extensão `csv` faz o Obsidian listá-lo e vigiá-lo (dois plugins com a mesma extensão: PC-05).
- **O Bases** é o modelo (DEC-05). Se um dia ler CSV, o tabulae perde o sentido, com festa (DEC-24). **O Bases não aceita fonte de dados de um plugin** (F-01): o tabulae espelha o Bases, não o estende.

---

## 4. REGRAS INVIOLÁVEIS

**Status de todas: `aceito`** pelo Stein na DEC-39 (Q-17), depois de convergirem em cinco rodadas, de quatro famílias. Contestáveis só com argumento novo.

### R-01 — O arquivo é a verdade
O tabulae não guarda cópia dos dados que valha mais que o arquivo. Três coisas separadas: o **dado** (o CSV, do incisa); a **configuração** (visualizações, fórmulas, tipos corrigidos, colunas de intenção, no `data.json`, com versão de esquema, cópia antes de migrar, validação por entrada com quarentena e "restaurar da cópia anterior"); o **estado de passagem** (rascunho, leitura em memória, seleção). O rascunho guarda o hash e os campos de quando nasceu, e fica **só na máquina** onde foi feito (a tela diz isso). A grade distingue à primeira olhada o valor do arquivo do calculado.
**Origem:** rodadas 1 a 5.

### R-02 — Toda leitura e toda gravação passam pelo incisa
O tabulae não lê nem grava bytes de um `.csv`. A leitura em memória é **derivada** e descartável. Ler o tamanho e a data do arquivo pelo `TFile.stat` não é ler o CSV: serve de sinal para pedir só a cauda, que só é pedida quando o hash do cabeçalho e o da última linha conhecida continuam iguais (G-162, G-163).
**Origem:** S-01, S-15; rodadas 1, 3, 4.

### R-03 — Nunca gravar por cima de uma mudança que o tabulae não viu
Toda edição leva o `hash` da linha; se a linha mudou, `divergence`, e nunca se repete às cegas. O hash do arquivo inteiro em toda edição foi rejeitado (cada linha do Alfred recusaria a pessoa). Contra o cabeçalho trocado por fora (S-10), o pedido G-166: o `record.edit` recebe a lista de colunas lida, na ordem, e recusa se mudou, **devolvendo o cabeçalho atual** para a tela oferecer "apontar para outra coluna" (GRD-11) sem outro pedido. A conferência acontece **dentro da gravação protegida do incisa**, não antes dela.
**Origem:** S-10; rodadas 1, 2, 3, 5, 6.

### R-04 — Conversão só pelo locale declarado; nunca adivinhar
A entrada (digitar, colar, preencher, buscar) é interpretada **só** pelo locale configurado, por um serviço único, o `ValueCodec`, de texto a texto canônico, sem passar pelo `Number`, com gramática estrita (`1.50.0` recusado); a validação é **ao confirmar**, não por caractere (digitar `1.` antes do `5` é livre). A exibição também trabalha sobre o texto (um inteiro como está escrito; separador de milhar só em coluna com casas). Quando o texto gravado difere do digitado (`0.4` → `0.40`, S-14), a célula fica marcada por um instante; o valor do arquivo de **qualquer** célula está a um atalho. Rejeitada a lista de padrões de "parece número" (ISBN, CPF), que seria domínio.
**Origem:** S-14; rodadas 1 a 5.

### R-05 — O tabulae apresenta; o incisa guarda
A forma, a gravação, o undo e o histórico são do incisa; filtrar, ordenar e calcular sobre o que foi lido é do tabulae. O rodapé tem o **resumo** (sem fórmula, como os do Bases, sobre as linhas visíveis, com um clique para o total do arquivo) e a **fórmula** escrita, com a semântica do LibreOffice (`SOMA` conta todas; `SUBTOTAL`, só as visíveis, S-13). Ao lado do número: o escopo ("128 de 30.000 linhas") e a hora da leitura; quando o arquivo muda por fora, o número fica marcado "desatualizado", nunca escondido nem recalculado em silêncio.
**Origem:** S-13; rodadas 1 a 3.

### R-06 — Nada de domínio no código
O tabulae não conhece nenhum CSV, coluna ou uso. Nenhuma heurística pelo nome da coluna; o tipo vem dos valores ou da pessoa. Todo campo começado em `@` é do incisa (S-11); o tabulae só reconhece o `@document-title`.
**Origem:** S-11; rodadas 1, 2.

### R-07 — A v1 é só desktop
`isDesktopOnly: true`; o celular é a v2 (P-01). Desktop inclui o Celeron e o i5 sem AVX: só JavaScript puro, sem módulo nativo, e o teste é o do pacote final instalado.
**Origem:** rodada 1.

---

## 5. DECISÕES DO AUTOR

Todas de 2026-11-11, `aceito`.

| ID | Decisão |
|---|---|
| DEC-01 | O nome é **tabularium**, o arquivo de Roma das *tabulae*; "tabula" já é de um plugin da loja. Verificar o `id` antes de publicar (P-02). **Substituída pela DEC-45** |
| DEC-02 | Um plugin do Obsidian, **cliente do incisa** pelo protocolo; não é chamado pelo Alfred |
| DEC-03 | As dores, em ordem: (1) sair do Obsidian; (2) o LibreOffice estragando os dados. Um CSV é uma coleção de itens sem corpo |
| DEC-04 | **Editor e visualizador.** As fórmulas não são do CSV, mas são da aplicação |
| DEC-05 | **Espelhar o Bases** para os CSVs |
| DEC-06 | O **bloco embutido** numa nota é só leitura, com atalho para o editor (EMB-01) |
| DEC-07 | Tipos de coluna por **inferência**, com a correção da pessoa (VAL-01) |
| DEC-08 | O arquivo guarda o que o incisa guarda; **a tela segue o locale** de exibição |
| DEC-09 | Listas na célula aparecem como **etiquetas** clicáveis |
| DEC-10 | **Ordenar é visualização**; o tabulae lembra a ordem sem reescrever o arquivo (a de linhas é uma regra, DEC-30) |
| DEC-11 | O que é da vault (visualizações, ordem, tipos, intenções, fórmulas) fica no `data.json`, que viaja; o que é da máquina (o caminho do `incisa`), no armazenamento local |
| DEC-12 | **Criar um CSV novo, zerado**, sem modelo |
| DEC-13 | **Preencher para baixo** (números e datas em sequência) e **colar** do LibreOffice e do Excel |
| DEC-14 | O MEGA é o backup; o Syncthing sincroniza, com o `.obsidian` junto |
| DEC-15 | A loja e o celular ficam para a **v2**; uso pessoal na v1 |
| DEC-16 | **Teclado primeiro**; o mouse logo em seguida |
| DEC-17 | Colar ou preencher muitas células é **um** pedido ao incisa, com valores diferentes, e um undo (G-158: tudo ou nada, a recusa aponta a célula, `request_id` idempotente, `dry_run`) |
| DEC-18 | **A fronteira:** o que grava é do incisa; o que lê ou mostra é do tabulae, salvo se o Alfred também precisar. Exceção: o arquivo derivado (DEC-32) |
| DEC-19 | **A coluna de intenção:** criada na grade, vazia, só o tabulae a conhece, até o primeiro valor |
| DEC-20 | O aviso do **LibreOffice aberto** (o `.~lock`); mudada pela DEC-31 |
| DEC-21 | **A atualização ao vivo:** mudança por fora aparece na grade quase na hora (ARQ-04) |
| DEC-22 | **As fórmulas:** por linha, numa coluna no fim só do tabulae; por coluna, num rodapé; sintaxe do LibreOffice; nada vai para o CSV |
| DEC-23 | **A dependência entre linhas é visual:** ver várias linhas ao mesmo tempo, não uma regra entre elas (confirmada pela DEC-36) |
| DEC-24 | Se o Bases passar a ler CSV, o tabulae fica obsoleto, e isso é bom |
| DEC-25 | **O autor decide o negócio; o juiz decide a técnica** (`decidido (juiz)`) |
| DEC-26 | **A sintaxe usual, nunca uma inventada.** A compatibilidade é de **resultado**, medida contra o LibreOffice (GRA-09), num subconjunto declarado de funções; fora dele, recusa com o motivo |
| DEC-27 | O CSV que o incisa não entende: o que dá para converter, o incisa converte (G-161); o resto abre só para leitura ou dá erro (FRO-03) |
| DEC-28 | Roda em **todas as máquinas** do ecossistema |
| DEC-29 | **Sem limite de tamanho.** Um CSV grande continua usável; metas de tempo por ação, medidas por script (`medir`); meta não cumprida é defeito, nunca recusa |
| DEC-30 | A ordem de linhas lembrada é uma **regra de ordenação**, sem coluna técnica no CSV (resposta à Q-10) |
| DEC-31 | Com o `.~lock` do LibreOffice, a grade abre **só para leitura**, com "editar assim mesmo" (Q-09) |
| DEC-32 | O **arquivo derivado** (`.xlsx`, `.ods` exportado) é gravado pelo tabulae; o CSV continua do incisa (Q-08) |
| DEC-33 | O **fechamento verificável** fica para depois da v1 (P-03, Q-12) **Revogada → DEC-92.** |
| DEC-34 | Na v1, a referência a outro CSV é só a uma **coluna inteira**; a uma célula, depois (P-04, Q-11) |
| DEC-35 | A **visualização de cartões** fica para depois da v1 (P-05, Q-13) |
| DEC-36 | A DEC-23 continua: **não há link para uma linha** (Q-14). **Substituída pela DEC-47** |
| DEC-37 | O **modo "seguir"** fica para depois da v1 (P-06, Q-15) |
| DEC-38 | **A ordem dos pedidos ao incisa:** G-167 e G-163; depois G-158; por último G-162 (Q-16) |
| DEC-39 | As **regras invioláveis R-01 a R-07** são aceitas como estão na v0.7 (Q-17) |
| DEC-40 | **Um CSV novo nasce com a coluna do nome** (`@document-title`): na tela de novo CSV, "as linhas têm nome" vem marcado, e a pessoa pode desmarcar (Q-18) |
| DEC-41 | **A coluna de mesmo nome criada por fora é a intenção materializada**, adotada sozinha, com um aviso discreto ("a coluna `status` agora existe no arquivo"). A coluna de intenção não tem valor, logo não existe para o incisa nem para o Alfred; se eles a criaram, ela tem valores, e a mesma grafia é a mesma coluna, como uma propriedade de nota (Q-19) |
| DEC-42 | **As metas de tempo da DEC-29**, no Celeron, dentro do Flatpak, pela mediana (o p95 até o dobro). **Editar uma célula**, a ação que mais importa: 0,5 s com 1 mil linhas, 1 s com 5 mil, 2 s com 30 mil; a grade nunca trava esperando (a célula fica "em confirmação", ARQ-11). **Abrir:** 1 s, 2 s e 5 s, com progresso acima de 1 s. **Filtrar e ordenar** (na leitura em memória): 0,1 s com 5 mil, 0,5 s com 30 mil. Hoje, editar 5 mil (1,85 s) e 30 mil (11,2 s) estão fora: são defeitos, e o caminho é o da DEC-38 (Q-20) |
| DEC-43 | **O plugin é simples, de uso doméstico, sem pagamento.** Uma licença GPL serve, se é ela que deixa simples: o HyperFormula (GPLv3) pode ser o motor, e o plugin na loja (v2) seria GPLv3. Nada pago, nenhuma licença comercial (Q-21) |
| DEC-44 | **Outro programa grava com a grade aberta:** a linha aparece na hora (DEC-21), destacada, e um contador discreto na barra de status ("1 linha mudou por fora") leva até ela com um clique. Nenhum aviso que aparece e some (Q-22) |
| DEC-45 | **O nome é tabulae**, as tábuas dos registros que o Tabularium de Roma guardava. O `id` `tabularium` já existe na loja do Obsidian (conferido em 2026-11-11 na lista de plugins da comunidade, 10.249 plugins; `tabulae` está livre), e o "Tabula" também. Muda o `id` do plugin, o `caller` no protocolo do incisa e a pasta do projeto (`~/dev/tabulae`); as respostas cruas e as versões antigas guardam o nome antigo. Decisão do Stein, entre tabulae, abacus, matricula e rationes; ponto fraco aceito: parecido com o "Tabula" |
| DEC-46 | **"Visualização", e não "vista"**, na tela e nos documentos: o termo do Notion, do Airtable e do Google Planilhas ("visualizações de filtro") para o mesmo conceito. "Filtros personalizados" foi descartado: a visualização guarda também a ordem, as colunas escondidas e as larguras. A visualização que abre ao clicar no arquivo é a **visualização padrão**. Os identificadores do código seguem em inglês (`view`); as respostas cruas e as versões antigas guardam "vista". Decisão do Stein, 2026-11-11 |
| DEC-47 | **Há link para uma linha:** o link abre o CSV, vai até a linha pelo `@document-title` e a destaca por um instante, para a pessoa achá-la logo. Substitui a DEC-36. A sintaxe (o que vem depois do `#`, e como fica o link de uma visualização) está em aberto (P-11). Decisão do Stein, 2026-11-11. **Revogada → DEC-90.** |
| DEC-48 | **Por enquanto, `[[Livros.csv#Nome]]` segue abrindo a visualização "Nome"**; a sintaxe do link fica para depois, e o `#` seguirá para o link da linha (DEC-47, P-11). Decisão do Stein, 2026-11-11. **O `#` para a linha foi revogado → DEC-90; o `#Nome` da visualização fica.** |
| DEC-49 | **O tabulae vai se tornar independente do incisa, no desktop e no celular, mas não agora.** Primeiro, o tabulae roda liso sobre o incisa, e essa parceria serve também para melhorar o próprio incisa; depois, o estritamente necessário é reimplementado no tabulae (a leitura e a gravação do CSV), para ele não depender do incisa. **O tabulae não fará parte do ecossistema do Alfred:** faz parte do ecossistema do Obsidian, e os dois ecossistemas trabalham juntos. Até a independência, valem a R-02 e a DEC-18 (toda leitura e gravação pelo incisa). Origem: a G-162 descartada no incisa (o processo residente). Decisão do Stein, 2026-11-12 (P-01) |
| DEC-50 | **A edição recusada porque o cabeçalho mudou por fora não se perde: abre uma janela de escolha, como as cópias de conflito do Syncthing** (`--conflicts`, `--conflict=take`). A pessoa grava o valor digitado numa das colunas de agora (a renomeada primeiro, "apontar para outra coluna", R-03 e GRD-11), ou numa coluna nova com o nome antigo, ou o deixa na faixa. A janela foi preferida a um botão na faixa. Implementada na D-038. Decisão do Stein, 2026-11-12 (P-26) |
| DEC-51 | **No rodapé, `SOMA` conta todas as linhas do arquivo e `SUBTOTAL` só as visíveis**, como no LibreOffice com o filtro (R-05, S-13). A especificação da fase 6 (D-030) calculava o rodapé sobre as linhas mostradas, e isso contradizia a R-05; a contradição foi levada ao Stein, que escolheu a R-05. Implementada na D-045. Decisão do Stein, 2026-11-12 |
| DEC-52 | **As visualizações do Bases, todas menos o mapa: tabela, cartões, lista e kanban, com as mesmas ferramentas de configuração** (a barra: visualizações, resultados, ordenar, agrupar, filtrar, propriedades, buscar, novo; as opções de cada uma), de preferência a cópia perfeita do comportamento. **O tabulae faz tudo sozinho:** não usa a API do Bases, nenhum outro plugin, nem o estilo interno do Bases; é agnóstico, olha só para os CSVs da vault, e assim fica protegido de uma mudança de fora que o quebre. A capa (G-181 do inventarium) entra também na tabela, sem esperar os cartões: no Bases, a imagem aparece na tabela por uma coluna de fórmula com `image()`. Decisão do Stein, 2026-11-14 (P-27) |
| DEC-53 | **O clique num cartão abre uma janela com todos os campos da linha, editáveis; e o menu da linha ganha "Editar esta linha", que abre a mesma janela.** Decisão do Stein, 2026-11-14 |
| DEC-54 | **A imagem se comporta exatamente como no Bases**, sem nada inventado: o mesmo jeito de achar a imagem a partir do valor da célula e as mesmas opções de mostrar. A imagem de uma URL da internet também é carregada. Decisão do Stein, 2026-11-14 |
| DEC-55 | **A configuração das visualizações fica no `data.json`** (DEC-11), com os nomes de opção do Bases. Decisão do Stein, 2026-11-14 |
| DEC-56 | **Nenhuma coluna tem valores únicos, como em nenhum editor de planilha** (a não ser por configuração): a regra do nome único é do incisa, do ecossistema do Alfred, e o tabulae, agnóstico a ecossistemas, nem deveria saber dela; só sabe porque ainda está acoplado ao incisa, e o desacoplamento vem em breve (DEC-49). Até lá, **colar além do fim num CSV com nomes cria as linhas novas sem nome**, e a pessoa dá o nome depois. Decisão do Stein, 2026-11-14 |
| DEC-57 | **O `@` das referências fica:** `[@coluna]` é a célula da mesma linha e `[coluna]` a coluna inteira, como no Excel e no LibreOffice; é o que distingue `=[@valor]/SOMA([valor])`. Confirma a decisão do juiz da seção 11. Decisão do Stein, 2026-11-14 |
| DEC-58 | **O resumo de cada grupo** (P-29): agrupada, a tabela mostra os dois. No rodapé e no resumo de cada grupo, o `SOMA` conta todas as linhas do arquivo, mesmo agrupado; o `SUBTOTAL` é o do grupo, no resumo do grupo, e o das linhas mostradas, no rodapé (DEC-51). Decisão do Stein, 2026-11-14 |
| DEC-59 | **O tipo da visualização fica na barra de cima**, como primeira opção, ao lado da visualização, e não no menu do botão direito: o menu é do trabalho com a linha ou a coluna clicada, não da visualização do documento. Decisão do Stein, 2026-11-14 |
| DEC-60 | **A ordem manual e o esconder dos grupos** (P-30) fazem igual ao Bases, conferido no Obsidian 1.14.5. Decisão do Stein, 2026-11-14 |
| DEC-61 | **A lista se desenha como no Bases**: cada item separado, numa linha só, pelo tipo dele (o link clicável), e "—" na lista vazia; é completar a cópia (DEC-52). A ideia antiga da P-05, de toda lista virar etiqueta, fica descartada: o Bases não faz isso, só a propriedade `tags` das notas vira etiqueta, e a busca de tags do Obsidian não conhece as linhas de um CSV. Decisão do Stein, 2026-11-14 |
| DEC-62 | **Na independência (P-01), o `@document-title` é uma coluna como as outras:** o plugin agnóstico não sabe dele nem de nome de linha; não faz diferença. Decisão do Stein, 2026-11-14 |
| DEC-63 | **Na independência (P-01), o desfazer é o Ctrl+Z do próprio plugin**, e não mais o do incisa; uma gravação feita fora do tabulae (o Alfred, um script) não se desfaz por ele, sem problema. Decisão do Stein, 2026-11-14 |
| DEC-64 | **Na independência (P-01), a lista na célula continua em JSON** (`["rock","mpb"]`), a mesma forma que o incisa grava hoje; vira regra do próprio plugin, e os CSVs que já existem abrem igual. Decisão do Stein, 2026-11-14 |
| DEC-65 | **A licença do tabulae é a GPL-3.0** (P-12, opção A): o HyperFormula fica, com a licença GPL dele, e o plugin é aberto; o Stein não pretende vender o tabulae nem fazer uma versão fechada. Decisão do Stein, 2026-11-14 |
| DEC-66 | **O modo "seguir"** (P-06; detalha a DEC-37): é automático, como num chat. Com a visualização seguindo, a grade abre no fim e, enquanto está no fim, mostra sozinha as linhas novas que o Alfred ou um script grava; rolar para cima pausa, e voltar ao fim retoma, sem botão na barra. Seguir fica gravado na visualização (`data.json`), como as outras opções dela. Numa visualização ordenada ou filtrada, seguir só prende no fim; a linha nova que cai no meio aparece com o destaque de sempre. Vale para a tabela, os cartões e a lista; o kanban não segue. Decisão do Stein, 2026-11-14 |
| DEC-67 | **O nome do outro CSV numa fórmula** (FOR-04): `Compras[valor]` é o CSV achado pela regra de links do Obsidian, como `[[Compras]]`; com espaço ou com pasta, entre apóstrofos, como o nome de uma folha no LibreOffice: `'Minhas compras'[valor]`, `'Pasta/Compras'[valor]`. Decisão do Stein, 2026-11-14 |
| DEC-68 | **A exportação com as fórmulas (FOR-05) começa pelo `.fods`**, o ODS num XML só, que o LibreOffice abre, sem instalar nenhuma biblioteca; o `.xlsx` (com a SheetJS, DEC-32) fica para quando for preciso. Decisão do Stein, 2026-11-14 |
| DEC-69 | **O número fica como o arquivo guarda, com ponto, na tela e na digitação** (VAL-02, VAL-03): nem o resultado das fórmulas nem as células passam ao locale; assim a tela não mistura `2.5` e `12,5`, e o texto digitado não é convertido. Decisão do Stein, 2026-11-14 |
| DEC-70 | **Os menus Propriedades e das visualizações como os do Bases** (P-32, P-33): "Propriedades" na barra lista as colunas do CSV (as de intenção e de fórmula também), com busca, mostrar ou esconder, reordenar, esconder ou mostrar todas; o botão da visualização lista as visualizações com busca, o ícone do tipo e a aberta marcada, reordena, e cada uma tem duplicar, tornar padrão e apagar; "Adicionar visualização" pede o nome, o tipo e as opções do tipo, e abre a nova. Decisão do Stein, 2026-11-14 ("sim, pode implementar assim") |
| DEC-71 | **Os menus e a barra mais perto do Bases** (correções depois do teste da DEC-70): sai o atalho do tipo ao lado do nome da visualização; a visualização sem nome volta a se chamar "Visualização padrão", como no Bases; a fonte da grade fica a da tabela do Bases, menor; a barra fica como a do Bases, com a visualização (o ícone da tabela e o nome) de um lado e as outras opções do outro; "Propriedades" com o nome escrito ao lado do ícone, e caixas de seleção no lugar dos interruptores; o nome, o leiaute e o espaçamento das linhas se editam juntos, numa janela de editar a visualização, e as opções separadas saem da barra. Decisão do Stein, 2026-11-14 |
| DEC-72 | **Grupos e Propriedades em menu suspenso, e a configuração só com o ⋮** (correções depois do teste da DEC-71): os botões "Grupos" e "Propriedades" abrem um menu suspenso preso ao botão, e não uma janela, como no Bases; a janela de editar a visualização fica só com o botão do menu (⋮), sem o de fechar, que ficava por cima dele e é dispensável, porque clicar fora já fecha. Decisão do Stein, 2026-11-14 |
| DEC-73 | **Os menus iguais aos do Bases** (pelos prints que o Stein pôs na raiz do projeto): as bordas, a organização e a estrutura dos itens e os títulos dos menus Propriedades e Grupo ficam como os do Bases. Decisão do Stein, 2026-11-14 |
| DEC-74 | **A barra mais limpa** (correções depois do teste da DEC-73): sai "N colunas escondidas" da barra, porque o menu Propriedades já mostra o que está oculto pelas caixas; a contagem ao lado da visualização só mostra quantas linhas a visualização exibe, como no Bases, e o limite de linhas vai para "Configurar visualização", junto da altura das linhas. Decisão do Stein, 2026-11-14 |
| DEC-75 | **A P-07 é descartada**: o tabulae continua lendo todas as colunas do CSV pelo `record.query` e escondendo na tela as que a visualização não mostra; não se pede ao incisa só as colunas da visualização (GRD-14, PC-16). Decisão do Stein, 2026-11-14 |
| DEC-76 | **A SheetJS entra, e o que faltava antes da independência é feito** (P-14): a permissão de instalar a SheetJS (F-03) para a exportação em `.xlsx`; e a referência a outro CSV no bloco embutido. Decisão do Stein, 2026-11-14 ("pode instalar o SheetJS e fazer tudo pendente para antes da migração") |
| DEC-77 | **As fases 5, 6 e 7 da especificação estão aceitas** (commit `6a36caf`): novo CSV, cópia em Markdown, prévia e histórico; as colunas de fórmula e o rodapé; o bloco ` ```tabulae `. Decisão do Stein, 2026-11-15 ("aceito as fases 5 a 7") |
| DEC-78 | **O bloco não troca para a coluna como título (D-403 do incisa).** O Stein recusou usar a D-403 do incisa no tabulae: "não precisa, deixa como está". Decidido pelo Stein, 2026-11-21 |
| DEC-79 | **Revisão geral do código** pedida pelo Stein: procurar lixo de refatoração, redundância, exceção às regras ("deletar é deletar, gravar é gravar, renomear é renomear, uma ordem é uma ordem em qualquer lugar, sem exceções, sem mágicas, sem segredos, sem surpresas"), complexidade desnecessária, ferramenta pesada que uma simples substitui, e bloqueador de desempenho; resolver sem consultar, seguindo a opção recomendada. Feita em quatro lotes: D-075 (o desenho não refaz conta nem lê disco), D-076 (gravar é gravar), D-077 (uma ordem tem uma regra só), D-078 (limpeza). A divisão de `gridView.ts` ficou como proposta (P-34). Pedido do Stein, 2026-11-21 |
| DEC-80 | **A independência (P-01) começa agora**, no desktop e no celular. O tabulae é um editor genérico de planilhas CSV, como o Google Sheets ou o Excel: não sabe do ecossistema do Alfred, nem do que o usuário guarda nele, nem do `@document-title`. A tela (as visualizações, tudo o que o usuário vê e usa) fica separada dos dados (ler, gravar, as fórmulas e as regras). Do ecossistema ele herda só o conceito do Obsidian, que o incisa conhece: cada coluna é uma propriedade de frontmatter, com todas as regras dela; cada linha é uma nota sem corpo; o CSV é uma coleção, como uma pasta de notas. Decisão do Stein, 2026-11-22 |
| DEC-81 | **As três escolhas da independência** (recomendações aceitas pelo Stein, 2026-11-22): (1) a coluna criada entra no cabeçalho na hora e fica, mesmo vazia; a coluna de intenção deixa de existir; (2) o tipo da coluna é o tipo da propriedade no `.obsidian/types.json` da vault, lido e obedecido, e trocar o tipo pelo tabulae grava ali, como o Obsidian faz; (3) o desfazer é da sessão, em memória (DEC-63); o destaque do que outro programa mudou fica, pela comparação do arquivo de antes com o de agora; o painel do histórico guardado e o reverter de uma gravação antiga saem. Decisão do Stein, 2026-11-22 |
| DEC-82 | **O tabulae é um plugin puro, autossuficiente e completo:** jamais se conecta com nada do ecossistema; não há mais manifesto nem protocolo, tudo é uma ferramenta só. O caminho é sempre o de menor código e mais desempenho, sem burocracia; a cada passo, revisar e tirar lixo, prolixidade, redundância e duplicação. Com o Stein fora, a dúvida segue a opção recomendada. Decisão do Stein, 2026-11-22 |
| DEC-83 | **O link funciona igual em qualquer lugar onde um `[[link]]` aparece** como valor, na lista, no texto ou em qualquer outra forma, sem distinção; a nota que existe na vault dá o link ativo, e a que não existe, o link levemente apagado, como no Obsidian. Só o valor inteiro vira link; um texto com um link no meio fica texto (opção A). Decisão do Stein, 2026-12-21 |
| DEC-84 | **O filtro do bloco ` ```tabulae ` é o do Bases:** recuado, com `and`, `or` e `not`, e com todos os recursos que o Bases oferece (as expressões, as funções e os métodos), para não haver mais problema com a sintaxe. Uma linguagem parecida com SQL foi considerada e recusada. Decisão do Stein, 2026-12-21 |
| DEC-85 | **O tabulae é o mais fiel possível ao Bases.** O que o filtro do bloco fazia diferente do Bases foi corrigido para ser igual (a data sem aspas, a coluna que não existe, a célula vazia comparada com o texto vazio, o texto comparado com a data); a ideia de `![[imagem]]` mostrar a imagem na célula foi descartada, porque o Bases não faz isso. Decisão do Stein, 2026-12-21 |
| DEC-86 | **A ordem das colunas se muda clicando e arrastando o cabeçalho, e muda também no CSV**, não só na visualização. Decisão do Stein, 2026-12-21 |
| DEC-87 | **O bloco ```tabulae edita os dados**, com a mesma grade do arquivo aberto (a opção A), e não só uma edição de célula; junto, a divisão do `gridView.ts` (P-34). Decisão do Stein, 2026-12-21 |
| DEC-88 | **O bloco é só o conteúdo, sem a barra e sem configurar a visualização**: a visualização se escolhe no YAML (`view:`), entre as que a pessoa já configurou no arquivo. Decisão do Stein, 2026-12-21 |
| DEC-89 | **Um filtro só, o do Bases** ("Unificar no do Bases"): o filtro da grade, montado pelo menu da coluna e guardado na visualização, passa a ser o mesmo do bloco (DEC-84), as expressões e o `and`/`or`/`not` do Bases; o filtro próprio da grade sai. Consequências aceitas: a comparação segue o Bases, com acentos e maiúsculas (`Status == "feito"` deixa de pegar `Feito`); o período anual ("de 18/12 a 05/01") sai; os filtros já guardados nas visualizações vão para a quarentena, sem conversão. Decisão do Stein, 2026-12-22 (revisão geral) |
| DEC-90 | **O livro de pendências guarda só o que um editor de planilhas tem** ("mantenha na lista apenas pendências que correspondam a um aplicativo de edição de planilhas"; exemplo do Stein: "é uma funcionalidade que se encontra no LibreOffice ou Excel?"). Saem, descartadas: a P-10 (migrar os exemplos do `data.json` entre versões, que também contraria a regra de nunca ter retrocompatibilidade) e a P-11 (o link para uma linha, `[[Livros.csv#@Duna]]`; revoga a DEC-47 e o `#` para a linha da DEC-48). O `[[Livros.csv#Nome]]` segue abrindo a visualização "Nome". Decisão do Stein, 2026-12-22 |
| DEC-91 | **A P-04 fica só com a coluna de fórmula de outro CSV** ("pode implementar a P-04 só com a coluna de fórmula"). Quem cita `Câmbio[taxa]` vê também as colunas de fórmula de `Câmbio`, e a mudança lá recalcula aqui. Não entram o endereço de uma célula de outro CSV (`Compras[@valor]`), porque a busca pela chave com o `PROCX` já faz isso sem quebrar ao reordenar, nem a fórmula dentro de uma célula avulsa, porque o CSV continua texto puro. Decisão do Stein, 2026-12-22 |
| DEC-92 | **A P-03, o fechamento verificável, é descartada** ("pode descartar a P-03"). Pela régua da DEC-90: o Bases não tem registro de alterações, e o LibreOffice e o Excel não têm um fechamento por período (o mais próximo, "Rastrear alterações", é outra coisa). O valor antigo fica com o desfazer da sessão e com a recuperação de arquivos do próprio Obsidian. Revoga a DEC-33. Decisão do Stein, 2026-12-22 |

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
| visualização | a forma de mostrar um CSV: colunas, ordem, filtros, fórmulas, tipos corrigidos |
| coluna de intenção | coluna criada na grade, ainda vazia, só do tabulae (DEC-19) |
| coluna de fórmula, rodapé | a coluna e a linha no fim, só do tabulae (DEC-22) |
| leitura em memória | o resultado do último `record.query`, derivado e descartável (R-02) |
| `ValueCodec` | o serviço único que interpreta, valida, formata e produz o texto canônico (R-04) |
| formato da coluna | como os números de uma coluna estão escritos; o incisa grava um número novo nele (S-14) |
| lote | várias células num pedido só, com um undo (DEC-17) |

---

## 7. FRONTEIRAS (FRO)

### FRO-01 — Gravação é do incisa; apresentação é do tabulae
É a DEC-18. **Incisa:** o lote, a conversão de codificação. **Tabulae:** inferência de tipo, fórmulas, coluna de intenção, visualizações, ordem, locale de exibição, o arquivo derivado (DEC-32).
**Status:** aceito.

### FRO-02 — Interpretar a entrada pelo locale é do tabulae
Quem chama traduz o locale; o incisa recebe o canônico (ponto decimal, sem milhar). Um `ValueCodec` serve aos **quatro usos**: digitar, colar, preencher e buscar.
**Status:** decidido (juiz). **Origem:** rodadas 1 e 5.

### FRO-03 — O CSV que o incisa recusa
O incisa recusa a **codificação** (S-02), não o `;` nem o CRLF. Pela DEC-27, a conversão é do incisa (G-161): a codificação é **declarada** (o padrão do locale é só a sugestão), com amostra decodificada antes de gravar (`dry_run`), arquivo novo ao lado, com undo, o original intocado, e o número de linhas conferido antes e depois.
**Status:** aceito. **Origem:** S-02; rodada 1.

### FRO-04 — Filtrar e ordenar na tela
O tabulae lê o CSV uma vez pelo incisa e filtra, ordena e calcula **na leitura em memória**; o incisa é chamado só ao abrir, quando a leitura fica velha e para gravar, nunca por tecla. A busca casa o valor do arquivo e o mostrado, sem maiúsculas nem acentos, também dentro das listas. A visualização sobrevive à releitura.
Cada comparação do filtro (`eq`, `contains`, `gt`…) tem **a semântica do `where` do incisa**, e os testes cruzados (ARQ-08) comparam com o `record.query` real. A visualização vai além do `where` com **OU** e **NÃO** (S-18); a equivalência vale por comparação.
**Rodada 7 (decidido, juiz):** são **dois casadores**: o **filtro** da visualização usa a semântica exata do `where`; a **busca** (Ctrl+F, PC-15) ignora maiúsculas e acentos. Os casos-limite são um arquivo de exemplos do repositório, com o resultado do `record.query` ao lado e o casador nomeado.
**Status:** decidido (juiz). **Origem:** PF-07, S-12, S-18; rodadas 1 a 6.

---

## 8. ARQUITETURA (ARQ)

### ARQ-01 — O transporte
`child_process.spawn` do `incisa --protocol`, caminho absoluto, sem shell; envelope pela entrada padrão; resposta lida em fluxo; `caller` `tabulae`; `request_id` pelo `crypto.randomUUID()`, repetido só numa nova tentativa; resposta perdida conferida pelo `request.status`. Um **número de geração** por coleção descarta uma leitura velha que chega depois de uma nova. **Tempo limite por tipo de pedido**, folgado sobre o medido (`medir`), com progresso e cancelar; cancelar uma gravação consulta o `request.status`, e o arquivo nunca fica pela metade (o incisa troca o arquivo de uma vez).
**Decidido (juiz) na v0.7:** as **gravações** do tabulae num mesmo CSV vão numa **fila**, uma de cada vez; a seguinte usa o hash que a anterior devolveu. A S-17 mostrou que o incisa já serializa (nenhuma gravação se perde); a fila evita a recusa injusta quando duas visualizações gravam na mesma linha em sequência. As leituras nunca esperam a fila. A próxima gravação só sai depois de a resposta da anterior atualizar a leitura compartilhada; uma resposta mais velha que a leitura atual não a sobrescreve (a geração vale também para isso).
**Rodada 7 (decidido, juiz):** são **duas coisas com nomes diferentes**: a **fila de gravação**, por CSV (esta), e o **limitador de processos**, global, que vale para todo pedido ao incisa (EMB-02). As leituras não esperam a fila, mas disputam o limitador.
**Status:** decidido (juiz). **Origem:** S-17; rodadas 1, 3, 5, 6, 7.

### ARQ-02 — Encontrar o incisa
O caminho absoluto fica por máquina (DEC-11); um lançador fixo (`~/.local/bin/incisa`, como no speculum) dá um caminho estável. O `--manifest` roda ao **primeiro uso** (ARQ-10) e depois de uma falha de transporte, e confere a versão do contrato e **as capacidades de que o tabulae precisa**: uma capacidade ausente desliga só a função que depende dela, com o motivo (o lote, quando vier o G-158, por exemplo); um contrato de outra versão bloqueia a edição. A tela de diagnóstico separa: o executável não existe; o Python não sobe (a mensagem dele); o contrato é outro. **Decidido (juiz) na v0.7:** o diagnóstico também é um comando, com a saída copiável. Não há modo degradado que leia o CSV sem o incisa (R-02).
**Status:** decidido (juiz). **Origem:** rodadas 1 e 5; o ajuste das capacidades é do juiz na v0.7.

### ARQ-03 — A visualização do arquivo
A visualização estende o **`FileView`**, não o `TextFileView`, que grava o arquivo ao fechar (F-01). O modelo de dados fica separado da interface, para testar sem o Obsidian. Teste de regressão: abrir, editar, fechar, reabrir; o `op.history` só tem a gravação do incisa. Fechar com uma gravação pendente guarda o rascunho e confere o `request.status` (ARQ-11).
**Status:** decidido (juiz). **Origem:** F-01; rodadas 1, 6.

### ARQ-04 — A atualização ao vivo
A grade escuta `modify`, `rename`, `delete` e `create`; o evento é sinal, não prova: eventos seguidos se juntam, com um atraso que cresce enquanto continuam chegando, **até um teto** (depois relê de todo jeito); a releitura passa pela geração (ARQ-01) e troca só os dados lidos: o rascunho segue a SIN-02, e **o foco, a célula escolhida e a rolagem ficam onde estavam**. A própria gravação não precisa de releitura quando a resposta trouxer a linha (G-167); um arquivo que só cresceu pede só a cauda (R-02).
**Rodada 7 (decidido, juiz):** o mesmo plugin de sondagem responde também o `onExternalSettingsChange` com o Syncthing (GRA-10, VIS-04) e se a prévia ao passar o mouse chama o plugin para `.csv` (GRA-13). O resultado vira a fonte F-06, e o plugin é apagado em seguida.
**Rodada 8 (decidido, juiz):** a sondagem distingue a gravação do próprio tabulae (a resposta já trouxe o hash, G-167; o evento com esse hash não pede releitura) da gravação de fora, e confere que duas gravações seguidas de fora aparecem as duas. O incisa troca o arquivo inteiro de uma vez, então o `modify` deve chegar (medir).
**Status:** decidido (juiz); `medir`, com **um plugin de sondagem só, descartável**, que registra o caminho, o subcaminho (F-05) e cada evento com a hora, para gravações do incisa, do LibreOffice e do Syncthing, dentro do Flatpak. **Origem:** rodadas 1, 3, 5, 6.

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

### ARQ-09 — O motor de fórmulas
A escolha é por **prova eliminatória**: uma bateria gerada por script, calculada pelo LibreOffice sem interface e por cada candidato; ganha quem der o mesmo resultado em todas, com tempo e memória medidos no Celeron com 30 mil linhas. A bateria tem as contas da S-07, somas longas, divisão, arredondamento, média, datas, vazios, `SOMASE`, `CONT.SE`, `PROCV` (exata e aproximada), `SUBTOTAL` com linhas escondidas, séries, o exportado (FOR-05) e o mesmo resultado na mesma linha depois de ordenar, inserir ou materializar uma coluna. O motor recebe uma representação derivada e um **mapa explícito** entre a linha (nome ou hash), a posição no arquivo e a no motor, refeito a cada releitura; nunca a ordem da visualização.
- **HyperFormula:** `Number` com `precisionEpsilon` (o teste dirá se basta); GPLv3, aceita pela DEC-43 (na loja, o plugin seria GPLv3); sem `ptBR`, mas com pacote de idioma próprio (os nomes viriam do locale do tabulae) e o separador de argumentos configurável (verificar `functionArgSeparator`); sem referências estruturadas (o tabulae traduz `[@preço]` antes de calcular).
- **formula.js:** só funções, sem analisador nem recálculo.
- **`SUBTOTAL`:** o motor não sabe quais linhas a visualização esconde. O resumo do rodapé não depende disso (o tabulae passa as visíveis); a `SUBTOTAL` escrita pela pessoa precisa saber: verificar se o HyperFormula tem linhas escondidas; senão, o tabulae calcula a `SUBTOTAL` sobre as visíveis.
- **`PROCV` aproximada:** fica se o motor a calcula como o LibreOffice na bateria; senão, é recusada com o motivo (DEC-26).
- Rejeitado o Python como "segundo oráculo" na tela: a autoridade é o LibreOffice (DEC-26).

**Rodada 7 (decidido, juiz):** a bateria vira o **portão de atualização** do motor: a versão fica fixa, e atualizar só depois de a bateria e a exportação passarem; um motor abandonado se troca por outro que passe. O código que conhece o motor cabe em **um módulo**; a tradução das referências é outro módulo, puro (FOR-05). Rodar a bateria na versão escolhida e na seguinte; anotar com data a saúde do projeto (lançamentos, quem responde). Se o `functionArgSeparator` não existir, a troca do `;` é do módulo de tradução.
**Rodada 8 (decidido, juiz):** o motor recalcula **uma vez, quando a leitura nova chega**, nunca a cada evento; até lá, o resultado é o da leitura anterior, marcado desatualizado com a hora (ARQ-11).
**Status:** `medir`. **Origem:** F-02, S-07, S-08, S-13; rodadas 1 a 6.

### ARQ-10 — O plugin não pesa ao abrir o Obsidian
Ao carregar, o plugin só registra a extensão, o painel e os comandos: não chama o incisa nem lê CSV. Carrega por **capacidade**, uma instância por vault, compartilhada pelas visualizações: o adaptador do incisa e o `--manifest` na primeira grade ou bloco; o motor na primeira visualização **com fórmula** (uma visualização sem fórmula não o paga); a SheetJS na primeira exportação. Uma carga que falhou se tenta de novo sem reiniciar o Obsidian, sem travar a tela.
**Rodada 7 (decidido, juiz):** o carregador mantém um **registro das capacidades** (carregada, falhou, não tentada; versão; tempo; motivo), mostrado no diagnóstico. Uma capacidade que falha desliga só a sua parte: o motor falhou, as colunas de fórmula dizem "indisponível" com o motivo (ARQ-12), e a grade segue. Teste com uma carga que falha.
**Status:** decidido (juiz); `medir` o tempo e a memória com registro mínimo, com o adaptador e com tudo, no Celeron, com os outros plugins. **Origem:** rodada 6.

### ARQ-11 — A leitura com identidade; a operação de resultado desconhecido
**A leitura.** Toda leitura compartilhada tem uma **identidade**: o arquivo, o cabeçalho lido, a geração (ARQ-01), a hora e os hashes. Fórmulas, resumos, prévias, rascunhos e visualizações dizem de qual leitura vieram; o que veio de uma velha aparece desatualizado. Não é cópia nem histórico: some com a leitura (R-01).
**A operação.** Uma gravação está preparada, enviada, confirmada, recusada ou **de resultado desconhecido** (a resposta não chegou). A desconhecida não aparece como sucesso nem como falha: o tabulae consulta o `request.status` com o mesmo `request_id` (S-20) e guarda só esse id, no armazenamento local, até saber o resultado, mesmo que a visualização feche. Nunca reenvia com um id novo.
**Rodada 7 (decidido, juiz):** (1) os ids pendentes são conferidos **também ao carregar o plugin**, não só com a visualização aberta; (2) a célula com gravação pendente tem o estado **"em confirmação"** (GRD-12); (3) o `not_found` só é ambíguo se alguém rodou o `state.clear` (S-21): mesmo assim, o tabulae **lê a linha** e mostra o estado do arquivo, e gravar de novo é decisão da pessoa, nunca automática; o id sai do armazenamento local com `committed` ou a recusa, e o `not_found` vira uma linha datada no diagnóstico.
**Rodada 8 (decidido, juiz):** a S-22 mostrou que um pedido recusado não fica guardado no incisa: o `not_found` cobre "recusado" e "nunca chegou", e a resposta certa continua sendo **ler a linha**. Se o Alfred gravou a mesma linha antes, a leitura mostra o valor dele e o rascunho segue a mesclagem (SIN-02). A célula em confirmação mostra há quanto tempo espera; um pendente conferido ao carregar aparece no diagnóstico ("1 operação conferida em Compras.csv").
**Status:** decidido (juiz). **Origem:** S-20; rodada 6 (NOVO-2, NOVO-3), 7, 8.

### ARQ-12 — O erro do incisa dito à pessoa
Ninguém discutiu ainda. O incisa recusa com códigos (`divergence`, `locked`, `schema_mismatch`…) e uma mensagem que não nomeia o tabulae. **Proposto (juiz):** cada código vira **uma frase da tela**, que diz o que aconteceu e o que fazer ("o arquivo está travado por outra gravação; tentar de novo"), com a mensagem original copiável no diagnóstico (ARQ-02). Um código desconhecido aparece com a mensagem do incisa, nunca como erro genérico.
**Rodada 7 (decidido, juiz):** cada código vira uma **chave**, e a frase vem do arquivo de locale (R-10 do Alfred); a tabela código → chave → comando (o `locked` aponta o "editar assim mesmo" da DEC-31) é dado e é testada: todo código da seção 9.2 da especificação do incisa tem frase (S-21), e um inventado cai na mensagem original.
**Rodada 8 (decidido, juiz):** o `divergence` (que traz os campos atuais, S-03) leva direto à mesclagem da SIN-02, que já mostra os dois lados; os códigos sem campos não oferecem comparação.
**Status:** decidido (juiz). **Origem:** juiz (v0.8); rodada 7.

### ARQ-13 — As respostas guardadas do incisa
Cada pedido que o tabulae faz tem uma **resposta guardada** (pedido → resposta real), tirada das sondagens (S-01 a S-21) e do incisa de verdade em `mktemp -d`. Um **incisa falso**, que só repete essas respostas (o da ARQ-08), roda os testes sem o incisa. O roteiro de release (ARQ-14) compara o incisa de verdade com as respostas guardadas: um campo, um código ou uma forma nova aparece no diagnóstico, e a função que depende dela fica desligada com o motivo, em vez de quebrar no meio de uma grade. As respostas guardadas são a referência de mudança; a verdade é o incisa (R-02). Os erros de transporte (JSON partido, processo morto) são casos à parte do falso.
**Rodada 8 (decidido, juiz):** o incisa falso tem **atraso configurável** (para o atraso crescente da ARQ-04 ser exercitado), uma resposta cortada no meio (resultado desconhecido) e o caso de outro `caller` gravando a mesma linha enquanto o pedido do tabulae está pendente.
**Status:** decidido (juiz). **Origem:** S-01 a S-21; rodada 7 (NOVO-1), 8.

### ARQ-14 — O roteiro de release
Um script do repositório, rodado a cada versão do plugin, junta o que hoje está espalhado em `medir`: o protocolo do PF-07 (mediana e p95 por máquina, guardados ao lado da versão), a bateria do motor (ARQ-09) e a exportação (FOR-05) contra o LibreOffice, as respostas guardadas do incisa (ARQ-13), os exemplos do `data.json` (VIS-06), o roteiro de fumaça no Obsidian (ARQ-08), o teste de degradação (PF-08) e, quando a versão mexer na grade, o passe do Orca (GRD-12). Uma medida pior que a meta da DEC-42 é defeito (DEC-29). Rodar duas vezes na mesma máquina antes de comparar máquinas.
**Rodada 8 (decidido, juiz):** dois roteiros: o **rápido** (sem Obsidian, com o incisa falso, a cada mudança) e o **completo** (com o Obsidian real, antes de cada versão). O completo tem um teste de **gravação concorrente**: um script grava pelo incisa com outro `caller` enquanto a grade está aberta, 10 vezes, exigindo 10 de 10 (como a S-17); mede o tempo até a grade mostrar a mudança, com 50, 1 mil e 30 mil linhas.
**Status:** decidido (juiz). **Origem:** rodada 7, 8.

---

## 9. A GRADE E O USO (GRD)

### GRD-01 — O teclado
Os atalhos do LibreOffice: setas; Enter e F2 editam (F2 sem apagar); Esc cancela; Tab e Enter como lá; Ctrl+setas, Home, End, Ctrl+Home, Ctrl+End; Shift+setas; Delete esvazia (prévia se grande); Ctrl+A, C, V, Z; Ctrl+D copia a de cima; Ctrl+; a data, Ctrl+Shift+; a data e a hora (só em coluna desse tipo). Navegação, edição e seleção são estados separados. **Toda ação que faz sentido sozinha é um comando** (`addCommand`, "Tabulae:", atalho configurável no Obsidian); operações internas não poluem a paleta. Nada só no mouse. O `scope` da visualização chama os mesmos comandos; sem grade ativa, ficam desligados; Vim como comandos sem atalho padrão. Com o foco na grade, ela ganha o atalho; **no editor de uma célula, o campo de texto ganha tudo** (Ctrl+A, Ctrl+V, Ctrl+Z), e o Esc volta (verificar a precedência do `Scope`).
**Status:** decidido (juiz). **Origem:** DEC-16; rodadas 1, 4, 5, 6.

### GRD-02 — A coluna do nome
Num CSV com `@document-title`, a coluna do nome fica congelada à esquerda, com um rótulo da visualização ("Livro", "Item"). O nome é único (S-04) e é a identidade da linha; a renomeação pelo tabulae devolve o `ref` novo.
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
**Apagar uma coluna:** um pedido só (`record.edit` com `where` `exists`, `all`, `unset`; S-09), com prévia das linhas com valor e das fórmulas e visualizações que a citam. **Renomear uma coluna:** pedido ao incisa (G-164); feita pelo tabulae, as visualizações e fórmulas são remapeadas sozinhas, pela estrutura; feita por fora, `#REF!` e o aviso de esquema (GRD-11). Um programa que ainda grava pelo nome antigo recria a coluna velha (S-10): observação no G-164.
**Status:** decidido (juiz); depende do G-164. **Origem:** S-09, S-10; rodadas 1, 4.

### GRD-09 — O LibreOffice aberto
É a DEC-31. O LibreOffice grava o arquivo inteiro ao salvar, e o hash não protege disso: por isso a grade fica só para leitura enquanto o `.~lock` existir. O `.~lock` é indício, não trava: o aviso diz "o arquivo pode estar aberto em outro programa", e o diagnóstico mostra o caminho e o conteúdo do `.~lock`; nunca se apaga um `.~lock` sozinho.
**Status:** aceito.

### GRD-10 — Navegar
O link `[[Compras.csv]]`; o seletor rápido; buscar no CSV aberto (FRO-04); "Buscar nos CSVs" (PC-15). **Uma visualização com nome:** garantido pelo bloco com `view:` (EMB-01); `[[Livros.csv#Emprestados]]` se o subcaminho chegar (F-05, `medir`); o comando "Abrir visualização…" (`FuzzySuggestModal`). **Ir para a linha** (Ctrl+G): o mesmo modal, com os nomes da leitura em memória; sem nome, o número com o conteúdo (`medir` 30 mil nomes no Celeron). A visualização de cada painel fica no **estado da folha** (`getState`/`setState`). Precedência: o subcaminho, o estado da folha, a visualização padrão.
**Status:** decidido (juiz); `medir` o subcaminho. **Origem:** F-04, F-05; rodadas 1 a 5.

### GRD-11 — A mudança de esquema
Quando a estrutura muda por fora (coluna nova, sumida, renomeada, intenção materializada), um aviso próprio, separado do de conteúdo, numa mensagem só por releitura: o que mudou, quantas linhas têm valor na coluna nova e o tipo inferido, as visualizações e fórmulas afetadas, e "apontar para outra coluna" (pelo modal difuso), que troca a coluna nelas. A coluna nova aparece no fim, destacada.
**Status:** decidido (juiz). **Origem:** rodadas 1 a 3, 5.

### GRD-12 — A acessibilidade e o tema
A grade usa as **variáveis CSS do tema do Obsidian**, não cores próprias. Segue o **padrão de grade da ARIA**: uma só parada de Tab (a célula ativa), setas movem, F2/Enter editam, Esc volta. A célula ativa tem uma descrição: a coluna, a linha e o **estado** (do arquivo, calculado, rascunho, desatualizado, em conflito, só leitura), sem anunciar cada movimento. Nada depende só de cor. Com a virtualização (ARQ-06), o foco é da célula lógica e passa adiante antes de o elemento sair da tela.
**Rodada 7 (decidido, juiz):** os estados ganham o **"em confirmação"** (ARQ-11) e vêm do locale. O passe com o Orca tem um roteiro escrito antes, um cenário por estado, e roda a cada versão que mude grade, foco ou virtualização (ARQ-14).
**Status:** decidido (juiz); `medir` com o Orca numa grade de 30 mil linhas; os atributos ARIA certos não bastam. **Origem:** rodada 6.

### GRD-13 — O primeiro uso
Uma sequência de diagnóstico, não um formulário: achar o incisa; `--manifest`; conferir o contrato e as capacidades (ARQ-02); **uma leitura de verdade** do CSV aberto, que nada grava; confirmar o locale (VAL-02); abrir a grade. A tela separa três casos: o incisa não existe; existe e não atende o contrato; funciona e **este** CSV é recusado (não é falha de instalação). Uma vez por máquina para o incisa, uma por vault para o locale; não se repete a cada atualização. Até concluir, a grade abre só para leitura.
**Rodada 7 (decidido, juiz):** o diagnóstico guarda a **impressão do manifesto** (versão, `contract_version`, capacidades); a primeira grade de cada sessão já roda o `--manifest` (ARQ-10) e compara: mudou, a sequência inteira roda de novo, com a grade só para leitura até acabar. O primeiro uso grava o que viu, com data, no diagnóstico.
**Rodada 8 (decidido, juiz):** rejeitado verificar o Alfred no diagnóstico: o tabulae não conhece o Alfred, só o incisa; quem gravou aparece pelo `caller` do histórico (GRA-01).
**Status:** decidido (juiz). **Origem:** rodada 6.

### GRD-14 — O CSV muito largo
Um CSV com 100 ou 200 colunas. **Decidido (juiz):** a virtualização vale também para as **colunas** (desenha só as visíveis, com uma margem); a coluna do nome fica congelada e sempre desenhada (GRD-02). A seleção, o foco e os atalhos (Ctrl+setas, Home, End) andam pelas colunas lógicas, não pelos elementos da tela. **"Ir para a coluna"** é um comando com o mesmo modal do "ir para a linha" (GRD-10), com os nomes do cabeçalho. A leitura pede ao incisa só os `fields` de que a visualização precisa (PC-16): as colunas visíveis **mais** as que um filtro, uma ordem ou uma fórmula citam; uma coluna escondida que nada cita não é transportada. Verificar se o TanStack Virtual virtualiza na horizontal.
**Status:** decidido (juiz); `medir` 200 colunas × 5 mil linhas no Celeron. **Origem:** juiz, no encerramento (v1.0).

---

## 10. VALORES (VAL)

### VAL-01 — A inferência de tipo
A cada abertura, sobre **todos** os valores não vazios: a coluna é data (ISO), data-hora (ISO, com ou sem segundos e fuso, todos na mesma forma), número, sim/não ou lista só se todos couberem; senão, texto. Um zero à esquerda (`0012`), um separador de milhar ou um número que só tem sentido num locale fazem a coluna ser texto. A correção da pessoa vale sempre (viaja no `data.json`). A inferência decide **só como mostrar e qual editor abrir**; nunca converte o que vai ser gravado, nunca muda o fuso. O tipo aparece discreto, com "inferido" ou "corrigido". Rejeitado o cache da inferência: custa pouco perto da leitura; sem medida, é complexidade sem ganho. O mesmo passo dá o perfil da coluna (GRA-16).
**Status:** decidido (juiz). **Origem:** rodadas 1, 3, 5.

### VAL-02 — O locale de exibição
No primeiro uso, o tabulae sugere o idioma do Obsidian e pede a confirmação (GRD-13); nada fica preso ao código; o locale fica na configuração da vault. Rejeitado o perfil de entrada por arquivo: quem digita é a pessoa, sempre no locale dela; o CSV de outra origem entra pela conversão (FRO-03).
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
Na v1, só a uma **coluna inteira** (DEC-34). Caminho relativo à vault (DEC-28). A fórmula acompanha a renomeação do outro CSV pelo mesmo caminho das visualizações (VIS-03); sem evidência, `#REF!`, e o aviso de esquema diz qual fórmula cita um arquivo ausente. **Aberto:** a forma escrita (a do LibreOffice, `'file:///…/Compras.csv'#$Compras.B2`, adaptada à coluna inteira, ou a estruturada, `Compras[categoria]`); depois da S-16, a recomendação do juiz é a estruturada dentro do tabulae, traduzida na exportação, como na FOR-05. Cada CSV citado tem a sua leitura (ARQ-11): se uma está velha, o resultado aparece desatualizado, nunca recalculado com leituras de momentos diferentes. Sem ciclos entre arquivos.
**Rodada 7 (decidido, juiz):** a forma escrita é a **estruturada**, `Compras[categoria]` (como a FOR-05). Renomear o CSV, pelo incisa ou pelo Obsidian, **reescreve o texto das fórmulas** que o citam, no evento `rename` da vault, e a troca fica no registro de migração da configuração. A coluna renomeada (G-164) segue o mesmo caminho.
**Status:** aceito (DEC-34); a forma e a renomeação, decidido (juiz). **Origem:** DEC-34; rodadas 1, 4, 5, 6.

### FOR-05 — Como uma fórmula aponta uma célula
**Decidido (juiz):** dentro do tabulae, só as **referências estruturadas** do Excel (`[@preço]*[@quantidade]`, `SOMA([preço])`; nome com espaço ou acento: `[@[preço unitário]]`), a única forma que não quebra quando o Alfred grava uma linha; o `A1` não existe dentro do tabulae. A **S-16** mostrou que o LibreOffice 26.8 reconhece essa forma, mas não a calcula, e o `.ods` a estraga: por isso **a exportação traduz cada referência para o `A1` absoluto da linha**, na **ordem do arquivo** (não a da visualização), e a GRA-09 confere o arquivo exportado no LibreOffice, ponta a ponta. A compatibilidade da DEC-26 fica no resultado e na exportação.
**Aberto:** repetir a S-16 com o intervalo definido pela interface (Dados > Definir intervalo); conferir o exportado depois de inserir e apagar linhas no LibreOffice.
**Rodada 7 (decidido, juiz):** o tradutor (estruturado → `A1`, na ordem do arquivo) é um **módulo puro**: entram a fórmula e o mapa das linhas, sai o texto; roda no roteiro de release (ARQ-14) contra o LibreOffice, sem Obsidian.
**Status:** decidido (juiz). **Origem:** F-02, S-16; rodadas 1, 4, 5.

### FOR-06 — As fórmulas fora do arquivo
É a DEC-22: o Alfred não vê os resultados; o `data.json` guarda as fórmulas (R-01). Um comando exporta e importa as configurações (visualizações, fórmulas, tipos, intenções) num JSON com versão, com restauração por CSV.
**Status:** decidido (juiz). **Origem:** rodada 1.

### FOR-07 — Converter para o LibreOffice e o Excel
O tabulae grava o arquivo derivado (DEC-32) com a SheetJS (F-03), que escreve e não calcula; as fórmulas vão em `A1` (FOR-05). A **leitura** de `.xlsx` e `.ods` (GRA-07) vem antes da exportação com fórmulas vivas.
**Status:** decidido (juiz). **Origem:** F-03, DEC-32; rodada 1.

---

## 12. VISUALIZAÇÕES E CONFIGURAÇÕES (VIS)

### VIS-01 — Onde fica cada coisa
É a DEC-11. O armazenamento local é público desde a 1.8.7, por vault, e não viaja (F-01). Um adaptador só para os dois, testável com um dublê.
**Status:** aceito.

### VIS-02 — O que espelhar do Bases
O Bases é a referência de comportamento e vocabulário, não uma dependência. Na v1: visualizações com nome, filtros com E, OU e NÃO, ordem (com lista de valores, DEC-10), agrupamento por uma coluna do arquivo **ou por uma coluna de fórmula** (o mês de uma data-hora: `=ESQUERDA([@momento];7)`), colunas visíveis, fórmulas e resumos (também por grupo, que é a tabela dinâmica simples). Cartões (DEC-35) e "seguir" (DEC-37), depois da v1.
**Status:** decidido (juiz). **Origem:** F-04, F-05; rodadas 1 a 3.

### VIS-03 — A configuração órfã
Renomeação dentro do Obsidian: o evento `rename` traz o caminho antigo (F-01). Pelo incisa: o `op.history` (verificar se traz o caminho antigo e o novo). Sem evidência inequívoca, a configuração fica órfã, guardada, e a pessoa a liga ao arquivo novo; nunca por ter o mesmo conteúdo.
**Status:** decidido (juiz); verificar o `op.history`. **Origem:** rodadas 1, 2.

### VIS-04 — Conflito do `data.json`
Antes de gravar a configuração, procurar um `data.sync-conflict-*.json`; se houver, parar e mostrar a diferença: ficar com a principal, com a cópia, ou juntar à mão. Sem junção automática (sem a versão comum, "a mais nova vence" apaga mudança sem a pessoa ver). O `onExternalSettingsChange` relê a configuração quando o Syncthing a troca (GRA-10).
Imediatamente antes de gravar, confere se o `data.json` mudou desde que foi carregado; se mudou, é conflito, nunca "o último vence".
**Rodada 7 (decidido, juiz):** a cópia antes de migrar fica ao lado do `data.json`, com a versão no nome, e só é apagada depois de a migração passar na validação. A quarentena da R-01 é por **entrada**: a visualização abre sem a entrada inválida, com aviso. A migração é provada pelos exemplos de cada versão (VIS-06).
**Status:** decidido (juiz); `medir` se o evento dispara com o Syncthing. **Origem:** F-01; rodadas 1 a 3, 6.

### VIS-05 — Várias visualizações do mesmo CSV ao mesmo tempo
As visualizações de um CSV compartilham a leitura em memória e a coluna de fórmula (calculada uma vez por CSV); o rodapé e o estado da visualização são de cada painel. Uma edição confirmada numa visualização aparece nas outras **sem pedido ao incisa**; um rascunho aberto na mesma linha noutra visualização segue a SIN-02. As gravações passam pela fila da ARQ-01.
**Status:** decidido (juiz). **Origem:** rodadas 1, 3, 5.

### VIS-06 — Os exemplos do `data.json` de cada versão
A cada versão, o próprio plugin gera um `data.json` de exemplo com tudo o que a versão sabe guardar (visualizações, tipos, fórmulas, colunas de intenção, ordens), com as mesmas funções do código, nunca escrito à mão. O exemplo entra no repositório. O roteiro de release (ARQ-14) migra **todos os exemplos de versões anteriores** para a atual e os valida; "restaurar da cópia anterior" também é testado. Um defeito corrigido vira caso do exemplo seguinte.
**Rodada 8 (decidido, juiz):** os exemplos cobrem uma coluna criada por fora e adotada (DEC-41), uma coluna de intenção pendente, uma ordem lembrada e um filtro; e um exemplo **inválido**, que abre sem a entrada estragada e com aviso (R-01). Um exemplo por capacidade, para continuarem legíveis.
**Status:** decidido (juiz). **Origem:** rodada 7 (NOVO-3), 8.

---

## 13. O BLOCO EMBUTIDO (EMB)

### EMB-01 — Uma tabela de CSV dentro de uma nota
É a DEC-06: um bloco ` ```tabulae ` só para leitura, com a sintaxe do bloco ` ```base ` onde couber (`source:`, `view:`, `filter:`, `columns:`). Os filtros são os mesmos das visualizações; o filtro aceita `this.<propriedade>`, como no Bases (F-04): `filter: autor == this.autor`; `{{propriedade}}` não existe no Obsidian e foi rejeitado. Os blocos do mesmo CSV compartilham a leitura (VIS-05); o bloco se atualiza quando o CSV muda; um CSV ausente mostra o motivo. Um comando abre o CSV do bloco sob o cursor, na visualização citada.
**Status:** decidido (juiz). **Origem:** F-04; rodadas 1, 2, 5.

### EMB-02 — Muitos blocos numa nota, muitas notas abertas
A unidade é o **CSV**, não o bloco: cinco blocos de três CSVs fazem três leituras. Cada CSV tem uma leitura compartilhada (ARQ-11); cada bloco guarda só a sua visualização (filtro, colunas, ordem) e é avisado quando a leitura muda. Um bloco lê quando fica visível; sair da tela cancela a sua espera, não a leitura que outros usam. Os pedidos ao incisa passam por uma fila global; quantos processos ao mesmo tempo (um ou dois) é `medir` no Celeron.
**Rodada 7 (decidido, juiz):** a "fila global" é o **limitador de processos** da ARQ-01, não outra fila. Um bloco numa nota sem foco não lê; "visível" é rolar até ele ou focar o painel (verificar se o Obsidian avisa a visibilidade do painel).
**Status:** decidido (juiz); `medir` com cinco blocos de três CSVs de 5 mil linhas (processos, memória, tempo até a primeira tabela). **Origem:** rodada 6.

---

## 14. SINCRONIZAÇÃO, CONFLITOS E UNDO (SIN)

### SIN-01 — A mudança externa com a grade aberta
É a DEC-21 e a ARQ-04.
**Status:** aceito.

### SIN-02 — A mudança externa no meio de uma edição
Quando a gravação volta `divergence`, a **mesclagem de três vias** (a linha lida, a atual que a `divergence` traz, S-03, e o rascunho): campos diferentes, grava só o da pessoa, com o hash novo, e diz o que aconteceu; o mesmo campo, a pessoa escolhe, vendo os dois. O rascunho guarda os **campos tocados** pela pessoa, não só os valores: um campo editado de volta ao valor antigo é intenção, e não some na comparação. **Não mescla** quando a linha sumiu, o cabeçalho mudou, ou a linha não tem nome e o número de linhas mudou: o rascunho fica guardado e é mostrado. Toda a comparação se faz pelo teclado (setas escolhem o lado por campo, Enter aplica, Esc guarda o rascunho).
**Status:** decidido (juiz). **Origem:** S-03; rodadas 1, 3, 5, 6.

### SIN-03 — O LibreOffice aberto
É a DEC-31.
**Status:** aceito.

### SIN-04 — O conflito do Syncthing
Uma `Compras.sync-conflict-*.csv` ao lado do CSV aberto marca o original como em conflito (não aparece como outra planilha) e o deixa só para leitura; as duas versões são comparadas lado a lado (linhas a mais, a menos e diferentes), e a pessoa escolhe ou copia linhas pela grade, por gravações comuns do incisa. Nada é apagado sem a pessoa pedir. A leitura de pasta do incisa conta a cópia como mais uma coleção (livro geral). **O limite, dito sem disfarce:** o hash protege do que chegou a esta máquina, não do que a outra ainda não mandou; a ausência de cópia de conflito não prova que as máquinas estão iguais. O tabulae não imita o Syncthing nem tenta saber o estado dele: edita normalmente (inclusive sem rede), e "gravado" na tela quer dizer gravado **aqui**, nunca "sincronizado".
**Rodada 7 (decidido, juiz):** a marca "em conflito" sai quando a leitura da pasta não vê mais a cópia; até lá, a tela diz "ainda há uma cópia de conflito na pasta". O padrão `*.sync-conflict-*` é uma constante nomeada (verificar se o Syncthing deixa mudá-lo). A cópia é lida como uma coleção comum.
**Status:** decidido (juiz). **Origem:** rodadas 1, 6.

### SIN-05 — O undo
O undo do incisa é uma pilha por arquivo (S-05): o Ctrl+Z desfaz só a última operação do próprio tabulae (`authorship`), e a recusa diz o motivo. Recusado o undo, a tela oferece **"reverter as minhas células"**, uma edição comum protegida pelo hash, que mostra antes, **campo a campo**, o valor atual e o que vai voltar; uma reversão com recusas nunca aparece como inteira. O G-165 é o caminho melhor. O histórico (GRA-01) marca o que se desfaz e o que só se reverte.
**Status:** decidido (juiz). **Origem:** S-05, S-06; rodadas 1, 3 a 6.

### SIN-06 — De onde vêm os valores para reverter
A SIN-05 (no relatório) oferece "reverter as minhas células", mostrando o valor atual e o que vai voltar. Mas o `op.history` não traz valores (S-06), e o tabulae não guarda cópia de dados (R-01): **de onde vem o valor antigo?** A rodada 8 propôs um registro local das operações, por máquina. **Decidido (juiz):** histórico é do incisa (seção 19). Enquanto a grade está aberta, o valor de antes de cada gravação do próprio tabulae fica na memória, como estado de passagem (R-01): reverter vale para a sessão. Para reverter depois de fechar, o pedido G-168: o `op.history` devolver, para as operações do próprio `caller`, os valores de antes e depois. Sem o G-168, o histórico (GRA-01) mostra a operação antiga sem "reverter". Rejeitado o "reverter a sessão inteira" de uma vez: é a mesma reversão, operação por operação, pela lista do histórico.
**Status:** decidido (juiz); depende do G-168. **Origem:** S-05, S-06; rodada 8 (NOVO-2, NOVO-5).

---

## 15. PONTOS FRACOS (conhecidos), com a resolução

| ID | Ponto fraco | Resolução | Estado |
|---|---|---|---|
| PF-01 | Um processo por pedido (~170 ms; L-1) | O lote (DEC-17); `medir` dentro do Flatpak, com 1 mil, 5 mil e 30 mil linhas | `medir` |
| PF-02 | O incisa precisa do Python dentro do Flatpak; uma atualização do runtime pode quebrá-lo | ARQ-02 (lançador fixo, diagnóstico que confere uma operação de verdade pelo mesmo `spawn` do plugin, dentro do Flatpak); medir o que a atualização quebra antes de empacotar Python à parte | `medir` |
| PF-03 | CSVs que o incisa recusa (codificação; L-6) | FRO-03 | resolvido |
| PF-04 | A coluna vazia não existe (L-3) | A coluna de intenção (DEC-19) | resolvido |
| PF-05 | O motor é uma segunda regra de número | A bateria compara **valores**, não a representação (`4257.7` = `4.257,70`); PC-13 | resolvido |
| PF-06 | Sem `npm` | ARQ-07; o npm 10.9.10 do usuário (D-002) | resolvido |
| **PF-07** | **O incisa lento num CSV grande:** cada pedido analisa o arquivo inteiro; 30 mil linhas = 5,3 s por consulta e 11,2 s por edição; o `limit` não ajuda **Rodada 7 (decidido, juiz):** o protocolo entra no roteiro de release (ARQ-14); variante a medir: desenhar as primeiras linhas antes de o JSON inteiro chegar (lido em fluxo, ARQ-01). As metas são a DEC-42. **Rodada 8:** o protocolo mede também o caminho "outro grava → a grade mostra", com 50 linhas, e registra a versão do runtime e o commit do Flatpak. | Do incisa, na ordem da DEC-38: a linha gravada na resposta (G-167) e o estado barato do arquivo (G-163); o lote (G-158); a cauda (G-162). Antes de mudar a arquitetura do incisa, **perfilar** onde vai o tempo (editar custa o dobro de consultar); o processo residente por último. **O protocolo (rodada 6):** um comando de medição no Obsidian real, no Flatpak; CSVs de 1, 5 e 30 mil linhas; cada etapa medida à parte (subir, ler, JSON, colunas, desenhar, gravar, atualizar); 30 repetições, mediana, p95, memória. A DEC-29 quer dizer **sem limite artificial**: se a memória não aguenta, a falha é explícita e o arquivo fica intacto **Medido (S-23):** o Flatpak não pesa; o custo é do incisa: um fixo de ~0,25 a 0,36 s por pedido (a partida do Python) e o resto proporcional ao arquivo. Para a DEC-42: com 1 mil linhas, falta tirar ~0,15 s da edição (o fixo é a maior parte: aqui o processo residente, que era o último recurso, passa a ser candidato); com 5 mil e 30 mil, a edição precisa deixar de analisar o arquivo inteiro (G-163, G-162) e de reler depois de gravar (G-167). A ordem da DEC-38 continua; **perfilar o incisa** (onde vai o tempo de uma edição de 30 mil linhas) vem antes de qualquer mudança nele **No Obsidian (S-26):** os números da fase 1 se confirmam dentro do Flatpak; o tabulae soma menos de 30 ms; o pedido extra do `collection.fields` custa ~0,12 s ao abrir (G-170) | `medir` |
| PF-08 | **A API do Obsidian muda**. O plugin depende do `FileView`, do `registerExtensions`, do `Scope`, dos eventos do `vault`, do estado da folha **Rodada 7:** o desligamento é testado (um ambiente falso sem um dos pontos usados: a função desliga com o motivo e a grade segue); a versão testada e o commit do Flatpak dela ficam anotados na versão do plugin e aparecem no diagnóstico. | **Proposto (juiz):** só a API pública e documentada do `obsidian.d.ts`, nunca a interna; `minAppVersion` no manifesto; a camada que fala com o Obsidian é fina e separada do modelo (ARQ-03), e o roteiro de fumaça (ARQ-08) roda a cada versão nova do Obsidian antes de atualizar o Flatpak nas máquinas; a volta é `flatpak update --commit=<anterior>`. A camada fina cobre só os pontos usados, sem reproduzir a API; um recurso obrigatório ausente desliga a função com o motivo. O manifesto guarda a versão mínima e a testada. Rejeitado manter dois ambientes de Obsidian | decidido (juiz) |

---

## 16. PONTOS CEGOS, com a resolução

| ID | Ponto cego | Resolução | Estado |
|---|---|---|---|
| PC-01, PC-09 | O LibreOffice aberto; o conflito do Syncthing | DEC-31; SIN-04 | resolvido |
| PC-02, PC-06 | O undo de quem; a mudança no meio de uma edição | SIN-05; SIN-02 | resolvido |
| PC-03 | Não há link para uma linha | Revertido pela DEC-47; a sintaxe está na P-11 | revertido |
| PC-04 | O Bases passar a ler CSV | DEC-24 | aceito |
| PC-05 | Outro plugin registra `csv` | `medir` com dois plugins de teste; o comando "Abrir no tabulae" funciona mesmo quando o outro fica com o clique | `medir` |
| PC-07 | **A linha sem nome não tem identidade:** `caminho:linha` muda com uma inserção acima | A ordem é uma regra (DEC-30); a mesclagem não roda quando o número de linhas mudou (SIN-02); só uma linha com nome pode ser citada (P-04); o CSV novo nasce com a coluna do nome (DEC-40). **A S-19** mostrou que o incisa reencontra pelo hash uma linha que mudou de lugar; duas linhas idênticas dão o mesmo arquivo, qualquer que seja a gravada. O tabulae nunca associa uma linha por parecer igual | resolvido |
| PC-08, PC-12 | A entrada no locale; séries que dependem da língua | R-04, FRO-02; do locale (GRD-05) | resolvido |
| PC-10, PC-18 | A coluna nova vai para o fim; a coluna criada por fora | A ordem é da visualização; o aviso de esquema (GRD-11) | resolvido |
| PC-11 | Fórmulas que buscam em outro CSV | FOR-04 | ver FOR-04 |
| PC-13 | Duas contas para a mesma soma (o motor e o `record.aggregate`) | Tudo no motor (DEC-26); a bateria compara com o `record.aggregate`; "conferir com o incisa" sob pedido (GRA-02) | resolvido |
| PC-14 | O ponto flutuante | VAL-06 | `medir` com o motor |
| PC-15 | A busca e o grafo do Obsidian não veem o CSV | Sem API para a busca global (F-05). Comando "Buscar nos CSVs": sob pedido, com progresso, cancelável, resultados parciais, a pessoa escolhe a pasta; nada indexado ao abrir | resolvido |
| PC-16 | O JSON de 7,4 MB de uma leitura grande | Pedir só os `fields` da visualização; a leitura em memória guarda os valores **por coluna**, não um objeto por linha; medir à parte o custo do incisa e o do transporte | `medir` |
| PC-17 | Atualização do runtime do Flatpak | PF-02 | `medir` |

---

## 17. PERGUNTAS AO AUTOR (Q), todas respondidas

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
| GRA-03 | A pasta e o CSV de mesmo nome abertos juntos, lado a lado, nunca na mesma grade; só pelo caminho e nome exatos | a coleção unida do incisa | decidido (juiz) |
| GRA-04 | A prévia de um lote (a grade de antes e depois, GRD-04); a prévia não autoriza: o incisa refaz as conferências ao gravar | `dry_run` | decidido (juiz) |
| GRA-05 | Renomear um CSV corrige os links da vault | `record.rename` | aceito |
| GRA-06 | Abrir uma tabela Markdown na grade, só para ler; copiar dela é uma colagem | `note.tables` | decidido (juiz) |
| GRA-07 | Abrir `.xlsx`/`.ods` só para ler (nunca executa fórmula nem macro) e copiar valores para um CSV | SheetJS (F-03) | decidido (juiz) |
| GRA-08 | "O que mudou desde a última abertura": hashes por máquina no armazenamento local; linhas novas e alteradas destacadas, com "próxima/anterior alterada"; quem mudou depende do G-163 **Rodada 8 (decidido, juiz):** ao abrir, um resumo discreto ("4 linhas mudaram desde a sua última abertura") que filtra a visualização para elas; o que mudou vem dos hashes de linha, quem mudou do `op.history` ("de fora" quando não houver). Continua por máquina: o que conta é o que se viu nesta máquina, e o `data.json` daria conflito no Syncthing. | os hashes de toda leitura | decidido (juiz) |
| GRA-09 | **O LibreOffice como oráculo:** sem interface, calcula a bateria (ARQ-09) e o exportado (FOR-05); a DEC-26 vira teste automático; por macro Python (S-16) | o LibreOffice 26.8 | decidido (juiz) |
| GRA-10 | A configuração relida quando o Syncthing troca o `data.json` (VIS-04) | `onExternalSettingsChange` (F-01) | `medir` |
| GRA-11 | O fechamento verificável de um período | os hashes de linha | adiado (DEC-33, P-03); descartado (DEC-92) |
| GRA-12 | O número com procedência: "copiar com procedência" (`média = 0,4237 (n = 720; 720 de 720 linhas; filtro: status = pago; leitura 14:02; arquivo a1b2c3)`), com o filtro e o escopo da visualização | o motor, a leitura, o incisa (o hash: G-163) | decidido (juiz) |
| GRA-13 | A prévia de um CSV ao passar o mouse sobre `[[Compras.csv]]`: as primeiras linhas da visualização padrão; pelo teclado, um comando sobre o link sob o cursor | `registerHoverLinkSource`, `HoverPopover` (verificar se a prévia de página chama o plugin para `.csv`); usa a leitura em memória quando houver, e diz se está desatualizada | decidido (juiz) |
| GRA-14 | **Tudo pelo teclado sem código de atalho próprio** (v0.7): os comandos com atalho configurável (GRD-01), o modal difuso de "Abrir visualização…" e "Ir para a linha" (GRD-10), a visualização de cada painel lembrada pelo estado da folha | `addCommand`, `FuzzySuggestModal`, `getState`/`setState` | decidido (juiz) |
| GRA-15 | **O tema e a acessibilidade** (v0.7): as variáveis CSS do Obsidian dão o tema escuro e os da comunidade sem código (GRD-12) | o tema do Obsidian | decidido (juiz) |
| GRA-16 | **O perfil da coluna** (rodada 6): a inferência já percorre todos os valores; no mesmo passo, sem outra leitura, conta preenchidos, vazios e incompatíveis com o tipo, e dá o menor e o maior. Só descreve, nunca chama um valor de erro; contar os distintos só se a memória aguentar (`medir`) **Rodada 7 (decidido, juiz):** o perfil tem a identidade da leitura (ARQ-11) e fica desatualizado com ela; é sempre do arquivo inteiro, com o escopo escrito; os distintos com teto fixo ("mais de 10 mil"); conta também os valores que discordam do tipo corrigido. Rejeitado (rodada 8) mostrar "última mudança no arquivo por" no perfil: o `op.history` é por arquivo, e a frase enganaria sobre a coluna; quem mudou fica no histórico. | VAL-01 | decidido (juiz) |
| GRA-17 | **Copiar como tabela Markdown** (juiz, v1.0): além do Ctrl+C (TSV, para o LibreOffice), o comando "Copiar como tabela Markdown" põe a seleção como tabela de nota, com o cabeçalho das colunas escolhidas, os valores como a grade os mostra (locale), `|` escapado como `\|` e quebra de linha como `<br>`. É o caminho inverso da GRA-06 | a seleção e o `ValueCodec` que já existem | decidido (juiz) |

Rejeitados (com o motivo, para não voltarem): a busca global do Obsidian (sem API, F-05); `{{propriedade}}` (não existe, F-04); `this.` dentro da coluna de fórmula (o resultado é compartilhado entre as visualizações, VIS-05); o Python como segundo oráculo na tela (DEC-26).

---

## 19. FORA DO ESCOPO DO TABULAE

| O quê | De quem |
|---|---|
| A forma do CSV, a gravação segura, a trava, o undo, o histórico, a codificação | incisa |
| Entender frases, perguntar à pessoa, agendar | Alfred |
| Converter um documento em PDF | composita |
| Vários usuários, servidor, nuvem, banco de dados, macros | ninguém (DEC-15; overengineering para uso doméstico, DEC-43) |

**Pedidos do tabulae ao incisa** (no livro geral, `~/dev/pendencias-gerais.md`): G-158 o lote; G-159; G-161 a conversão de codificação; G-162 a cauda; G-163 a versão do arquivo e o estado barato; G-164 renomear coluna; G-165 desfazer fora do topo; G-166 a condição do cabeçalho; G-167 a linha gravada na resposta; G-168 os valores de antes e depois no histórico.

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
| 1.0 | 2026-11-11 | **Encerramento das rodadas, pelo Stein.** O diário e o relatório consolidado viraram um documento só, cada tópico na sua seção, na ordem do ID; as instruções aos revisores, o mapa de potencial e o modelo de resposta saíram (estão na v0.10, em `docs/historico/`). Novos do juiz: GRD-14 (o CSV muito largo) e GRA-17 (copiar como tabela Markdown). Os tópicos `proposto` técnicos viraram `decidido (juiz)` (DEC-25). Revisão de consistência dos IDs e das referências |
| 1.1 | 2026-11-11 | Fase 1 da especificação. S-23: a medição do incisa contra a DEC-42, direto e dentro do Flatpak; o PF-07 diz o que cumpre e o que não cumpre |
| 1.2 | 2026-11-11 | Fase 2 da especificação. S-24 (o estado do incisa dentro do Flatpak; D-016) e S-25 (a forma das respostas que a grade usa) |
| 1.3 | 2026-11-11 | A sondagem da fase 2 vira a F-06 (o `modify`, o `onExternalSettingsChange`, o subcaminho e o `hover-link` chegam); S-26, a medição no Obsidian; PF-06 resolvido |
| 1.4 | 2026-11-11 | Fase 3 da especificação. S-27: as gravações da fase 3 (linha nova, renomear, apagar coluna, desfazer, a forma da `divergence`) |
| 1.5 | 2026-11-11 | DEC-45: o projeto passa a se chamar tabulae; o arquivo do diário passa a `tabulae-diario-de-decisoes.md` |
| 1.6 | 2026-11-11 | Fase 4 da especificação (as visualizações). S-28: o que a fase 4 usa do incisa |
| 1.7 | 2026-11-11 | DEC-46: "visualização" no lugar de "vista" |
| 1.8 | 2026-11-11 | DEC-47: há link para uma linha (substitui a DEC-36); sintaxe em aberto (P-11) |
| 1.9 | 2026-11-11 | Fase 4 aceita; DEC-48 (o `#` segue na visualização por enquanto); fases 5, 6 e 7 da especificação (itens pequenos, fórmulas, bloco embutido); S-29 |
| 1.10 | 2026-11-12 | DEC-49: a independência do incisa, depois; o tabulae no ecossistema do Obsidian, não no do Alfred |
| 1.11 | 2026-11-12 | DEC-50: a escolha da coluna quando o cabeçalho mudou por fora |
| 1.12 | 2026-11-12 | DEC-51: no rodapé, SOMA conta todas as linhas e SUBTOTAL só as visíveis |
| 1.13 | 2026-11-14 | DEC-52 a DEC-56: as visualizações do Bases sem o mapa, o tabulae agnóstico, a janela da linha, a imagem como no Bases, a configuração no data.json, nenhuma coluna de valores únicos |
| 1.14 | 2026-11-14 | DEC-57: o `@` das referências estruturadas fica |
| 1.15 | 2026-11-14 | DEC-58: o resumo de cada grupo, com SOMA de todas as linhas e SUBTOTAL do grupo; DEC-59: o tipo da visualização na barra; DEC-60: a ordem manual dos grupos, como o Bases |
| 1.16 | 2026-11-14 | DEC-61: a lista como no Bases; as listas como etiquetas descartadas |
| 1.17 | 2026-11-14 | DEC-62 e DEC-63: na independência, o `@document-title` é coluna comum e o desfazer é do plugin |
| 1.18 | 2026-11-14 | DEC-64: a lista em JSON na independência; DEC-65: a licença GPL-3.0 (P-12) |
| 1.19 | 2026-11-14 | DEC-66: o modo "seguir" (P-06) |
| 1.20 | 2026-11-14 | DEC-67: o nome do outro CSV numa fórmula; DEC-68: a exportação pelo `.fods`; DEC-69: o número com ponto |
| 1.21 | 2026-11-14 | DEC-70: os menus Propriedades e das visualizações como os do Bases (P-32, P-33) |
| 1.22 | 2026-11-14 | DEC-71: os menus e a barra mais perto do Bases (o teste da DEC-70) |
| 1.23 | 2026-11-14 | DEC-72: Grupos e Propriedades em menu suspenso; a configuração da visualização só com o ⋮ |
| 1.24 | 2026-11-14 | DEC-73: os menus iguais aos do Bases |
| 1.25 | 2026-11-14 | DEC-74: a contagem só informa; o limite na configuração da visualização; sem "colunas escondidas" na barra |
| 1.26 | 2026-11-14 | DEC-75: a P-07 descartada |
| 1.27 | 2026-11-14 | DEC-76: a SheetJS e o que faltava da P-14 |
| 1.28 | 2026-11-15 | DEC-77: o aceite das fases 5, 6 e 7 |
| 1.29 | 2026-11-22 | DEC-78: a D-403 do incisa fica de fora; DEC-79: a revisão geral do código |
| 1.30 | 2026-11-22 | DEC-80 a DEC-82: a independência começa; as três escolhas; o plugin puro |
| 1.31 | 2026-12-21 | DEC-83: o link em qualquer valor, apagado quando a nota não existe |
| 1.32 | 2026-12-21 | DEC-84: o filtro do bloco é o do Bases |
| 1.33 | 2026-12-21 | DEC-85: o mais fiel possível ao Bases; DEC-86: arrastar a coluna muda o CSV; DEC-87: o bloco edita; DEC-88: o bloco é só o conteúdo |
| 1.34 | 2026-12-22 | DEC-89: um filtro só, o do Bases |
| 1.35 | 2026-12-22 | DEC-90: o livro de pendências só com o que um editor de planilhas tem; P-10 e P-11 descartadas |
| 1.36 | 2026-12-22 | DEC-91: a P-04 só com a coluna de fórmula de outro CSV |
| 1.37 | 2026-12-22 | DEC-92: a P-03 descartada |
