# Resposta como auditor adversário — 11/11/2026 — sobre o documento v0.7

## Diagnóstico inicial

A leitura do documento aponta um risco central: o tabularium pode apresentar uma grade aparentemente consistente enquanto sua interpretação do arquivo já está errada.

Isso é mais perigoso do que uma gravação recusada. Uma recusa interrompe o trabalho e chama atenção. Uma gravação válida, feita com uma interpretação desatualizada, pode contaminar os dados sem que ninguém perceba.

Há três fronteiras especialmente delicadas:

1. Arquivo versus configuração: o CSV pode estar correto, mas a vista pode estar mostrando uma ordem, uma coluna ou uma identidade que já não corresponde ao arquivo.
2. Aplicação versus aplicação: incisa, LibreOffice e Syncthing podem modificar o mesmo arquivo por caminhos independentes.
3. Prévia versus gravação: aquilo que a pessoa aprovou na tela pode não ser mais aquilo que o incisa efetivamente está prestes a gravar.

Minha recomendação arquitetural será preservar a simplicidade do tabularium, mas introduzir uma distinção rigorosa entre estado confirmado, estado desatualizado e estado apenas presumido.

## ARQ-10 — O plugin não pesar ao abrir o Obsidian

- Posição: concordo com ressalvas.
- Cena de uso: abro o Obsidian pela manhã. Tenho várias notas, plugins e painéis abertos. Não estou interessado em CSV naquele momento. Não quero que o tabularium inicialize Python, interprete arquivos ou prepare um motor de fórmulas só porque o Obsidian iniciou.
- O que mudar:

&#x20; Recomendo separar a inicialização em quatro níveis:

| Nível | Quando                      | O que carregar                         |
| ----- | --------------------------- | -------------------------------------- |
| 0     | Inicialização do Obsidian   | Registro da extensão, vista e comandos |
| 1     | Primeira grade aberta       | Adaptador do incisa e diagnóstico      |
| 2     | Primeira vista com fórmulas | Motor de fórmulas                      |
| 3     | Primeira exportação         | SheetJS                                |

&#x20; Uma ressalva importante: não carregaria o motor de fórmulas simplesmente porque uma grade foi aberta. Uma planilha sem fórmulas não precisa pagar esse custo.

&#x20; Outra decisão: o estado de carregamento deve ser compartilhado entre as vistas. Se três painéis abrirem o mesmo CSV, não devem inicializar três instâncias independentes do mesmo subsistema.

Recomendação: inicialização preguiçosa por capacidade, com uma instância compartilhada por vault.

\- Perguntas que este item levanta:

- O que acontece se o primeiro uso for abrir uma nota com dez blocos embutidos?
- Se uma vista não contém fórmulas, por que inicializar o motor?
- Se a primeira inicialização falhar, as próximas tentativas são possíveis sem reiniciar o Obsidian?
- O plugin pode ser carregado sem sequer localizar o incisa?

\- Como verificar ou medir:

&#x20; Criar três versões do mesmo protótipo:

1. Registro mínimo.
2. Registro mais adaptadores.
3. Registro mais todos os motores.

&#x20; Medir tempo de ativação, memória residente e memória após abrir e fechar uma grade.

&#x20; Fazer os testes no Celeron, com o Obsidian em Flatpak, e com os outros plugins habituais ativos.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; O carregamento preguiçoso pode apenas transferir o congelamento da inicialização para a primeira interação.

&#x20; Resolver exibindo um estado de carregamento que não bloqueie a interface e medindo separadamente o custo da primeira utilização.

&#x20; Também evitar manter processos do incisa vivos sem necessidade. Na arquitetura atual, o custo de inicialização do Python é conhecido; um processo residente seria outra decisão, não uma otimização automaticamente vantajosa.

\- Ferramenta, API ou fonte: `import()` dinâmico de módulos JavaScript, divisão de módulos pelo esbuild e medição com ferramentas de perfil do Chromium. Compatibilidade e comportamento no pacote final: verificar.

## GRD-12 — A acessibilidade e o tema da grade

- Posição: concordo com ressalvas.
- Cena de uso: estou com uma planilha aberta, navegando pelo teclado. Uma célula possui um valor original e outra coluna mostra um resultado calculado. Preciso distinguir os dois sem depender exclusivamente da cor.
- O que mudar:

O uso das variáveis CSS do Obsidian é adequado, mas não considero `role="grid"` suficiente para declarar a grade acessível.

&#x20; Recomendo três camadas:

1\. Semântica

- Grade com `role="grid"`.
- Linhas e células com identificação apropriada.
- Cabeçalhos associados às colunas.
- Célula ativa anunciada.
- Estados de edição, seleção e somente leitura distinguíveis.

2\. Navegação

- Uma única célula na sequência de tabulação, seguindo o padrão de navegação da grade.
- Setas movimentam a célula ativa.
- Tab mantém a semântica já definida no GRD-01.
- F2 e Enter entram no editor.
- Esc retorna à grade.
- A navegação não deve depender de elementos DOM que desaparecem com a virtualização.

3\. Informação

&#x20; O leitor de tela precisa conseguir distinguir:

- Valor original.
- Valor calculado.
- Valor editado ainda não confirmado.
- Valor desatualizado.
- Célula em conflito.
- Célula somente leitura.

&#x20; Uma sugestão adicional: disponibilizar uma descrição contextual da célula ativa, contendo nome da coluna, identificação da linha e estado do valor.

&#x20; Não anunciaria cada movimento da seleção como uma mensagem independente e excessiva. Isso pode tornar a navegação cansativa.

\- Perguntas que este item levanta:

- Como um leitor de tela anuncia uma grade virtualizada com 30 mil linhas?
- O que acontece quando a célula ativa sai da região renderizada?
- Como o leitor distingue uma célula vazia de uma célula cujo valor calculado é vazio?
- A prévia do lote anuncia também o motivo das recusas?
- Como será anunciada uma alteração externa enquanto a pessoa estiver editando?

\- Como verificar ou medir:

&#x20; Testar com leitores de tela reais no Linux, especialmente Orca, em uma grade com 30 mil linhas.

&#x20; Testar navegação, edição, seleção múltipla, lote recusado, conflito e atualização externa.

&#x20; Não considerar aprovado apenas porque a árvore de acessibilidade contém os atributos ARIA esperados.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A virtualização pode remover do DOM a célula que recebe o foco.

&#x20; Recomendo manter a identidade lógica da célula independente do elemento visual e assegurar que o foco seja transferido corretamente antes de desmontar o elemento.

&#x20; Outro problema: contraste herdado do tema não significa contraste adequado. O plugin precisa testar estados de foco, seleção e conflito em temas diferentes.

\- Ferramenta, API ou fonte: ARIA Authoring Practices Guide, padrão Grid; Orca; ferramentas de inspeção de acessibilidade do Chromium. Variáveis CSS específicas do Obsidian: verificar.

## GRD-13 — O primeiro uso

- Posição: concordo com ressalvas.
- Cena de uso: instalo o plugin, abro `Compras.csv` e quero trabalhar. Não deveria precisar entender o contrato do incisa, caminhos de executáveis ou diferenças entre armazenamento local e armazenamento da vault.
- O que mudar:

&#x20; Recomendo que o primeiro uso seja uma sequência de diagnóstico e configuração, não apenas um formulário.

&#x20; Minha proposta:

1. Localizar o incisa.
2. Executar `--manifest`.
3. Conferir contrato e capacidades necessárias.
4. Fazer uma operação de leitura real, sem modificar o arquivo.
5. Confirmar o locale.
6. Abrir a grade.

&#x20; O primeiro uso precisa distinguir três situações:

- Incisa não encontrado.
- Incisa encontrado, mas incapaz de atender ao contrato.
- Incisa funcional, mas o CSV não pode ser editado.

&#x20; A terceira situação não deve ser confundida com falha de instalação.

Recomendação: o diagnóstico deve ser persistente e acessível posteriormente por comando. A configuração inicial não deve ser repetida a cada atualização do plugin.

\- Perguntas que este item levanta:

- O que acontece se o caminho do incisa mudar depois da configuração?
- O que acontece quando o incisa é atualizado e perde uma capacidade?
- O locale pode ser alterado posteriormente sem reinterpretar dados já existentes?
- O que acontece se o diagnóstico funcionar, mas a primeira leitura falhar?

\- Como verificar ou medir:

&#x20; Testar primeira execução, executável inexistente, Python indisponível, contrato incompatível, manifesto incompleto, arquivo sem permissão e CSV inválido.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A configuração pode ficar aparentemente concluída quando o diagnóstico só verificou a existência do executável.

&#x20; Resolver exigindo uma leitura real, com resultado validado, antes de marcar o incisa como funcional.

&#x20; Não usar uma gravação de teste num CSV real para verificar a instalação.

\- Ferramenta, API ou fonte: ARQ-02, `--manifest`, `record.query` e armazenamento por vault. Os contratos já descritos no documento são suficientes para estruturar esse fluxo.

## EMB-02 — Muitos blocos numa nota

- Posição: concordo com ressalvas.
- Cena de uso: mantenho uma nota chamada Painel Geral. Ela reúne compras, livros, tarefas, projetos e despesas, cada um com seu bloco. Abro a nota e não quero esperar a leitura de cinco CSVs grandes para enxergar a primeira tabela.
- O que mudar:

Concordo com o carregamento sob demanda, mas mudaria uma parte da proposta: a unidade de trabalho não deve ser o bloco, deve ser o CSV.

&#x20; Exemplo:

- Cinco blocos.
- Três CSVs distintos.
- Dois blocos apontando para o mesmo CSV.

&#x20; Devemos ter três leituras, não cinco.

&#x20; A estrutura recomendada:

`Vault → CSV → Leitura compartilhada → Blocos consumidores`

&#x20; O bloco registra apenas sua consulta, filtros, colunas e apresentação.

&#x20; Recomendo ainda que a visibilidade não seja o único critério para iniciar a leitura. Um bloco pode ficar visível e desaparecer antes de o pedido terminar.

&#x20; O carregamento precisa ser cancelável no nível do consumidor, sem cancelar a leitura compartilhada quando outros blocos ainda dependem dela.

\- Perguntas que este item levanta:

- Se dois blocos pedirem o mesmo CSV com filtros diferentes, o resultado bruto será compartilhado?
- Se um bloco sair da tela durante a leitura, a consulta será descartada?
- Se o CSV mudar enquanto três blocos o exibem, todos são atualizados pela mesma leitura?
- Como evitar que uma nota com muitos blocos mantenha dezenas de leituras e resultados na memória?

\- Como verificar ou medir:

&#x20; Nota com cinco blocos, três CSVs distintos, sendo dois blocos para o mesmo arquivo.

&#x20; Medir quantidade de processos, leituras, memória, tempo de abertura e tempo até a primeira tabela utilizável.

&#x20; Repetir com cinco CSVs de 5 mil linhas.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A proposta de até dois processos simultâneos é uma hipótese, não uma conclusão.

&#x20; Dois processos Python podem consumir recursos desnecessários, especialmente no Celeron.

&#x20; Recomendo medir primeiro a concorrência de um e dois processos. A fila compartilhada por CSV deve existir independentemente do limite de concorrência.

\- Ferramenta, API ou fonte: cache compartilhado em memória e gerenciamento de assinantes. APIs de visibilidade/intersection do DOM: verificar no ambiente do Obsidian. Não introduzir biblioteca adicional antes de medir.

## PF-08 — A API do Obsidian mudando

- Posição: concordo com ressalvas.
- Cena de uso: atualizo o Obsidian no Flatpak. O tabularium continua aparecendo na lista de plugins, mas a abertura de CSV deixa de funcionar. Não quero descobrir que uma atualização destruiu silenciosamente a interface.
- O que mudar:

A camada fina de adaptação é a estratégia correta. Porém, considero insuficiente depender apenas do `minAppVersion` e do roteiro de fumaça.

&#x20; Recomendo:

1. Criar uma interface interna `ObsidianAdapter`.
2. Concentrar nela o registro da extensão, criação da vista, eventos, comandos e estado da folha.
3. Não permitir que o modelo de dados dependa de classes concretas do Obsidian.
4. Testar o adaptador com dublês.
5. Executar o teste de integração no Flatpak antes de atualizar a versão de referência.

&#x20; A API pública não é garantia de comportamento invariável.

&#x20; Também criaria uma matriz de compatibilidade contendo versão mínima, versão testada e versão efetivamente instalada.

&#x20; Não faria detecção de capacidades por tentativa indiscriminada em tempo de execução. Se um recurso obrigatório estiver ausente, a edição correspondente deve ser desabilitada com motivo.

\- Perguntas que este item levanta:

- O que acontece quando uma versão do Obsidian muda a semântica de um evento sem remover o método?
- Como identificar uma alteração que não produz exceção, mas faz a grade deixar de atualizar?
- O plugin pode abrir em modo de diagnóstico mesmo quando uma funcionalidade essencial deixou de funcionar?
- Qual versão do Obsidian será considerada a referência de regressão?

\- Como verificar ou medir:

&#x20; Manter dois ambientes de teste: versão atual de referência e versão candidata à atualização.

&#x20; Executar o mesmo roteiro de integração nos dois.

Testar especialmente `FileView`, `registerExtensions`, `Scope`, eventos de modificação e estado da folha.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; Um adaptador pode se transformar numa abstração que apenas reproduz a API original, acrescentando complexidade sem isolar mudanças reais.

&#x20; Limitar a abstração aos pontos de integração efetivamente utilizados.

\- Ferramenta, API ou fonte: `obsidian.d.ts`, changelog oficial do Obsidian e testes automatizados com `node:test`. As versões e assinaturas futuras devem ser verificadas.

## PF-07 — O CSV grande

- Posição: concordo com ressalvas.
- Cena de uso: abro um CSV de 30 mil linhas, altero uma célula e aguardo 11 segundos. Enquanto isso, o Alfred pode estar trabalhando no mesmo arquivo. A experiência parece uma planilha, mas a operação tem o custo de reler e reprocessar o arquivo inteiro.
- O que mudar:

&#x20; Eu não começaria construindo um cache sofisticado. Começaria construindo um instrumento de medição que permita separar o custo do incisa, do transporte e da interface.

&#x20; Minha proposta é um protótipo mínimo com cinco etapas:

1. Abrir a vista e executar `record.query`.
2. Transformar o JSON recebido em estruturas por coluna.
3. Renderizar a primeira tela virtualizada.
4. Editar uma célula e executar `record.edit`.
5. Atualizar a leitura sem solicitar novamente o arquivo inteiro, quando a resposta trouxer a linha gravada (G-167).

&#x20; O protótipo precisa registrar tempos separados:

| Etapa                      | Medição |
| -------------------------- | ------- |
| Inicialização do incisa    | T1      |
| Leitura do CSV             | T2      |
| Transporte e parse do JSON | T3      |
| Preparação da estrutura    | T4      |
| Renderização inicial       | T5      |
| Edição e gravação          | T6      |
| Atualização da grade       | T7      |

&#x20; Não basta medir o tempo total.

Minha recomendação para o modelo em memória: arrays por coluna, conforme PC-16, com um índice de linha para a identidade lógica. Evitaria criar objetos de célula e componentes DOM para todas as linhas.

&#x20; A virtualização deve trabalhar sobre os índices da vista, não sobre os dados originais. Assim, ordenar e filtrar não exigem reorganizar os dados recebidos.

&#x20; Um detalhe: não criaria cópias completas das colunas para cada vista. As vistas devem trabalhar com referências à leitura compartilhada.

\- Perguntas que este item levanta:

- O que custa mais: o incisa analisar o CSV ou o JavaScript interpretar 7,4 MB de JSON?
- Quanto custa ordenar 30 mil linhas?
- Quanto custa recalcular uma coluna de fórmula após uma única edição?
- Uma atualização do Alfred invalida apenas uma linha ou toda a leitura?
- Qual o consumo de memória depois de abrir três CSVs grandes simultaneamente?

\- Como verificar ou medir:

&#x20; Criar um pequeno comando de benchmark em TypeScript, executado dentro do Obsidian real, no Flatpak.

&#x20; Utilizar arquivos gerados deterministicamente com 1 mil, 5 mil e 30 mil linhas, mantendo as cinco colunas da sondagem original.

&#x20; Executar pelo menos 30 repetições de cada operação e registrar mediana, p95 e memória.

&#x20; Separar os resultados com e sem fórmulas.

&#x20; O protótipo deve testar também uma edição em uma linha próxima do início e outra próxima do final.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A virtualização resolve o custo de desenho, não o custo da leitura.

&#x20; Além disso, uma coluna de fórmula pode consumir mais memória e CPU que a própria leitura do CSV.

&#x20; Resolver medindo separadamente o custo de cada subsistema e recalculando apenas as células afetadas quando houver dependências conhecidas.

&#x20; Não implementar recalculação incremental antes de conhecer o custo real do recálculo completo.

\- Ferramenta, API ou fonte: `node:perf_hooks`, `process.memoryUsage()`, ferramentas de perfil do Chromium e TanStack Virtual (MIT; versão e tamanho final: verificar).

Observação adicional sobre a promessa da DEC-29: sem limite de tamanho não pode significar que qualquer arquivo necessariamente será aberto em qualquer máquina. Significa que não existe um limite artificial de linhas. Se o sistema operacional ou a memória não comportarem a operação, o plugin precisa falhar explicitamente, preservar o arquivo e informar o motivo.

## ARQ-09 — O motor de fórmulas

- Posição: concordo com ressalvas.
- Cena de uso: tenho uma coluna de preços, uma de quantidades e uma fórmula de total. Altero uma quantidade e espero que o resultado corresponda ao LibreOffice, inclusive depois de exportar.
- O que mudar:

Minha recomendação inicial é HyperFormula, mas com uma condição: não aprovar sua utilização na v1 antes da bateria eliminatória.

&#x20; A razão é simples: é uma biblioteca madura, já possui analisador, motor de dependências e recálculo. Implementar tudo isso do zero seria um erro.

&#x20; Entretanto, há um problema que considero mais importante que a escolha da biblioteca: o modelo de dados do motor.

&#x20; Não entregaria os dados originais do CSV diretamente ao HyperFormula como se fossem números e fórmulas equivalentes.

&#x20; Construiria um adaptador:

`CSV textual → representação de cálculo → HyperFormula → resultado apresentado`

&#x20; O CSV continua sendo textual. O motor recebe uma representação derivada.

Para a questão do `SUBTOTAL`, recomendo uma estratégia específica:

- `SOMA`: todas as linhas da coleção.
- `SUBTOTAL`: recebe explicitamente o conjunto de linhas visíveis, conforme a semântica pretendida.
- Filtros: não alteram o arquivo nem os valores originais.

Entretanto, não implementaria `SUBTOTAL` como uma simples substituição textual de fórmula. O analisador precisa identificar a função e seus argumentos, respeitando a sintaxe.

Outro ponto: o motor não deve depender da ordem visual da grade. As referências precisam continuar associadas à identidade lógica da linha.

\- Perguntas que este item levanta:

- O HyperFormula consegue manter precisão suficiente para todas as operações exigidas pelo LibreOffice?
- Como representar uma fórmula que depende de uma linha filtrada?
- Uma alteração na ordem da vista pode modificar o resultado de uma fórmula?
- Como impedir que uma célula textual `=1+1` seja executada como fórmula?
- Qual o custo de recalcular uma coluna inteira com 30 mil linhas?

\- Como verificar ou medir:

&#x20; Executar a bateria já descrita em ARQ-09, acrescentando:

1. Fórmula em célula textual.
2. Fórmula com referência a coluna vazia.
3. Fórmula com linha excluída do filtro.
4. Fórmula depois de ordenar a vista.
5. Fórmula depois de inserir uma linha.
6. Fórmula com erro propagado.
7. Fórmula depois de alterar uma coluna de intenção.

&#x20; Medir tempo de cálculo inicial e recálculo de uma única alteração.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

O maior risco é a divergência entre a identidade da linha no CSV e a identidade da linha no motor.

&#x20; Se o motor usa posições e a grade usa referências, uma ordenação ou inserção pode fazer uma fórmula apresentar o valor de outra linha.

&#x20; Resolver com um mapeamento explícito entre identidade lógica, posição no arquivo e posição no motor. Atualizar esse mapeamento após cada releitura e alteração estrutural.

&#x20; Autocrítica da recomendação: HyperFormula pode ser pesado para o Celeron e sua licença GPLv3 pode limitar decisões futuras de distribuição. Não é uma escolha definitiva sem medir desempenho e confirmar a estratégia de distribuição.

\- Ferramenta, API ou fonte: HyperFormula 3.5.0; documentação de `precisionRounding`, `precisionEpsilon`, dependências e funções. Licença e compatibilidade: verificar. LibreOffice 26.8 como referência experimental.

## FOR-05 — As referências depois da S-16

- Posição: concordo com ressalvas.
- Cena de uso: tenho uma tabela com preço e quantidade. Ordeno a grade por preço, adiciono uma linha e espero que o total continue associado à linha correta.
- O que mudar:

&#x20; Manteria referências estruturadas dentro do tabularium.

A decisão de traduzir para `A1` na exportação é razoável, mas precisa de uma distinção:

Referência estruturada não é referência posicional.

&#x20; Por isso, o tabularium precisa resolver a referência pela identidade lógica da linha e pelo nome da coluna, nunca pelo índice visual.

&#x20; Para a exportação, recomendo um processo em duas fases:

1. Construir o mapeamento de cada linha para sua posição no arquivo.
2. Traduzir as referências estruturadas usando esse mapeamento.

&#x20; Não utilizaria a posição da linha na vista ordenada.

&#x20; Também verificaria se a tradução funciona com:

- Nome de coluna com espaço.
- Acentos.
- Nome de coluna alterado.
- Colunas ausentes.
- Linhas vazias.
- Referência a outra coluna calculada.

\- Perguntas que este item levanta:

- O que acontece quando a fórmula referencia uma coluna que desapareceu?
- Como a fórmula se comporta quando a linha muda de posição no arquivo?
- Como exportar referências entre CSVs diferentes?
- A fórmula exportada continua correta se o arquivo for aberto e salvo novamente pelo LibreOffice?

\- Como verificar ou medir:

&#x20; Repetir S-16 pela interface do LibreOffice, conforme já previsto.

&#x20; Criar um arquivo com referências estruturadas e comparar o resultado calculado pelo tabularium com o resultado do LibreOffice após a exportação.

&#x20; Testar também a exportação com linhas ordenadas de forma diferente da ordem original.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

Uma tradução correta para `A1` pode produzir um arquivo que funciona inicialmente, mas quebra quando a pessoa insere linhas no LibreOffice.

&#x20; Recomendo testar a persistência das fórmulas depois de inserir e excluir linhas no arquivo exportado.

&#x20; Não prometer que as referências estruturadas continuam vivas no LibreOffice enquanto a S-16 não demonstrar isso.

\- Ferramenta, API ou fonte: HyperFormula e SheetJS CE; documentação de referências estruturadas do Excel e referências de células do ODF. Compatibilidade exata: verificar.

## F-05 e ARQ-04 — Subcaminho e atualização externa

- Posição: concordo com ressalvas.
- Cena de uso: tenho `Livros.csv` aberto em dois painéis, um na vista Geral e outro na vista Emprestados. O Alfred altera um registro. Espero que os dois painéis atualizem sem perder minha posição.
- O que mudar:

&#x20; Recomendo um único plugin de sondagem, pequeno e descartável, que registre:

- Caminho recebido na abertura.
- Tipo de vista.
- Estado da folha.
- Subcaminho recebido.
- Eventos `modify`, `rename`, `delete` e `create`.
- Horário do evento.
- Estado do arquivo antes e depois.
- Origem da modificação, quando puder ser identificada.

&#x20; Não implementaria o tabularium inteiro para descobrir se o Obsidian encaminha corretamente um subcaminho.

&#x20; Para ARQ-04, o importante é testar separadamente:

1. Alteração pelo incisa.
2. Alteração pelo LibreOffice.
3. Alteração pelo Syncthing.
4. Alteração por outro programa.

&#x20; Não assumiria que os quatro caminhos produzem eventos idênticos.

&#x20; Minha recomendação é que o evento seja tratado como um aviso de invalidação, não como uma notificação confiável de conteúdo.

\- Perguntas que este item levanta:

- O Obsidian emite `modify` quando o Syncthing substitui o arquivo?
- O evento ocorre antes ou depois de o arquivo estar completamente disponível?
- Como distinguir um evento duplicado de duas alterações reais?
- Um evento pode chegar depois de uma leitura mais nova?
- Como impedir que a leitura de um painel substitua o estado de outro?

\- Como verificar ou medir:

&#x20; O plugin de sondagem deve gerar um registro estruturado de eventos.

&#x20; Repetir cada operação dez vezes no Flatpak, usando o Syncthing real entre duas máquinas.

Comparar os horários dos eventos com o estado observado por `TFile.stat` e com a resposta do incisa.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; O debounce adaptativo pode atrasar indefinidamente a atualização se os eventos continuarem chegando.

&#x20; Recomendo um limite máximo de espera, seguido de uma releitura, além de uma geração por coleção para descartar resultados obsoletos.

&#x20; Outro ponto: dois painéis podem ter estados visuais diferentes mesmo compartilhando a mesma leitura. A atualização do conteúdo não pode redefinir a vista de cada painel.

\- Ferramenta, API ou fonte: `Vault.on`, `TFile.stat`, `FileView.getState`/`setState`, APIs oficiais do Obsidian. Comportamento do evento no Flatpak: medir.

## FOR-04 — Referência a outro CSV

- Posição: concordo com ressalvas.
- Cena de uso: tenho `Compras.csv` e `Produtos.csv`. Quero consultar a categoria de cada produto sem duplicar manualmente a informação.
- O que mudar:

&#x20; Recomendo adotar a referência estruturada proposta pelo juiz, mas com um escopo muito controlado.

&#x20; A fórmula deve identificar:

- Arquivo de origem.
- Coluna de origem.
- Coluna de destino.

&#x20; Não introduziria junções arbitrárias, relacionamentos configuráveis ou consultas complexas na v1.

&#x20; O maior risco aqui é a consistência entre duas leituras.

&#x20; Imagine:

1. O tabularium lê `Compras.csv`.
2. Lê `Produtos.csv`.
3. O Alfred altera `Produtos.csv`.
4. A fórmula continua usando a leitura anterior.

&#x20; O resultado pode estar matematicamente correto e semanticamente desatualizado.

&#x20; Recomendo que cada dependência externa tenha seu próprio estado de atualização. Quando qualquer uma estiver desatualizada, o resultado dependente também fica marcado como desatualizado.

\- Perguntas que este item levanta:

- O que acontece se o CSV referenciado for renomeado?
- E se a coluna referenciada desaparecer?
- E se o arquivo for excluído?
- Como evitar ciclos entre arquivos?
- O que acontece se duas referências externas forem atualizadas em momentos diferentes?

\- Como verificar ou medir:

&#x20; Criar dois CSVs, relacioná-los por uma coluna e executar alterações, renomeações, exclusões e atualizações externas.

&#x20; Comparar os resultados com uma consulta equivalente no LibreOffice.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; Uma fórmula pode apresentar um resultado correto para uma leitura antiga, sem indicar que a fonte mudou.

&#x20; Resolver propagando o estado de desatualização pelas dependências, sem recalcular silenciosamente com dados de versões diferentes.

&#x20; Autocrítica: isso acrescenta um grafo de dependências entre arquivos. Na v1, limitar a profundidade e proibir ciclos é mais seguro que construir um sistema genérico de consultas.

\- Ferramenta, API ou fonte: motor de dependências do HyperFormula e `TFile.stat`; comportamento de referências externas no LibreOffice: verificar.

## GRA-03 — A pasta e o CSV juntos

- Posição: concordo.
- Cena de uso: abro a coleção Compras e percebo que existe também uma pasta Compras com notas relacionadas. Quero enxergar os dois lados sem abandonar o Obsidian.
- O que mudar:

&#x20; Aproveitaria a coleção unida do incisa para oferecer uma navegação complementar:

- CSV como coleção tabular.
- Pasta como coleção de notas.
- Acesso rápido entre os dois.

&#x20; Não tentaria mesclar os conteúdos na mesma grade.

&#x20; O CSV continua sendo uma coleção de itens sem corpo; a pasta continua sendo uma coleção de notas.

&#x20; Recomendo apresentar a relação como uma associação visual, não como identidade automática.

\- Perguntas que este item levanta:

- O que acontece quando existe um CSV sem pasta correspondente?
- E uma pasta sem CSV?
- A associação continua depois de renomear um dos dois?
- Como evitar que uma pasta homônima, mas semanticamente diferente, seja associada?

\- Como verificar ou medir:

&#x20; Testar a leitura da coleção unida em pastas com CSV, pastas homônimas e nomes parcialmente coincidentes.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A associação pelo nome pode produzir relações falsas.

&#x20; Recomendo exigir correspondência inequívoca de caminho e nome, sem inferir relação semântica.

\- Ferramenta, API ou fonte: coleção unida do incisa. Contrato exato: verificar.

## GRA-06 — Tabela Markdown na grade

- Posição: concordo com ressalvas.
- Cena de uso: encontro uma tabela Markdown dentro de uma nota e quero copiar seus dados para uma coleção CSV.
- O que mudar:

&#x20; Aproveitaria a capacidade de leitura das tabelas Markdown, mas manteria a operação estritamente de leitura.

&#x20; Recomendo que o tabularium apresente uma tabela Markdown numa grade temporária, sem fingir que ela é um CSV editável.

A cópia deve passar pelo mesmo mecanismo de colagem, `ValueCodec`, prévia e lote.

&#x20; Isso reaproveita boa parte da implementação já prevista.

\- Perguntas que este item levanta:

- Como lidar com células que contêm `|` escapado?
- Como interpretar quebras de linha dentro de células?
- O que fazer com tabelas Markdown sem cabeçalho?
- Como distinguir uma tabela real de texto que apenas parece uma tabela?

\- Como verificar ou medir:

&#x20; Criar exemplos com barras escapadas, links, código inline, células vazias e tabelas malformadas.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A sintaxe Markdown permite representações que não podem ser transportadas diretamente para TSV.

&#x20; Resolver com uma conversão para uma estrutura tabular intermediária e uma prévia antes da cópia.

\- Ferramenta, API ou fonte: parser Markdown do Obsidian e `note.tables`, conforme citado no documento; comportamento e disponibilidade: verificar.

## GRD-01 e GRA-14 — Ações pelo teclado

- Posição: concordo com ressalvas.
- Cena de uso: estou trabalhando sem mouse, navegando, editando e alternando vistas.
- O que mudar:

&#x20; Há uma distinção importante: registrar todas as ações como comandos não significa que todas devam ser executadas pela paleta de comandos.

&#x20; Recomendo três caminhos para a mesma ação:

1. Atalho.
2. Paleta de comandos.
3. Menu contextual acessível.

&#x20; Os três chamam a mesma implementação.

&#x20; O ponto que merece atenção é a precedência de eventos quando o foco está dentro do editor de uma célula.

&#x20; Não permitiria que Ctrl+Z, Ctrl+A ou Ctrl+V fossem capturados pela grade enquanto o editor estiver ativo.

&#x20; Também testaria a navegação com leitores de tela e campos de edição.

\- Perguntas que este item levanta:

- Como impedir que um comando global seja executado enquanto uma célula está sendo editada?
- Como comunicar atalhos conflitantes?
- O que acontece com um comando que depende de uma seleção que já não existe?
- A paleta de comandos consegue distinguir ações que dependem de uma grade ativa?

\- Como verificar ou medir:

&#x20; Testes automatizados de teclado com foco na grade, no editor e fora da vista.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A paleta de comandos pode se tornar enorme se cada ação, variante e operação interna virar um comando global.

&#x20; Recomendo registrar como comandos apenas as operações que fazem sentido como ações independentes. Operações internas permanecem funções do modelo.

\- Ferramenta, API ou fonte: `Plugin.addCommand`, `Scope` e `FuzzySuggestModal`. Precedência efetiva dos eventos: verificar.

## FRO-04 — Filtro com semântica do incisa

- Posição: concordo com ressalvas.
- Cena de uso: filtro uma coluna por categoria, depois acrescento outro filtro e espero que o resultado seja igual ao do Alfred quando ele consulta a coleção.
- O que mudar:

&#x20; A equivalência das comparações individuais é necessária, mas eu acrescentaria uma bateria específica para os limites entre a semântica do incisa e a do JavaScript.

&#x20; Atenção especialmente a:

- Número representado como texto.
- Texto vazio versus campo ausente.
- Listas JSON.
- Maiúsculas e acentos.
- Datas e fusos.
- Valores inválidos.
- Comparações de tipos diferentes.

&#x20; O filtro não pode usar uma conversão de tipo diferente daquela utilizada pelo incisa.

A comparação deve ser feita sobre os valores lidos, respeitando a semântica do `where`, não sobre a apresentação localizada.

\- Perguntas que este item levanta:

- Como comparar duas datas quando uma contém fuso e outra não?
- `contains` numa lista verifica um elemento ou uma representação textual?
- Como o filtro se comporta com uma célula contendo JSON malformado?
- Como garantir que a ordenação não utiliza regras diferentes das comparações?

\- Como verificar ou medir:

&#x20; Gerar conjuntos de dados aleatórios, executar o filtro no incisa e comparar os resultados locais para cada operador.

&#x20; Incluir casos-limite, não apenas valores normais.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; Um filtro local pode parecer correto porque os dados de teste são homogêneos.

&#x20; Resolver com geração de casos mistos e testes baseados em propriedades, comparando sempre as identidades das linhas retornadas.

\- Ferramenta, API ou fonte: `record.query`, `record.aggregate` e `node:test`.

## SIN-04 — O conflito do Syncthing

- Posição: discordo da suficiência da proposta atual.
- Cena de uso: estou com `Compras.csv` aberto no computador A. No computador B, o LibreOffice altera o mesmo arquivo. O Syncthing detecta divergência e cria `Compras.sync-conflict-....csv`. No computador A, continuo trabalhando sem perceber.
- O que mudar:

O tratamento de arquivos `sync-conflict` é necessário, mas não resolve o principal problema: o conflito pode ser detectado depois de uma gravação já ter acontecido.

&#x20; Considere esta sequência:

1. Computador A lê o CSV.
2. Computador B altera e salva o CSV.
3. Syncthing cria uma versão conflitante.
4. Computador A ainda não recebeu o arquivo conflitante.
5. A pessoa altera uma célula.
6. O incisa recebe um hash válido para a versão local.
7. A gravação é confirmada.
8. A sincronização posterior produz uma divergência.

&#x20; O hash do incisa protege contra alterações que ele consegue observar no arquivo local. Não protege contra uma alteração ainda não recebida pela máquina.

&#x20; Minha recomendação:

O tabularium precisa de um estado de sincronização desconhecida, além de conflito conhecido.

&#x20; Estados propostos:

| Estado                              | Comportamento                |
| ----------------------------------- | ---------------------------- |
| Sincronização aparentemente estável | Edição permitida             |
| Conflito detectado                  | Somente leitura              |
| Arquivo alterado externamente       | Releitura obrigatória        |
| Sincronização desconhecida          | Aviso; política conservadora |
| Versões divergentes                 | Comparação das versões       |

&#x20; Não afirmaria que é possível detectar perfeitamente o estado do Syncthing usando apenas a presença de arquivos conflitantes.

&#x20; O Syncthing tem seu próprio mecanismo de detecção e resolução de conflitos. O tabularium não deve tentar reproduzi-lo.

Recomendação técnica: enquanto houver evidência de conflito, bloquear gravações. Quando não houver evidência, continuar usando a proteção do incisa, deixando explícito que ela não representa um bloqueio distribuído.

\- Perguntas que este item levanta:

- É aceitável editar quando o computador está desconectado da rede?
- O que acontece quando o arquivo local está atualizado, mas a outra máquina ainda não recebeu a alteração?
- O que acontece se o Syncthing criar o conflito imediatamente depois de uma gravação confirmada?
- Como impedir que a pessoa interprete uma gravação local bem-sucedida como sincronização concluída?

\- Como verificar ou medir:

&#x20; Utilizar duas máquinas reais com Syncthing.

Testar:

- Rede funcionando.
- Rede desconectada.
- Sincronização pausada.
- Modificação simultânea.
- Modificação durante a gravação.
- Arquivo conflitante criado depois da gravação.
- Arquivo conflitante recebido enquanto a grade está aberta.

&#x20; Verificar também a configuração de versionamento e o comportamento efetivo do Syncthing. Não presumir que o MEGA fornece uma cópia sincronizada instantaneamente.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; O maior ponto cego é tratar o conflito como um evento observável somente depois que ele já aconteceu.

&#x20; A resolução completa exigiria algum mecanismo de coordenação entre máquinas, que está fora do escopo e contraria a simplicidade desejada.

&#x20; Portanto, não prometeria prevenção de conflitos distribuídos. Prometeria detecção local, preservação de versões e transparência sobre o estado da sincronização.

\- Ferramenta, API ou fonte: Syncthing, arquivos `sync-conflict`, versionamento e `TFile.stat`. Não há garantia de que a simples ausência de um arquivo conflitante prove estabilidade distribuída.

## PC-05, PF-02 e VIS-04 — Três sondagens pequenas, mas importantes

### PC-05 — Outro plugin registra `csv`

- Posição: concordo.
- Cena de uso: instalo outro plugin que também registra CSV. O Obsidian abre o arquivo na vista errada.
- O que mudar: o comando explícito Abrir no Tabularium deve continuar funcionando independentemente de quem recebeu o clique inicial.
- Perguntas que este item levanta: dois plugins podem registrar a mesma extensão sem comportamento previsível? O que acontece depois de uma atualização?
- Como verificar ou medir: instalar dois plugins de teste que registrem `csv`, inverter a ordem de carregamento e testar a abertura por link, comando e histórico.
- Pontos fracos ou cegos ainda não registrados, com a resolução: registrar a extensão não garante exclusividade. A solução é oferecer uma entrada explícita e estável pelo comando.
- Ferramenta, API ou fonte: `registerExtensions` e `registerView`; comportamento de conflito: verificar.

### PF-02 — Incisa dentro do Flatpak

- Posição: concordo com ressalvas.
- Cena de uso: atualizo o Obsidian Flatpak e o incisa deixa de iniciar porque uma dependência do Python não está mais disponível.
- O que mudar: além de verificar `--manifest`, o diagnóstico deve testar a operação real que o plugin necessita.
- Perguntas que este item levanta: qual dependência quebra primeiro? O ambiente do Flatpak consegue localizar todas as dependências do incisa? O caminho do executável continua válido depois de uma atualização?
- Como verificar ou medir: executar o incisa pelo mesmo `spawn` usado pelo plugin, com ambiente e diretório de trabalho idênticos, dentro do Flatpak.
- Pontos fracos ou cegos ainda não registrados, com a resolução: um teste fora do Flatpak pode aprovar uma instalação que falha dentro dele. A sondagem precisa acontecer no ambiente real.
- Ferramenta, API ou fonte: `child_process.spawn`, Flatpak e diagnóstico do incisa. Dependências e permissões: verificar.

### VIS-04 — Conflito do `data.json`

- Posição: concordo com ressalvas.
- Cena de uso: altero uma vista no computador A. No computador B, outra vista é alterada. O Syncthing produz duas configurações.
- O que mudar: acrescentaria uma versão lógica de configuração, independente da data de modificação do arquivo.

&#x20; Exemplo conceitual:

- Versão de esquema.
- Identificador da configuração-base.
- Identificador da última configuração carregada.
- Conteúdo atual.

&#x20; Não é um banco de dados. É apenas uma maneira de detectar que a configuração foi modificada desde a última leitura.

&#x20; A gravação deve comparar a versão que foi carregada com a versão que existe imediatamente antes de salvar.

&#x20; Se divergir, interromper a gravação e preservar as duas configurações.

- Perguntas que este item levanta: como detectar uma alteração que ocorre entre a conferência e a gravação? Como diferenciar migração de esquema de alteração de conteúdo?
- Como verificar ou medir: modificar o `data.json` por fora enquanto uma vista está aberta, inclusive durante uma gravação de configuração.
- Pontos fracos ou cegos ainda não registrados, com a resolução: a conferência e a gravação não são uma operação atômica. Recomendo revalidar imediatamente antes de salvar e tratar a divergência como conflito, nunca como vitória automática.
- Ferramenta, API ou fonte: `loadLocalStorage`, `saveLocalStorage`, `onExternalSettingsChange` e Syncthing. Garantias de atomicidade e comportamento dos eventos: verificar.

## ARQ-01 — A fila de gravação por CSV

- Posição: concordo com ressalvas.
- Cena de uso: tenho duas vistas do mesmo CSV. Altero uma linha na primeira e outra na segunda.
- O que mudar:

&#x20; A fila é correta, mas há uma questão que precisa ser explicitada: a atualização da leitura compartilhada.

&#x20; A sequência deve ser:

1. Capturar o estado-base da operação.
2. Enfileirar a gravação.
3. Enviar o pedido com o hash correto.
4. Receber a resposta.
5. Atualizar a leitura compartilhada.
6. Atualizar as outras vistas.
7. Liberar a próxima gravação.

&#x20; Não permitir que uma segunda vista utilize um hash antigo depois de a primeira gravação ter sido confirmada.

- Perguntas que este item levanta: e se uma leitura externa chegar enquanto uma gravação está na fila? E se uma resposta chegar depois de uma releitura mais nova?
- Como verificar ou medir: executar gravações intercaladas em duas vistas e injetar respostas atrasadas.
- Pontos fracos ou cegos ainda não registrados, com a resolução: a fila protege as gravações, mas não impede leituras obsoletas de sobrescreverem o estado atual. A geração por coleção deve proteger também a atualização do modelo compartilhado.
- Ferramenta, API ou fonte: `record.edit`, `request.status` e `crypto.randomUUID()`.

## GRA-12 — O número com procedência

- Posição: concordo.
- Cena de uso: copio a média de uma coluna e envio o resultado para outra pessoa. Preciso saber de onde saiu aquele número.
- O que mudar:

&#x20; Acrescentaria a identidade da consulta à procedência.

&#x20; Não basta informar o hash do arquivo e o horário. Uma média pode ter sido calculada sobre apenas uma vista filtrada.

&#x20; A procedência deveria registrar:

- Arquivo.
- Versão da leitura.
- Coluna.
- Operação.
- Quantidade de linhas.
- Filtros aplicados.
- Escopo: arquivo inteiro ou linhas visíveis.
- Momento da leitura.

&#x20; Isso permite reproduzir o contexto da operação.

- Perguntas que este item levanta: como distinguir uma média sobre todas as linhas de uma média sobre uma vista filtrada? Como informar que a fonte mudou depois do cálculo?
- Como verificar ou medir: copiar o mesmo resumo em duas vistas com filtros diferentes e comparar as procedências.
- Pontos fracos ou cegos ainda não registrados, com a resolução: um identificador curto de hash não é suficiente para provar qual consulta foi executada. A solução é associar o hash à descrição da operação e do escopo.
- Ferramenta, API ou fonte: leitura compartilhada, filtros e estado da vista.

## GRA-13 — Prévia ao passar o mouse

- Posição: concordo com ressalvas.
- Cena de uso: estou numa nota e passo pelo link `[[Compras.csv]]`. Quero saber rapidamente se é o arquivo que procuro.
- O que mudar: a prévia deve reutilizar a leitura em memória quando disponível. Não deve provocar uma nova leitura do incisa a cada passagem do mouse.
- Perguntas que este item levanta: o que acontece se o arquivo estiver desatualizado? A prévia pode exibir valores antigos sem avisar?
- Como verificar ou medir: abrir o mesmo CSV em uma grade, passar por diversos links e medir quantas leituras adicionais são disparadas.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma prévia pode parecer atual mesmo quando a grade não está atualizada. Exibir a procedência e o estado de atualização.
- Ferramenta, API ou fonte: `registerHoverLinkSource`, `HoverPopover` e leitura compartilhada; integração com CSV: verificar.

## ARQ-03 — A vista que utiliza TextFileView por engano

- Posição: concordo com a decisão existente, com um argumento adicional.
- Cena de uso: abro um CSV, edito uma célula e fecho o painel. Não quero que o Obsidian tente gravar um conteúdo que não lhe pertence.
- O que mudar:

Manter `FileView`, não `TextFileView`.

&#x20; Mas acrescentaria um teste específico de regressão:

1. Abrir o CSV.
2. Editar uma célula pelo tabularium.
3. Fechar o painel.
4. Reabrir o CSV.
5. Verificar que nenhuma gravação adicional ocorreu no fechamento.

&#x20; A gravação deve ter sido exclusivamente a operação do incisa.

&#x20; Também testaria fechamento com gravação pendente, rascunho aberto e resposta perdida.

- Perguntas que este item levanta: o que acontece se o usuário fechar a vista enquanto uma gravação estiver pendente? O Obsidian pode destruir a instância antes de a resposta chegar?
- Como verificar ou medir: roteiro automatizado de abrir, editar, fechar e reabrir, verificando o histórico do incisa.
- Pontos fracos ou cegos ainda não registrados, com a resolução: uma vista correta pode ainda perder o estado de uma operação pendente. Recomendo um fechamento controlado, que preserve o rascunho e consulte `request.status` quando necessário.
- Ferramenta, API ou fonte: `FileView`, ciclo de vida da vista e `op.history`. Comportamento exato no fechamento: verificar.

## R-03 — Nunca gravar por cima de uma mudança que o tabularium não viu

- Posição: concordo com ressalvas. Considero esta uma das regras que mais precisam de proteção operacional.
- Cena de uso: estou com `Compras.csv` aberto. O Alfred altera uma linha enquanto o LibreOffice renomeia uma coluna. Eu edito uma célula aparentemente independente. A grade continua mostrando os dados anteriores.
- O que mudar:

&#x20; A S-10 já demonstrou uma falha gravíssima: uma coluna renomeada externamente pode ser recriada silenciosamente quando o tabularium tenta escrever usando o nome antigo.

&#x20; A proposta G-166 é necessária, mas eu faria dela uma condição obrigatória de segurança para qualquer edição.

Minha recomendação: validar o esquema em toda gravação.

&#x20; O pedido precisa levar:

- Hash da linha.
- Lista ordenada das colunas observadas.
- Identificação da coleção.
- Valores pretendidos.
- Identificação da operação.

&#x20; O incisa deve conferir o esquema atual antes de aplicar a alteração.

&#x20; Não basta conferir se a coluna de destino existe. É necessário verificar se o cabeçalho continua sendo aquele contra o qual a operação foi preparada.

&#x20; Um exemplo:

| Estado            | Colunas               |
| ----------------- | --------------------- |
| Leitura inicial   | nome, status, preço   |
| Alteração externa | nome, situação, preço |
| Pedido antigo     | set status = pago     |

O pedido antigo não pode criar `status` novamente.

Deve ser recusado, devolver o cabeçalho atual e permitir que a pessoa escolha explicitamente a coluna `situação`.

Outro problema: o hash da linha não é o hash do arquivo. A S-01 confirmou isso. Uma linha pode permanecer idêntica enquanto o significado de seus campos muda.

&#x20; Portanto, o hash da linha protege a versão do registro, mas não substitui a validação estrutural.

\- Perguntas que este item levanta:

- O que acontece se uma coluna for removida e outra for criada com o mesmo nome?
- O que acontece se duas colunas forem trocadas de posição?
- A comparação do cabeçalho considera apenas os nomes ou também sua ordem?
- O que acontece se uma coluna for renomeada duas vezes entre a leitura e a gravação?
- Como detectar uma alteração estrutural que não muda o hash da linha?
- O que acontece se a linha tiver sido removida e recriada com os mesmos valores?

\- Como verificar ou medir:

&#x20; Criar uma bateria específica:

1. Renomear uma coluna externamente.
2. Reordenar colunas.
3. Remover uma coluna.
4. Criar uma coluna com o mesmo nome da removida.
5. Remover e recriar uma linha.
6. Alterar uma coluna sem alterar a linha editada.

&#x20; Em todos os casos, tentar gravar com a leitura antiga.

&#x20; O resultado esperado é recusa sempre que a operação não puder ser associada inequivocamente à estrutura observada.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

A validação do cabeçalho também possui uma janela de concorrência.

&#x20; Se o incisa conferir o cabeçalho, liberar a gravação e outra aplicação modificar o arquivo antes da substituição, a validação perde seu valor.

&#x20; A conferência precisa ocorrer dentro da mesma operação protegida de gravação do incisa.

&#x20; Não recomendo implementar isso no tabularium: é uma exigência ao incisa.

&#x20; Outra questão é a igualdade estrutural. Uma coluna removida e outra criada com o mesmo nome pode produzir um cabeçalho aparentemente idêntico. O sistema não consegue inferir se são semanticamente a mesma coluna. Nesse caso, a decisão deve ser conservadora quando houver evidência de alteração intermediária.

\- Ferramenta, API ou fonte: G-166, `record.edit`, `divergence`, S-01, S-03 e S-10. O comportamento definitivo depende da implementação do incisa.

## SIN-02 — A mudança externa no meio de uma edição

- Posição: concordo com ressalvas.
- Cena de uso: começo a editar o endereço de um fornecedor. Enquanto digito, o Alfred altera a categoria do mesmo fornecedor. Quero preservar as duas alterações.
- O que mudar:

&#x20; A mesclagem de três vias está correta, mas precisa trabalhar com uma unidade de comparação bem definida.

&#x20; Eu utilizaria:

- Estado-base: o que a pessoa leu.
- Estado atual: o que o incisa encontrou.
- Estado desejado: o que a pessoa pretende gravar.

&#x20; A comparação deve ser por campo, mas não se deve confundir igualdade de valor com igualdade de identidade.

&#x20; Exemplo:

| Campo      | Base     | Atual    | Rascunho |
| ---------- | -------- | -------- | -------- |
| categoria  | alimento | alimento | alimento |
| fornecedor | A        | B        | A        |
| preço      | 10       | 12       | 10       |

&#x20; Aqui, o fornecedor e o preço precisam de atenção porque a pessoa pode estar tentando restaurar valores antigos deliberadamente.

&#x20; O algoritmo não deve concluir que valores iguais ao estado-base são alterações irrelevantes.

&#x20; Recomendo armazenar também o conjunto de campos efetivamente modificados pelo usuário.

&#x20; Isso evita confundir um campo não tocado com uma alteração deliberada para o valor original.

\- Perguntas que este item levanta:

- Se a pessoa abrir o editor, modificar e depois restaurar o valor original, o campo ainda é considerado alterado?
- O que acontece se o Alfred remover um campo que a pessoa está editando?
- E se a pessoa alterar um campo que o Alfred também alterou, mas ambos terminarem com o mesmo valor?
- Como tratar alterações de listas, que possuem operações `add` e `remove`?
- Como preservar o rascunho se a linha desaparecer?

\- Como verificar ou medir:

&#x20; Criar testes com alterações concorrentes em campos diferentes, no mesmo campo, em listas e em valores vazios.

&#x20; Testar também o cenário de alterar e restaurar o valor original.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; Uma mesclagem por igualdade de valores pode esconder intenção.

&#x20; Resolver mantendo o conjunto de campos tocados pelo usuário, independentemente do valor final.

&#x20; Autocrítica: isso não resolve conflitos semânticos, como duas pessoas alterando a categoria de um produto para valores diferentes. Nesses casos, a escolha humana continua necessária.

\- Ferramenta, API ou fonte: `divergence` e `fields` atuais do incisa (S-03); modelo de três vias.

## PC-07 — A identidade da linha sem nome

- Posição: discordo da classificação como resolvido.
- Cena de uso: estou editando a linha 437 de um CSV sem `@document-title`. O Alfred insere uma linha na posição 20. Minha linha agora está na posição 438.
- O que mudar:

&#x20; A decisão de recusar a mesclagem quando o número de linhas muda é prudente, mas não resolve a identidade.

&#x20; Há outro cenário:

1. O tabularium lê a linha 437.
2. Outra aplicação altera uma linha anterior.
3. A linha original passa a ocupar a posição 438.
4. O número total de linhas permanece igual porque outra linha foi removida.
5. O tabularium tenta localizar a linha pelo caminho e posição antigos.

&#x20; O fato de o número de linhas permanecer igual não prova que a identidade foi preservada.

&#x20; Recomendo uma regra adicional:

Para linhas sem nome, qualquer alteração externa que possa afetar a posição invalida a identidade posicional, mesmo quando a quantidade total de linhas não muda.

&#x20; O rascunho deve permanecer disponível, mas a pessoa precisa localizar novamente o registro.

&#x20; Não tentaria encontrar automaticamente uma linha apenas porque seu conteúdo parece igual. Duas linhas podem ser perfeitamente idênticas.

&#x20; A solução definitiva, se o ecossistema vier a precisar, seria o incisa oferecer uma identidade estável de linha independente do nome. Mas isso não deve ser inventado pelo tabularium.

\- Perguntas que este item levanta:

- Uma linha sem nome pode ser considerada editável com segurança depois de uma alteração estrutural externa?
- Como distinguir duas linhas com conteúdo idêntico?
- O hash da linha identifica a linha ou apenas seu conteúdo?
- A inserção e remoção simultâneas podem preservar a quantidade de linhas e alterar completamente as posições?

\- Como verificar ou medir:

&#x20; Testar inserção e remoção em posições diferentes, mantendo a quantidade total de linhas constante.

&#x20; Criar linhas duplicadas e tentar editar uma delas após a releitura.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; O número de linhas é uma evidência estrutural insuficiente.

&#x20; Recomendo que a identidade posicional seja considerada inválida após qualquer mudança externa de estrutura cuja posição não possa ser comprovadamente preservada.

\- Ferramenta, API ou fonte: `ref`, hash de linha e `record.query`; a possibilidade de identidade estável depende de uma futura capacidade do incisa.

## DEC-19 e GRD-06 — A coluna de intenção

- Posição: concordo com ressalvas. Há um risco semântico que não foi resolvido.
- Cena de uso: crio uma coluna chamada `status`, ainda vazia. A grade mostra essa coluna e começo a montar filtros e fórmulas. No dia seguinte, o Alfred cria uma coluna `status`, mas com outro significado.
- O que mudar:

&#x20; A decisão atual considera materializada a coluna externa que possui o mesmo nome.

&#x20; Isso pode ser perigoso.

&#x20; Exemplo:

- Minha intenção: `status` = situação do pagamento.
- Coluna criada pelo Alfred: `status` = estado de processamento interno.

&#x20; Os nomes coincidem, mas a semântica não.

&#x20; A coluna pode ser incorporada automaticamente e todas as vistas e fórmulas passarão a apontar para um dado diferente daquele que a pessoa pretendia.

Minha recomendação: separar descoberta de adoção.

&#x20; Estados:

1. Pendente: coluna apenas na configuração.
2. Candidata à materialização: apareceu uma coluna externa com o mesmo nome.
3. Materializada: a pessoa confirmou a associação.
4. Em conflito: houve renomeação, remoção ou incompatibilidade.
5. Órfã: a coluna não existe mais.

&#x20; A confirmação deve mostrar uma amostra dos valores existentes.

&#x20; Exemplo:

`status`

- vazio: 12 linhas.
- aberto: 83 linhas.
- fechado: 15 linhas.

&#x20; A pessoa decide se aquela coluna corresponde à sua intenção.

&#x20; Eu não usaria o tipo inferido como prova de identidade. Duas colunas diferentes podem ter exatamente o mesmo tipo.

\- Perguntas que este item levanta:

- Uma coluna criada pelo Alfred com o mesmo nome deve ser adotada automaticamente?
- O que acontece se a pessoa mudar o nome da intenção antes da materialização?
- E se a coluna externa for criada e preenchida enquanto a grade está aberta?
- Uma coluna materializada pode voltar a ser pendente?
- Como distinguir a mesma coluna renomeada de uma coluna nova com nome coincidente?

\- Como verificar ou medir:

&#x20; Testar materialização por outro programa, coincidência de nome, alteração de tipo, renomeação e criação concorrente.

&#x20; Verificar se as fórmulas e vistas continuam apontando para a coluna semanticamente esperada.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A confirmação humana adiciona uma etapa e pode incomodar quando a materialização é legítima.

&#x20; Uma alternativa futura seria o incisa fornecer um identificador estrutural de coluna. Enquanto isso não existir, considero a confirmação mais segura do que a adoção silenciosa.

\- Ferramenta, API ou fonte: `collection.fields`, `record.query`, `data.json` e GRD-11.

## DEC-10 e DEC-30 — A ordem lembrada

- Posição: concordo com ressalvas.
- Cena de uso: organizo meus livros por prioridade, colocando os que preciso ler primeiro no topo. O Alfred acrescenta um livro novo e a grade continua exibindo a ordem que configurei.
- O que mudar:

&#x20; A ordem lembrada é uma boa solução, mas a configuração precisa distinguir duas coisas:

- Regra de ordenação.
- Resultado da última ordenação.

&#x20; Eu manteria somente a regra como configuração persistente. O resultado é sempre derivado dos dados atuais.

&#x20; A pessoa pode interpretar uma posição lembrada como posição real no arquivo. Isso precisa ficar explícito.

&#x20; Outro risco é a coluna usada para ordenar desaparecer.

&#x20; A decisão de retornar à ordem do arquivo é adequada, mas eu acrescentaria um estado visível de ordenação inválida.

Não removeria silenciosamente a regra original. Ela precisa permanecer disponível para a pessoa corrigir.

&#x20; Também testaria listas de valores:

`alta, média, baixa`

O que acontece com uma célula contendo `urgente`, valor que não existe na lista?

&#x20; Minha recomendação: valores não classificados aparecem num grupo final, com indicação de valor fora da ordem configurada.

\- Perguntas que este item levanta:

- Uma nova linha do Alfred aparece em qual posição?
- Como ordenar valores ausentes?
- Como tratar diferenças de acentuação?
- O que acontece com uma lista de valores que deixa de contemplar um valor existente?
- Como distinguir ordem da vista e ordem física do CSV?

\- Como verificar ou medir:

&#x20; Testar inserção, exclusão, renomeação, valores inesperados e alterações externas em colunas utilizadas pela ordenação.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A ordem pode aparentar estabilidade mesmo quando a regra está quebrada.

&#x20; Recomendo um indicador persistente de ordenação ativa, com indicação explícita quando ela não puder ser aplicada.

\- Ferramenta, API ou fonte: configuração da vista, ordenação local e `record.query` para testes de equivalência quando aplicável.

## DEC-20 e GRD-09 — O LibreOffice aberto

- Posição: concordo com a política conservadora, mas discordo de tratar a existência do `.~lock` como prova suficiente.
- Cena de uso: abro um CSV no LibreOffice, altero várias células e deixo a janela aberta. No Obsidian, a grade está aberta e alguém tenta editar.
- O que mudar:

O arquivo `.~lock` é um bom sinal, mas precisa ser tratado como evidência, não como trava infalível.

&#x20; Existem situações problemáticas:

1. O LibreOffice fecha inesperadamente.
2. O arquivo de lock permanece.
3. O usuário abre novamente o CSV.
4. O tabularium continua em somente leitura.

&#x20; O inverso também merece atenção:

1. O LibreOffice abre o arquivo.
2. O lock ainda não está visível para o tabularium.
3. A grade permite editar.
4. O LibreOffice salva.

&#x20; A existência de um lock também não prova que todas as alterações foram salvas.

Minha recomendação: preservar a DEC-31, mas considerar o lock um mecanismo de prevenção conservadora, nunca uma garantia de exclusividade.

&#x20; Acrescentaria uma verificação do estado do arquivo antes de cada gravação, sem substituir as proteções do incisa.

&#x20; O aviso de somente leitura deve explicar que o arquivo pode estar sendo editado por outro programa, sem afirmar que o LibreOffice está necessariamente ativo se só houver um arquivo de lock antigo.

\- Perguntas que este item levanta:

- Como identificar um lock obsoleto?
- Como distinguir lock de uma sessão ativa de lock abandonado?
- O que acontece se o LibreOffice estiver aberto em outra máquina?
- O que acontece se o usuário salvar o arquivo enquanto a grade está em somente leitura?
- A grade pode voltar automaticamente ao modo de edição depois que o lock desaparecer?

\- Como verificar ou medir:

&#x20; Testar abertura e fechamento normal, encerramento forçado, lock residual e salvamento durante a abertura da grade.

&#x20; Repetir com LibreOffice em Flatpak e com sincronização ativa.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; Um lock residual pode bloquear o trabalho por tempo indeterminado.

&#x20; Recomendo um comando de diagnóstico que mostre a localização do lock, sua informação disponível e o motivo do bloqueio.

&#x20; Não removeria automaticamente um lock que parece antigo: a decisão de liberar a edição deve ser conservadora.

\- Ferramenta, API ou fonte: arquivo `.~lock`, comportamento do LibreOffice e `TFile.stat`. Semântica de lock e identificação de sessão: verificar.

## SIN-05 — Undo e reversão

- Posição: concordo com ressalvas.
- Cena de uso: altero uma célula, o Alfred grava outra linha e pressiono Ctrl+Z. O incisa recusa porque o undo é uma pilha por arquivo.
- O que mudar:

&#x20; A distinção entre desfazer e reverter está correta.

&#x20; Acrescentaria uma proteção: a reversão deve verificar não apenas se a linha ainda existe, mas também se os campos que serão revertidos não foram modificados posteriormente.

&#x20; Não é aceitável restaurar automaticamente uma célula que o Alfred alterou depois.

&#x20; Recomendo que a prévia da reversão apresente o estado atual, o estado pretendido e a origem de cada valor.

\- Perguntas que este item levanta:

- O que acontece quando o Alfred modifica apenas uma das células que a operação original alterou?
- A reversão pode ser parcial?
- Como a pessoa distingue uma reversão bem-sucedida de uma reversão parcialmente recusada?

\- Como verificar ou medir:

&#x20; Executar operações intercaladas do tabularium e Alfred, com alterações nas mesmas linhas e em campos diferentes.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A reversão pode produzir uma mistura de valores que nunca existiu como estado completo.

&#x20; Recomendo que a prévia identifique cada campo individualmente e que uma operação com recusas não seja apresentada como reversão integral.

\- Ferramenta, API ou fonte: `op.undo`, `op.redo`, `op.history`, `authorship` e `record.edit`.

## DEC-17 e ARQ-05 — O lote

- Posição: concordo com a regra de tudo ou nada. Considero a implementação do lote uma das dependências mais importantes do projeto.
- Cena de uso: copio 500 células do LibreOffice. A prévia está correta. Pressiono Enter. A célula 437 contém um valor incompatível com o tipo da coluna. Não quero descobrir depois que as primeiras 436 células foram gravadas e as outras não.
- O que mudar:

&#x20; Minha recomendação é tratar o lote como uma transação indivisível no incisa.

&#x20; A operação deve possuir:

- Um `request_id`.
- Um conjunto completo de alterações.
- Hashes e condições de consistência.
- Validação de todas as células.
- Uma única decisão de commit.
- Um único registro de histórico.
- Uma única operação de undo.

O que a pessoa deve ver quando a célula 437 for recusada:



Lote recusado

Não gravado

# 437 / 500

Célula que apresentou a primeira recusa

Motivo

O valor não corresponde ao tipo aceito pela coluna `preço`.

Resultado da operação

Células solicitadas

500

Células validadas antes da recusa

436

Células gravadas

0

Alterações parciais

Nenhuma

Ação disponível

Corrigir a célula 437 e reapresentar o lote.

&#x20; A prévia deve permitir navegar diretamente até a célula recusada.

&#x20; Não deve transformar as primeiras 436 células em uma operação independente.

Um detalhe crítico: o `dry_run` não pode ser considerado autorização para gravar. Entre a prévia e o commit, o arquivo pode mudar.

&#x20; O incisa precisa refazer as verificações no momento da gravação.

&#x20; Se o pedido for recusado, o resultado precisa identificar o motivo e garantir que nenhuma alteração tenha sido aplicada.

Se houver timeout ou perda de resposta, o tabularium consulta `request.status` usando o mesmo `request_id`. Não pode simplesmente enviar outro pedido com identificador novo.

\- Perguntas que este item levanta:

- O incisa garante atomicidade inclusive quando ocorre uma falha durante a substituição do arquivo?
- O lote pode conter alterações em várias linhas e colunas com dependências entre elas?
- Como o incisa informa todas as células inválidas ou somente a primeira?
- Se a célula 437 falhar, a prévia pode continuar mostrando os problemas das células 438 a 500?
- O que acontece se o arquivo mudar depois do `dry_run`, mas antes do commit?
- Como garantir que um pedido repetido após perda de resposta não seja aplicado duas vezes?

\- Como verificar ou medir:

&#x20; Criar testes com lotes de 50, 200, 500 e 2.000 células.

&#x20; Injetar recusas nas posições 1, 437 e 500.

Testar também interrupção do processo, timeout, perda da resposta e alteração externa entre `dry_run` e commit.

&#x20; Após cada tentativa, comparar o estado integral do CSV e o histórico do incisa.

&#x20; O critério de aprovação é simples: ou todas as alterações são confirmadas, ou nenhuma é aplicada.

\- Pontos fracos ou cegos ainda não registrados, com a resolução:

&#x20; A atomicidade do lote não pode ser simulada pelo tabularium mediante uma sequência de 500 gravações individuais.

&#x20; Isso produziria exatamente o problema que DEC-17 pretende evitar.

&#x20; É responsabilidade do incisa fornecer uma operação verdadeiramente atômica.

&#x20; Outra questão: o tamanho do lote pode gerar uma resposta JSON muito grande. Recomendo medir o transporte e evitar retornar dados desnecessários, sem comprometer a confirmação do resultado.

\- Ferramenta, API ou fonte: G-158, `dry_run`, `request.status`, `request_id` e histórico do incisa.

# Itens novos

## NOVO-1 — Perfil estatístico gratuito das colunas

\- Seção sugerida: 10 e 18, próximo de VAL-01 e GRA-15.

\- Descrição:

&#x20; Há uma oportunidade que considero particularmente interessante: o tabularium já precisa percorrer todos os valores de uma coluna para inferir seu tipo.

&#x20; Esse mesmo percurso pode produzir um pequeno perfil estatístico, sem uma nova leitura do incisa.

&#x20; Minha proposta:

| Informação            | Exemplo |
| --------------------- | ------- |
| Total de linhas       | 30.000  |
| Valores preenchidos   | 28.400  |
| Valores vazios        | 1.600   |
| Tipo inferido         | Número  |
| Tipo corrigido        | Não     |
| Valores incompatíveis | 0       |
| Menor valor           | 0,50    |
| Maior valor           | 850,00  |

&#x20; Para uma coluna textual, o perfil poderia mostrar a quantidade de valores distintos, desde que calculá-la não comprometa a memória.

&#x20; O ponto interessante é que isso abre espaço para um recurso de qualidade de dados:

- Detectar colunas quase totalmente vazias.
- Identificar valores que destoam do tipo predominante.
- Descobrir colunas com preenchimento irregular.
- Identificar possíveis problemas de importação.
- Ajudar a pessoa a decidir se precisa corrigir o tipo inferido.

&#x20; Não seria uma ferramenta de domínio. Seria uma consequência da leitura e da inferência já existentes.

Vem de graça: o primeiro perfil, com contagens e limites, aproveita o percurso que já acontece durante a inferência.

\- Cena de uso:

Recebo um CSV de 30 mil registros. Uma coluna deveria conter preços, mas alguns registros possuem `desconhecido`, `N/A` ou valores vazios.

&#x20; Em vez de descobrir isso apenas quando uma fórmula falha, consigo enxergar a qualidade da coluna antes de trabalhar.

\- Como verificar ou medir:

&#x20; Comparar o tempo da inferência atual com o tempo da inferência acrescida das estatísticas.

&#x20; Medir memória adicional em 30 mil linhas e em arquivos maiores.

&#x20; Não manter uma estrutura completa de valores distintos por padrão. Começar com contadores e limites, acrescentando cardinalidade somente se houver ganho demonstrável.

\- Autocrítica (fracos, cegos, resolução):

&#x20; O perfil pode induzir interpretações erradas.

&#x20; Uma coluna com 99% de números e 1% de identificadores textuais pode ser intencional.

&#x20; Não classificar valores como erros de negócio. Apresentar somente estatísticas descritivas e incompatibilidades com o tipo inferido.

&#x20; Outro problema é que a inferência atual percorre todos os valores, o que pode tornar a operação mais cara em colunas complexas. Medir antes de ampliar.

## NOVO-2 — O contrato de atomicidade e os estados de operação

\- Seção sugerida: 8, 9 e 19, relacionado a ARQ-05 e DEC-17.

\- Descrição:

&#x20; Existe uma distinção que o documento deveria formalizar: uma operação pode estar em quatro estados diferentes para o tabularium.

1. Preparada.
2. Enviada.
3. Confirmada.
4. Resultado desconhecido.

&#x20; O quarto estado é especialmente importante.

&#x20; Imagine que o incisa grave corretamente as 500 células, mas a resposta não chegue ao plugin.

&#x20; A pessoa não sabe se o lote foi gravado.

&#x20; Se pressionar Enter novamente e o tabularium criar um novo pedido, pode duplicar a operação ou produzir outro resultado.

&#x20; Recomendo uma pequena máquina de estados:



\#chatgpt-mermaid-\_r_bk\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_bk\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_bk\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_bk\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_bk\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_bk\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_bk\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_bk\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_bk\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_bk\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_bk\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_bk\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_bk\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_bk\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_bk\_ p{margin:0;}#chatgpt-mermaid-\_r_bk\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_bk\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_bk\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_bk\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_bk\_ .label text,#chatgpt-mermaid-\_r_bk\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_bk\_ .node rect,#chatgpt-mermaid-\_r_bk\_ .node circle,#chatgpt-mermaid-\_r_bk\_ .node ellipse,#chatgpt-mermaid-\_r_bk\_ .node polygon,#chatgpt-mermaid-\_r_bk\_ .node path{fill:rgb(17, 40, 19);stroke:rgb(58, 132, 63);stroke-width:1px;}#chatgpt-mermaid-\_r_bk\_ .rough-node .label text,#chatgpt-mermaid-\_r_bk\_ .node .label text,#chatgpt-mermaid-\_r_bk\_ .image-shape .label,#chatgpt-mermaid-\_r_bk\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_bk\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_bk\_ .rough-node .label,#chatgpt-mermaid-\_r_bk\_ .node .label,#chatgpt-mermaid-\_r_bk\_ .image-shape .label,#chatgpt-mermaid-\_r_bk\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_bk\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_bk\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_bk\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_bk\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_bk\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_bk\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_bk\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_bk\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_bk\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_bk\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_bk\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_bk\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_bk\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_bk\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_bk\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_bk\_ .icon-shape,#chatgpt-mermaid-\_r_bk\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_bk\_ .icon-shape p,#chatgpt-mermaid-\_r_bk\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_bk\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_bk\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_bk\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_bk\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_bk\_ .node .neo-node{stroke:rgb(58, 132, 63);}#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_bk\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_bk\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].node .neo-line path{stroke:rgb(58, 132, 63);filter:none;}#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_bk\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_bk\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_bk\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_bk\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_bk\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(140, 223, 173);}#chatgpt-mermaid-\_r_bk\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(140, 223, 173);}#chatgpt-mermaid-\_r_bk\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_bk\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_bk\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(2, 28, 12);stroke:rgb(26, 75, 45);stroke-width:1px;}#chatgpt-mermaid-\_r_bk\_ .node rect,#chatgpt-mermaid-\_r_bk\_ .node circle,#chatgpt-mermaid-\_r_bk\_ .node ellipse,#chatgpt-mermaid-\_r_bk\_ .node polygon,#chatgpt-mermaid-\_r_bk\_ .node path{fill:rgb(0, 55, 22);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_bk\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_bk\_ .mermaid-decision .label-container{fill:rgb(2, 28, 12);stroke:rgb(26, 75, 45);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_bk\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_bk\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_bk\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}Lote preparadoPrévia validadaPedido enviadoResposta recebida?ResultadoAtualizar gradeManter rascunhoResultado desconhecidoConsultar request.statusOperação executada?SimCommittedRecusadoNãoSimNãoAinda desconhecido

&#x20; A operação desconhecida não pode ser apresentada como falha nem como sucesso.

&#x20; Ela precisa permanecer identificável até que seu resultado seja conhecido.

Vem de graça: o contrato já possui `request_id`, `request.status` e `dry_run`. O tabularium pode transformar essas capacidades em uma experiência de operação recuperável sem inventar um sistema de transações próprio.

\- Cena de uso:

&#x20; Envio um lote, a interface fica aguardando e ocorre um problema de comunicação. Fecho a janela, reabro o CSV e preciso saber se aquele pedido foi confirmado.

\- Como verificar ou medir:

&#x20; Simular perda da resposta depois do commit, antes do commit e durante a execução.

&#x20; Fechar e reabrir a vista enquanto existe uma operação desconhecida.

&#x20; Confirmar que o mesmo pedido não é executado duas vezes.

\- Autocrítica (fracos, cegos, resolução):

&#x20; Manter operações pendentes pode acrescentar complexidade ao armazenamento local.

&#x20; Não criaria um banco de dados de operações. Manteria apenas os identificadores e estados necessários para recuperar pedidos cujo resultado ainda não foi confirmado.

&#x20; Também não confundiria essa recuperação com o rascunho de edição. São estados diferentes e precisam continuar separados, conforme R-01.

## NOVO-3 — A procedência da leitura compartilhada

\- Seção sugerida: 4, 8, 12 e 18, relacionado a R-01, R-05, VIS-05 e GRA-12.

\- Descrição:

&#x20; Hoje o documento fala em leitura em memória, hashes, horário e atualização externa.

Eu acrescentaria uma propriedade explícita à leitura compartilhada: identidade da versão observada.

&#x20; Cada leitura teria um identificador interno associado a:

- Arquivo.
- Cabeçalho observado.
- Estado de leitura.
- Momento da leitura.
- Geração da coleção.
- Hashes disponíveis.
- Estado de atualização.

&#x20; Não é necessário guardar uma cópia adicional do CSV.

&#x20; É uma identificação do contexto sobre o qual a grade está trabalhando.

&#x20; Isso resolveria um problema que atravessa vários itens:

- Uma fórmula precisa saber de qual leitura veio.
- Um resumo precisa saber qual leitura utilizou.
- Uma prévia precisa saber se está desatualizada.
- Uma segunda vista precisa saber se compartilha a mesma versão.
- Um rascunho precisa saber contra qual versão foi criado.

\- Cena de uso:

&#x20; Tenho três painéis abertos, todos utilizando o mesmo CSV. Uma atualização externa chega. Preciso saber quais resultados pertencem à versão anterior e quais já pertencem à nova.

\- Como verificar ou medir:

&#x20; Abrir três vistas, provocar alterações externas e verificar se todas as operações e resultados identificam corretamente sua geração.

\- Autocrítica (fracos, cegos, resolução):

&#x20; Isso pode parecer uma versão de controle de versão própria.

&#x20; Não é essa a intenção. Não deve manter snapshots completos, histórico paralelo ou cópias de arquivos.

&#x20; Deve ser apenas uma identidade interna de leitura, descartável quando a leitura é substituída.

# Top 3

1\. R-03 / G-166 — A gravação de uma coluna que mudou de significado.

É o risco mais grave de corrupção silenciosa já demonstrado pela S-10. Uma operação pode ser aceita pelo incisa e recriar uma coluna que foi removida ou renomeada. A validação do cabeçalho precisa ser uma condição obrigatória dentro da operação protegida do incisa.

2\. SIN-04 — O Syncthing e a falsa sensação de segurança.

A ausência de um arquivo `sync-conflict` não prova que as duas máquinas estão sincronizadas. O hash protege o estado local observado, não o estado de outra máquina que ainda não chegou. É necessário documentar claramente essa limitação e impedir que uma gravação local seja apresentada como sincronização concluída.

3\. DEC-17 / G-158 — A atomicidade do lote.

Uma colagem de 500 células não pode resultar em 436 células gravadas e 64 recusadas. O incisa precisa garantir tudo ou nada, inclusive diante de interrupções, timeouts e respostas perdidas.

# 3 perguntas para o autor

Estas são decisões de comportamento que considero ainda não respondidas pelas decisões de negócio existentes.

1\. Coluna de intenção: quando o Alfred criar uma coluna com o mesmo nome de uma coluna de intenção pendente, você quer que o tabularium a adote automaticamente ou que peça confirmação mostrando os valores existentes? Minha recomendação é confirmação.

2\. Sincronização: quando o usuário estiver offline, mas o arquivo local estiver íntegro e sem conflito conhecido, você considera aceitável permitir edição, sabendo que outra máquina pode ter uma versão mais recente ainda não recebida? Minha recomendação é permitir, mas deixar explícito que a proteção é local e não distribuída.

3\. Linha sem nome: quando uma alteração externa invalidar a posição de uma linha sem `@document-title`, você prefere que o tabularium preserve o rascunho e obrigue a pessoa a localizar novamente o registro, mesmo que exista uma única linha com conteúdo aparentemente igual? Minha recomendação é não associar automaticamente.

Conclusão técnica: eu não aumentaria a arquitetura do tabularium agora. Não introduziria banco de dados, serviço residente, sincronização própria ou sistema de versionamento.

Investiria primeiro em três coisas: identidade e validade da leitura, integração rigorosa com o contrato do incisa e uma grade que nunca apresente como atual algo que já não consegue provar que está atual.

O tabularium não precisa impedir todas as mudanças externas. Precisa impedir que uma mudança externa desconhecida seja confundida com uma situação segura.

Referências ao documento revisado:

- Regras e contrato:&#x20;

  tabularium-diario-de-decisoes(1).md

- Ambiente e desempenho:&#x20;

  tabularium-diario-de-decisoes(1).md

- Arquitetura e grade:&#x20;

  tabularium-diario-de-decisoes(1).md

- Fórmulas e vistas:&#x20;

  tabularium-diario-de-decisoes(1).md

- Sincronização, pontos cegos e ferramentas disponíveis:&#x20;

  tabularium-diario-de-decisoes(1).md
