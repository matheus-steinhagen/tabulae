# Resposta como a veterana do Excel — 2026-11-11 — sobre o documento v0.5

## R-01
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** Concordo com a separação dado / configuração / estado de passagem e com a versão de esquema + cópia antes de migrar. A quarentena por entrada (v0.4) e o rascunho carregando o hash de origem (v0.5) são exatamente o que evita eu perder meia hora de edição porque o Alfred mexeu numa linha.
- **Cena de uso:** Abro o CSV de pedidos depois que o Alfred adicionou três linhas de ontem. Meus rascunhos de “entregue = não → sim” ainda estão lá, marcados como “de uma versão anterior”. Eu decido o que aplicar.
- **O que mudar:** —
- **Perguntas que este item levanta:** Se a configuração de uma vista fica órfã (VIS-03) e a pessoa restaura a cópia anterior, as fórmulas que citavam colunas renomeadas voltam com `#REF!` ou o tabularium tenta remapeá-las?
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-02
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** A ideia de estado barato do arquivo + cauda (v0.5) é o caminho certo. Eu não quero esperar 5 s toda vez que o Alfred grava uma linha no fim.
- **Cena de uso:** Estou com a grade aberta e o Alfred grava “Pedido 104”. Quero que a grade só peça a cauda e mostre a linha nova sem reler as 12 mil anteriores.
- **O que mudar:** —
- **Perguntas que este item levanta:** O `TFile.stat` (tamanho + mtime) é suficiente para decidir “só cresceu”? E se o Syncthing trocar o arquivo inteiro por uma versão antiga de outra máquina?
- **Como verificar ou medir:** Medir no Celeron se o `stat` + hash da última linha conhecida basta para invalidar só a cauda.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** `TFile.stat` (já citado no consolidado)

## R-03
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores (se houver):** A S-10 é real e assustadora. Concordo com a condição sobre a lista inteira de colunas na ordem (G-166). Mas ainda falta a pergunta óbvia de quem vem do Excel: e se eu renomeei a coluna *dentro* do tabularium e o Alfred ainda está usando o nome antigo?
- **Cena de uso:** Renomeei `preco_unitario` para `preço` na grade. O Alfred, que grava pelo nome antigo, cria a coluna de novo no fim. Eu vejo duas colunas e perco a confiança.
- **O que mudar:** O aviso de esquema (GRD-11) precisa oferecer “apagar a coluna órfã criada pelo Alfred” com um clique, depois de eu confirmar que a renomeação foi intencional.
- **Perguntas que este item levanta:** O incisa pode recusar um `set` num nome de coluna que não estava no cabeçalho *e* não foi pedido explicitamente como nova? Isso evita a recriação silenciosa sem precisar do hash do arquivo inteiro.
- **Como verificar ou medir:** Sondagem: renomear coluna fora, depois `record.edit` com o nome antigo.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-04
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** A rejeição dos padrões de domínio (ISBN etc.) estava certa. A regra do zero à esquerda + exibição sempre sobre o texto (nunca `Number`) é o que me impede de estragar códigos de pedido.
- **Cena de uso:** Colo `0012` de uma coluna de código do Excel. A grade grava `0012` e mostra `0012`. Se alguém tivesse convertido para número, eu voltava pro Excel no mesmo dia.
- **O que mudar:** —
- **Perguntas que este item levanta:** Quando a coluna tem casas decimais misturadas e o incisa completa (`0.4` → `0.40`), a célula deve piscar ou mudar de fundo por 1 s para eu perceber que o texto gravado não é exatamente o que eu digitei?
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-05
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** A distinção resumo (visível) × fórmula escrita (LibreOffice) + hora da leitura + “desatualizado” (v0.5) é perfeita. Eu preciso saber se o número que estou olhando ainda vale.
- **Cena de uso:** Filtro “entregue = não”. O rodapé mostra “SOMA preço = 66,00 (3 de 3 linhas visíveis; leitura 11:58)”. O Alfred grava uma linha. O número fica cinza “desatualizado” até eu reler.
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-06
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## R-07
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** —
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## DEC-10 / DEC-30
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** A ordem como regra (não posição manual) é o que salva a identidade de linha. Quem vem do Excel espera poder “fixar” linhas no topo, mas uma coluna `prioridade` + ordenação resolve sem sujar o arquivo.
- **Cena de uso:** Quero os “não entregues” no topo. Crio coluna `prioridade`, preencho 1 nas linhas que importam, ordeno por ela. O Alfred e o LibreOffice veem a coluna e entendem.
- **O que mudar:** —
- **Perguntas que este item levanta:** Se a regra de ordenação cita uma coluna que o Alfred apagou, a vista cai para a ordem do arquivo ou fica em erro explícito?
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## DEC-13 / GRD-04 / GRD-05
- **Posição:** concordo com ressalvas
- **Sobre os consolidados anteriores (se houver):** A prévia por célula e a fonte só texto-tabulado estão certas. A rejeição do HTML na v1 também.
- **Cena de uso:** Seleciono três células no Excel (`12`, `3`, `40`), Ctrl+C, venho pro tabularium, seleciono a coluna quantidade e Ctrl+V. Quero a prévia mostrando exatamente o que vai gravar e um único undo.
- **O que mudar:** O preencher para baixo (alça ou Ctrl+D) precisa ter o mesmo comportamento de borda do LibreOffice/Excel: dia 31 de janeiro + 1 mês = 28/29 de fevereiro, nunca 31 de fevereiro. Isso tem de estar na bateria GRA-09.
- **Perguntas que este item levanta:** Quando eu seleciono um bloco e uso a alça, o tabularium grava o lote só no soltar do mouse/tecla, ou grava célula a célula enquanto arrasto? (A segunda opção é mortal no Celeron.)
- **Como verificar ou medir:** Testar no LibreOffice 26.8 o comportamento exato da alça com datas e números decimais; repetir no protótipo.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** Se a seleção cruza colunas de tipos diferentes, o preencher tem de recusar o lote inteiro com motivo por célula, nunca preencher só as que “cabem”.
- **Ferramenta, API ou fonte (ou "verificar"):** —

## DEC-17 / ARQ-05
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** Rejeitar o atalho `where` + `all` estava certo. A seleção da pessoa não é um predicado de valores.
- **Cena de uso:** Seleciono 40 células de “entregue”, digito “sim” e Enter. Quero um único pedido, um único undo, e a prévia se for grande.
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## DEC-22 / FOR-01 / FOR-02 / FOR-05
- **Posição:** concordo com ressalvas fortes
- **Sobre os consolidados anteriores (se houver):** As referências estruturadas `[@preço]` são a única forma que não quebra quando o Alfred insere linha no meio. Concordo com a escolha. O HyperFormula não as ter (F-02) é o maior risco técnico atual: o tradutor próprio precisa ser minúsculo e testado na bateria.
- **Cena de uso:** Na coluna de fórmula eu escrevo `=[@quantidade]*[@preço_unitario]`. Mudo a ordem da vista. A fórmula continua certa. Se alguém me obrigar a usar `B2`, eu volto pro Excel no mesmo dia.
- **O que mudar:** Na v1 o tabularium **só** aceita referências estruturadas na coluna de fórmula e no rodapé. Endereços A1 ficam só para a exportação (FOR-07). Isso evita a armadilha de “B2 depois que o Alfred mexeu”.
- **Perguntas que este item levanta:** 
  1. O LibreOffice 26.8 calcula `[@coluna]` dentro de um intervalo de banco de dados e preserva a forma na exportação para .ods/.xlsx? (GRA-09 tem de incluir isso.)
  2. Nome de coluna com espaço ou acento: `[@preço unitário]` ou `[@'preço unitário']`? Qual a forma que o LibreOffice e o Excel aceitam?
- **Como verificar ou medir:** Bateria GRA-09 com nomes acentuados, espaços e colchetes; comparar resultado e forma exportada.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** Se o tradutor de `[@x]` para endereço interno errar uma linha, o erro é silencioso e o número fica errado. Resolução: o tradutor tem de ser puro e ter teste unitário por linha antes de qualquer cálculo.
- **Ferramenta, API ou fonte (ou "verificar"):** HyperFormula docs (já citado); verificar suporte a structured references no LibreOffice 26.8

## FOR-03
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** Guardar a forma canônica inglesa (como o ODF) e mostrar no locale da pessoa é o único caminho que sobrevive a mudança de idioma. Rejeitar a AST estava certo.
- **Cena de uso:** Digito `=SOMA([@preço])`. O arquivo de configuração guarda `=SUM([@preço])`. Mudo o locale para en-US e a fórmula continua legível.
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## FOR-04 / DEC-34
- **Posição:** concordo com a restrição da v1
- **Sobre os consolidados anteriores (se houver):** A referência a coluna inteira na v1 é o mínimo útil (PROCV / SOMASE em lista de categorias). Célula de outro CSV precisa de identidade estável e fica depois.
- **Cena de uso:** Tenho um CSV de clientes com `nome` e `desconto`. No CSV de pedidos quero `=PROCV([@cliente];Clientes[nome];Clientes[desconto];0)`. Isso é essencial; o resto pode esperar.
- **O que mudar:** —
- **Perguntas que este item levanta:** Quando o CSV de destino muda de nome, a fórmula quebra com `#REF!` ou o tabularium acompanha pelo `op.history` de rename?
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## GRD-01
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** Os atalhos listados (Home/End, Ctrl+Home/End, Shift+setas, Delete, Ctrl+A, F2 vs digitar) são o mínimo. Tab na última coluna e Enter descendo são obrigatórios.
- **Cena de uso:** Estou com as mãos no teclado. Ctrl+↓ vai para a última linha de dados, Shift+Ctrl+↓ seleciona tudo, Delete esvazia, Ctrl+Z desfaz. Se qualquer um desses fizer outra coisa, eu fecho o Obsidian.
- **O que mudar:** Acrescentar explicitamente Ctrl+D (preencher para baixo a partir da célula de cima) e Ctrl+; (data de hoje) e Ctrl+Shift+; (hora), se o locale permitir. São atalhos que toda veterana do Excel usa sem pensar.
- **Perguntas que este item levanta:** Com o foco na grade, os atalhos do Obsidian (Ctrl+P, Ctrl+O etc.) ficam desabilitados ou passam a valer só quando a grade não tem foco?
- **Como verificar ou medir:** Roteiro de fumaça no Obsidian real com teclado só.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** Se a virtualização (ARQ-06) não mantiver o foco e a seleção estáveis ao rolar, o teclado vira inutilizável. Resolução: a identidade de linha (mesmo que seja só o hash + posição relativa) tem de sobreviver ao virtual scroller.
- **Ferramenta, API ou fonte (ou "verificar"):** TanStack Virtual (já citado; verificar suporte a teclado e foco)

## GRD-08
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** Apagar coluna como um único `unset` + `all` e pedir rename de coluna ao incisa (G-164) são os caminhos certos.
- **Cena de uso:** Quero renomear `preco_unitario` para `preço`. Faço pelo menu da coluna. O tabularium pede ao incisa, corrige as fórmulas pela estrutura e me devolve o hash novo.
- **O que mudar:** —
- **Perguntas que este item levanta:** Depois do rename, as vistas que tinham a coluna antiga escondida ou reordenada precisam de um “remapear automaticamente” ou a pessoa tem de apontar manualmente (GRD-11)?
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## SIN-02
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** A mesclagem de três vias com os campos atuais da `divergence` (S-03) é o único desenho que não me faz perder o que digitei. As condições para *não* mesclar (cabeçalho mudou, linha sem nome + número de linhas mudou) estão corretas.
- **Cena de uso:** Estou editando a quantidade do Pedido 102. O Alfred grava “entregue = sim” na mesma linha. A grade me mostra os dois valores e eu escolho o que fica.
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## SIN-05
- **Posição:** concordo com a mudança de posição do juiz
- **Sobre os consolidados anteriores (se houver):** A S-05 matou a ideia de undo por linha. A reversão como edição comum (v0.5) é a saída pragmática e honesta. Distinguir “desfazer” (pilha do incisa) de “reverter” (nova gravação) na UI é obrigatório.
- **Cena de uso:** Editei três células. O Alfred gravou uma linha nova. Ctrl+Z diz “não posso desfazer porque o Alfred gravou depois”. O botão “reverter minhas células” mostra o valor antigo de cada uma e grava de volta com o hash atual. Se a linha mudou de novo, `divergence`.
- **O que mudar:** O histórico da grade (GRA-01) precisa marcar visualmente as operações que ainda são `undoable` e as que só admitem reversão.
- **Perguntas que este item levanta:** A reversão grava um único lote (várias células) ou uma operação por célula? (Um lote único é melhor para o histórico.)
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** Se a pessoa reverte e o Alfred grava de novo no meio, o histórico fica confuso. Resolução: a reversão sempre mostra o “antes” e o “depois” que ela está aplicando, nunca assume que o valor antigo ainda é o desejado.
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PF-07
- **Posição:** concordo com a ordem DEC-38
- **Sobre os consolidados anteriores (se houver):** G-167 + G-163 primeiro, depois lote, por último cauda. É a ordem que mais beneficia o uso diário.
- **Cena de uso:** CSV de 30 mil linhas de histórico. Edito uma célula. Quero que a resposta já traga o texto gravado (G-167) para eu não ter de esperar outra leitura.
- **O que mudar:** —
- **Perguntas que este item levanta:** Enquanto o incisa não tiver a cauda, a grade pode mostrar “primeiras 500 de ~30.000 (estimativa pelo tamanho do arquivo)” e deixar o filtro/rodapé parciais, como o consolidado da ARQ-06 já sugere?
- **Como verificar ou medir:** Já medido; falta o protótipo com os novos pedidos.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## PC-07
- **Posição:** concordo com a decisão DEC-30
- **Sobre os consolidados anteriores (se houver):** Sem coluna técnica. Ordem por regra. Linha sem nome não pode ser citada em fórmula de outro CSV (já decidido).
- **Cena de uso:** —
- **O que mudar:** —
- **Perguntas que este item levanta:** Quando uma fórmula de rodapé usa `SOMA([@preço])` e a vista está filtrada, o motor calcula sobre as visíveis ou sobre todas? (R-05 já responde: depende se é resumo ou fórmula escrita. Deixar explícito na UI.)
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## ARQ-09 / VAL-06
- **Posição:** concordo com a prova eliminatória
- **Sobre os consolidados anteriores (se houver):** A bateria contra o LibreOffice é a única forma de cumprir a DEC-26. Rejeitar aritmética decimal pura e o oráculo de script na tela estava certo.
- **Cena de uso:** Escrevo `=SOMA([@preço_unitario])` no rodapé. O número tem de ser *exatamente* o que o LibreOffice daria para a mesma coluna.
- **O que mudar:** Incluir na bateria os casos de borda da alça de preencher (datas, meses) e as funções que a persona usa o tempo todo: SOMASE, CONT.SE, PROCV (mesmo que só coluna inteira na v1).
- **Perguntas que este item levanta:** HyperFormula com `precisionEpsilon` consegue bater o LibreOffice nas somas longas da S-07? Se não, qual candidato sobra?
- **Como verificar ou medir:** A bateria já está definida; falta rodar no Celeron.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** HyperFormula 3.5.0 docs; formula.js (verificar se ainda é mantido)

## GRA-08 / GRA-12
- **Posição:** concordo
- **Sobre os consolidados anteriores (se houver):** Hashes no armazenamento local (por máquina) e não no `data.json` estava certo. O “copiar com procedência” (GRA-12) é o tipo de coisa que a veterana do Excel ama: saber de onde veio o número.
- **Cena de uso:** Clico com o botão direito no total do rodapé → “Copiar com procedência”. Cole num e-mail: `média = 8,50 (n = 12; leitura 11:58; arquivo a1b2…)`.
- **O que mudar:** —
- **Perguntas que este item levanta:** —
- **Como verificar ou medir:** —
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** —
- **Ferramenta, API ou fonte (ou "verificar"):** —

## Itens novos

### NOVO-1 — Atalhos de preencher e data/hora que já existem no Excel/LibreOffice
- **Seção sugerida:** GRD-01 / GRD-05
- **Descrição:** Além da alça, o tabularium deve reconhecer Ctrl+D (preencher para baixo a partir da célula imediatamente acima), Ctrl+; (inserir data de hoje no locale) e Ctrl+Shift+; (hora). São atalhos que não custam quase nada e são o primeiro teste que uma pessoa vinda do Excel faz.
- **Cena de uso:** Estou na coluna “entregue”, célula vazia. Ctrl+D copia o “sim” de cima. Na coluna de data, Ctrl+; coloca 11/11/2026. Zero mouse.
- **Como verificar ou medir:** Roteiro de teclado no protótipo; comparar com o comportamento do LibreOffice.
- **Autocrítica (fracos, cegos, resolução):** Pode conflitar com atalhos do Obsidian. Resolução: só ativos com o foco dentro da grade (já decidido em GRD-01). Ctrl+; em coluna que não é data deve ser recusado com motivo, nunca gravar texto solto.

### NOVO-2 — Pré-visualização do lote de colar/preencher como “diff de células”
- **Seção sugerida:** GRD-04 / GRA-04
- **Descrição:** A prévia do `dry_run` não é só uma lista: é uma mini-grade que mostra, lado a lado, o valor atual e o valor que será gravado, com a célula recusada em vermelho e o motivo no tooltip. Isso vem quase de graça se a grade já souber desenhar células.
- **Cena de uso:** Colo 50 linhas do Excel. A prévia abre, eu vejo três células vermelhas (“1.500 é ambíguo no locale pt-BR”), corrijo no Excel, colo de novo.
- **Como verificar ou medir:** —
- **Autocrítica (fracos, cegos, resolução):** Em CSV de 30 mil linhas a prévia de 500 células ainda é leve; a de 5.000 pode ficar pesada. Resolução: limitar a prévia visual a 200 células e oferecer “ver só as recusas” quando passar disso.

### NOVO-3 — O que vem de graça do Bases e do Obsidian e ainda não foi listado
- **Seção sugerida:** GRA
- **Descrição:** 
  1. O `registerHoverLinkSource` (F-05) permite que, ao passar o mouse sobre um `[[Compras.csv]]` numa nota, apareça uma mini-tabela das primeiras linhas (ou da vista padrão). Quase zero código extra se a leitura em memória já existir.
  2. O mesmo mecanismo de “this.” do Bases (já usado no EMB-01) pode ser oferecido nas fórmulas de coluna de fórmula quando o CSV está embutido numa nota: `=this.autor` puxa a propriedade da nota. É o único jeito legítimo de “ligar” nota e linha sem inventar link para linha (DEC-36).
- **Cena de uso:** Numa nota de resenha eu embuto o CSV de livros filtrado por `autor == this.autor`. Na coluna de fórmula do CSV eu posso até mostrar `=this.nota` se quiser, mas o principal é o filtro dinâmico.
- **Como verificar ou medir:** Verificar se `registerHoverLinkSource` funciona com extensão registrada por plugin; verificar se o contexto `this` chega ao motor de fórmulas do bloco embutido.
- **Autocrítica (fracos, cegos, resolução):** O hover pode disparar leitura de CSV grande. Resolução: só mostrar as primeiras N linhas e um “abrir no tabularium”. O `this.` em fórmula de coluna só faz sentido no contexto do bloco embutido; na grade normal ele não existe.

## Top 3
1. **Referências de célula que sobrevivem a mudança de ordem e inserção de linha (FOR-05 + PC-07).** Se a fórmula quebrar quando o Alfred grava, a veterana do Excel abandona no primeiro dia.
2. **Ctrl+Z / reversão honestos (SIN-05).** Desfazer a operação do Alfred ou fingir que desfez é o segundo motivo mais rápido de voltar pro Excel.
3. **Desempenho na edição de uma célula em CSV grande (PF-07 + G-167).** 11 s para editar uma célula é inaceitável; a linha gravada na resposta é o mínimo para tornar o uso diário possível.

## 3 perguntas para o autor
1. Na sua planilha real (não a inventada), quantas vezes por dia você usa PROCV / SOMASE / CONT.SE apontando para *outra* planilha? Isso define se a referência a coluna inteira (DEC-34) precisa estar na v1 ou pode esperar.
2. Você tolera que o Ctrl+Z da grade às vezes diga “não posso desfazer porque o Alfred gravou depois” e ofereça “reverter”, ou isso te faria voltar pro Excel?
3. Quando você preenche uma série de datas ou números com a alça no LibreOffice, quais comportamentos de borda (mês seguinte, ano bissexto, passo negativo) você considera inegociáveis?
