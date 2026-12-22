# Manual das fórmulas do tabulae

O tabulae calcula colunas a partir das outras, como uma planilha: um total por linha, um prazo entre duas datas, uma busca num outro CSV, uma soma no pé da coluna. As fórmulas seguem a escrita e os resultados do LibreOffice Calc. Quem já usou uma planilha reconhece quase tudo.

**Os exemplos** usam dois CSVs inventados:

`Pedidos.csv`

| data | produto | categoria | preço | quantidade | entrega |
|---|---|---|---|---|---|
| 2026-01-31 | Caneta | papelaria | 2.5 | 10 | 2026-02-03 |
| 2026-03-15 | Caderno | papelaria | 12 | 3 | |
| 2026-03-20 | Grampeador | escritório | 30 | 1 | 2026-03-29 |

`Preços.csv`

| produto | custo |
|---|---|
| Caneta | 1.5 |
| Caderno | 8 |
| Grampeador | 22 |

---

## 1. A ideia

Uma **coluna de fórmula** tem uma fórmula só, que vale para todas as linhas. Cada linha mostra o resultado com os valores dela. É o modelo das fórmulas do Bases do Obsidian e das tabelas do Excel, não o de uma planilha solta: não existe fórmula numa célula avulsa.

- **A fórmula não vai para o CSV.** Ela fica na configuração do tabulae, ao lado das visualizações. O arquivo continua com os dados que você digitou, e outro programa que abrir o CSV não vê a coluna de fórmula.
- **O resultado se recalcula sozinho.** Ao mudar um valor, ao colar ou ao apagar uma linha, a coluna se refaz.
- **Um `=` digitado numa célula comum é texto.** O CSV guarda `=2+2` como está, e o tabulae não o calcula.

A coluna de fórmula fica no fim das colunas e se move, se esconde e se alarga como as outras. Ela entra no filtro, na ordenação e no agrupamento pelo valor mostrado.

---

## 2. Criar, editar e apagar

| Para | Como |
|---|---|
| **Criar** | No menu de uma coluna (clique direito no cabeçalho), **Nova coluna de fórmula…**. Também pelo comando de mesmo nome, ou em **Propriedades → Adicionar fórmula**. O tabulae pede primeiro a fórmula, depois o nome da coluna. |
| **Criar, pelo atalho** | Em **Inserir coluna**, comece o nome com `=`: `=[@preço]*[@quantidade]` abre a fórmula já escrita. |
| **Editar** | Enter numa célula da coluna de fórmula, ou **Editar a fórmula da coluna** no menu da coluna. |
| **Confirmar** | O botão **Aplicar**, ou Ctrl+Enter (Cmd+Enter no Mac). A caixa aceita várias linhas, então o Enter sozinho quebra a linha. |
| **Apagar** | **Apagar coluna** no menu da coluna. O aviso mostra a fórmula, para você copiá-la se quiser. |

O `=` do começo é opcional na caixa: `[@preço]*2` e `=[@preço]*2` são a mesma fórmula.

Uma fórmula com uma função que o tabulae não calcula é recusada na hora, com o nome da função. O nome do cabeçalho mostra a fórmula ao passar o mouse.

**Se o arquivo ganhar uma coluna com o mesmo nome** de uma coluna de fórmula, a coluna do arquivo vence, e a fórmula deixa de aparecer.

---

## 3. Como se escreve

### 3.1 O básico

```
=[@preço]*[@quantidade]
```

| Peça | Escrita | Exemplo |
|---|---|---|
| Separador de argumentos | **ponto e vírgula** | `SE([@quantidade]>5;"muito";"pouco")` |
| Número com decimal | vírgula ou ponto | `[@preço]*1,1` ou `[@preço]*1.1` |
| Texto | entre aspas duplas; aspas dentro do texto se dobram | `"papelaria"`, `"Diz ""oi"""` |
| Nome de função | em português ou em inglês, em maiúsculas ou minúsculas | `SOMA`, `soma`, `SUM` |
| Verdadeiro e falso | o resultado de uma comparação | `[@quantidade]>2` |

A fórmula é guardada numa forma única, a do arquivo do LibreOffice (`SUM`, ponto decimal). Por isso ela sempre volta na língua da interface ao ser aberta para edição: quem digitou `SUM` a revê como `SOMA`, e `1.1` como `1,1`.

### 3.2 Os operadores

| Operador | Faz | Exemplo | Resultado (1ª linha) |
|---|---|---|---|
| `+` `-` `*` `/` | as quatro contas | `[@preço]*[@quantidade]` | `25` |
| `^` | potência | `[@quantidade]^2` | `100` |
| `%` | por cento | `[@quantidade]*10%` | `1` |
| `&` | junta textos | `[@produto]&" ("&[@categoria]&")"` | `Caneta (papelaria)` |
| `=` `<>` | igual, diferente | `[@categoria]="papelaria"` | `VERDADEIRO` |
| `<` `>` `<=` `>=` | compara números e datas | `[@preço]>=10` | `FALSO` |

A comparação de textos não distingue maiúsculas de minúsculas: `"Ana"="ana"` é `VERDADEIRO`, como no LibreOffice.

### 3.3 As referências às colunas

Dentro de uma fórmula, uma coluna é citada pelo **nome entre colchetes**, nunca por uma letra como `B2`.

| Escrita | O que é | Exemplo |
|---|---|---|
| `[@coluna]` | o valor **desta linha** | `[@preço]*[@quantidade]` |
| `[coluna]` | a **coluna inteira**, todas as linhas do arquivo | `SOMA([quantidade])` |
| `[@[nome]]`, `[[nome]]` | a forma longa, para o nome que tem `[`, `]` ou `@`, ou espaço no começo ou no fim | `[@[código @loja]]` |
| `Outro[coluna]` | a coluna inteira de outro CSV (seção 8) | `SOMA(Preços[custo])` |

- O nome com espaço comum dispensa a forma longa: `[@preço unitário]` funciona.
- O nome é **exato**: `[@Preço]` e `[@preço]` são colunas diferentes.
- Uma fórmula pode citar **outra coluna de fórmula**: com `total` = `[@preço]*[@quantidade]`, a coluna `faixa` pode usar `[@total]`.
- `[coluna]` sempre olha **todas** as linhas do arquivo, também as que o filtro esconde. Para contar só as visíveis, use o `SUBTOTAL` no rodapé (seção 7).

**Renomear uma coluna pelo tabulae** reescreve as fórmulas que a citam, também as de outros CSVs. Se uma coluna some do arquivo (renomeada ou apagada fora do tabulae), o tabulae avisa e oferece apontar as fórmulas para outra coluna.

---

## 4. O que entra na conta e o que aparece na célula

### 4.1 Como o valor do CSV entra

O CSV é só texto. O tabulae decide o tipo de cada valor por uma regra fixa e nunca adivinha.

| No CSV | Entra como | Observação |
|---|---|---|
| vazio | célula vazia | numa conta, vale 0 |
| `12`, `-3`, `2.5` | número | só algarismos, com sinal de menos e ponto decimal opcionais |
| `2026-03-15` | data | só no formato AAAA-MM-DD |
| qualquer outra coisa | texto | `R$ 5`, `2,5`, `1.000`, `+5`, `15/03/2026`, `TRUE`, `=2+2` |

Por isso:

- `[@valor]*2` com `R$ 5` no CSV dá `#VALUE!`. Grave o número puro, `5`, e mostre a moeda no nome da coluna.
- Uma data como `15/03/2026` é texto e não entra em conta de datas. Grave `2026-03-15`.
- O texto `TRUE` do CSV não vira verdadeiro: numa conta, dá `#VALUE!`.
- O vazio numa conta vale 0: `[@preço]*2` numa linha sem preço dá `0`, e `[@entrega]-[@data]` com a entrega vazia dá um número negativo grande. Para deixar a célula vazia, pergunte antes: `SE(ÉCÉL.VAZIA([@entrega]);"";[@entrega]-[@data])`.

### 4.2 O que a célula mostra

| Resultado | Aparece como | Exemplo |
|---|---|---|
| Número | com ponto decimal e até 15 algarismos significativos | `27.5`, `0.333333333333333` |
| Data | AAAA-MM-DD | `2026-03-02` |
| Verdadeiro, falso | `VERDADEIRO`, `FALSO` | |
| Texto | como saiu da conta | `Caneta (papelaria)` |
| Erro | o código do LibreOffice | `#DIV/0!` (seção 10) |

O número aparece com **ponto**, como o CSV guarda, e não com a vírgula do português: assim a tela não mistura `2.5` de um valor digitado com `12,5` de um calculado. A vírgula é aceita só dentro da fórmula.

**O valor completo:** a tela arredonda em 15 algarismos. O comando **Valor completo da fórmula** (no menu da célula ou na paleta) mostra o número inteiro do cálculo e, numa data, o número de série dela.

Uma data é, por baixo, um número de dias, como em toda planilha. Somar um número a uma data dá outra data (`[@data]+30`), e subtrair duas datas dá os dias entre elas (`[@entrega]-[@data]` = `3`).

---

## 5. As funções

O tabulae calcula um conjunto fechado de funções, todas conferidas contra o LibreOffice. Cada uma tem o nome em português e o nome em inglês; as duas formas são aceitas.

### 5.1 Contas

| Função | Inglês | Para quê | Exemplo | Resultado |
|---|---|---|---|---|
| `SOMA(…)` | `SUM` | soma | `SOMA([quantidade])` | `14` |
| `MÉDIA(…)` | `AVERAGE` | média | `MÉDIA([preço])` | `14.8333333333333` |
| `MED(…)` | `MEDIAN` | mediana | `MED([preço])` | `12` |
| `MÍNIMO(…)`, `MÁXIMO(…)` | `MIN`, `MAX` | menor, maior | `MÍNIMO([preço])` | `2.5` |
| `ARRED(n;casas)` | `ROUND` | arredonda | `ARRED(1/3;2)` | `0.33` |
| `ARREDONDAR.PARA.CIMA(n;casas)` | `ROUNDUP` | arredonda para cima | `ARREDONDAR.PARA.CIMA([@preço];0)` | `3` |
| `ARREDONDAR.PARA.BAIXO(n;casas)` | `ROUNDDOWN` | arredonda para baixo | `ARREDONDAR.PARA.BAIXO([@preço]*1,37;1)` | `3.4` |
| `INT(n)` | `INT` | a parte inteira (para baixo) | `INT([@preço])` | `2` |
| `ABS(n)` | `ABS` | sem o sinal | `ABS(-4)` | `4` |
| `MOD(n;divisor)` | `MOD` | o resto da divisão | `MOD([@quantidade];2)` | `0` |
| `POTÊNCIA(n;exp)` | `POWER` | potência | `POTÊNCIA([@quantidade];2)` | `100` |
| `RAIZ(n)` | `SQRT` | raiz quadrada | `RAIZ(9)` | `3` |
| `SOMARPRODUTO(…)` | `SUMPRODUCT` | soma dos produtos; também soma com condição | `SOMARPRODUTO(([categoria]="papelaria")*[quantidade])` | `13` |

### 5.2 Contar

| Função | Inglês | Conta | Exemplo | Resultado |
|---|---|---|---|---|
| `CONT.NÚM(…)` | `COUNT` | os números | `CONT.NÚM([preço])` | `3` |
| `CONT.VALORES(…)` | `COUNTA` | os não vazios | `CONT.VALORES([entrega])` | `2` |
| `CONTAR.VAZIO(…)` | `COUNTBLANK` | os vazios | `CONTAR.VAZIO([entrega])` | `1` |

### 5.3 Com condição

| Função | Inglês | Para quê | Exemplo | Resultado |
|---|---|---|---|---|
| `SOMASE(onde;critério;somar)` | `SUMIF` | soma o que atende | `SOMASE([categoria];"papelaria";[quantidade])` | `13` |
| `CONT.SE(onde;critério)` | `COUNTIF` | conta o que atende | `CONT.SE([quantidade];">1")` | `2` |
| `MÉDIASE(onde;critério;média)` | `AVERAGEIF` | média do que atende | `MÉDIASE([categoria];"papelaria";[preço])` | `7.25` |

O critério é um valor (`"papelaria"`, `10`) ou uma comparação entre aspas (`">1"`, `"<>papelaria"`). Ele pode vir da própria linha: `SOMASE([categoria];[@categoria];[quantidade])` dá, em cada linha, o total da categoria dela.

### 5.4 Lógica

| Função | Inglês | Para quê | Exemplo |
|---|---|---|---|
| `SE(teste;se_sim;se_não)` | `IF` | escolhe entre dois resultados | `SE([@quantidade]>5;"atacado";"varejo")` |
| `SEERRO(conta;se_erro)` | `IFERROR` | troca um erro por outro valor | `SEERRO([@preço]/[@quantidade];0)` |
| `E(…)` | `AND` | todos verdadeiros | `E([@quantidade]>=3;[@categoria]="papelaria")` |
| `OU(…)` | `OR` | algum verdadeiro | `OU([@quantidade]>5;[@preço]>20)` |
| `NÃO(…)` | `NOT` | inverte | `NÃO([@quantidade]>2)` |
| `ÉCÉL.VAZIA(x)` | `ISBLANK` | vazio? | `ÉCÉL.VAZIA([@entrega])` |

`SE` dentro de `SE` faz faixas:

```
=SE([@total]>=30;"alta";SE([@total]>=20;"média";"baixa"))
```

### 5.5 Texto

| Função | Inglês | Para quê | Exemplo | Resultado |
|---|---|---|---|---|
| `CONCATENAR(…)` | `CONCATENATE` | junta (o mesmo que `&`) | `CONCATENAR([@produto];" x";[@quantidade])` | `Caneta x10` |
| `ESQUERDA(t;n)` | `LEFT` | os primeiros caracteres | `ESQUERDA([@produto];3)` | `Can` |
| `DIREITA(t;n)` | `RIGHT` | os últimos | `DIREITA([@produto];2)` | `ta` |
| `EXT.TEXTO(t;início;n)` | `MID` | um pedaço do meio | `EXT.TEXTO([@produto];2;3)` | `ane` |
| `NÚM.CARACT(t)` | `LEN` | o tamanho | `NÚM.CARACT([@produto])` | `6` |
| `MAIÚSCULA(t)`, `MINÚSCULA(t)` | `UPPER`, `LOWER` | troca a caixa | `MAIÚSCULA([@produto])` | `CANETA` |
| `ARRUMAR(t)` | `TRIM` | tira os espaços das pontas e os repetidos | `ARRUMAR("  a  b ")` | `a b` |

### 5.6 Datas

| Função | Inglês | Para quê | Exemplo | Resultado |
|---|---|---|---|---|
| `DATA(ano;mês;dia)` | `DATE` | monta uma data | `DATA(ANO([@data]);MÊS([@data])+1;1)` | `2026-02-01` |
| `ANO(d)`, `MÊS(d)`, `DIA(d)` | `YEAR`, `MONTH`, `DAY` | as partes | `MÊS([@data])` | `1` |
| `DIA.DA.SEMANA(d;tipo)` | `WEEKDAY` | o dia da semana | `DIA.DA.SEMANA([@data];2)` | `6` (sábado) |
| `DATAM(d;meses)` | `EDATE` | a mesma data, meses depois | `DATAM([@data];1)` | `2026-02-28` |
| `FIMMÊS(d;meses)` | `EOMONTH` | o último dia do mês | `FIMMÊS([@data];0)` | `2026-01-31` |

No `DIA.DA.SEMANA`, o tipo `1` (o padrão) conta de domingo = 1 a sábado = 7; o tipo `2`, de segunda = 1 a domingo = 7.

Para comparar com uma data fixa, use `DATA`: `[@data]>=DATA(2026;3;1)`. O texto `"2026-03-01"` numa comparação não é uma data no LibreOffice.

### 5.7 Busca

| Função | Inglês | Para quê |
|---|---|---|
| `PROCX(procurar;onde;devolver;se_não_achar)` | `XLOOKUP` | acha um valor numa coluna e devolve o da mesma posição em outra |
| `CORRESP(procurar;onde;0)` | `MATCH` | a posição do valor na coluna |
| `ÍNDICE(coluna;posição)` | `INDEX` | o valor que está numa posição |

```
=PROCX([@produto];Preços[produto];Preços[custo];0)
```

dá o custo do produto da linha, procurado em `Preços.csv`: `1.5` para a caneta. Sem o quarto argumento, o valor não achado dá `#N/A`.

`ÍNDICE(Preços[custo];CORRESP([@produto];Preços[produto];0))` faz a mesma busca, pela forma clássica. Não há `PROCV`: o `PROCX` faz tudo o que ele fazia, procurando em qualquer coluna.

### 5.8 Rodapé e imagem

- `SUBTOTAL(código;coluna)`: a conta só sobre as linhas visíveis, para o rodapé (seção 7).
- `IMAGEM(x)`: desenha uma imagem na célula (seção 9).

---

## 6. Receitas

Com os dados de `Pedidos.csv`:

| Coluna | Fórmula | Resultados |
|---|---|---|
| total | `=[@preço]*[@quantidade]` | `25`, `36`, `30` |
| faixa | `=SE([@total]>=30;"alta";SE([@total]>=20;"média";"baixa"))` | `média`, `alta`, `alta` |
| % do total | `=ARRED([@total]/SOMA([total])*100;1)` | `27.5`, `39.6`, `33` |
| total da categoria | `=SOMASE([categoria];[@categoria];[total])` | `61`, `61`, `30` |
| dias até a entrega | `=SE(ÉCÉL.VAZIA([@entrega]);"";[@entrega]-[@data])` | `3`, vazio, `9` |
| vencimento | `=[@data]+30` | `2026-03-02`, `2026-04-14`, `2026-04-19` |
| mês | `=ANO([@data])&"-"&MÊS([@data])` | `2026-1`, `2026-3`, `2026-3` |
| primeiro dia do mês seguinte | `=DATA(ANO([@data]);MÊS([@data])+1;1)` | `2026-02-01`, `2026-04-01`, `2026-04-01` |
| sigla | `=MAIÚSCULA(ESQUERDA([@produto];3))` | `CAN`, `CAD`, `GRA` |
| lote | `=SE(E([@quantidade]>=3;[@categoria]="papelaria");"sim";"não")` | `sim`, `sim`, `não` |
| lucro | `=[@total]-[@quantidade]*PROCX([@produto];Preços[produto];Preços[custo];0)` | `10`, `12`, `8` |

---

## 7. O rodapé e o resumo dos grupos

O **rodapé** é uma linha de contas no pé da grade, uma fórmula por coluna. Ele pertence à visualização: cada visualização tem o seu.

- **Pôr ou trocar:** menu da coluna → **Rodapé da coluna…**, ou o comando de mesmo nome. Deixar a caixa vazia tira o rodapé daquela coluna.
- **O que se escreve:** uma fórmula com colunas inteiras, como `=SOMA([total])` ou `=MÉDIA([preço])`. `[@coluna]` não faz sentido no rodapé e dá `#REF!`.
- **Vale para as colunas de fórmula também:** `=SOMA([total])`, com `total` sendo de fórmula.
- O rodapé de uma coluna pode calcular sobre outra: no pé de `produto`, `=CONT.VALORES([produto])` conta os pedidos.

### 7.1 SOMA ou SUBTOTAL

Como no LibreOffice com o filtro ligado:

- **`SOMA([total])` soma todas as linhas do arquivo**, também as que o filtro esconde.
- **`SUBTOTAL(9;[total])` soma só as linhas que a visualização mostra.**

Com um filtro que mostra só a caneta e o grampeador, `SOMA([total])` dá `91`, e `SUBTOTAL(9;[total])` dá `55`. As duas podem conviver: `=SUBTOTAL(9;[total])/SOMA([total])` dá a parte do total que está à vista.

O primeiro argumento do `SUBTOTAL` diz a conta:

| Código | Conta |
|---|---|
| `1` | média |
| `2` | conta os números |
| `3` | conta os não vazios |
| `4` | máximo |
| `5` | mínimo |
| `6` | produto |
| `7`, `8` | desvio padrão (amostra, população) |
| `9` | soma |
| `10`, `11` | variância (amostra, população) |

Os códigos de `101` a `111` dão o mesmo resultado que os de `1` a `11`.

### 7.2 O resumo de cada grupo

Com a visualização agrupada e um rodapé, cada cabeçalho de grupo mostra as contas do rodapé para aquele grupo: o `SUBTOTAL` calcula sobre as linhas do grupo, mesmo recolhido. A `SOMA` continua sobre o arquivo inteiro, então use o `SUBTOTAL` para um resumo por grupo.

---

## 8. Fórmulas entre CSVs

Uma fórmula pode usar a **coluna inteira de outro CSV da vault**.

### 8.1 Como se escreve

| Escrita | Quando |
|---|---|
| `Preços[custo]` | o nome do CSV é uma palavra só |
| `'Tabela de preços'[custo]` | o nome tem espaço ou símbolo: entre apóstrofos |
| `'Cadastros/Preços'[custo]` | com a pasta, quando há dois CSVs com o mesmo nome |
| `'D''Ávila'[x]` | o apóstrofo dentro do nome se dobra |

O CSV é achado como o Obsidian acha um link: `Preços` é o `Preços.csv` mais próximo do CSV que tem a fórmula. Sem `.csv` no nome.

### 8.2 O que se faz com ela

A referência a outro CSV é sempre à **coluna inteira**. Ela serve para somar, contar e buscar:

```
=SOMA(Preços[custo])
=CONT.SE(Preços[custo];">10")
=PROCX([@produto];Preços[produto];Preços[custo];0)
```

O valor **de uma linha** do outro CSV se busca pelo `PROCX` (seção 5.7). `Preços[@custo]` não existe, porque a linha de lá não tem relação com a linha daqui: dá `#REF!`.

### 8.3 Fórmula de lá, fórmula daqui

A coluna citada pode ser **uma coluna de fórmula do outro CSV**. Se `Preços.csv` tem a coluna de fórmula `custo com frete` = `[@custo]*1,1`, então em `Pedidos.csv`:

```
=PROCX([@produto];Preços[produto];Preços[custo com frete];0)
```

funciona. O outro CSV também pode citar um terceiro: `Pedidos` cita `Preços`, que cita `Câmbio`, e assim por diante.

O valor calculado lá chega aqui como chegaria se estivesse escrito no arquivo de lá: o número como número, a data como data. Já o verdadeiro e o falso chegam como o texto `TRUE` e `FALSE`, e o erro como o texto do código (`#DIV/0!`). Numa conta, esses textos dão `#VALUE!`. Compare com eles como texto: `[x]="TRUE"`.

### 8.4 Quando recalcula

- Mudou um valor no outro CSV, aqui ou em outro programa: quem o cita recalcula.
- Mudou a fórmula de uma coluna do outro CSV: quem o cita também recalcula.
- Renomear ou mover o outro CSV pelo Obsidian reescreve as fórmulas que o citam. Renomear uma coluna dele pelo tabulae também.

### 8.5 Os limites

| Situação | Resultado |
|---|---|
| O CSV não existe, ou a coluna não existe nele | `#REF!` |
| O outro CSV ainda está sendo lido | `#REF!` por um instante |
| **Ciclo entre arquivos**: `A` cita uma coluna de fórmula de `B`, e essa fórmula de `B` cita `A` | `#REF!` na coluna que fecha o ciclo; o resto calcula |
| Um CSV citando a si mesmo pelo nome (`Pedidos[total]` dentro de `Pedidos.csv`) | as colunas do arquivo funcionam, as de fórmula dão `#REF!`; dentro do próprio CSV, escreva `[total]` |

As referências a outros CSVs funcionam na grade, no bloco ` ```tabulae ` de uma nota e na prévia ao passar o mouse num link.

---

## 9. A imagem na célula

A coluna cuja fórmula é **inteira** `IMAGEM(…)` desenha uma imagem em cada linha:

```
=IMAGEM([@capa])
=IMAGEM("capas/"&[@arquivo])
```

O texto dentro do `IMAGEM` diz qual imagem, com as regras do `image()` do Bases:

| Texto | O que é |
|---|---|
| `[[foto.png]]`, `[[foto.png\|legenda]]` | o arquivo do link |
| `capas/foto.png`, `./foto.png`, `foto.png` | um caminho, procurado como o Obsidian procura um link |
| `https://exemplo.com/foto.png` | uma imagem da internet, carregada como está |

Contam só as extensões de imagem do Obsidian: bmp, png, jpg, jpeg, gif, svg, webp e avif. A célula vazia fica sem imagem.

`IMAGEM` só vale como a fórmula inteira: dentro de outra conta, ou no rodapé, dá `#NAME?`.

---

## 10. Os erros

| Erro | Quer dizer | O que fazer |
|---|---|---|
| `#REF!` | uma coluna citada não existe: nome errado, coluna apagada, `[@x]` no rodapé, outro CSV não achado | confira o nome exato, com maiúsculas e acentos |
| `#VALUE!` | uma conta com texto: `R$ 5`, `2,5`, `TRUE` vindos do CSV | grave o número puro, com ponto, e a data em AAAA-MM-DD |
| `#DIV/0!` | divisão por zero, ou por uma célula vazia | `SEERRO([@a]/[@b];"")` |
| `#N/A` | a busca não achou | o quarto argumento do `PROCX`: `PROCX(…;…;…;"")` |
| `#NAME?` | uma função desconhecida, ou `IMAGEM` dentro de outra conta | use uma das funções da seção 5 |
| `#NUM!` | um número impossível: `RAIZ(-1)` | |
| `Err:522` | **ciclo dentro do CSV**: uma coluna de fórmula depende dela mesma, direta ou indiretamente (`a` usa `[@b]`, e `b` usa `[@a]`) | desfaça a dependência circular |

Um erro numa coluna se propaga para quem a usa: se `total` dá `#VALUE!`, a `faixa` que usa `[@total]` também dá.

---

## 11. Fórmulas no resto do tabulae

- **Filtro, ordenação e agrupamento** usam o valor mostrado na coluna de fórmula, como qualquer coluna.
- **No bloco ` ```tabulae `** de uma nota, as colunas de fórmula aparecem como na grade. No filtro do bloco, `total` acha a coluna de fórmula `total`, e `formula.total` a acha sem confundir com uma coluna do arquivo de mesmo nome: `filters: formula.total > 20`.
- **Colar** numa coluna de fórmula não grava nada: ela não guarda valor.
- **No quadro (kanban)**, um cartão não muda de grupo arrastado quando o agrupamento é por uma coluna de fórmula: o valor dela vem da conta.
- **Copiar como Markdown** leva o valor mostrado.

---

## 12. Levar para o LibreOffice ou o Excel

Os comandos **Exportar com as fórmulas (.fods)** e **Exportar com as fórmulas (.xlsx)** gravam, ao lado do CSV, uma planilha com o mesmo nome:

- as colunas do arquivo com os valores (o número como número, a data como data);
- as colunas de fórmula com as **fórmulas vivas**, na escrita comum da planilha (`=C2*D2`), que recalculam lá;
- as linhas na ordem do arquivo, e as que a visualização esconde ficam escondidas na planilha, para o `SUBTOTAL` dar o mesmo resultado;
- o rodapé como a última linha;
- cada CSV citado por uma fórmula numa folha a mais, com as referências apontando para ela.

O `.fods` abre no LibreOffice, e o `.xlsx` no Excel, no LibreOffice e no Google Planilhas. Se o arquivo já existe, o tabulae pede confirmação antes de regravar.

---

## 13. O que não existe

- **A fórmula numa célula avulsa.** A fórmula é da coluna inteira. Um valor que só uma linha precisa se digita.
- **A referência por endereço** (`B2`, `A1:A10`). Só pelo nome da coluna.
- **A célula de outra linha** (a linha de cima, a anterior). As contas olham a linha atual ou a coluna inteira.
- **A linha de outro CSV** (`Preços[@custo]`). Use o `PROCX`.
- **As funções fora da seção 5**, como `HOJE`, `AGORA`, `PROCV`, `TEXTO`, `VALOR`. A fórmula que usa uma delas é recusada ao ser digitada, com o nome dela.
- **A vírgula decimal na célula.** O número do CSV e o resultado aparecem com ponto. A vírgula vale só dentro da fórmula.
