# Botão flutuante estendido (ExtendedFab)

Origem no sistema base: Material 3, Extended FAB. Situação: Adaptado. Motivo da adaptação: manter o visual do [botão primário](botao.md) do Orbity (em vez do contêiner tonal do Material) e ancorar a ação principal da lista acima da barra de abas, sempre à vista com a lista rolada (#408, decisão do operador em 11/12/2026). Desde a #460, Rotinas usa o mesmo botão.

## Quando usar

- Para a ação principal de uma lista longa que o estudante rola, como **Nova tarefa** na aba Tarefas e **Nova rotina** na aba Rotinas.
- Um só por tela, no canto inferior direito.

## Quando não usar

- Em formulários, detalhes e folhas: a ação principal fica no rodapé, com o [botão primário](botao.md).
- Durante a seleção múltipla: o dock de ações ([barra-acoes-contextuais.md](barra-acoes-contextuais.md)) ocupa o rodapé e o botão some.
- Para ações destrutivas ou secundárias.

## Anatomia

1. Posição: absoluta, a `space.md` da borda direita e da barra de abas (a tela termina acima da barra).
2. Corpo: o [PrimaryButton](botao.md) (`button.bg`, `button.label`, `button.radius`, `button.min-height`, `button.min-width`, `font.label`), com a sombra `shadow.dock` no lugar de `shadow.button`.
3. Ícone `add` de 24 dp (`navbar.icon-size`) em `button.label`, antes do rótulo, separado por `space.sm`.
4. Foco externo: o mesmo do botão primário.

## Variantes

| Variante | Uso | Tokens |
| --- | --- | --- |
| Estendido com ícone e texto | Nova tarefa e Nova rotina | Os do botão primário, mais `shadow.dock` e `space.md` de afastamento |

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Padrão | Como o botão primário, com `shadow.dock` | Fica sobre a lista, sempre visível | Papel botão, rótulo igual ao texto |
| Hover | Não se aplica em toque | — | — |
| Pressionado | `button.opacity-pressed` e `button.scale-pressed` (sem escala com movimento reduzido) | Chama `onPress` ao soltar | — |
| Foco | Anel `button.focus-color` | — | Foco visível |
| Oculto | Não é desenhado | Na seleção múltipla | Sai da ordem de foco |

## Acessibilidade

- Alvo de toque mínimo: 48 dp (`button.min-height` e `button.min-width`); a altura cresce com o texto ampliado.
- Contraste: `button.label` sobre `button.bg`, o mesmo par do botão primário ([06-acessibilidade.md](../06-acessibilidade.md)).
- Leitor de tela: anuncia o texto visível ("Nova tarefa" ou "Nova rotina") e o papel botão.
- A lista ganha `size.dock-clearance` de espaço no fim, para o último card não ficar atrás do botão. O `Snackbar` sobe acima dele enquanto ele está à vista.

## Faça e evite

- **Faça:** mantenha o rótulo de texto junto do ícone; só o ícone deixaria a ação ambígua.
- **Evite:** dois botões flutuantes na mesma tela, ou deixá-lo cobrir o último item da lista.

## Código

```tsx
<ExtendedFab
  theme={theme}
  label={TASKS_COPY.new}
  icon={<MaterialSymbol name="add" color={theme.button.label} size={theme.navbar.iconSize} />}
  onPress={onCreateTask}
/>
```
