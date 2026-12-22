# Manual do bloco ` ```tabulae `, dos links e das listas

> **Para quem:** o Stein, escrevendo notas no Obsidian. **Criado em:** 2026-12-21.
> **Fiel ao Bases (DEC-85):** o filtro se comporta como o do Bases, inclusive nos casos estranhos (seção 5).
> **O que manda:** a especificação (`docs/especificacao.md`, seção 7) e as decisões D-059, D-085, D-086 e D-093 (`docs/decisoes.md`). Este manual só ensina; se ele e a especificação discordarem, vale a especificação.
> **Os exemplos** usam um CSV inventado, `Eventos.csv`, com as colunas `Data`, `Tipo`, `Cidade`, `Status`, `Nota`, `Tags` (uma lista) e `Contato` (um link).

---

## 1. O primeiro bloco

Numa nota, escreva:

````markdown
```tabulae
source: Eventos
```
````

A nota mostra o conteúdo do `Eventos.csv` na mesma grade de quando você abre o arquivo, sem a barra de cima: dá para editar as células, criar e apagar linhas e colunas, colar e desfazer com Ctrl+Z, com o mesmo teclado. O que você muda no bloco aparece na hora no CSV aberto em outra aba, e o contrário. O bloco vai até 480 px de altura e rola por dentro.

O bloco não configura a visualização: ordenar, agrupar, filtrar, esconder colunas e mudar larguras se faz no arquivo aberto, numa visualização com nome, e o bloco a escolhe pela chave `view:`. O que o bloco escreve (`filters`, `columns`, `limit`) vale só nele. Para abrir o CSV numa aba, use o comando "Abrir o CSV do bloco sob o cursor".

O bloco é **YAML**, como um arquivo `.base` do Obsidian: cada linha é `chave: valor`, e o que pertence a uma chave fica **recuado** embaixo dela.

---

## 2. As chaves

| Chave | Para quê | Exemplo |
|---|---|---|
| `source` | **Obrigatória.** O CSV. Com ou sem `[[ ]]`, com ou sem `.csv`, com a pasta se precisar | `source: Eventos`, `source: "[[Agenda/Eventos]]"` |
| `view` | Uma visualização do CSV, criada na grade. Sem ela, a padrão | `view: Próximos` |
| `filters` | O filtro, na linguagem do Bases (seções 3 a 6) | veja abaixo |
| `columns` | Só estas colunas, nesta ordem | `columns: Data, Tipo, Cidade` |
| `limit` | Quantas linhas mostrar (sem ela, o limite da visualização, se houver) | `limit: 20` |

Outra chave dá o aviso "Chave desconhecida", com a lista das que valem. A antiga `filter:` (no singular, uma por linha) não existe mais.

### Escolher e esconder colunas

- **Só as que você quer:** `columns: Data, Cidade`. Também em lista:

  ```yaml
  columns:
    - Data
    - Cidade
  ```

- **Esconder algumas e mostrar o resto:** o bloco não tem chave para isso (o Bases também não tem). Na grade, crie uma visualização, esconda as colunas no menu **Propriedades** e use `view: Nome` no bloco: ele mostra as colunas visíveis dela, na ordem dela.

---

## 3. O filtro: a forma

### Uma condição só

```yaml
filters: Status == "confirmado"
```

### Várias condições que valem juntas (E)

```yaml
filters:
  and:
    - Data >= "2026-09-01"
    - Status == "confirmado"
```

Uma lista solta, sem o `and:`, também vale como E:

```yaml
filters:
  - Data >= "2026-09-01"
  - Status == "confirmado"
```

### Uma ou outra (OU)

```yaml
filters:
  or:
    - Tipo == "show"
    - Tipo == "ensaio"
```

### Nenhuma destas (NÃO)

`not:` quer dizer **"nenhuma das condições vale"**:

```yaml
filters:
  not:
    - Status == "cancelado"
    - Status == "adiado"
```

### Tudo junto, um dentro do outro

```yaml
filters:
  and:
    - Data >= "2026-09-01"
    - or:
        - Tipo == "show"
        - Tipo == "ensaio"
    - not:
        - Status == "cancelado"
```

**Regra do recuo:** cada nível entra mais para a direita que o de cima. Dois espaços por nível é o costume. O tab e o espaço copiado de uma página também valem: o tabulae troca por espaço antes de ler.

O filtro do bloco vale **junto** com o filtro da visualização (`view:`), nunca no lugar dele. O filtro da visualização, montado no arquivo aberto (menu da coluna: "Filtrar por esta coluna…", "Filtrar pelo valor desta célula", "Editar o filtro…"), é a mesma linguagem, e "Editar o filtro…" mostra o mesmo YAML deste `filters:` (DEC-89, D-093).

---

## 4. A expressão

Cada condição é uma **expressão**, como no Bases: compara, calcula e chama funções.

### 4.1 Os nomes

| Escrita | O que é |
|---|---|
| `Cidade` | A coluna `Cidade` da linha (ou uma coluna de fórmula com esse nome) |
| `note.Cidade` | O mesmo, escrito como no Bases |
| `note["Data de início"]` | A coluna cujo nome tem espaço ou símbolo |
| `formula.total` | Só a coluna de fórmula `total` |
| `this.autor` | A propriedade `autor` **da nota que tem o bloco** |
| `this.file.name`, `this.file.folder` | O nome e a pasta da nota que tem o bloco |
| `this` | A própria nota (para comparar com um link: `Contato == this`) |

O nome é exato: `Cidade` e `cidade` são colunas diferentes. **A coluna que não existe é vazia (`null`), sem aviso**, como a propriedade ausente no Bases: um nome digitado errado faz o filtro não achar nada. Se o bloco ficar vazio, confira os nomes primeiro.

### 4.2 Os valores escritos na expressão

| Tipo | Como se escreve | Exemplo |
|---|---|---|
| Texto | Entre aspas, duplas ou simples | `"show"`, `'show'` |
| Número | Com ponto decimal | `8`, `2.5` |
| Data | `date("...")`, ou um texto `AAAA-MM-DD` à direita de uma coluna de data | `date("2026-09-10 20:00")`, `Data >= "2026-09-10"` |
| Verdadeiro e falso | Sem aspas | `true`, `false` |
| Nada | Sem aspas | `null` |
| Lista | Entre colchetes | `["show", "ensaio"]` |
| Duração | Um texto com número e unidade | `"1 week"`, `"3d"`, `"1M"`, `"2h"` |
| Expressão regular | Entre barras | `/^Rua/` |

**Texto sempre entre aspas.** `Tipo == show` procura uma coluna chamada `show`.

**Data sempre entre aspas ou em `date()`.** Sem aspas, `2026-09-10` é a conta 2026 − 9 − 10 = 2007, como no Bases, e `Data >= 2026-09-10` deixa passar todas as datas.

### 4.3 Como o valor da célula é lido

- Pelo **tipo da propriedade** no Obsidian (o menu de tipo da coluna): Número, Data, Caixa de seleção, Lista, Texto.
- Sem tipo, pelo que o texto parece: `8` é número, `2026-09-10` é data, `true` é verdadeiro, `[[Ana]]` é link, o resto é texto.
- **A célula vazia é `null`.** Ela só é igual a `null`: `Status == ""` é falso, e `Status == null` é verdadeiro. Para saber se está vazia, use `Status.isEmpty()`.

---

## 5. Os operadores

| Operador | Quer dizer | Exemplo |
|---|---|---|
| `==`, `!=` | igual, diferente | `Status == "confirmado"` |
| `>`, `<`, `>=`, `<=` | maior, menor (números, datas, textos) | `Nota >= 7` |
| `&&` | e | `Nota > 5 && Nota <= 8` |
| `\|\|` | ou | `Tipo == "show" \|\| Tipo == "ensaio"` |
| `!` | não | `!Status`, `!(Tipo == "show")` |
| `+`, `-`, `*`, `/`, `%` | contas; `+` junta textos | `Nota * 2 > 10`, `Cidade + " (RJ)"` |
| `( )` | agrupa | `(Nota + 1) * 2` |

A ordem é a da matemática e do JavaScript: primeiro `!`, depois `* / %`, `+ -`, as comparações, `== !=`, `&&` e por último `||`. Na dúvida, use parênteses.

Detalhes que ajudam:

- **Data comparada com texto** lê o texto como data, **se a data estiver à esquerda**: `Data >= "2026-09-15"` funciona; `"2026-09-15" <= Data`, não. Ponha a coluna sempre à esquerda.
- **Data sem hora** comparada com `==` compara o dia: `Data == "2026-09-15"` vale também para `2026-09-15 20:00`.
- **Número e texto numérico** são iguais no `==`: `Nota == "8"` funciona.
- **Link comparado com texto** compara o alvo, exato: `Contato == "Ana"` vale para `[[Ana]]`, não para `[[Pessoas/Ana]]`.
- **Lista de um item** é igual ao item: `Tags == "rock"` vale para `["rock"]`, mas não para `["rock", "mpb"]`. Para lista, use `.contains()`.
- **O vazio** não passa em nada: `Nota > 3`, `!Nota` e `Nota == ""` são todos falsos na célula vazia. Só `Nota.isEmpty()` e `Nota == null` pegam o vazio.
- **`&&` e `||`** dão sempre verdadeiro ou falso.
- **`+` com texto** junta: `8 + "1"` é `"81"`. Uma conta impossível (`Cidade - 1`) faz a linha não passar.
- **Maiúsculas contam**, como no Bases: `"Show" == "show"` é falso. Use `.lower()` (seção 6.2).

---

## 6. As funções e os métodos

### 6.1 Funções

| Função | O que faz | Exemplo |
|---|---|---|
| `today()` | Hoje, à meia-noite | `Data >= today()` |
| `now()` | Agora, com a hora | `Data > now()` |
| `date(texto)` | Lê uma data | `date("2026-09-10 20:00")` |
| `duration(texto)` | Lê uma duração (para multiplicar) | `duration("1d") * 3` |
| `if(cond, sim, não)` | Escolhe um valor | `if(Nota > 5, "bom", "ruim") == "bom"` |
| `number(valor)` | Converte em número | `number(Nota) > 5` |
| `list(valor)` | Garante uma lista | `list(Tags).contains("rock")` |
| `link(caminho, texto?)` | Monta um link | `Contato == link("Pessoas/Ana")` |
| `file(caminho)` | O arquivo da vault | `file("Ana").hasTag("amiga")` |
| `max(...)`, `min(...)` | O maior, o menor | `max(Nota, 5) == Nota` |
| `random()` | Um número de 0 a 1 | `random() < 0.1` (uma amostra) |
| `escapeHTML(texto)` | Escapa `<`, `>`, `&` | raro num filtro |

### 6.2 Métodos (escritos depois do valor, com ponto)

**De texto**

| Método | Exemplo |
|---|---|
| `.contains(x)` | `Cidade.contains("Rio")` |
| `.containsAll(a, b)`, `.containsAny(a, b)` | `Cidade.containsAny("Rio", "Niterói")` |
| `.startsWith(x)`, `.endsWith(x)` | `Cidade.startsWith("São")` |
| `.lower()`, `.title()`, `.trim()` | `Tipo.lower() == "show"` |
| `.isEmpty()` | `Cidade.isEmpty()` |
| `.length` (sem parênteses) | `Cidade.length > 3` |
| `.slice(i, f)`, `.split(sep)`, `.replace(de, para)`, `.repeat(n)`, `.reverse()` | `Cidade.slice(0, 3) == "São"` |

**De número:** `.abs()`, `.ceil()`, `.floor()`, `.round(casas)`, `.toFixed(casas)`, `.isEmpty()`.

**De lista** (a coluna de lista, como `Tags`)

| Método | Exemplo |
|---|---|
| `.contains(x)` | `Tags.contains("rock")` |
| `.containsAll(a, b)`, `.containsAny(a, b)` | `Tags.containsAny("rock", "mpb")` |
| `.isEmpty()`, `.length` | `Tags.length >= 2` |
| `.join(sep)` | `Tags.join(", ").contains("rock")` |
| `.filter(cond)`, `.map(valor)`, `.reduce(conta, início)` | `Tags.filter(value.startsWith("m")).length > 0` |
| `.sort()`, `.unique()`, `.reverse()`, `.flat()`, `.slice(i, f)` | `Tags.unique().length == Tags.length` |

Dentro de `filter`, `map` e `reduce`, `value` é o item, `index` a posição e `acc` o acumulado do `reduce`.

**De data:** os campos `.year`, `.month` (1 a 12), `.day`, `.hour`, `.minute`, `.second`; os métodos `.date()` (sem a hora), `.format("DD/MM/YYYY")`, `.time()`, `.relative()` ("há 3 dias").

**De link:** `.asFile()` (o arquivo da nota) e `.linksTo(arquivo)`.

**De arquivo** (`this.file`, `link.asFile()`, `file(...)`): os campos `.name`, `.basename`, `.path`, `.folder`, `.ext`, `.size`, `.ctime`, `.mtime`, `.tags`, `.links`, `.properties`; os métodos `.hasTag("x")` (conta as etiquetas aninhadas, `x/y`), `.hasLink(arquivo)`, `.hasProperty("x")`, `.inFolder("Pasta")`, `.asLink()`.

**De qualquer valor:** `.isEmpty()`, `.isTruthy()`, `.isType("string")` (os tipos: `string`, `number`, `boolean`, `date`, `duration`, `link`, `file`, `list`, `null`), `.toString()`.

**De expressão regular:** `/^São/.matches(Cidade)`.

Num valor vazio, `.isEmpty()` é verdadeiro, e os outros métodos dão `null` (a condição é falsa).

---

## 7. Datas e durações

| Quer | Escreva |
|---|---|
| A partir de uma data | `Data >= "2026-09-10"` |
| Um período | `and:` com `Data >= "2026-09-01"` e `Data <= "2026-09-30"` |
| De hoje em diante | `Data >= today()` |
| Só o que já passou | `Data < today()` |
| Os últimos 7 dias | `Data >= today() - "7d"` |
| Os próximos 30 dias | `and:` com `Data >= today()` e `Data <= today() + "30d"` |
| Este ano | `Data.year == today().year` |
| Dezembro de qualquer ano | `Data.month == 12` |
| Mais de 90 dias atrás | `today() - Data > duration("90d")` |
| O dia da nota diária | `Data == this.dia` (a nota tem a propriedade `dia`) |

**Unidades:** `y` ano, `M` mês, `w` semana, `d` dia, `h` hora, `m` minuto, `s` segundo; ou por extenso em inglês (`"1 year"`, `"2 months"`, `"3 weeks"`, `"1 day"`). **`M` maiúsculo é mês; `m` minúsculo é minuto.** Junte várias: `"1M 4h"`.

A coluna de data precisa estar como `AAAA-MM-DD` (com ou sem a hora, `AAAA-MM-DD HH:mm`). Uma data como `10/09/2026` não é lida como data.

---

## 8. Receitas

**Os confirmados de hoje em diante, mais recentes primeiro**: a ordem vem da visualização. Crie, na grade, a visualização "Por data" com a ordem decrescente da `Data`, e use-a:

````markdown
```tabulae
source: Eventos
view: Por data
columns: Data, Tipo, Cidade
filters:
  and:
    - Data >= today()
    - Status == "confirmado"
```
````

**Com uma etiqueta numa coluna de lista:**

```yaml
filters: Tags.contains("rock")
```

**Sem maiúsculas no caminho:**

```yaml
filters: Cidade.lower().contains("rio")
```

**Só as linhas com a coluna preenchida, ou vazia:**

```yaml
filters: Contato        # preenchida
```

```yaml
filters: Contato.isEmpty()     # vazia (o !Contato não pega o vazio, como no Bases)
```

**Os eventos da pessoa da nota** (a nota de uma pessoa, com o bloco, e a coluna `Contato` com links):

```yaml
filters: Contato == this
```

---

## 9. Armadilhas do YAML

| Problema | Por quê | Como escrever |
|---|---|---|
| A condição começa com `!` | No YAML, `!` no começo é outra coisa | `- '!(Tipo == "show")'` |
| A condição começa com aspas | O YAML acha que o texto acaba nas aspas | `- '"show" == Tipo'`, ou inverta: `- Tipo == "show"` |
| Aspas dentro de aspas | Use o outro tipo por fora | `- 'Status != "cancelado"'` |
| `: ` (dois-pontos e espaço) no meio | O YAML lê como uma chave | ponha a condição inteira entre aspas simples |
| `#` depois de um espaço | O YAML lê como comentário | ponha a condição inteira entre aspas simples |
| `source: [[Eventos]]` | No YAML, colchetes são lista | vale assim mesmo; entre aspas é o costume do Obsidian: `source: "[[Eventos]]"` |

---

## 10. Os avisos

| Aviso | O que fazer |
|---|---|
| "O bloco tabulae não é um YAML válido" | Confira o recuo e a seção 9 |
| "Chave desconhecida no bloco tabulae: X" | Use uma das chaves da seção 2 (`filters`, no plural) |
| "Falta a linha source:" | Ponha `source:` |
| "O CSV X não existe na vault" | Confira o nome e a pasta |
| "A visualização X não existe" | Confira o nome em `view:` |
| "Filtro não entendido: … (motivo)" | O motivo diz o que corrigir, por exemplo "faltou )", "o método nada() não existe para string", "um texto entre aspas não foi fechado" |
| "A coluna X não existe em …" (na faixa da grade) | Confira o nome em `columns:` |
| "No bloco, a visualização vem da chave view:" | Configure a visualização no arquivo aberto e escolha-a no bloco com `view:` |

O filtro não entendido e a coluna que não existe aparecem na faixa, no alto da grade; os outros avisos aparecem no lugar da grade.

---

## 11. Links e listas nas células (na grade e no bloco)

### Links

- A célula cujo valor **inteiro** é `[[Nota]]` ou `[[Nota|texto]]` vira link: o clique abre a nota, e Ctrl+clique abre em outra aba.
- Vale em todo lugar: na tabela, nos cartões, na lista, no kanban, nos grupos, no bloco e na prévia.
- **Nota que não existe:** o link fica apagado, como no Obsidian. O clique cria a nota.
- Um texto com um link no meio (`veja [[Nota]]`) fica texto; `![[imagem.png]]` também.
- Para editar, duplo clique, Enter ou F2: aparece o texto cru `[[…]]`.

### Listas

Uma célula com vários valores é uma lista em **JSON**: colchetes, cada item entre **aspas duplas**, separados por vírgula.

```
["rock", "mpb"]
["[[Ana]]", "[[Bia]]"]
```

- Chaves `{ }` e aspas simples não formam lista.
- Numa coluna do tipo **Lista**, digitar um valor só (`rock`) grava uma lista de um item.
- A vírgula sozinha não separa: `rock, mpb` vira um item só, com a vírgula dentro.
- No filtro, a lista se procura com `.contains()`: `Tags.contains("rock")`. `Tags == "rock"` só vale para a lista de um item só.
