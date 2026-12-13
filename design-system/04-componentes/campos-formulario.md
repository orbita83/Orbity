# Campos de formulário (FormFields)

Origem no sistema base: Material 3, Text fields (outlined). Situação: Novo (1.2). Motivo: padronizar os campos de Nova tarefa e Nova rotina (F4/F7) no tema cósmico, sem transbordar a tela.

Referências locais: [05-padroes.md](../05-padroes.md#3-criação-de-tarefas-e-rotinas-f4-f7), [02-tokens.md](../02-tokens.md) e [06-acessibilidade.md](../06-acessibilidade.md).

## Quando usar

- Use em formulários de criação e edição de tarefas e rotinas: título, descrição, data, horário de início e fim, categoria.

## Quando não usar

- Não use para busca rápida em listas; ela tem especificação própria em [Busca em listas](#busca-em-listas-searchfield).
- Não use campos sem rótulo visível.

## Anatomia

1. Rótulo visível acima do campo, `font.label`, `color.on-surface-variant`.
2. Campo: fundo `color.surface-variant`, contorno de 1 dp `color.border-control` (≥ 3:1, WCAG 1.4.11), cantos `radius.md`, altura mínima `target.min-size`, padding `space.md`, texto `font.body` em `color.on-surface`.
3. Texto de ajuda ou erro abaixo, `font.label`; erro com ícone em `color.error` e texto em `color.on-surface`.
4. Grupos em linha (data e horários): `flex: 1` com `minWidth: 0` no app. Isso impede que campos de data e hora empurrem o formulário para fora da tela (problema visto no protótipo de Nova tarefa).

## Variantes

| Variante | Uso | Tokens |
| --- | --- | --- |
| Texto | Título, descrição | Anatomia acima |
| Data e hora | Prazo e intervalo | Mesmos tokens, grade de colunas iguais |
| Seleção | Categoria, repetição | Mesmos tokens com ícone `expand_more` (glifo pendente em `MaterialSymbol.tsx`) |
| Título em destaque (1.4) | Título da Nova tarefa e nome da Nova rotina, no topo do formulário | Rótulo visível pequeno e centralizado em `font.caption` com `color.on-surface-variant` ("Título"); campo sem caixa, texto em `font.title` centralizado, linha inferior de 2 dp em `color.border-control`, que tem ≥ 3:1 sobre o fundo e marca o limite do campo (WCAG 1.4.11) (com erro, `color.error`; em foco, `color.focus`); placeholder em `cosmicColors.inactive`. O rótulo pequeno é exigência do ODS (WCAG 3.3.2): o protótipo não o mostrava |

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Padrão | Contorno `color.border-control` | Recebe digitação | Rótulo associado ao campo |
| Pressionado | Sem mudança visual | Abre teclado ou seletor | — |
| Foco | Contorno 2 dp `color.focus` | Indica edição | Contraste ≥ 3:1 |
| Erro | Ícone `color.error` e mensagem | Mantém o valor digitado | Mensagem associada e anunciada |
| Desabilitado | Opacidade `button.opacity-disabled` (0,6) | Bloqueia edição | `{ disabled: true }` |

## Acessibilidade

- Rótulo visível sempre; placeholder não substitui o rótulo.
- Texto secundário claro usa `#5F6673` (5,25:1 sobre `surface-variant`), corrigido na 1.2.
- Texto ampliado até 200%: a grade quebra em linhas antes de truncar.

## Faça e evite

- **Faça:** use `flex: 1` com `minWidth: 0` em grupos em linha.
- **Evite:** largura fixa em campos de data e hora.

## Código

A variante Texto (uma ou várias linhas) está em [TextField.tsx](../../src/view/components/TextField.tsx), com testes em `FormControls.test.tsx` e histórias em `FormControls.stories.tsx`. O placeholder usa `cosmicColors.inactive`. Desde a tela de Tarefas, o campo aceita um botão acessório à direita (`trailingIcon`, `trailingLabel` e `onTrailingPress`), usado em Data e hora para abrir o [seletor de opções](seletor-opcoes.md) sem impedir a digitação; o contorno de foco passa a envolver o campo e o botão. A Seleção de categoria usa o mesmo seletor.

```tsx
<TextField
  label="Nome da rotina"
  requirement="required"
  value={name}
  onChangeText={setName}
  placeholder="Ex.: Matemática"
  error={nameError}
/>
```

## Busca em listas (SearchField)

Busca pelo nome no topo das listas de Rotinas (#467) e de Tarefas (#477). Filtra enquanto o estudante digita e soma com o filtro escolhido.

- **Anatomia:** ícone `search` e placeholder em `cosmicTokens.color.inactive`, texto em `font.body` e `color.on-surface`, fundo `navbar.bg`, contorno de `border.width-thin` em `color.border-control`, cantos `radius.md`, altura mínima `target.min-size` e padding `space.md`. Em foco, contorno `focus.ring-width` em `color.focus`.
- **Rótulo:** é a exceção à regra do rótulo visível acima do campo: o placeholder ("Buscar rotinas", "Buscar tarefas") é também o nome no leitor de tela, e o ícone mantém a função clara depois de digitar.
- **Posição:** abaixo do título e acima dos [chips de filtro](chips-filtro.md). Some na seleção múltipla.
- **Sem resultado:** mensagem própria, diferente da lista vazia.
- **Código:** [SearchField.tsx](../../src/view/components/SearchField.tsx).
