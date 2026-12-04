# Quadro de ícone (IconTile)

Origem no sistema base: sem equivalente direto. Situação: Novo (1.2). Motivo: identificar uma rotina pelo ícone escolhido pelo estudante, na lista e no detalhe (protótipo 3 e 3.2).

## Anatomia

1. Caixa de `achievement.size` (60 dp), cantos `achievement.radius` (`radius.lg`), fundo `color.action-subtle` e contorno `cosmicBorders.sheet`.
2. Ícone de `size.icon-lg` (32 dp) em `color.focus`.

### Cor da categoria e tamanho pequeno (1.4)

- Com uma categoria (`hue`), o ícone usa o tom `category.*` dela e o fundo ganha o mesmo tom a `category.tint-opacity` (12%) sobre `color.surface-variant`, com contorno `color.border-subtle`. Sem categoria (rotina "Geral"), fica no estilo neutro acima. Usado em Rotinas, Detalhe da rotina, Categorias e "Para hoje".
- Tamanho `sm` (40 dp, cantos `radius.md`, ícone de 24 dp) para listas compactas como "Para hoje" na Tela Inicial; `md` continua o padrão.
- Tamanhos `lg` (88 dp, cantos `radius.sheet`, ícone de 44 dp) no topo dos formulários de Nova tarefa e Nova rotina, e `xl` (96 dp, `size.dialog-icon`, ícone de 48 dp) na confirmação "Tarefa criada!". Nos formulários, quando a categoria muda, o ícone entra com `motion.form.pop` e o fundo troca em `motion.selection.card`. Sem categoria, o quadro grande fica neutro (`color.action-subtle`, contorno `cosmicTokens.color.sheetBorder`, ícone `label` em `color.focus`); com categoria, usa o contorno `cosmicBorders.card`.
- Contrastes dos tons: de 9,73:1 a 13,75:1 sobre o card e de 7,74:1 a 10,45:1 sobre o fundo tingido ([02-tokens.md](../02-tokens.md#cores-de-categoria-14)).

## Estados

É decorativo: não recebe toque nem foco, e o leitor de tela o ignora. O nome da rotina carrega a informação.

## Acessibilidade

- Ícone `#D4A3FF` sobre `#232052`: acima de 3:1 (WCAG 1.4.11).

## Código

Implementado em [IconTile.tsx](../../src/view/components/IconTile.tsx). Ícones disponíveis para rotinas: `track_changes` (Geral), `menu_book`, `calculate`, `translate`, `science`, `code` e `music_note`.
