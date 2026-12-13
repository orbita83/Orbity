# Modal (Modal)

Origem no sistema base: Material 3, Dialog. Situação: Novo (1.2). Motivo: apresentar detalhes (como a conquista em F3) sobre a tela atual, com véu escuro e fechamento explícito por "✕".

Referências locais: [05-padroes.md](../05-padroes.md#6-conquistas-f3), [cartao-conquista.md](cartao-conquista.md) e [06-acessibilidade.md](../06-acessibilidade.md).

## Quando usar

- Use para o detalhe da conquista (1.4) e para confirmações curtas (exclusão individual ou em lote de tarefas, exclusão de rotina, descarte de alterações e futuras confirmações). Desde a 1.4, a confirmação de exclusão sobe do rodapé como folha (variante Confirmação, abaixo).

## Quando não usar

- Não use para formulários longos de criação; use tela própria.
- Não use para conteúdo que o estudante precise comparar com a tela de fundo.

## Anatomia

1. Véu: `color.scrim` (`rgba(3, 4, 23, 0.72)`) cobrindo a tela inteira.
2. Superfície: `color.surface-variant`, cantos `radius.sheet` (24 dp), fio `color.border-subtle`, sombra `shadow.modal`, padding `space.lg`.
3. Botão "✕" no canto superior, 48 × 48 dp, nome "Fechar".
4. Conteúdo: título `font.title`, descrição `font.body`; no detalhe da conquista, medalha de 120 dp com `radius.xl`.
5. Ações: `PrimaryButton` (ex.: "Compartilhar") no rodapé.

## Variantes

| Variante | Uso | Tokens |
| --- | --- | --- |
| Detalhe | Conquista | Anatomia acima |
| Sucesso | Confirmação de criação ("Tarefa criada!") | Mesmos tokens; ícone `check` de `size.dialog-icon` em círculo com borda `color.success`; uma ação principal e, opcionalmente, uma ação secundária abaixo dela, no estilo secundário da variante Confirmação (ex.: "Permitir alarmes e lembretes", #293) (`SuccessDialog.tsx`) |
| Seleção | Escolher data, horário ou categoria | Mesmos tokens; lista de opções em `radiogroup` ([seletor-opcoes.md](seletor-opcoes.md), `TaskPickerModal.tsx`) |
| Descarte (1.4) | "Descartar alterações?" ao sair da edição de uma rotina com alterações | Diálogo centralizado da variante Confirmação, sem o ícone de 96 dp e sem ✕: título, mensagem, **Descartar** (primário) e **Continuar editando** (secundário, também o voltar do Android). Padding `space.lg` em toda a volta (`ConfirmDialog.tsx`, sem `icon` e com `dismissible={false}`) |
| Confirmação (folha, 1.4) | Ação destrutiva em Tarefas e Rotinas: excluir tarefas ou rotinas (uma ou várias) pelo "•••", pela seleção múltipla ou pelo Detalhe da Rotina (#499) | Ver "Confirmação em folha (1.4)" abaixo. Substitui o diálogo centralizado com ícone de 96 dp e `PrimaryButton` da 1.3 |

### Confirmação em folha (1.4)

Aprovada no protótipo do Claude Design (página 0.4, telas Tarefas e Rotinas) em 04/12/2026. A confirmação deixa de ser um diálogo no meio da tela e sobe do rodapé, perto do polegar e da barra de seleção que a abriu, mostrando **o que** vai ser excluído.

1. **Véu:** `color.scrim` cobrindo a tela; tocar nele cancela.
2. **Folha:** presa ao rodapé, largura total, cantos superiores `radius.sheet` (24 dp), gradiente `cosmicGradients.card`, fio superior `cosmicTokens.color.sheetBorder`, sombra `shadow.sheet`, padding `space.lg` nas laterais e embaixo (somado à área segura), `space.lg` entre os blocos.
3. **Alça:** `size.handle-width` × `size.handle-height` (40 × 4 dp) em `cosmicTokens.color.sheetBorder`, decorativa.
4. **Cabeçalho:** [quadro de ícone](quadro-icone.md) de 56 dp com o ícone `delete_outline` em `color.error` e o fundo `color.error` a 12%, ao lado do título em `font.title` e do subtítulo em `font.body-sm` com `color.on-surface-variant`.
   - Título: "Excluir tarefa?" / "Excluir N tarefas?" (ou rotina, rotinas).
   - Subtítulo: "Dá para desfazer logo depois." Em rotinas com tarefas, diz quantas saem junto: "5 tarefas saem junto. Dá para desfazer."
5. **Itens:** até 3 itens que serão excluídos, em linhas de 48 dp (`target.min-size`) com `radius.lg`, fundo `navbar.bg` e contorno `color.border-subtle`, título em `font.body` numa linha só (reticências) e o aro do [CheckCircle](circulo-concluir.md) em `color.border-control` (rotinas mostram o quadro de ícone da rotina e quantas tarefas tem). Além de 3, uma linha "+ N tarefas" em `font.body-sm`. Lista com nome acessível "Itens que serão excluídos".
6. **Ações lado a lado,** com `space.sm` entre elas e larguras iguais: **Cancelar** (secundário contornado, contorno `color.border-control`, texto `color.on-surface`) à esquerda e **Excluir** ([botão destrutivo](botao.md#destrutivo-14), com ícone) à direita.

**Movimento:** a folha sobe em `motion.sheet.enter` e o véu aparece junto em `motion.duration.medium`; os itens entram com `motion.sheet.item`, em cascata de `motion.stagger` (60 ms). Com movimento reduzido, tudo aparece sem animação.

**Sem "✕":** as saídas são Cancelar, o toque no véu e o voltar do Android. O primeiro foco vai para o título.

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Aberto | Véu e superfície | Foco vai para o título ou o "✕" | Papel de diálogo modal, título anunciado |
| Fechando | Desvanecimento em `motion.duration.short` | Fecha por "✕" (na folha de confirmação, por Cancelar), `Escape`, gesto de voltar ou toque no véu | Foco volta ao elemento de origem |
| Hover, pressionado | Nos controles internos, conforme cada componente | — | — |
| Foco | Confinado ao modal | Tab circula dentro dele | WCAG 2.4.3 |
| Desabilitado | Não se aplica | — | — |

## Acessibilidade

- Confine o foco enquanto aberto e restaure-o ao fechar.
- Com movimento reduzido, abra e feche sem escala, apenas com opacidade curta ou instantânea.
- Texto sobre a superfície: `#FAF9FF` sobre `#141332` = 17,16:1.
- Folha de confirmação (1.4): papel `alertdialog`, nome pelo título. Rótulo do Excluir `#030417` sobre `color.error` = 5,40:1; limite do botão sobre a folha 4,77:1 (`#141332`) e 5,04:1 (`#0D0E26`); contorno do Cancelar 4,14:1 e 4,37:1; itens `#FAF9FF` sobre `navbar.bg` = 18,13:1. O ícone em `color.error` sobre o quadro tingido fica em 4,38:1, acima dos 3:1 de ícone. A exclusão é anunciada pelo título e pelo rótulo, nunca só pelo vermelho.

## Faça e evite

- **Faça:** ofereça sempre o "✕" visível. Exceção (1.4): a folha de confirmação e o descarte de alterações não têm "✕"; Cancelar ou Continuar editando fazem esse papel.
- **Faça:** mostre na folha de confirmação o que vai ser excluído, para o estudante conferir antes de tocar em Excluir.
- **Evite:** brilho em volta da superfície; use `shadow.modal`.

## Código

A variante Confirmação está em [ConfirmDialog.tsx](../../src/view/components/ConfirmDialog.tsx) (`Modal` do React Native com `transparent`), com histórias em `FeedbackComponents.stories.tsx` para exclusão individual de tarefa, exclusão múltipla de tarefas e exclusão de rotina. O componente recebe título, mensagem, rótulos e callbacks configuráveis, permitindo reutilização em futuras telas sem duplicação. O botão de confirmação (`confirmLabel`) utiliza `PrimaryButton`, enquanto o cancelamento (`cancelLabel`), o ✕ e o voltar do Android acionam `onCancel`. A folha de confirmação (1.4) está em [DeleteConfirmSheet.tsx](../../src/view/components/DeleteConfirmSheet.tsx), usada nas listas de Tarefas e Rotinas e no Detalhe da Rotina (#499). O `ConfirmDialog` centralizado continua nas confirmações que o protótipo ainda não redesenhou: excluir categoria, descartar alterações, encerrar a sessão de foco e sair do Modo Foco com o foco em andamento (#433). A variante Detalhe da conquista está em [AchievementDetailDialog.tsx](../../src/view/components/AchievementDetailDialog.tsx) (#333): medalha de 120 dp, nome em `font.title`, critério em `font.body` e um quadro de estado. Na conquista alcançada, o quadro mostra "Conquista concluída", a data e, desde a 1.4, o botão **Coletar** com o valor da conquista (ou "N de poeira estelar coletada", depois da coleta; ver [moeda.md](moeda.md)). Na ainda não alcançada, mostra a medalha pendente, o progresso "x de y" em texto e barra e quanto falta, em tom de convite, e "Vale N de poeira estelar ao concluir.". Fecha pelo ✕, pelo voltar do Android e pelo toque no véu, e o foco do leitor de tela volta à conquista de origem. O botão Compartilhar entra na #219.

```tsx
<ConfirmDialog
  visible={visible}
  icon="delete_outline"
  title="Excluir a rotina Matemática?"
  message="Ela sai da sua lista e não aparece mais nos próximos dias."
  cancelLabel="Manter rotina"
  confirmLabel="Excluir rotina"
  onCancel={closeDialog}
  onConfirm={deleteRoutine}
/>
```
