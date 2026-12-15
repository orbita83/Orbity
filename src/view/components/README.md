# components

## Overview

Componentes de UI reutilizáveis da camada `view`, construídos sobre primitivas do React Native (`View`, `Pressable`, `Text`, `ScrollView`) e estilizados exclusivamente a partir dos tokens de `../theme/tokens.ts` (`themes`, `OrbityTheme`). Todos os componentes são exportados de forma nomeada e são puramente de apresentação: recebem dados e callbacks por props e não acessam casos de uso, DataSources ou serviços. A única exceção é o `AppLifecycle`, o ponto raiz sem UI dos efeitos globais ([ADR-0003](../../../docs/05-architecture/decisions/ADR-0003.md)).

Os arquivos `*.stories.tsx` (`TaskCard`, `FilterChips`, `NavBar`, `PrimaryButton`, `OdsGlobal` e outros) são histórias do Storybook (`@storybook/react-native-web-vite`), não fazem parte do código de produção e não são importados pelo app. Os arquivos `*.test.tsx` contêm testes Jest.

## Interface

- `MainTabBar.tsx`
  - `MainTabBar({ state, emitter, navigateToTab, descriptors }: MainTabBarProps)`: barra de abas customizada para o `Tabs` do Expo Router; usada em `src/app/_layout.tsx`. Renderiza `NavBar` com `theme={themes.cosmic}` dentro de um `View` com `paddingBottom: insets.bottom` (`useSafeAreaInsets`).
  - `MainTabBarProps`: tipo derivado de `Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0]`.
  - Mapeamentos internos (não exportados) `routeByTab` / `tabByRoute`: `inicio` <-> `index`, `tarefas` <-> `tasks`, `rotinas` <-> `routines`, `cosmos` <-> `cosmos`. Configurações, Conquistas e Categorias não têm aba e escondem a barra.
- `AppLifecycle.tsx`: `AppLifecycle()`, componente raiz sem UI montado uma vez em `src/app/_layout.tsx`. Só chama `useAppLifecycleViewModel()` e retorna `null`. Na inicialização, faz os lembretes aparecerem com o app em primeiro plano (#269) e passa a abrir Tarefas ao tocar num lembrete, a partir de qualquer tela e no início a frio (#270). Também reagenda os lembretes futuros quando a permissão de alarmes exatos muda (#293). Fica depois do `Tabs`, para que o navegador já exista quando essa navegação rodar.
- `CheckCircle.tsx`: `CheckCircle({ checked, onToggle, accessibilityLabel, disabled?, pop? })`, círculo de concluir com papel `checkbox` e alvo de 48 dp; com `pop`, o ✓ pula ao marcar (`motion.pop`, "Para hoje").
- `EarnedStarNotice.tsx`: `EarnedStarNotice({ message, reduceMotion })`, aviso da estrela do dia na Tela Inicial (ODS 1.4): moeda e texto em `color.action-subtle` com contorno dourado, visível por `motion.toast.visible` e anunciado sem mover o foco.
- `SuccessDialog.tsx`: `SuccessDialog({ visible, title, message, actionLabel, onClose, secondaryActionLabel?, onSecondaryAction? })`, variante de sucesso do Modal ("Tarefa criada!"). A ação secundária só aparece com o rótulo e o callback (ex.: convite para alarmes exatos, #293).
- `ConfirmDialog.tsx`: `ConfirmDialog(props)`, variante Confirmação do Modal; a ação de confirmação (`confirmLabel`) recebe `PrimaryButton` (`onConfirm`) e o ✕ e a ação de cancelamento (`cancelLabel`, estilo secundário com borda) chamam `onCancel`. Fica no detalhe da rotina, em Categorias, no descarte e no fim da sessão de foco.
- `DeleteConfirmSheet.tsx`: `DeleteConfirmSheet(props)`, folha de confirmação de exclusão das listas de Tarefas e Rotinas (ODS 1.4): até 3 itens (`items`, com `+ N` em `moreLabel`), Cancelar e Excluir destrutivo (`button.bgDestructive`), subida em `motion.sheet.enter` e itens em cascata.
- `ContextualActionBar.tsx`: seleção múltipla do ODS 1.4. `ContextualHeader({ count, countWord, toggleAllLabel, onToggleAll, onCancel, popKey })` mostra o ✕ "Sair da seleção", o número em `font.count` (pula a cada mudança, `motion.selection.pop`) e Selecionar todas/Limpar, e desce ao entrar (`motion.selection.header`). `ContextualActionBar({ actions, accessibilityLabel })` é o dock flutuante (`shadow.dock`), que sobe ao entrar (`motion.selection.dock`); `ContextualAction` = `{ id, label, accessibilityLabel?, icon, onPress, variant?: "tonal" | "destructive", badge?, disabled? }`.
- `SelectionMark.tsx`: `SelectionMark({ selected, popKey })`, marca de seleção de 28 dp (`size.selection-mark`) num alvo de 48 dp, que pula a cada mudança na seleção quando marcada. Decorativa: o estado fica no `checkbox` do card.
- `SelectedCardSurface.tsx`: `SelectedCardSurface({ selected })`, fundo do card cósmico com o gradiente `card-selected` que aparece em `motion.selection.card`.
- `IconTile.tsx`: `IconTile({ icon, hue?, size? })`, quadro decorativo com o ícone de uma rotina ou categoria; `hue` pinta o ícone e o fundo a 12% (cores de categoria, ODS 1.4) e `size` é `md` (60 dp) ou `sm` (40 dp).
- `StreakWeekCard.tsx`: `StreakWeekCard({ days, week, reduceMotion })`, sequência da Tela Inicial com a chama que tremula (`motion.flame.flicker`) e a semana de segunda a domingo (dia estudado dourado com ✓ e pulo `motion.pop`, hoje sem estudo com contorno dourado de 2 dp) com a onda `motion.week.float`; `describeStreakWeek` monta o rótulo único do leitor de tela.
- `WeekDayDot.tsx`: `WeekDayDot({ state, style? })` e `WeekDayLabel({ label, isToday })`, círculo e rótulo de um dia da semana com o visual dourado da sequência, compartilhados pelo `StreakWeekCard` e pela faixa "Esta semana" do Detalhe da Rotina (#567). `state`: `done`, `pendingToday`, `open` e `unscheduled` (fora dos dias da rotina).
- `ProgressRing.tsx`: `ProgressRing({ ratio, label, reduceMotion })`, anel de progresso do dia (`size.progress-ring`, 80 dp) em `cosmicGradients.progress-ring`, que cresce em `motion.ring.fill`, com a luz líquida (`effect.liquid.*`) só no trecho preenchido; decorativo, o valor fica no rótulo do card.
- `ChargeBar.tsx`: `ChargeBar({ progress, running, reduceMotion })`, barra do ciclo do Modo Foco com a carga (`effect.charge.*`): listras, aura e núcleo, sem mudar a altura da barra; `chargeSpeedFor` escolhe uma das três velocidades. O papel `progressbar` fica no componente pai.
- `CategoryTag.tsx`: `CategoryTag({ label, symbol, theme? })`, tag informativa e não interativa da categoria de estudo, anunciada como "Categoria: <rótulo>" (`design-system/04-componentes/tag-categoria.md`).
- `SafeInputArea.tsx`: `SafeInputArea({ children, style? })`, área de formulário que sobe com o teclado para o campo em edição não ficar escondido (#263).
- `ScreenHeader.tsx`: `ScreenHeader({ title, onBack, variant?, backLabel })`, cabeçalho das telas empilhadas (seta ou ✕).
- `SkeletonCards.tsx`: `SkeletonCards({ count?, accessibilityLabel })`, esqueleto estático dos cards enquanto os dados carregam (padrões F5 e F8), com os tokens do esqueleto da Início.
- `Snackbar.tsx`: `Snackbar({ message, actionLabel?, onAction? })`, aviso curto com ação opcional.
- `StrikeText.tsx`: `StrikeText({ text, struck, style?, theme?, accessibilityRole? })`, texto com o risco de tarefa ou rotina concluída desenhado pelo app (`theme.strike`, 3 dp), porque o tachado nativo não é redesenhado no Android quando só a decoração muda (#435). No Storybook (web), usa o tachado do navegador.
- `TextField.tsx`: `TextField(props)`, campo de texto com rótulo visível, `requirement`, `helper`, `error` e `multiline`.
- `PlaceholderScreen.tsx`
  - `PlaceholderScreen({ title, message })`: tela de espera com `ScrollView`, título com `accessibilityRole="header"` e mensagem; usa fixamente `themes.cosmic`.
- `TaskCard.tsx`
  - `TaskCard(props: TaskCardProps)`: cartão de tarefa com checkbox (`accessibilityRole="checkbox"`), título, `category` e `dueDate` opcionais e botão de opções opcional.
  - `TaskCardProps`: `title`, `dueDate?`, `category?` (`TaskCardCategory`: `{ label, symbol }`, mostrada como `CategoryTag`), `completed`, `onToggleCompleted`, `onOptionsPress?`, `onLongPress?`, `pinned?`, `selectionMode?`, `selected?`, `onToggleSelected?`, `theme?` (padrão `themes.cosmic`).
- `FilterChips.tsx`
  - `FilterChips<T extends string = TaskFilter>(props: FilterChipsProps<T>)`: grupo `accessibilityRole="radiogroup"` de chips; padrão `filters = DEFAULT_TASK_FILTERS`, `accessibilityLabel = "Filtros de tarefas"`, `theme = themes.light`.
  - `FilterChipItem(props: FilterChipItemProps)`: chip individual com `accessibilityRole="radio"` e anel de foco.
  - `TaskFilter`: `"all" | "pending" | "completed"`.
  - `FilterChipOption<T>`: `{ id: T; label: string }`.
  - `DEFAULT_TASK_FILTERS`: `all` ("Todos"), `pending` ("Pendentes"), `completed` ("Concluídas").
  - `FilterChipItemProps`, `FilterChipsProps<T>`.
- `MaterialSymbol.tsx`
  - `MaterialSymbol({ name, filled = false, color, size = 24 })`: ícone SVG decorativo a partir do mapa interno `SYMBOL_PATHS`.
  - `MaterialSymbolName`: `"home" | "check_circle" | "description" | "assignment" | "autorenew" | "auto_awesome" | "person" | "add"`.
  - `MaterialSymbolProps`.
- `NavBar.tsx`
  - `NavBar(props: NavBarProps)`: barra de navegação inferior com `accessibilityRole="tablist"`; padrões `visible = true`, `theme = themes.light`, `tabs = DEFAULT_NAV_TABS`.
  - `NavTabId`: `"inicio" | "tarefas" | "rotinas" | "cosmos"`.
  - `NavTabItem`: `{ id, label, iconSymbol: MaterialSymbolName, accessibilityHint }`.
  - `DEFAULT_NAV_TABS`: quatro abas (Início/`home`, Tarefas/`description`, Rotinas/`autorenew`, Cosmos/`star`).
  - `NavBarProps`: `activeTab`, `onSelectTab`, `visible?`, `theme?`, `tabs?`.
- `PrimaryButton.tsx`
  - `PrimaryButton(props: PrimaryButtonProps)`: botão primário com `accessibilityRole="button"`, `accessibilityLabel={label}` e anel de foco.
  - `PrimaryButtonProps`: `label`, `onPress`, `accessibilityHint?`, `disabled?` (padrão `false`), `theme?` (padrão `themes.light`).

## Invariants

- Estilos derivam de tokens do tema (`theme.color`, `theme.space`, `theme.radius`, `theme.font`, `theme.target`, `theme.focus`, `theme.button`, `theme.navbar`, `theme.primitive`, `theme.componentOverrides`). Exceções literais presentes no código: opacidade de pressionado (`chipPressed: 0.85`, `tabItemPressed: 0.7`), sombra/borda de `NavBar` (`borderTopWidth: 1`, `shadowOpacity: 0.06`, `shadowRadius: 4`, `shadowOffset`), `borderColor: "transparent"` no `focusContainer` da `NavBar` e `fontWeight` `"700"`/`"500"` nos rótulos de `FilterChipItem`.
- Alvos de toque interativos respeitam `theme.target.minSize` (48) via `minHeight`/`minWidth` (`TaskCard`, `FilterChipItem`, `NavBar`), ou `theme.button.minHeight`/`minWidth` (`PrimaryButton`).
- Estado não depende apenas de cor: `TaskCard` mostra "✓" e o título riscado (`StrikeText`) quando `completed`; `FilterChipItem` muda `fontWeight` quando `selected`; `NavBar` alterna `MaterialSymbol` `filled`, o indicador `iconIndicatorActive` e o peso do rótulo para a aba ativa, e o rótulo textual fica sempre visível.
- Acessibilidade: `TaskCard` expõe `accessibilityState={{ checked }}` e rótulo "Concluir/Desmarcar tarefa: <title>"; `FilterChipItem` expõe `accessibilityState={{ checked, disabled }}`; `NavBar` expõe `accessibilityState={{ selected }}` e rótulo "Aba <label>, <n> de <total>"; textos usam `allowFontScaling`; `MaterialSymbol` é `accessible={false}`.
- `NavBar` retorna `null` quando `visible` é `false`.
- `FilterChips` marca como selecionado o chip cujo `filter.id === selectedFilter` e chama `onSelectFilter(filter.id)` no toque; não guarda o filtro selecionado em estado próprio.
- `MainTabBar` retorna `null` nas rotas fora das abas (como `new-task`, `new-routine`, `routine-details`, `focus-session` e `settings`) e quando a tela ativa define `tabBarStyle: { display: "none" }` (seleção múltipla de Tarefas).
- `MainTabBar` só navega quando a rota alvo existe em `state.routes`, é diferente da rota ativa e o evento `tabPress` não teve `defaultPrevented`.
- `MaterialSymbol` usa o caminho `filled` quando `filled` é `true` (com fallback para `outlined`) e renderiza `Svg`/`Path` de `react-native-svg`.

## Side Effects

- `MainTabBar`: chama `emitter.emit({ type: "tabPress", target, canPreventDefault: true })` e `navigateToTab(route.key)` (props da barra de abas do Expo Router 58); lê insets de área segura via `useSafeAreaInsets`.
- Estado local de foco via `useState`: `isFocused` em `FilterChipItem` e `PrimaryButton`, `focusedTabId` em `NavBar`.
- Demais componentes não têm efeitos colaterais além de invocar os callbacks recebidos por props.

## Verification

- Run: `npm test`
- Testes existentes nesta pasta: `MainTabBar.test.tsx`, `PlaceholderScreen.test.tsx`, `PrimaryButton.test.tsx`, `FormControls.test.tsx` e `FeedbackComponents.test.tsx`.
