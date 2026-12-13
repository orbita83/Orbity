# Círculo de concluir (CheckCircle)

Origem no sistema base: Material 3, Checkbox. Situação: Adaptado (1.2). Motivo: marcar a conclusão de tarefas e rotinas com um controle redondo, igual nas duas listas (protótipo 2, 3 e 3.2).

## Quando usar

- Use para concluir uma tarefa, uma rotina do dia ou uma tarefa dentro da rotina.

## Quando não usar

- Não use para escolher opções de formulário; use chips ou rádio.

## Anatomia

1. Alvo: 48 × 48 dp (`target.min-size`).
2. Círculo de `navbar.icon-size` (24 dp) com borda `focus.ring-width` (2 dp) em `color.action`.
3. Concluído: preenchimento `color.action` e ícone `check` em `color.on-action`.

## Variantes

| Variante | Uso | Tokens |
| --- | --- | --- |
| Pendente | Item a fazer | Borda `color.action` |
| Concluído | Item feito | Preenchimento `color.action` e `check` |
| Fora do dia | Rotina que não é de hoje: o toque explica por que ela não pode ser concluída | Borda tracejada em `color.border-control` |

O traço acompanha os dias da rotina: contínuo quando hoje é um deles, tracejado quando não é. Ele muda assim que a rotina é editada ou o dia vira.

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Padrão | Conforme a variante | Toque alterna | Papel `checkbox` com `checked` |
| Hover | Não se aplica em toque | — | — |
| Pressionado | `motion.scale-pressed` e `motion.opacity-pressed` | Feedback curto | Mantém a área |
| Foco | Anel `color.focus` | Teclado | Contraste ≥ 3:1 |
| Desabilitado | Bloqueia o toque | — | `{ disabled: true }` |

## Acessibilidade

- O nome inclui a ação e o item: "Concluir tarefa Revisar SOLID" ou "Desmarcar …".
- O estado não depende só da cor: o `check` aparece e a tela risca o título do item.

## Faça e evite

- **Faça:** separe o toque de concluir do toque que abre o item.
- **Evite:** mensagens punitivas ao desmarcar.

## Código

Implementado em [CheckCircle.tsx](../../src/view/components/CheckCircle.tsx). O `TaskCard` passa a usá-lo na tela de Tarefas.

## Marca de seleção (1.4)

Na seleção da 1.4, a marca cresce para `size.selection-mark` (28 dp, dentro de um alvo de 48 dp) e o ✓ para 18 dp. Selecionada: preenchida em `color.action`, ✓ em `color.on-action`. Não selecionada: fundo `navbar.bg` e aro de 2 dp em `color.border-control` (4,37:1). A cada mudança na seleção, as marcas preenchidas dão um pulo com `motion.selection.pop` (de 40% ao tamanho final). Com movimento reduzido, não pulam. Na seleção, o card esconde o `CheckCircle` de concluir e o "•••".

## Marca de seleção (1.3)

Na seleção múltipla de tarefas (2.3) e de rotinas (3.5), a marca de cada card usa o mesmo desenho do `CheckCircle`: preenchida em `color.action` com ✓ em `color.on-action` quando selecionado, e só o aro de 2 dp em `color.action` quando não. Antes (1.2), a marca da seleção era lavanda (`color.focus`) e `inactive`, diferente do círculo das listas.
