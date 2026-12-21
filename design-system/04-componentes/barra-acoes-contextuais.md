# Barra de ações contextuais (ContextualActionBar)

Origem no sistema base: Material 3, Bottom app bar e Top app bar contextual. Situação: Novo (1.2). Motivo: substituir a navbar durante a seleção múltipla de tarefas (F6) e, desde a 1.3, de rotinas (F8), com cabeçalho de contador e ações em lote.

Referências locais: [05-padroes.md](../05-padroes.md#4-gestão-de-tarefas-e-ações-em-lote-f5-f6), [navbar.md](navbar.md) e [02-tokens.md](../02-tokens.md).

## Quando usar

- Use apenas no modo de seleção múltipla, aberto por *long-press* em um card de tarefa ou, desde a 1.3, de rotina (protótipo 3.5 · Seleção de rotinas, com as mesmas ações: Fixar, Marcar todas e Excluir (n)).

## Quando não usar

- Não use como navegação global ou junto da navbar.

## Anatomia (1.4)

Aprovada no protótipo do Claude Design (página 0.4, telas Tarefas e Rotinas) em 04/12/2026. Substitui a anatomia da 1.3, que fica abaixo como histórico.

1. **Cabeçalho da seleção:** sem fundo próprio (fica sobre o fundo da tela), com `space.lg` acima (somado à área segura). Da esquerda para a direita:
   - "✕" de 48 dp, nome "Sair da seleção";
   - o número de selecionadas em `font.count` (32/40, 700, algarismos tabulares) seguido de "selecionada" ou "selecionadas" em `font.body` e `color.on-surface-variant`, numa região ao vivo educada. O número dá um pulo (`motion.selection.pop`) a cada mudança na seleção;
   - o botão tonal **Selecionar todas** (vira **Limpar** quando todas as visíveis estão marcadas), no mesmo estilo do Fixar do dock (#601): fundo `color.action-subtle`, `radius.md`, altura visível de 40 dp dentro do alvo de 48 dp, ícone de 20 dp em `color.focus` antes do texto (`select_all` em Selecionar todas, `deselect` em Limpar, para a troca não depender só da palavra) e texto em `font.label` e `color.focus`.
   - Entra descendo 16 dp com `motion.selection.header`.
   - Some o título da tela, o resumo, os filtros e o botão de criar; a lista sobe para `space.sm` abaixo do cabeçalho. Não há texto de ajuda.
2. **Barra flutuante (dock):** solta das bordas, a `space.md` das laterais e `space.lg` do rodapé (somado à área segura), com padding `space.sm`, cantos `radius.sheet`, fundo `color.surface-variant`, contorno `cosmicTokens.color.sheetBorder` e sombra `shadow.dock`. Entra subindo 32 dp com `motion.selection.dock`. A lista ganha espaço embaixo (`size.dock-clearance`, 112 dp) para o último card não ficar atrás dela.
3. **Ações do dock:** botões de largura igual, altura `size.dock-action` (56 dp), cantos `radius.lg`, contorno `cosmicTokens.color.sheetBorder`, ícone de 24 dp e rótulo em `font.label` e `color.on-surface`.
   - **Fixar / Desafixar** (só Tarefas): fundo `color.action-subtle` e ícone `push_pin` em `color.focus`. Vira "Desafixar" quando todas as selecionadas estão fixadas.
   - **Excluir:** fundo transparente, ícone em `color.error` e um selo com o número de selecionadas (24 dp de altura, `radius.md`, fundo `color.error`, número em `font.caption` peso 700 e `button.label-destructive`). Abre a [folha de confirmação](modal.md#confirmação-em-folha-14).
   - Sem nada selecionado, as ações ficam com `button.opacity-disabled` e não agem. Marcar todas sai do dock: virou o Selecionar todas do cabeçalho.

### Anatomia da 1.3 (histórico)

1. **Cabeçalho fixo:** botão "✕" (48 dp) e texto "N selecionados" em `font.title` (24/32, 700; até a 1.2 era `font.label`, 14/20, pequeno demais para o título do cabeçalho); fundo `navbar.bg`, fio inferior `color.border-subtle` e `shadow.bar-top`.
2. **Barra inferior:** ocupa exatamente o lugar da navbar; fundo `navbar.bg`, fio superior `color.border-subtle` e `shadow.bar`.
3. **Ações:** Fixar, Marcar todas e Excluir (n), cada uma com ícone de 24 dp e rótulo visível em `font.label` e `color.on-surface`. Na 1.3, os ícones passam de `color.focus` (`#D4A3FF`, o lavanda-rosado que destoava da barra) para `color.on-surface-variant` (`#BBB6E3`, 9,4:1 sobre `navbar.bg`); o de Excluir continua em `color.error`. **Editar sai da barra na 1.3:** editar vale para um item só, então fica no detalhe da tarefa ou da rotina e no [menu de opções](menu-opcoes.md) do "•••".

## Variantes

| Variante | Uso | Tokens |
| --- | --- | --- |
| Seleção de tarefas | F6 | `navbar.bg`, `color.border-subtle`, `shadow.bar`, `shadow.bar-top`, `font.label`, `color.error`, `target.min-size` |

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Padrão | Conforme a anatomia | Ações aplicam-se aos selecionados | Papel `toolbar`; contador anunciado ao mudar |
| Pressionado | `motion.scale-pressed` + `motion.opacity-pressed` | Feedback curto | Mantém área de 48 dp |
| Foco | Anel `color.focus` | Teclado | Contraste ≥ 3:1 |
| Desabilitado | Opacidade 0,6 quando nada está selecionado | Bloqueia a ação | `{ disabled: true }` |

## Acessibilidade

- **1.4:** o "✕" se chama "Sair da seleção". O número e a palavra formam a região ao vivo. Os botões do dock dizem a ação e a quantidade ("Fixar 2 tarefas", "Excluir 2 tarefas"), começando pelo texto visível. `color.focus` no Selecionar todas tem 7,49:1 sobre `color.action-subtle` (#601; antes, sem fundo, 10,14:1); o ícone do Fixar, 7,49:1 sobre `color.action-subtle`; o ícone do Excluir, 4,77:1 sobre o dock; o número do selo, 5,40:1.

- "✕" tem nome "Cancelar seleção" e devolve o foco ao card de origem.
- O contador é anunciado em região ao vivo educada.
- Excluir combina ícone, texto e número; a confirmação é obrigatória por meio da variante Confirmação do [modal](modal.md), onde confirmar usa o estilo primário e cancelar usa o secundário.

## Faça e evite

- **Faça:** restaure a navbar ao cancelar ou concluir a ação.
- **Evite:** excluir em lote sem confirmação.

## Lacunas

- A confirmação de exclusão em lote usa a variante Confirmação do [modal](modal.md); o texto final fica com a tela de Tarefas.

## Código

**1.4:** `ContextualHeader` recebe o número, a palavra e o botão Selecionar todas/Limpar; `ContextualActionBar` vira o dock flutuante, com as variantes `tonal` (Fixar) e `destructive` (Excluir, com `badge`). Até a 1.3: implementado em [ContextualActionBar.tsx](../../src/view/components/ContextualActionBar.tsx): `ContextualHeader` (✕ "Cancelar seleção" e contador em região ao vivo) e `ContextualActionBar` (ações com ícone em `color.focus` e rótulo; `destructive` usa `color.error` no ícone; `disabled` usa `button.opacity-disabled`). Os dois respeitam a área segura. Testes em `FeedbackComponents.test.tsx`.
