# Resposta como quem vive pelo Alfred — 2026-11-11 — sobre o documento v0.9

## ARQ-13
- **Posição:** concordo com ressalvas
- **Cena de uso:** À noite, abro o Obsidian para conferir o que o Alfred gravou durante o dia. Se o incisa falso não reproduzir o comportamento real — o hash que reencontra a linha (S-19), a idempotência do `request_id` (S-20) —, os testes passam e a grade quebra na vida real, no meio da conferência.
- **O que mudar:** As respostas guardadas devem incluir o cenário "Alfred grava enquanto a grade está aberta": um `record.edit` com `caller: "alfred"` entre duas leituras do tabularium. O falso precisa simular também a chegada do evento `modify` (ARQ-04) e a mudança de hash que ele provoca.
- **Perguntas que este item levanta:** O incisa falso precisa simular o *tempo*? Se a resposta chega instantaneamente, o teste de debounce (ARQ-04) não é exercitado, e o comportamento real (que pode juntar dois eventos) não é testado.
- **Como verificar ou medir:** Rodar a bateria de respostas guardadas duas vezes: uma com o falso instantâneo, outra com o falso com atraso configurável. Comparar o que a grade mostra e quando.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** O falso não cobre o "resultado desconhecido" (ARQ-11): o processo do incisa morre no meio da resposta. Adicionar um caso de resposta cortada e verificar se o `request.status` é consultado e se a célula fica "em confirmação" (GRD-12). O falso também precisa de um caso em que o Alfred grava *durante* a operação pendente do tabularium — é o cenário que mais dói.
- **Ferramenta, API ou fonte:** S-19, S-20, S-21; verificar se o incisa tem um modo de simulação de falha de transporte.

## ARQ-14
- **Posição:** concordo com ressalvas
- **Cena de uso:** A cada versão do plugin, quero saber se o Alfred ainda consegue gravar enquanto a grade está aberta, e se a minha edição não é perdida quando ele grava no meio.
- **O que mudar:** O roteiro de release deve incluir um teste de **escrita concorrente**: um script que simula o Alfred (chama o incisa com `caller: "alfred"`) enquanto a grade está aberta no Obsidian. O teste verifica que a grade mostra a mudança em até X segundos (medir contra a DEC-42) e que a edição da persona não é perdida nem revertida em silêncio.
- **Perguntas que este item levanta:** O teste de concorrência é manual (com o Obsidian aberto) ou automatizável? Se for manual, ele roda a cada release ou só quando a grade muda?
- **Como verificar ou medir:** Medir o tempo entre a escrita do Alfred e a atualização da grade, no Celeron dentro do Flatpak, com 50, 1.000 e 30.000 linhas. Medir também o tempo até a célula sair de "em confirmação" quando o Alfred grava durante a operação.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** O roteiro pode ficar pesado demais para rodar a cada commit. Separar em "rápido" (sem Obsidian, só o incisa falso) e "completo" (com Obsidian real, antes do release). O teste de concorrência pode ser *flaky* (depende de tempo). Rodar 10 vezes e exigir 10 de 10, como a S-17.
- **Ferramenta, API ou fonte:** ARQ-04, S-17, S-20.

## VIS-06
- **Posição:** concordo com ressalvas
- **Cena de uso:** Se eu corrigir o tipo de uma coluna que o Alfred criou, ou adotar uma coluna de intenção que ele materializou (DEC-41), quero que a correção sobreviva à próxima versão.
- **O que mudar:** Os exemplos do `data.json` devem incluir uma **coluna criada por fora** (pelo Alfred, via incisa) e uma **coluna de intenção** (DEC-19), para testar a adoção da DEC-41 e a migração. O exemplo deve ter também uma vista com ordem lembrada (GRD-07) e uma com filtro.
- **Perguntas que este item levanta:** O exemplo é gerado com o código da versão, mas o código pode ter um bug. Como saber que o exemplo é fiel ao que o código realmente grava?
- **Como verificar ou medir:** O roteiro de release (ARQ-14) compara o exemplo gerado com o exemplo do repositório; se diferirem sem justificativa, é bug. Migrar todos os exemplos de versões anteriores para a atual e validar (VIS-04).
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** O exemplo pode ficar grande e ilegível. Guardar só o diff entre versões, ou um exemplo por capacidade (vistas, tipos, fórmulas, intenções). O exemplo não cobre o caso de um `data.json` corrompido pela metade (quarentena da R-01). Adicionar um exemplo inválido e verificar que a vista abre sem a entrada e com aviso.
- **Ferramenta, API ou fonte:** — (verificar se o Obsidian valida o formato do `data.json` ou se o plugin precisa validar por conta própria).

## ARQ-11
- **Posição:** concordo com ressalvas
- **Cena de uso:** Estou editando a linha do pão. O Alfred grava "pão, 3" enquanto a minha gravação está pendente. O que eu vejo na célula?
- **O que mudar:** A célula "em confirmação" (GRD-12) precisa dizer que o arquivo mudou por fora **durante** a confirmação. Hoje o estado é só "em confirmação"; falta o "mudou por fora enquanto confirmava". A resolução do `request.status` pode vir `committed` (a minha gravação venceu) ou `divergence` (o Alfred venceu). A tela deve mostrar qual dos dois, com a comparação do NOVO-3.
- **Perguntas que este item levanta:** Se o Alfred gravar duas vezes enquanto a minha gravação está pendente, qual é o estado? O `request.status` resolve uma operação só; a segunda gravação do Alfred aparece como evento de arquivo (ARQ-04), não como pendência.
- **Como verificar ou medir:** Teste com dois processos: o tabularium envia uma edição, o Alfred envia outra antes da resposta. Verificar o estado da célula e o que a tela mostra quando o `request.status` volta.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** O id pendente fica no armazenamento local (ARQ-11). Se o Obsidian fechar e reabrir, a conferência ao carregar resolve, mas a célula pode não estar visível. Mostrar um aviso no painel de diagnóstico: "1 operação pendente em Compras.csv; conferida ao carregar". O estado "em confirmação" pode durar mais que o esperado se o incisa estiver lento (PF-07); a célula deve mostrar o tempo decorrido, não só o estado.
- **Ferramenta, API ou fonte:** S-20, S-03.

## ARQ-12
- **Posição:** concordo com ressalvas
- **Cena de uso:** O Alfred gravou na mesma linha que eu. Recebo "divergence". Quero ver o que ele escreveu, não só a frase "a linha mudou".
- **O que mudar:** O erro `divergence` deve trazer um link "ver o que mudou" que abre a comparação do NOVO-3: o meu valor, o valor do arquivo (S-03) e os botões "manter o meu" (reenviar com o novo hash) e "aceitar o do arquivo". A frase do locale diz o que aconteceu; o link dá o como.
- **Perguntas que este item levanta:** O `divergence` sempre traz os campos atuais (S-03). Se trouxer, o link é de graça. Se não trouxer (por exemplo, em `locked`), o link não aparece. Quais códigos do incisa trazem os campos?
- **Como verificar ou medir:** Testar o `divergence` com o Alfred e verificar se a resposta inclui os campos. Testar um código que não traga (por exemplo, `locked`) e verificar que a tela não oferece um link vazio.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** A comparação lado a lado pode confundir se a linha tiver muitas colunas. Mostrar só as colunas que mudaram, com a opção "ver a linha inteira". O `divergence` pode ser por causa de uma renomeação de coluna (S-10). A comparação deve mostrar o cabeçalho também e oferecer "apontar para outra coluna" (GRD-11).
- **Ferramenta, API ou fonte:** S-03, S-10.

## PF-07
- **Posição:** concordo
- **Cena de uso:** A minha lista de compras tem 50 linhas. O Alfred grava uma linha enquanto a grade está aberta. Quero que a atualização seja rápida, e que a minha edição não espere 11 segundos.
- **O que mudar:** O protocolo de medição deve incluir o caso "pequeno CSV com escrita concorrente", não só o CSV grande. A meta da DEC-42 (0,5 s com 1 mil linhas) é a que mais importa para a persona. O protocolo deve medir também o tempo até a célula sair de "em confirmação" (ARQ-11) quando o Alfred grava durante a operação.
- **Perguntas que este item levanta:** O incisa lento com 30 mil linhas é um problema da persona? A persona tem 50 linhas. O problema é do Alfred, que pode ter CSVs grandes (o livro geral). O tabularium herda o problema do Alfred. O protocolo deve medir o caminho completo (Alfred grava → grade atualiza), não só o incisa.
- **Como verificar ou medir:** Rodar o protocolo com 50, 1.000 e 30.000 linhas, com e sem escrita concorrente, dentro do Flatpak (DEC-42).
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** O protocolo pode medir o incisa fora do Flatpak e não refletir a realidade. A DEC-42 já diz "dentro do Flatpak"; o protocolo deve registrar a versão do runtime e o commit do Flatpak.
- **Ferramenta, API ou fonte:** DEC-42, S-17.

## ARQ-09
- **Posição:** concordo
- **Cena de uso:** No fim da semana, vejo o total de gastos. Se o motor errar, eu tomo uma decisão errada. Se o Alfred gravar enquanto a fórmula está sendo calculada, o total não pode misturar leituras de momentos diferentes.
- **O que mudar:** A bateria deve incluir um caso com "leitura que muda no meio do cálculo": o Alfred grava enquanto a fórmula está sendo calculada. O resultado deve ser marcado "desatualizado" (ARQ-11, R-05), nunca calculado com leituras de momentos diferentes. O motor recebe uma representação derivada e um mapa explícito (ARQ-09); a leitura que muda invalida o mapa e o resultado.
- **Perguntas que este item levanta:** O motor é recalculado a cada evento de arquivo (ARQ-04) ou só quando a leitura nova chega? O recálculo pode ser caro com 30 mil linhas; só deve acontecer quando a leitura nova estiver pronta, não a cada evento.
- **Como verificar ou medir:** Teste com duas leituras: uma antes e uma depois da escrita do Alfred. Verificar se o resultado é o da leitura antiga, marcado "desatualizado", e se o recálculo acontece uma vez só.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** O recálculo pode ser caro. Só recalcular quando a leitura nova chegar, não a cada evento. A marca "desatualizado" pode ser confundida com erro; a tela deve dizer "o arquivo mudou; o número é da leitura de 14:02" (R-05).
- **Ferramenta, API ou fonte:** ARQ-11, R-05.

## GRD-13
- **Posição:** concordo com ressalvas
- **Cena de uso:** Instalo o tabularium. Quero saber se o Alfred está funcionando antes de confiar que as gravações dele aparecerão ao vivo.
- **O que mudar:** O diagnóstico do primeiro uso deve incluir uma verificação informativa de que o incisa responde com o `caller` esperado. Se o Alfred não estiver rodando, a grade funciona, mas o diagnóstico diz "o Alfred não está sendo chamado; as gravações dele não aparecerão ao vivo até ele rodar". O diagnóstico não pode *exigir* o Alfred (o tabularium funciona sem ele), só informar.
- **Perguntas que este item levanta:** O Alfred é um processo separado (DEC-02). O tabularium não fala com ele. Como saber se ele está rodando? Pelo evento `modify` (ARQ-04) ou pelo `op.history` (GRA-01), não pelo diagnóstico. O diagnóstico pode só verificar o incisa e deixar o Alfred para a primeira gravação.
- **Como verificar ou medir:** Simular a ausência do Alfred e verificar se o diagnóstico avisa. Verificar que a grade funciona sem o Alfred.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** O diagnóstico não pode exigir o Alfred (o tabularium funciona sem ele). A verificação é opcional e informativa. O diagnóstico pode ser confundido com "o Alfred não está instalado"; a frase deve dizer "o Alfred não foi visto ainda", não "o Alfred falhou".
- **Ferramenta, API ou fonte:** — (verificar se o incisa tem um comando de "quem está chamando" ou se o `op.history` é a única fonte).

## GRA-16
- **Posição:** concordo com ressalvas
- **Cena de uso:** O Alfred criou uma coluna nova. Quero saber o que tem nela e quem mexeu por último antes de usá-la.
- **O que mudar:** O perfil da coluna deve mostrar "última mudança no arquivo por" (Alfred, pessoa ou externo), usando o `op.history` (GRA-01, S-06). É uma aproximação: o `op.history` é por arquivo, não por coluna, então a frase deve dizer "última mudança no arquivo", não "na coluna".
- **Perguntas que este item levanta:** O `op.history` traz o `caller` (S-06), mas não os valores de antes e depois. O perfil pode dizer "o Alfred gravou no arquivo às 14:02", mas não "o Alfred mudou esta coluna". A aproximação é aceitável?
- **Como verificar ou medir:** Comparar o perfil com o `op.history` em um CSV com mudanças do Alfred e da persona. Verificar que a frase não engana quando a última mudança foi em outra coluna.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** A aproximação pode enganar se a última mudança foi em outra coluna. Dizer "última mudança no arquivo", não "na coluna". O `op.history` pode não ter a operação (se o histórico foi limpo pelo `state.clear`, S-21). Nesse caso, dizer "mudou por fora" (GRA-01).
- **Ferramenta, API ou fonte:** S-06, GRA-01.

## ARQ-04
- **Posição:** concordo
- **Cena de uso:** O Alfred grava enquanto a grade está aberta. Quero ver a linha nova sem clicar em nada, e quero que a grade não mostre um estado velho.
- **O que mudar:** O plugin de sondagem (ARQ-04) deve incluir o caso "Alfred grava" (um `record.edit` com `caller: "alfred"`) e verificar se o evento `modify` chega, se o debounce funciona e se a grade mostra a mudança. O resultado vira a fonte F-06.
- **Perguntas que este item levanta:** O evento `modify` chega para uma gravação do incisa? O incisa grava o arquivo inteiro ou só a parte alterada? Se gravar o arquivo inteiro, o evento chega sempre; se gravar só a parte, pode não chegar. (Verificar.)
- **Como verificar ou medir:** Rodar a sondagem com o incisa real, dentro do Flatpak, com uma grade aberta. Medir o tempo entre a gravação e o evento. Testar duas gravações seguidas do Alfred e verificar que a grade não mostra só a última.
- **Pontos fracos ou cegos ainda não registrados, com a resolução:** O debounce pode esconder mudanças rápidas. O teste deve verificar que duas gravações seguidas do Alfred aparecem juntas, não uma só. O evento pode chegar para gravações do próprio tabularium (o que não precisa de releitura, G-167); a sondagem deve distinguir os dois casos.
- **Ferramenta, API ou fonte:** ARQ-04; verificar se o Obsidian emite `modify` para gravações de processos externos (dentro do Flatpak) e se o evento chega com o caminho completo.

## Itens novos

### NOVO-1 — O resumo do que o Alfred mudou desde a última visita
- **Seção sugerida:** GRA (seção 18) ou SIN (seção 14)
- **Descrição:** Ao abrir a grade, mostrar um resumo discreto: "O Alfred mudou 4 linhas desde a sua última visita: pão (nova), leite (alterada), café (alterada), dentista (nova)." Clicar no resumo filtra a vista para essas linhas. Usa GRA-08 (hashes por máquina) e GRA-01 (`op.history`, que diz o `caller`). A persona pode dispensar o resumo; ele não volta até a próxima mudança. **Vem de graça:** os dois mecanismos já estão decididos; o resumo é só a combinação.
- **Cena de uso:** Chego em casa, abro o Obsidian, e em vez de procurar o que mudou, vejo o resumo e clico. As linhas que o Alfred mexeu ficam destacadas.
- **Como verificar ou medir:** Comparar os hashes da última leitura com os da leitura atual (GRA-08); para cada linha nova ou alterada, consultar o `op.history` para saber o `caller` (GRA-01). Se o `op.history` não tiver a operação (por exemplo, o Alfred gravou e o histórico foi limpo), dizer "mudou por fora".
- **Autocrítica (fracos, cegos, resolução):** O `op.history` não tem valores de antes e depois (S-06), então o resumo não pode dizer "quantidade 1 → 2" sem uma cópia local. Resolução: o resumo diz só "café (alterada)", não o valor antigo; o valor antigo só aparece se a linha estiver no rascunho (R-01). O resumo pode ser ruído se o Alfred gravar muito. Resolução: agrupar por linha e limitar a 10 linhas; o resto fica no histórico (GRA-01). O resumo depende do G-163 (hash do arquivo) para saber o que mudou desde a última visita; se o G-163 não vier, o resumo não aparece. Resolução: o resumo é opcional e aparece só quando o G-163 estiver disponível.

### NOVO-2 — Reverter a minha última operação sem desfazer a do Alfred
- **Seção sugerida:** SIN (seção 14) ou GRA (seção 18)
- **Descrição:** O undo do incisa é por arquivo, uma pilha (SIN-05). Se o Alfred gravar depois de mim, o meu undo é recusado. Proponho um comando "reverter a minha última operação": o tabularium lê a linha atual, compara com o valor que eu gravei (guardado num **log local de operações**, por máquina), e faz uma **nova gravação** com o valor antigo, com o hash atual. A operação aparece no histórico como "revertida por mim", não como undo. O log local guarda só as operações do tabularium (as do Alfred não passam por ele), com o valor antigo, o novo, o hash e a hora; limite de 100 operações ou 7 dias. **Vem de graça em parte:** o rascunho (R-01) já guarda o hash e os campos; o log é uma extensão pequena.
- **Cena de uso:** Corrigi o "pão" para "pão integral". O Alfred grava "pão, 2" depois. O meu undo é recusado. Uso "reverter a minha última operação" e o "pão integral" volta, sem mexer no "2" do Alfred.
- **Como verificar ou medir:** Teste com dois processos: o tabularium grava, o Alfred grava, o tabularium reverte. Verificar que o valor do Alfred (2) é preservado e o meu (pão integral) volta. Verificar que a reversão aparece no histórico como operação nova, não como undo.
- **Autocrítica (fracos, cegos, resolução):** O log local é estado extra (R-01 diz que o rascunho é local, mas não prevê um log). Resolução: o log é pequeno e descartável; se perder, o comando "reverter" não aparece. O log pode ficar grande. Resolução: limite fixo. A reversão não é um undo verdadeiro: se o Alfred gravar de novo depois, a reversão é só mais uma operação. Resolução: a tela diz "revertido", não "desfeito"; o histórico mostra a cadeia. A reversão pode ser recusada se o hash da linha mudou de novo (o Alfred gravou outra vez). Resolução: a tela mostra a comparação (NOVO-3) e a persona decide.

### NOVO-3 — A comparação lado a lado no erro de divergência
- **Seção sugerida:** GRD (seção 9) ou ARQ-12
- **Descrição:** Quando o `record.edit` retorna `divergence` (S-03), a resposta traz os campos atuais. Proponho que a tela abra uma comparação: "o seu valor" (o que eu digitei), "o valor do arquivo" (o que o Alfred ou o LibreOffice gravou), e os botões "manter o meu" (reenviar com o novo hash) e "aceitar o do arquivo". **Vem de graça:** os dados já vêm na resposta (S-03).
- **Cena de uso:** Estou editando a linha do leite. O Alfred grava "leite, 2" enquanto eu digito "leite, 1". Recebo "divergence". A comparação mostra "1" e "2"; escolho "aceitar o do arquivo" ou "manter o meu".
- **Como verificar ou medir:** Testar com o Alfred real; verificar que o `divergence` traz os campos. Testar um `divergence` por renomeação de coluna (S-10) e verificar que a comparação mostra o cabeçalho.
- **Autocrítica (fracos, cegos, resolução):** O `divergence` pode ser por causa de uma coluna que eu nem editei. Resolução: mostrar só as colunas que mudaram, não a linha inteira. O `divergence` pode ser por causa de uma renomeação de coluna (S-10). Resolução: a comparação mostra o cabeçalho também e oferece "apontar para outra coluna" (GRD-11). A comparação pode ser confusa se a linha tiver muitas colunas. Resolução: a opção "ver a linha inteira" fica atrás de um clique.

### NOVO-4 — A notificação discreta quando o Alfred grava
- **Seção sugerida:** GRD (seção 9) ou ARQ-04
- **Descrição:** Quando o Alfred grava enquanto a grade está aberta, além de a linha aparecer, mostrar uma notificação discreta (um toast no canto): "O Alfred gravou 1 linha em Compras.csv". A notificação não tira o foco, não bloqueia a edição, e desaparece em 5 segundos. Um clique leva à linha. **Vem de graça:** o evento `modify` já chega (ARQ-04) e o `op.history` diz o `caller` (GRA-01).
- **Cena de uso:** Estou conferindo a lista de compras. O Alfred grava "café, 1". Vejo o toast, clico, e a linha do café está destacada.
- **Como verificar ou medir:** Medir o tempo entre a gravação e o toast; verificar que o toast não aparece para as próprias gravações do tabularium. Verificar que o toast não tira o foco da célula em edição.
- **Autocrítica (fracos, cegos, resolução):** O toast pode ser ruído se o Alfred gravar muito. Resolução: agrupar em "O Alfred gravou 3 linhas" e mostrar só se a grade estiver visível. O toast pode competir com outras notificações do Obsidian. Resolução: usar a API de notificação do Obsidian (verificar se existe) ou um aviso próprio na barra de status. O toast pode não aparecer se a grade estiver em segundo plano; nesse caso, o resumo do NOVO-1 cobre na próxima abertura.

### NOVO-5 — A "sessão" da grade
- **Seção sugerida:** SIN (seção 14)
- **Descrição:** O undo é por arquivo (SIN-05), mas a persona pergunta se deveria ser por pessoa, por sessão ou por arquivo. Proponho uma camada de "sessão" no tabularium: o log local (NOVO-2) marca as operações da sessão atual (desde que a grade abriu). O comando "reverter a sessão" reverte, uma a uma, as operações da sessão, na ordem inversa, com compensating edits. Não é um undo de pilha; é uma sequência de reversões. A persona vê a lista e escolhe o que reverter.
- **Cena de uso:** Fiz 5 correções na lista de compras. O Alfred gravou no meio. Quero desfazer as minhas 5 correções sem mexer no que o Alfred gravou. Uso "reverter a sessão" e vejo a lista.
- **Como verificar ou medir:** Teste com 5 operações do tabularium e 2 do Alfred intercaladas; verificar que a reversão da sessão desfaz só as 5. Verificar que a prévia (GRA-04) mostra o antes e o depois.
- **Autocrítica (fracos, cegos, resolução):** A reversão da sessão pode ser cara (5 gravações). Resolução: mostrar a prévia (GRA-04) antes. A sessão pode ser longa e a reversão, confusa. Resolução: limitar a 20 operações e mostrar o que será revertido. A sessão é uma noção nova; a persona pode esperar que "sessão" dure o dia todo, não só a grade aberta. Resolução: a tela diz "desde que a grade abriu".

## Top 3
1. **O resumo do que o Alfred mudou (NOVO-1):** sem ele, a persona abre a grade e não sabe o que olhar; a atualização ao vivo (ARQ-04) mostra a mudança, mas não diz o que mudou desde a última visita.
2. **Reverter a minha operação sem desfazer a do Alfred (NOVO-2):** o undo por arquivo (SIN-05) é a maior frustração da persona; sem a reversão, a correção fica presa quando o Alfred grava depois.
3. **A comparação no erro de divergência (NOVO-3):** o erro `divergence` sem os valores é um beco sem saída; com a comparação, a persona decide o que fazer.

## 3 perguntas para o autor
1. Quando o Alfred grava enquanto a grade está aberta, a persona deve ser **notificada** (um toast, NOVO-4) ou só ver a linha mudar em silêncio? (O documento diz que a linha aparece (DEC-21, ARQ-04), mas não diz se há notificação.)
2. O "reverter" (NOVO-2) deve estar disponível para operações de **sessões anteriores** (ontem, semana passada) ou só para a sessão atual? (O documento diz que o histórico marca o que se desfaz e o que se reverte (GRA-01), mas não diz o alcance do revert.)
3. O resumo do que o Alfred mudou (NOVO-1) deve ser **por máquina** (cada máquina tem a sua última visita) ou **por vault** (a última visita em qualquer máquina)? (GRA-08 diz que os hashes são por máquina; a persona pode querer o resumo por vault, já que o Syncthing sincroniza o `.obsidian`.)
