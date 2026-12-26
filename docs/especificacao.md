# tabulae — Especificação

> **Versão:** 0.8 (fase 8) · **Criada em:** 2026-11-11 · **Autor e decisor:** Stein · **Redação:** Claude
> **Precedência:** esta especificação manda no que construir. O diário de decisões consolidado (`docs/tabulae-diario-de-decisoes.md`) explica a origem; as decisões de implementação estão em `docs/decisoes.md` (D-nnn).
> **Fases:** a especificação cresce uma fase por vez. Nada fora da fase atual é construído sem o "pode implementar" do Stein.
> **Desde a fase 8 (2026-11-22), o tabulae não chama o incisa** (DEC-80): ele lê e grava o CSV sozinho. Onde as seções 1 a 7 dizem que algo passa pelo incisa (o protocolo, o manifesto, o histórico, a mesclagem, o rascunho, as colunas de intenção, o nome da linha), vale a seção 8; o resto delas continua valendo.

---

## 1. Fase 1 — o núcleo do incisa e a medição

### 1.1 Para quê

Antes de desenhar uma grade, medir o que o diário deixou como `medir` e que não depende do Obsidian: quanto custa falar com o incisa, fora e dentro do Flatpak, com CSVs de 50, 1 mil, 5 mil e 30 mil linhas, contra as metas da DEC-42. E deixar pronto, testado, o núcleo que toda fase seguinte usa: o transporte do protocolo (ARQ-01), o manifesto (ARQ-02) e a operação de resultado desconhecido (ARQ-11).

### 1.2 O que entra

| # | Peça | Origem no diário |
|---|---|---|
| 1 | A cadeia de construção: TypeScript, esbuild, `node:test`, versões fixas, `package-lock.json` | ARQ-07; D-001, D-002 |
| 2 | O envelope do protocolo: montar o pedido, ler a resposta, sem efeito colateral | ARQ-01; contrato do ecossistema |
| 3 | O transporte: `spawn` do `incisa --protocol` sem shell, envelope pela entrada padrão, resposta lida em fluxo, tempo limite por efeito, cancelamento | ARQ-01; D-004, D-005 |
| 4 | O manifesto: conferir a versão do contrato e as capacidades necessárias | ARQ-02, GRD-13 |
| 5 | A operação pendente: resolver um resultado desconhecido pelo `request.status`, com o mesmo `request_id` | ARQ-11; S-20, S-21, S-22 |
| 6 | O incisa falso, que repete respostas guardadas, com atraso configurável e resposta cortada | ARQ-08, ARQ-13; D-006 |
| 7 | O teste de cabeçalhos | CLAUDE.md, "Cabeçalho obrigatório" |
| 8 | A medição | PF-07, DEC-42; D-007 |

### 1.3 O que não entra

A grade, o plugin do Obsidian, o motor de fórmulas, as visualizações, o `data.json`, o bloco embutido, a exportação e as frases da tela (ARQ-12). São fases seguintes.

### 1.4 O envelope (`src/incisa/envelope.ts`)

- `buildEnvelope(capability, params, requestId)` devolve o objeto `{contract_version: 2, request_id, caller: {id: "tabulae"}, capability, params}` (a 2 desde o incisa 1.122.0; D-046).
- `parseResponse(texto)` devolve uma `IncisaResponse`: `status` (`ok`, `committed`, `refused`, `unknown`), `data`, `error` (`code`, `message`, `details`) e `replayed`, quando vier. Um texto que não é JSON, ou JSON sem `status`, é um erro de transporte (1.5), nunca uma resposta inventada.
- Nenhuma palavra de idioma humano nas mensagens que a tela mostra: o envelope só carrega códigos.

### 1.5 O transporte (`src/incisa/transport.ts`)

- `callIncisa(capability, params, opções)` chama o executável pelo **caminho absoluto**, sem shell, com os argumentos `--protocol`; escreve o envelope na entrada padrão e a fecha; junta a saída padrão em fluxo.
- O `request_id` é um `crypto.randomUUID()` novo, a menos que as opções tragam um (a nova tentativa e a resolução de pendente usam o mesmo).
- O resultado é uma de três formas:
  - `response`: a resposta do incisa, lida (1.4);
  - `transport_error`: o executável não existe ou não sobe (`spawn_failed`), ou a saída não é uma resposta (`bad_output`, com o código de saída e o fim do erro padrão);
  - `unknown_outcome`: o tempo limite venceu ou o pedido foi cancelado **depois** de o envelope ser escrito. Traz o `request_id`, para a operação pendente (1.7).
- **Tempo limite por efeito** (D-005): leitura 60 s; gravação 120 s. O valor é folgado de propósito: a meta é da DEC-42, o tempo limite só evita esperar para sempre. Ao vencer, o processo recebe `SIGTERM`.
- **Cancelar** (`AbortSignal`): antes do envelope escrito, nada foi pedido (`transport_error`, `cancelled`); depois, é `unknown_outcome`.
- O transporte pode trocar o executável por um **prefixo de comando** (por exemplo, `flatpak run --command=<incisa> md.obsidian.Obsidian`), usado só pela medição (1.9).

### 1.6 O manifesto (`src/incisa/manifest.ts`)

- `readManifest(executável)` roda `incisa --manifest` e devolve a versão do incisa, o `contract_version` e a lista de capacidades (`id`, `effect`).
- `checkManifest(manifesto, necessárias)` devolve `ok`, ou a lista do que falta: contrato de outra versão (bloqueia tudo) e capacidades ausentes (desligam só a função que depende delas, ARQ-02).
- As capacidades necessárias na fase 1: `record.query`, `record.edit`, `request.status`, `collection.fields`. Desde a D-032, o núcleo é `record.query`, `record.edit` e `request.status` (D-033), e as capacidades de cada função são conferidas à parte.
- A **impressão do manifesto** (GRD-13): versão, contrato e capacidades, em ordem, numa cadeia comparável; mudou, o diagnóstico roda de novo (a tela é de fase seguinte; a função de comparar é desta).

### 1.7 A operação pendente (`src/incisa/pending.ts`)

- `resolvePending(requestId)` pergunta o `request.status`:
  - `committed` → confirmada, com o `operation_id`;
  - `not_found` → **não gravou ou nunca chegou** (S-22): o chamador relê a linha; nunca reenvia sozinho;
  - `unknown` ou erro de transporte → continua pendente.
- O estado de cada operação é um destes: `prepared`, `sent`, `committed`, `refused`, `unknown` (ARQ-11). A função só muda o estado; guardar os ids no armazenamento local é da fase do plugin.

### 1.8 Os testes

- **Camada 1, puros:** o envelope e a leitura da resposta; a comparação de manifestos.
- **Camada 2, o protocolo:**
  - contra o **incisa falso** (`tests/fake-incisa.mjs`): resposta guardada, atraso, resposta cortada no meio, processo que não termina, saída que não é JSON, executável inexistente, cancelamento antes e depois do envelope;
  - contra o **incisa real**, numa pasta de `mktemp -d` com dados inventados e `XDG_STATE_HOME` próprio: ler, editar com o hash, `divergence` com hash velho (S-03), reenvio com o mesmo `request_id` sem gravar de novo (S-20), `request.status` de um recusado (`not_found`, S-22). Se o incisa não estiver instalado, estes testes são pulados com o motivo, nunca dados como aprovados.
- **O teste de cabeçalhos** (CLAUDE.md): todo `src/**/*.ts` começa com o bloco `/** … */` com as seções na ordem; os imports de `src/` batem com o `Pode importar:`, e nenhum está no `Não pode importar:`; os D-nnn citados existem em `docs/decisoes.md` e não estão revogados.
- `npm test` transpila com o esbuild e roda o `node --test` (D-001); `npm run check` roda o `tsc --noEmit`.

### 1.9 A medição (`bench/measure.ts`)

- Gera, por script e de forma determinística, CSVs de 5 colunas (`nome`, `categoria`, `valor`, `data`, `nota`) com 50, 1 mil, 5 mil e 30 mil linhas, numa pasta de `mktemp -d`. Nunca lê um CSV real.
- Para cada tamanho, **N repetições** (padrão 30; `--reps`):
  - **abrir:** `record.query` sem filtro; mede o tempo total, o tempo até o fim da saída do incisa e o tempo do `JSON.parse`, à parte;
  - **editar uma célula:** `record.edit` com o hash, alternando uma linha do começo e uma do fim; o valor gravado alterna, para cada edição mudar o arquivo de verdade.
- **Dois modos:** `direto` (o incisa do `.venv`, fora do Flatpak) e `flatpak` (o mesmo incisa por `flatpak run --command=…`). No modo `flatpak`, mede também o `flatpak run` de um comando vazio e o desconta: o resultado é uma **estimativa** do custo dentro da caixa de areia, marcada como tal, até a medição dentro do Obsidian (fase do plugin).
- **Saída:** mediana, p95, mínimo e máximo por tamanho e ação; a memória do processo de medição; a meta da DEC-42 ao lado e se cumpriu (mediana dentro da meta e p95 até o dobro). Um arquivo JSON em `bench/results/<máquina>-<data>-<modo>.json` e um resumo em texto. Os números são **gerados**, nunca digitados (CLAUDE.md).
- O roteiro mede duas vezes na mesma máquina antes de comparar máquinas (ARQ-14): o comando aceita `--label` para separar as rodadas.

### 1.10 Aceite da fase 1

1. `npm run check` e `npm test` passam, com a camada do incisa real rodando (não pulada) nesta máquina.
2. A medição roda nos dois modos e grava os resultados.
3. O diário recebe os números como sondagens novas, e o PF-07 diz o que cumpre e o que não cumpre a DEC-42.

---

## 2. Fase 2 — o plugin mínimo no Obsidian

> **"Pode implementar" do Stein em 2026-11-11.**

### 2.1 Para quê

Responder no Obsidian real o que a fase 1 não alcança (os eventos, o subcaminho, a prévia, o custo de desenhar e de atualizar) e ter a primeira versão usável: abrir um CSV numa grade e editar uma célula, com a proteção do hash.

### 2.2 O que entra

| # | Peça | Origem no diário |
|---|---|---|
| 1 | O plugin de sondagem, descartável (`probe/`, id `tabulae-sondagem`); apagado em 2026-11-21, depois da F-06 (D-075) | ARQ-04, F-05, GRA-10, GRA-13; D-013 |
| 2 | O esqueleto: `.csv` abre na visualização do tabulae (`FileView`); nada carregado antes do primeiro uso | ARQ-03, ARQ-10; D-010 |
| 3 | O caminho do incisa por máquina; o manifesto no primeiro uso; o comando de diagnóstico; o estado do incisa na pasta pessoal mesmo dentro do Flatpak | ARQ-02, GRD-13, DEC-11; D-012, D-016 |
| 4 | A leitura por colunas e a grade virtualizada, linhas e colunas, com a coluna do nome congelada | ARQ-06, GRD-02, GRD-14, PC-16; D-009 |
| 5 | O teclado da grade (navegar, editar, confirmar, cancelar) e a grade ARIA | GRD-01, GRD-12 |
| 6 | Editar uma célula, com o hash, a fila por CSV e o estado "em confirmação"; com as colunas lidas (`expected_fields`), o cabeçalho trocado por fora recusa a gravação e a tabela é relida (D-034); a janela oferece gravar o valor numa coluna de agora (a renomeada primeiro) ou numa coluna nova com o nome antigo, e Esc o deixa na faixa (D-038) | R-03, ARQ-01, ARQ-11 |
| 7 | A atualização ao vivo, o destaque das linhas mudadas por fora e o contador na barra de status | ARQ-04, GRA-08, DEC-21, DEC-44 |
| 8 | Os textos da tela num arquivo de locale | CLAUDE.md, regra 7; D-011 |
| 9 | A medição e a vault de teste | PF-07, ARQ-14; D-015, D-092 |

### 2.3 O que não entra

Fórmulas, visualizações com nome, filtros e ordens, colar e preencher (lote), a mesclagem de três vias (SIN-02), o bloco embutido, a exportação, a conversão pelo locale (VAL), a criação e a renomeação de colunas. Nesta fase, o texto digitado vai ao incisa como foi digitado (nunca é convertido: R-04), e uma célula de lista é só leitura.

### 2.4 A leitura

- Um `record.query` só traz as linhas e a ordem das colunas (`data.fields`, desde o incisa 1.102.0; D-033). Até a D-033, o `collection.fields` corria junto. A primeira coluna da grade é o **nome**, tirado da `ref` (`…/Compras.csv/Pão`), quando o CSV tem nome; senão, o **número da linha** do arquivo.
- A leitura guarda os valores **por coluna** e, por linha, a `ref` e o `hash`. Cada leitura tem uma **geração**; uma resposta mais velha que a atual é descartada (ARQ-01, ARQ-11).
- Uma lista (S-12) aparece como os itens separados por vírgula.

### 2.5 A grade

- Desenha só as linhas e as colunas visíveis, com uma margem; altura de linha e largura de coluna fixas nesta fase (D-009).
- `role="grid"`, uma parada de Tab (a grade), a célula ativa por `aria-activedescendant`, `aria-rowcount` e `aria-colcount` reais. A célula ativa guarda a linha e a coluna lógicas, não o elemento.
- **Teclado:** setas; Home e End (na linha); Ctrl+Home e Ctrl+End; Ctrl+setas até a borda; PageUp e PageDown; Enter ou F2 editam (F2 sem apagar; digitar um caractere começa a editar substituindo); no editor, Enter confirma e desce, Tab confirma e vai à direita, Esc cancela e volta à grade.
- **Estados da célula**, mostrados também em texto para o leitor de tela: do arquivo, em confirmação, mudou por fora, só leitura.

### 2.6 A gravação

- `record.edit` com a `ref` e o `expected_current_hash` da leitura; a gravação entra na **fila do CSV** (uma por vez; a seguinte usa o hash que a anterior devolveu).
- `committed`: a linha guarda o `hash` e a `ref` da resposta (a `ref` pode mudar, S-19); a grade relê o arquivo depois, como qualquer mudança.
- `refused`: a célula volta ao valor do arquivo, e uma faixa no topo da grade diz o motivo (pelo código, ARQ-12) e mostra o valor que a pessoa digitou, para não se perder.
- `unknown_outcome`: a célula fica **em confirmação**; o id vai para o armazenamento local e é resolvido pelo `request.status` (ARQ-11), também ao carregar o plugin.

### 2.7 A atualização ao vivo

- O evento `modify` do arquivo aberto agenda uma releitura, com atraso que cresce enquanto os eventos continuam, até um teto (ARQ-04): 300 ms, dobrando até 2 s.
- A releitura de um arquivo que só cresceu lê só as linhas novas, pelo `after` com o `prefix_hash` do `collection.state` (D-048); qualquer outra mudança lê tudo.
- Depois da releitura, a linha cujo `hash` mudou e que **não** é de uma gravação do próprio tabulae fica destacada; a barra de status mostra quantas ("3 linhas mudaram por fora"); um clique vai à próxima; o comando "limpar os destaques" zera (DEC-44).
- O foco, a célula ativa e a rolagem ficam onde estavam.

### 2.8 A sondagem (`probe/`)

Um plugin à parte, só na vault de teste, que grava em `.tabulae-sondagem.jsonl` (uma linha JSON por evento, com a hora): os eventos `create`, `modify`, `rename` e `delete` da vault, com o `stat` do arquivo; o `onExternalSettingsChange`; o evento `hover-link` do workspace (para saber se a prévia de página dispara sobre um link de `.csv`). O plugin principal registra, no mesmo arquivo, o estado e o estado efêmero que a visualização recebe ao abrir `[[x.csv#algo]]` (F-05). As gravações de fora são feitas pelo `scripts/probe-writes.mjs`, com o `Livros.csv` aberto na grade: pelo incisa, por regravação no lugar e por troca de arquivo (como o Syncthing e o LibreOffice), e a troca e a regravação do `data.json` da sondagem; cada passo anota a hora em `.tabulae-sondagem-escritas.jsonl`. O resultado virou a fonte F-06, e o plugin foi apagado em 2026-11-21 (D-075), com o registro que o plugin principal fazia.

### 2.9 A medição no Obsidian

A medição agora mora só no `bench/`, pelo `npm run bench` (D-092): o comando "Tabulae: medir", que reabria o CSV ativo e editava uma célula N vezes dentro do Obsidian e gravava `.tabulae-medicao.jsonl` na vault de teste, saiu do plugin na revisão geral de 2026-12-22.

### 2.10 Aceite da fase 2

1. `npm run check` e `npm test` passam; os módulos puros novos (a leitura por colunas, a janela visível, o teclado, a fila, o locale) têm testes.
2. `npm run build` gera o plugin e a sondagem; `npm run vault` monta a vault de teste com dados inventados.
3. No Obsidian real, na vault de teste: um CSV abre na grade, navega pelo teclado, uma célula é editada e gravada; uma gravação de fora aparece destacada, com o contador.
4. A sondagem e a medição gravam os seus arquivos, e o diário recebe a F-06 e os números.

---

## 3. Fase 3 — o uso do dia a dia

> **"Pode implementar" do Stein em 2026-11-11**, sobre a lista: acrescentar e apagar linhas, editar listas, criar e renomear colunas, a mesclagem quando outro programa gravou antes, colar e preencher.

### 3.1 Para quê

A grade da fase 2 mostra e edita uma célula. A fase 3 dá o que falta para usar o CSV no dia a dia sem abrir outro programa: linhas novas, apagadas e renomeadas; listas; apagar uma coluna; desfazer; e não perder o que a pessoa digitou quando outro programa gravou antes.

### 3.2 O que entra

| # | Peça | Origem no diário |
|---|---|---|
| 1 | **Linha nova.** Num CSV com nome, o comando pede o nome (`record.add` com `name`). Num CSV sem nome, uma linha de rascunho aparece no fim da grade e vai ao arquivo com o primeiro valor digitado (`record.add` com `fields`): o incisa recusa a linha sem nome e sem valor. Nos cartões, na lista e no kanban, que não têm linha de rascunho, a linha nova é a janela da linha, vazia (D-077) | GRD-02, DEC-12; S-27; D-017, D-077 |
| 2 | **Apagar a linha** ativa, com confirmação que mostra a linha (`record.delete`, com o hash) | GRD-08 |
| 3 | **Renomear a linha** ativa, num CSV com nome (`record.rename`; a resposta traz a `ref` nova) | GRD-02 |
| 4 | **Editar uma lista** como o JSON do arquivo (`["a", "b"]`); o texto que não é uma lista de textos é recusado na tela, com o que foi digitado | VAL-04, DEC-09 |
| 5 | **Esvaziar a célula** (Delete) e **copiar a de cima** (Ctrl+D) | GRD-01, VAL-05 |
| 6 | **Apagar a coluna** ativa, com confirmação que diz quantas linhas têm valor (`record.edit` com `where` `exists`, `all` e `unset`, S-09); sem valor em nenhuma linha, a coluna some do cabeçalho (L-3). A coluna de fórmula e a de intenção pedem a mesma confirmação, dizendo que só a configuração muda (D-077) | GRD-08; D-077 |
| 6b | **Renomear a coluna** ativa (comando e menus): a do arquivo pelo `collection.field`, com as colunas lidas; a de fórmula e a de intenção, na configuração; a configuração do CSV segue o nome novo, também no desfazer e no refazer | GRD-08; D-041 |
| 6c | **Colar** (Ctrl+V: texto com tabulações, a partir da célula ativa) e **preencher série até…** (número ou data, por dia ou por dia útil): prévia de antes e depois e um lote só, com um desfazer; o bloco que passa da última linha cria as linhas novas, sem nome num CSV com nomes (outro lote, outro desfazer; DEC-56) | GRD-04, GRD-05, DEC-13, DEC-17; D-044, D-049 |
| 6d | **Editar esta linha** (menu da linha e comando): uma janela com todas as colunas do arquivo, editáveis, as fórmulas só para ver e o nome; grava as células num lote (um desfazer) e o nome pelo `record.rename` | DEC-53; D-050 |
| 7 | **Desfazer e refazer** (Ctrl+Z, Ctrl+Y e Ctrl+Shift+Z) as operações do próprio tabulae nesta sessão (`op.undo`, `op.redo`); a recusa diz o motivo; recusado o desfazer de uma célula, a tela oferece **reverter a célula** ao valor de antes, por uma edição protegida pelo hash | SIN-05, SIN-06; D-018 |
| 8 | **A mesclagem de três vias** quando a gravação de uma célula volta `divergence`: outra coluna mudou, grava a da pessoa com o hash novo e avisa; a mesma coluna mudou, a pessoa escolhe entre o valor dela e o do arquivo, pelo teclado; não mescla quando a linha sumiu ou a linha sem nome mudou de lugar, e mostra o que foi digitado | SIN-02, S-03; D-020 |
| 9 | **O LibreOffice aberto:** com o `.~lock.<arquivo>#` ao lado, a grade fica só para leitura, com o aviso "o arquivo pode estar aberto em outro programa" | GRD-09, DEC-31; D-019 |
| 10 | **Copiar a célula** (Ctrl+C) como texto; numa lista, o JSON | GRD-01, VAL-04 |
| 11 | Cada ação é um **comando** ("Tabulae: …"), desligado sem grade ativa; as teclas da grade chamam os mesmos comandos | GRD-01 |

### 3.3 O que não entra, e por quê

| Pedido | Por que fica | Quando |
|---|---|---|
| Criar coluna | A coluna nova nasce como **coluna de intenção** (DEC-19, GRD-06), guardada na configuração da visualização; a configuração (`data.json`) é da fase das visualizações | Fase 4 |
| Renomear coluna | O incisa não renomeia coluna (G-164); simular por várias edições contraria a GRD-08 | Feito na D-041 (o incisa 1.115.0 trouxe o `collection.field`) |
| Colar e preencher várias células | Cada célula seria um pedido e um undo (ARQ-05); a DEC-17 pede o lote do incisa (G-158) | Feito na D-044 (o incisa 1.111.0 trouxe o lote) |

Ficam também para depois: a conversão pelo locale (VAL), as visualizações, os filtros e as ordens, as fórmulas, o bloco embutido, a exportação, o conflito do Syncthing (SIN-04) e "Ir para a linha" (GRD-10).

### 3.4 O desfazer

- A sessão guarda, em memória, a pilha das operações do próprio tabulae neste CSV (o `operation_id`, o que foi feito e, numa célula, o valor de antes: SIN-06). Uma gravação nova esvazia a pilha do refazer.
- Ctrl+Z manda `op.undo` com o `operation_id` do topo; `committed` tira da pilha e põe o undo na pilha do refazer; uma recusa (`divergence`, `authorship`, `not_found`) diz o motivo (ARQ-12) e deixa as pilhas como estão.
- Recusado o desfazer de uma célula, a faixa oferece "reverter a célula": uma confirmação mostra o valor atual e o que vai voltar; Enter grava pela edição comum, com o hash.
- Fechar a grade esquece as pilhas (o valor de antes não é guardado em disco: R-01; o G-168 é o caminho para depois).

### 3.5 A mesclagem

- Uma função pura recebe o valor lido (a base), o valor atual (os `fields` da `divergence`), a coluna tocada e o valor digitado, e devolve: gravar de novo (com o `current_hash` da recusa), já está igual (nada a gravar), escolher (a mesma coluna mudou) ou não mesclar (motivo).
- Na escolha, uma janela mostra a coluna, o valor do arquivo e o da pessoa; as setas escolhem o lado, Enter aplica, Esc guarda o que foi digitado na faixa.
- A gravação de novo vai pela fila do CSV, como qualquer gravação.

### 3.6 Aceite da fase 3

1. `npm run check` e `npm test` passam; a sessão tem testes de cada operação contra o incisa real (linha nova com e sem nome, apagar, renomear, lista, esvaziar, apagar coluna, desfazer, refazer, a mesclagem), e a mesclagem tem testes puros.
2. Na vault de teste, no Obsidian: cada peça da 3.2 feita pelo teclado; um `.~lock` criado à mão deixa a grade só para leitura; uma gravação de fora seguida de uma edição na mesma linha mescla ou pede a escolha.

---

## 4. Fase 4 — as visualizações

> **"Pode começar a fase 4" do Stein em 2026-11-11**, sobre a proposta: a configuração da visualização, a ordem e a largura das colunas, filtrar e ordenar, as visualizações com nome, criar coluna (coluna de intenção), o aviso de mudança de colunas e a navegação.

### 4.1 Para quê

Ver o CSV do jeito de cada uso, sem mudar o arquivo (DEC-10, FRO-04): esconder, mover e alargar colunas; filtrar e ordenar; guardar isso com um nome e abrir por `[[Livros.csv#Emprestados]]`; criar uma coluna nova antes do primeiro valor; achar uma linha, uma coluna ou um texto.

### 4.2 O que entra

| # | Peça | Origem no diário |
|---|---|---|
| 1 | **A configuração no `data.json`** (DEC-11), com versão de esquema, validação por entrada (a entrada inválida fica de fora, com aviso: R-01), conferência antes de gravar (o arquivo mudou desde a leitura, ou há um `data.sync-conflict-*.json`: para e avisa, sem "o último vence"), releitura pelo `onExternalSettingsChange` e a configuração que segue o CSV renomeado dentro do Obsidian | VIS-01, VIS-03, VIS-04, R-01; D-021 |
| 2 | **A visualização**: a ordem das colunas, as escondidas, as larguras, a ordem das linhas (regra, nunca resultado: DEC-30) e o filtro. Toda mudança vale na hora e é guardada sozinha: a visualização padrão do CSV, ou a visualização com nome aberta (como o Bases) | DEC-10, DEC-30, GRD-07, VIS-02; D-022 |
| 3 | **Filtrar** com o filtro do Bases, o mesmo do bloco (seção 7.2, item 2): as expressões e o `and`, `or` e `not`, com a semântica do Bases (com acentos e maiúsculas; a lista é lista). "Filtrar pelo valor desta célula" junta, com E, `Coluna == valor`; "Filtrar por esta coluna" pede a expressão, começada pela coluna; "Editar o filtro" edita o filtro inteiro em YAML, como o `filters:` do bloco; renomear a coluna reescreve as expressões. Até 2026-12-22 foi um filtro próprio, pela semântica do `where` do incisa (sem acentos nem maiúsculas, o período anual `--MM-DD`), que saiu sem conversão (DEC-89) | FRO-04, DEC-89; D-093 |
| 4 | **Ordenar** por uma ou mais colunas, pela regra do `--sort` do incisa (números, depois textos normalizados, vazios sempre no fim), ou por uma **lista de valores** (os valores fora da lista num grupo no fim) | DEC-10, GRD-07; D-023 |
| 5 | **Visualizações com nome**: salvar como, abrir (modal difuso), renomear, apagar; `[[x.csv#Nome]]` abre a visualização (F-06); a visualização de cada painel fica no estado da folha. Precedência: o subcaminho, o estado da folha, a visualização padrão | GRD-10, VIS-02 |
| 6 | **Criar coluna** como **coluna de intenção**: o nome fica na configuração do CSV e na ordem da visualização até o primeiro valor, que a cria no arquivo (`record.edit`, D-334 do incisa); a coluna de mesmo nome criada por fora é adotada com um aviso discreto | DEC-19, DEC-41, GRD-03, GRD-06 |
| 7 | **O aviso de mudança de colunas** feita por fora: coluna nova (com quantas linhas têm valor), coluna sumida (e se a visualização a cita); a coluna nova aparece no fim, destacada | GRD-11 |
| 8 | **Navegar**: "Ir para a linha" (Ctrl+G) e "Ir para a coluna", pelo modal difuso; **buscar no CSV** (Ctrl+F), sem acentos nem maiúsculas, também dentro das listas e nas colunas de fórmula (o mesmo texto que a busca da barra vê, D-077), com próxima e anterior | GRD-10, GRD-14, FRO-04; D-077 |
| 9 | **A barra da visualização**, acima da grade: o nome da visualização, "N de M linhas" quando há filtro, e o resumo do filtro e da ordem | VIS-02 |
| 10 | O **menu do cabeçalho** (botão direito, ou Shift+F10 com a célula ativa): ordenar, filtrar por esta coluna, esconder, mover, alargar e estreitar, inserir coluna, mostrar as escondidas; cada ação também é comando | GRD-01 |
| 11 | **Agrupar, filtrar pelo texto e o limite** (o Group, o Search e o Results do Bases): "Agrupar por esta coluna" (de novo, inverte a ordem dos grupos), "Desagrupar", o limite de linhas (em "Configurar visualização", D-072); a busca na barra filtra as linhas; o cabeçalho do grupo recolhe e abre; a barra mostra "Mostrando N de M" | DEC-52, DEC-55; D-052 |
| 12 | **A altura das linhas** (em "Configurar visualização", no leiaute Tabela): baixa, média (2×), alta (4×) ou extra alta (8×), na visualização, como o `rowHeight` do Bases; na mais alta, o texto quebra | DEC-52; D-053 |
| 13 | **Os cartões** (em "Configurar visualização", o leiaute Cartões e as opções dele): tamanho, imagem, preencher ou caber, proporção, como o Bases; o clique abre a janela da linha | DEC-52, DEC-53, DEC-54; D-054 |
| 14 | **A lista** (em "Configurar visualização", o leiaute Lista e as opções dele): marcadores (traço, número, nenhum), indentar as propriedades, separador, como o Bases; só os valores preenchidos | DEC-52; D-055 |
| 15 | **O kanban** (em "Configurar visualização", o leiaute Kanban e as opções dele): uma coluna por grupo; arrastar o cartão (ou "Mover para a coluna…") grava o valor do grupo, com desfazer; largura da coluna, imagem, ajuste e proporção, como o Bases | DEC-52; D-056 |
| 16 | **Os grupos** ("Grupo" na barra, num menu suspenso preso ao botão, com o cabeçalho "Agrupar por" e a linha coluna, ordem e lixeira, D-070, D-071): a coluna, a ordem crescente, decrescente ou manual (marcar, esconder, subir, descer, adicionar grupo, como o `groupOrder` do Bases); com rodapé, o resumo de cada grupo, com o SUBTOTAL do grupo e o SOMA de todas as linhas | DEC-58; DEC-60; D-057 |
| 17 | **A barra da visualização**, como a do Bases: à esquerda a visualização (o ícone do tipo e o nome; o botão direito abre "Configurar visualização") e a contagem, que só informa (D-072); à direita "Grupos", "Propriedades" e a busca; o menu do botão direito da grade fica com a linha e a coluna | DEC-59, DEC-71; D-069 |
| 18 | **A lista como o Bases**: cada item separado, "—" na lista vazia, em todo tipo de visualização; **o `[[link]]` em qualquer valor**: a célula, o item de lista, a fórmula, o cartão, a lista, o grupo, o kanban, o bloco e a prévia; o valor inteiro vira link clicável, apagado quando a nota não existe na vault | DEC-61, DEC-83; D-059, D-085 |
| 19 | **Recolher os grupos**: o clique no cabeçalho, ou pelo teclado os comandos "Recolher ou abrir o grupo da linha" e "Recolher ou abrir grupos…"; o recolher fica lembrado neste aparelho, por visualização, como no Bases | D-060 |
| 20 | **Seguir as linhas novas** (opção da visualização): abre no fim e, no fim, mostra sozinha as linhas que chegam; rolar para cima pausa; tabela, cartões e lista | DEC-66; D-061 |
| 21 | **Propriedades** (botão da barra, com o nome escrito, num menu suspenso preso a ele, como no Bases; D-070, D-071; "Adicionar fórmula" nas ações): a busca e as colunas da visualização, com a caixa de mostrar, a ordem por arrastar ou Alt+↑/↓, e "Ocultar tudo" ou "Mostrar tudo" | DEC-70, DEC-71; D-067 |
| 22 | **O menu das visualizações** (o botão com o nome, como no Bases): a busca, as visualizações com o ícone do tipo e a aberta marcada, a ordem por arrastar, a seta para "Configurar visualização" e "Adicionar visualização"; a padrão é a primeira, que abre quando o pedido não diz qual | DEC-70, DEC-71; D-068 |
| 23 | **Configurar visualização** (pela seta do menu, pelo botão direito no nome ou pelo comando): o nome, o leiaute e as opções do leiaute numa janela só; o limite de linhas fica logo acima das opções do leiaute (D-072); o ⋮ tem "Visualização padrão", "Duplicar visualização" e "Excluir visualização", e não há o × de fechar (D-070). A tela usa a fonte da tabela do Bases | DEC-71; D-069 |
| 24 | **A ordem das colunas por arrastar o cabeçalho** da tabela, com a marca de onde a coluna entra; toda mudança de ordem (o arraste, Alt+←/→, o menu Propriedades) vale também no cabeçalho do CSV, com desfazer; a coluna de fórmula só na visualização | DEC-86; D-087 |

### 4.3 O que não entra

O agrupamento e os resumos (com as fórmulas, DEC-22); os tipos e o locale (VAL); pedir ao incisa só as colunas da visualização (GRD-14, PC-16: descartado pelo Stein, DEC-75); várias visualizações do mesmo CSV compartilhando a leitura (VIS-05; feito na D-037: os painéis do mesmo CSV dividem a sessão); "apontar para outra coluna" no aviso de esquema (GRD-11; feito na D-040: a citação da coluna sumida é trocada em toda a configuração do CSV, e na edição, a D-038); os exemplos do `data.json` por versão no roteiro de release (VIS-06: entra o exemplo da versão 1, gerado pelo código, e o inválido; a migração, quando houver a versão 2).

### 4.4 A forma da configuração (versão 1)

```json
{
  "schema": 1,
  "csvs": {
    "Pasta/Livros.csv": {
      "formulas": [{ "name": "dobro", "formula": "[@ano]*2" }],
      "views": {
        "": { "columns": [{ "name": "autor", "width": 200 }, { "name": "status" }], "hidden": ["tags"], "sort": [{ "column": "ano", "desc": true }], "filter": null },
        "Emprestados": { "columns": [], "hidden": [], "sort": [], "filter": { "and": ["status == \"emprestado\"", { "not": ["ano < 1960"] }] } }
      }
    }
  }
}
```

- `""` é a visualização padrão. As colunas do arquivo que a visualização não cita aparecem no fim, na ordem do arquivo.
- O filtro é o do Bases, guardado como o YAML do bloco o escreve (seção 7.2, item 2): uma expressão (`"status == \"emprestado\""`), uma lista (E) ou `{ "and" | "or" | "not": [...] }`, aninhados. O que não compila (também o formato antigo, com `all`, `any`, `field` e `op`) põe a visualização na quarentena, sem conversão (DEC-89, D-093).
- Uma ordem com lista de valores: `{ "column": "status", "values": ["a fazer", "fazendo", "feito"] }`.
- A chave do CSV é o caminho na vault; a renomeação dentro do Obsidian move a entrada (VIS-03).
- Uma entrada inválida fica numa lista `quarantine`, guardada e regravada, sem efeito, com aviso (R-01). Um `schema` maior que 1 (versão mais nova do plugin noutra máquina) não é lido nem gravado.
- Os exemplos da versão 1, o válido e o inválido, ficam em `docs/exemplos/`, gerados pelo código (`npm run examples`) e conferidos pelos testes (VIS-06).

### 4.5 Como se usa

- **Menu da célula** (botão direito, tecla de menu, Shift+F10): ganha "filtrar pelo valor desta célula", "menu da coluna…" e "inserir uma coluna…".
- **Menu da coluna** (botão direito no cabeçalho, ou "menu da coluna…"): ordenar crescente e decrescente, acrescentar à ordem, ordenar por uma lista de valores (um por linha), tirar a ordem; filtrar por esta coluna (uma expressão do Bases, começada pela coluna, somada ao E da visualização), editar o filtro inteiro em YAML (como o `filters:` do bloco), tirar o filtro; mover, alargar, estreitar, esconder, mostrar as escondidas; inserir e apagar coluna.
- **Largura com o mouse:** arrastar a borda direita do cabeçalho.
- **Teclas da grade:** Ctrl+G vai para a linha; Ctrl+F abre a busca (Enter, a próxima; Shift+Enter, a anterior; Esc fecha); F3 e Shift+F3 repetem. Tudo também é comando, com atalho configurável.
- **A barra da visualização**, acima da grade: o nome da visualização (clique: abrir outra), "N de M linhas", o filtro (clique: editar; ×: tirar), a ordem (×: tirar). As colunas escondidas não aparecem na barra: o menu Propriedades as mostra (D-072).
- **Visualizações com nome:** os comandos "abrir a visualização…", "salvar a visualização como…", "renomear a visualização" e "apagar a visualização"; o link `[[Livros.csv#Lendo]]` abre a visualização "Lendo".

### 4.6 Aceite da fase 4

1. `npm run check` e `npm test` passam; o filtro tem testes cruzados com o `record.query` real (os mesmos casos, o mesmo resultado; desde a DEC-89, o filtro é o do Bases, com os testes da linguagem em `tests/expr.test.ts`); a ordem, a validação da configuração e a janela visível com larguras variáveis têm testes puros; o exemplo da configuração da versão 1 e o inválido são gerados pelo código e validados.
2. Na vault de teste, no Obsidian: cada peça da 4.2 pelo teclado e pelo menu; uma visualização com nome aberta por um link com subcaminho; uma coluna de intenção criada, preenchida e materializada; uma coluna acrescentada por fora avisada.

> **Fase 4 aceita pelo Stein em 2026-11-11** ("a fase 4 está aceita"). O problema relatado na troca de visualização ficou como provável engano de uso, nas palavras do Stein.

---

## 5. Fase 5 — os itens pequenos

> **"Faz agora os itens pequenos, as fórmulas e o bloco embutido"**, do Stein, em 2026-11-11 (vale para as fases 5, 6 e 7).

### 5.1 Para quê

Fechar o que falta no uso do dia a dia com pouco código: criar um CSV pelo Obsidian, levar uma tabela para uma nota, espiar um CSV sem abri-lo e ver quem mexeu no arquivo.

### 5.2 O que entra

| # | Peça | Origem no diário |
|---|---|---|
| 1 | **Nova planilha** (comando, e o menu de uma pasta na árvore de arquivos, na seção do "Nova nota" e do "Nova base"): cria na hora o CSV vazio `Sem título.csv` (ou `Sem título 1.csv`…), sem perguntar, na pasta clicada ou na pasta das notas novas do Obsidian, e o abre com o título do painel em edição, como o Bases. O título do painel é o nome do arquivo e se renomeia ali mesmo; a visualização aberta fica na barra. A grade vazia diz o que fazer | GRD-03, DEC-12, DEC-40; D-025, D-097 |
| 2 | **Copiar a visualização como tabela Markdown** (comando): a coluna do nome (ou do número), as colunas mostradas, as linhas filtradas e ordenadas, o valor mostrado | GRA-17; D-027 |
| 3 | **A prévia ao passar o mouse** sobre um link de `.csv`: as primeiras 8 linhas da visualização padrão, ou da citada no subcaminho, numa janela do Obsidian; a leitura é a compartilhada | GRA-13, F-06; D-026, D-027 |
| 4 | **Histórico do arquivo** (comando): as 50 operações mais novas do `op.history`, com quando, quem (`caller`), a operação, as desta sessão marcadas e as que se podem desfazer; nas do tabulae, os campos que mudaram (antes → depois) e "Desfazer" (`op.undo`), com "reverter as células" quando o incisa recusa | GRA-01, SIN-05, SIN-06; D-025, D-042 |
| 5 | **Converter o CSV para UTF-8…** (comando, com o CSV aberto): a codificação numa lista e o nome do CSV novo, com a prévia das primeiras linhas; o incisa grava o novo ao lado (`collection.convert`), o original fica, e o novo abre. A leitura recusada (`unsupported_document`) aponta o comando na faixa | R-04; D-035 |
| 6 | **As cópias de conflito do Syncthing** do CSV aberto: a barra mostra quantas (`conflict.list`); o clique, ou "Resolver as cópias de conflito do CSV…", oferece ficar com este arquivo (apaga as cópias) ou com uma cópia, mostrando o que ela muda (`conflict.resolve`) | SIN-04; D-036 |
| 7 | **A prévia pelo teclado** (comando "Mostrar a prévia do CSV do link sob o cursor"): a mesma prévia do item 3, numa janela, para o link de `.csv` sob o cursor | GRA-13; D-039 |

### 5.3 O que não entra

O locale de exibição dos números (VAL-02).

### 5.4 Aceite da fase 5

1. `npm run check` e `npm test` passam; criar o CSV vazio, abri-lo, gravar a primeira linha com nome e lê-lo no histórico são testados contra o incisa real (`tests/collection.test.ts`); a tabela Markdown e a leitura compartilhada têm testes puros.
2. Na vault de teste: um CSV criado com e sem nome nas linhas; uma visualização copiada e colada numa nota; a prévia de um link `[[Livros.csv]]`; o histórico depois de algumas edições.

---

## 6. Fase 6 — as fórmulas

### 6.1 Para quê

Contas que o CSV não guarda: um total por linha, uma soma no pé da coluna, com o mesmo resultado do LibreOffice e nada gravado no arquivo (DEC-22, DEC-26).

### 6.2 O que entra

| # | Peça | Origem no diário |
|---|---|---|
| 1 | **A coluna de fórmula**, por linha, no fim, só do tabulae: "Nova coluna de fórmula…" (comando e menu da coluna), ou `=` no começo do nome em "inserir coluna"; Enter numa célula dela edita a fórmula; apagar a coluna tira a fórmula da configuração. A célula mostra o valor; o cabeçalho, a fórmula. A fórmula entra no filtro e na ordem pelo valor mostrado | DEC-22, FOR-01; D-030 |
| 2 | **O rodapé**, por coluna, na visualização aberta: "Rodapé da coluna…"; calcula sobre todas as linhas do arquivo (`SOMA` conta todas), e o `SUBTOTAL` só sobre as que a visualização mostra (o filtro vale), como no LibreOffice; também sobre as colunas de fórmula; vazio o tira | DEC-22, FOR-02, R-05, DEC-51; D-030, D-045 |
| 3 | **A sintaxe do LibreOffice na língua do locale:** `=SOMA([valor])`, `=[@preço]*[@qtd]`, `=SE([@nota]>7,5;"sim";"não")`; guardada na forma canônica (`SUM`, `IF`, ponto decimal) no `data.json` | FOR-03, FOR-05, FOR-06; D-028 |
| 4 | **Só referências estruturadas:** `[@coluna]` (a célula da mesma linha), `[coluna]` (a coluna inteira), `[@[nome com espaço]]`. A que não existe mostra `#REF!`; o ciclo, `Err:522`; uma função fora do subconjunto é recusada na hora, com o nome dela | FOR-01, FOR-05, DEC-26; D-028 |
| 5 | **O motor**, HyperFormula 3.5.0, num módulo só, e **a bateria contra o LibreOffice** (seção 6.4) | ARQ-09, GRA-09, VAL-06; D-029 |
| 6 | **O valor completo** de uma célula de fórmula ("Valor completo da fórmula", comando e menu): o número sem o arredondamento da tela | VAL-06; D-043 |
| 7 | **A imagem na tabela:** a coluna de fórmula `=IMAGEM([@capa])` desenha a imagem que o texto aponta (um caminho da vault, um link `[[…]]` ou uma URL), com as regras do `image()` do Bases; `IMAGEM` vale só como a fórmula inteira e fica fora da bateria | DEC-52, DEC-54; D-051 |
| 8 | **A exportação com as fórmulas**: "Exportar com as fórmulas (.fods)" e "(.xlsx)" gravam `<nome do CSV>.fods` ou `.xlsx` ao lado do CSV, com os valores na ordem do arquivo, as fórmulas vivas em `A1`, as linhas fora da visualização escondidas, o rodapé e uma folha por outro CSV citado | FOR-05, DEC-32, DEC-68; D-065, D-094 |
| 9 | **A referência a outro CSV** (`Compras[valor]`, `'Pasta/Compras'[valor]`): na grade, no bloco embutido e na prévia; a coluna citada pode ser de fórmula do outro CSV, também a que cita um terceiro, e a mudança no outro CSV ou nas fórmulas dele recalcula quem o cita; o ciclo entre arquivos dá `#REF!` | FOR-04, DEC-67, DEC-91; D-066, D-074, D-095 |

### 6.3 O subconjunto de funções

Na forma canônica (o nome pt-BR em `locale/pt-BR.json`, chaves `function.*`): `SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `COUNTA`, `COUNTBLANK`, `ROUND`, `ROUNDUP`, `ROUNDDOWN`, `INT`, `ABS`, `MOD`, `POWER`, `SQRT`, `IF`, `IFERROR`, `AND`, `OR`, `NOT`, `SUMIF`, `COUNTIF`, `AVERAGEIF`, `SUMPRODUCT`, `CONCATENATE`, `LEFT`, `RIGHT`, `MID`, `LEN`, `UPPER`, `LOWER`, `TRIM`, `DATE`, `YEAR`, `MONTH`, `DAY`, `WEEKDAY`, `EDATE`, `EOMONTH`, `MEDIAN`, `ISBLANK`, `SUBTOTAL` (só no rodapé faz sentido; os códigos 1 a 11 e 101 a 111, D-045), `XLOOKUP`, `MATCH`, `INDEX` (a busca, também em outro CSV, DEC-91). Uma função entra só com caso na bateria que passa contra o LibreOffice (um teste confere). Fora da lista e da bateria, só `IMAGE`, que vale como a fórmula inteira (item 7 da seção 6.2, D-051). Uma fórmula sem referência a coluna (`=SQRT(9)`, `=DATE(2026;3;1)`) vale em todas as linhas, como no LibreOffice (D-096). O guia de uso é `docs/manual-das-formulas.md`.

### 6.4 A bateria

- `bench/formulaBattery.ts` tem os casos (dados inventados, fórmulas por linha e de rodapé); `npm run oracle` escreve um `.fods` com eles, pede ao LibreOffice 26.8 do Flatpak o CSV de cada folha, sem interface, e grava `tests/golden/formulas.json`; `tests/formulaOracle.test.ts` compara o motor com esse arquivo, que nunca é escrito à mão.
- O valor do CSV entra no motor e no `.fods` pela mesma regra: vazio, número (`^-?\d+(\.\d+)?$`), data (`AAAA-MM-DD`) ou texto.
- O LibreOffice escolhe sozinho mostrar um resultado como data; a comparação é pelo número.
- **Divergências declaradas** (o teste exige que cada uma ainda exista, para que uma correção do motor apareça): o texto `TRUE` numa conta (o LibreOffice o converte em 1; o tabulae nunca interpreta o texto do CSV e dá `#VALUE!`); o ano antes de 1900 em `DATE` (o HyperFormula soma 1900, como o Excel).

### 6.5 O que não entra

A referência a uma célula de outro CSV (`Compras[@valor]`): a busca é pelo `PROCX` (DEC-91); o número fica com ponto decimal, na tela e na digitação (DEC-69); o cálculo fora da thread da tela (com 30 mil linhas, 1,4 s no Celeron, S-30).

### 6.6 Aceite da fase 6

1. `npm run check` e `npm test` passam; a bateria passa contra o arquivo gerado pelo LibreOffice; a tradução e o motor têm testes.
2. Na vault de teste: uma coluna de fórmula por linha, um rodapé, uma fórmula com nome pt-BR (`SOMA`, `SE`) e vírgula decimal, uma referência a uma coluna que não existe (`#REF!`), um ciclo (`Err:522`), uma função fora do subconjunto recusada.

---

## 7. Fase 7 — o bloco embutido

### 7.1 Para quê

Uma visualização de CSV dentro de uma nota, que se atualiza sozinha (DEC-06, EMB-01) e edita os dados com a mesma grade do arquivo aberto (DEC-87).

### 7.2 O que entra

````markdown
```tabulae
source: "[[Livros]]"
view: Emprestados
filters:
  and:
    - ano >= 1960
    - autor == this.autor
    - or:
        - 'genero == "romance"'
        - tags.contains("clássico")
    - not:
        - lido
columns: autor, ano, nota
limit: 20
```
````

| # | Peça | Origem no diário |
|---|---|---|
| 1 | **O bloco é YAML**, lido pelo Obsidian, com as chaves `source:` (obrigatória; link, com ou sem `[[ ]]` e `.csv`), `view:`, `filters:`, `columns:` (por vírgula ou em lista) e `limit:` (sem ele, o limite da visualização; D-088); outra chave é recusada, com as que valem | EMB-01, DEC-84; D-031, D-086 |
| 2 | **`filters:` é o filtro do Bases**: uma expressão, ou `and`, `or` e `not` recuados e aninhados (`not` é "nenhuma vale"; uma lista solta é `and`), com a linguagem do Bases: os operadores, as funções globais, os métodos de cada tipo, as datas e as durações (`today() - "1 week"`). Vale junto com o filtro da visualização | DEC-84; D-086 |
| 3 | **Os nomes nas expressões**: a coluna solto, `note.x` ou `note["nome com espaço"]`; `formula.x`; `this` é a nota que tem o bloco (`this.autor`, `this.file.name`); a data vai entre aspas (`"2026-09-10"`) ou em `date()`, porque sem aspas é uma conta, como no Bases | EMB-01, F-04; DEC-85; D-086 |
| 4 | **A grade do arquivo, com edição, só o conteúdo**: o mesmo teclado, os mesmos menus, as mesmas ordens e o mesmo desfazer do painel para os dados, rolando por dentro até 480 px; sem a barra, e nada no bloco configura a visualização (ordenar, agrupar, filtrar, colunas, larguras e visualizações só avisam): ela é a da chave `view:`, configurada no arquivo; o comando "Abrir o CSV do bloco sob o cursor" abre o CSV na visualização do bloco; os comandos agem na grade do bloco enquanto ela tem o foco | DEC-06, DEC-87, DEC-88, EMB-01; D-088, D-089 |
| 5 | **A sessão do CSV dividida** com os painéis abertos (D-037), montada só quando o bloco aparece na tela: uma edição no bloco aparece no painel na hora, e o contrário; o bloco se redesenha também quando a configuração muda | EMB-02, VIS-05; D-026, D-088 |
| 6 | **O motivo no lugar da grade:** sem `source:`, CSV ausente, YAML inválido, chave ou valor que não valem e visualização que não existe; na faixa da grade, a coluna do `columns:` que não existe e o filtro não entendido, com a expressão e o motivo | EMB-01; D-086, D-088 |

### 7.3 Aceite da fase 7

1. `npm run check` e `npm test` passam; o bloco, o filtro e a linguagem do Bases têm testes puros (`tests/embed.test.ts`, `tests/expr.test.ts`).
2. Na vault de teste: dois blocos do mesmo CSV numa nota (uma leitura), um bloco com `this.autor`, um bloco que se atualiza quando a grade grava, uma célula editada no bloco que aparece no painel aberto, o Ctrl+Z no bloco, um CSV ausente e o comando que abre o CSV do bloco.

---

## 8. Fase 8 — a independência

### 8.1 Para quê

O Stein, em 2026-11-22: o tabulae é um plugin puro, autossuficiente e completo, um editor genérico de CSV, que roda em qualquer aparelho com o Obsidian (desktop, laptop, celular), rápido e agnóstico; nunca se conecta a nada do ecossistema e não conhece o domínio da pessoa. Do incisa, herda só os conceitos do Obsidian: cada coluna é uma propriedade do frontmatter e segue as regras dele; cada linha é uma nota sem corpo; o CSV é uma coleção, como uma pasta (DEC-80 a DEC-82 do diário).

### 8.2 O formato (`src/data/csv.ts`)

A leitura e a escrita do arquivo são do tabulae: a RFC 4180, o separador decidido pela leitura, o cabeçalho de nomes únicos, o arquivo que volta igual ao que era. A regra está em D-079; o que abre só para leitura e o que não abre, com o motivo na faixa, também.

### 8.3 A sessão e a separação (`src/data/`, `src/ui/files.ts`)

| Lado | Módulos | O que faz |
|---|---|---|
| Os dados | `data/csv`, `data/table`, `data/session`, `data/readCache` | O formato, a tabela por colunas, as ordens aplicadas na memória e gravadas no arquivo inteiro, o desfazer da sessão, a leitura compartilhada de quem só lê. Não importam o Obsidian nem a tela. |
| A ponte | `ui/files` | O arquivo da vault para a sessão (o carimbo, ler, gravar), o CSV novo, a conversão para UTF-8, as cópias de conflito. |
| A tela | `ui/*` (menos `files`), `view/*`, `grid/*`, `formula/*`, `i18n/*` | O desenho, o teclado, as janelas, as visualizações, as fórmulas, os textos. Repassa as ordens à sessão. |

O teste de cabeçalhos confere que `data/` só importa `data/` e nunca o `obsidian`. A regra da sessão (a ordem, a gravação, o conflito, os ids, o desfazer) está em D-080; a linha e a coluna, em D-081; o nome de uma coluna, em D-082.

### 8.4 O tipo da coluna (`src/ui/types.ts`)

O tipo de cada coluna é o tipo da propriedade de mesmo nome no Obsidian, e "Tipo da propriedade" o troca na vault (D-083).

### 8.5 O que sai

O transporte e o manifesto do incisa, a operação pendente e o diagnóstico, a mesclagem e a escolha da coluna na recusa, o histórico do arquivo e o reverter, a linha de rascunho, as colunas de intenção, o nome da linha (`@document-title`), o caminho do incisa e a aba de configurações do plugin. Os testes cruzados contra o incisa real e o incisa falso também saem.

### 8.6 Aceite da fase 8

1. `npm run check`, `npm test` e `npm run build` passam; o formato e a sessão têm testes puros (`tests/csv.test.ts`, `tests/session.test.ts`, `tests/table.test.ts`).
2. `npm run bench` mede a leitura, a releitura do fim, a releitura de um arquivo mudado e a edição gravada com 5 mil e 30 mil linhas (`bench/results/`).
3. Na vault de teste (`npm run vault`), no desktop e no celular: abrir, editar uma célula e uma lista, colar além da última linha, criar e apagar linha e coluna, renomear a coluna, trocar o tipo da propriedade, desfazer e refazer; gravar o CSV num editor de texto com a grade aberta e ver as linhas mudadas; a gravação que encontra o arquivo mudado por fora relê e mostra o que foi digitado.
