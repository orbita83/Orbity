# Auditoria WCAG 2.2 Nível AA — Todas as Telas do Orbity

- **Issue de referência:** [#374](https://github.com/orbita83/Orbity/issues/374) (relacionadas: `#287`, `#309`)
- **Base avaliada:** `development` no commit `96a540f` (13/12/2026; primeira rodada registrada em `52efeb9`, 11/12/2026)
- **Normas e regras:** `design-system/06-acessibilidade.md`, `design-system/09-fundamentos-ihc.md` (Seções 1, 8 e 9) e skill `ods-a11y-check`
- **Teste automatizado de contraste (`node tests/ods-theme.test.cjs`):** **Passou** (contratos de tema, gradientes amostrados — ação ≥ 5,50:1, progresso ≥ 3,03:1, chip selecionado 4,98:1, reflexo laminado 4,61:1, porcentagem da rotina 4,73:1 — moeda, cores de categoria e perfil nos três temas OK)
- **Resumo dos achados em código:** **34 ocorrências** agrupadas em **10 Issues `[FIX]`** (`#414` a `#423`), sendo **2 de severidade 4** (bloqueio de leitor de tela), **24 de severidade 3** (critérios A/AA) e **8 de severidade 2** (regras voluntárias/mais estritas do ODS: `ACE-7` e `MOB-2`). **9 de 10 já foram corrigidas e encerradas** (`#414`–`#421` e `#423`), restando apenas **`#422`** em aberto. Já encerradas antes da auditoria e não duplicadas: `#326` (PR `#372`) e `#327` (PR `#383`).

---

## 1. Matriz de Cobertura por Tela

| # | Tela / Área | Arquivos principais auditados | Achados em código | Issues (status atual) | Status manual (aparelho / Scanner / Robo) |
| :-: | :--- | :--- | :-: | :--- | :--- |
| 0 | **Chrome global** | `_layout.tsx`, `MainTabBar.tsx`, `NavBar.tsx`, `OnboardingGate.tsx`, `AchievementToastHost.tsx`, `AchievementToast.tsx` | 0 | — | Pendente |
| 1 | **Onboarding** | `onboarding.tsx`, `onboarding-content.tsx`, `OnboardingSplash.tsx`, `OnboardingIllustration.tsx` | 2 | [#414](https://github.com/orbita83/Orbity/issues/414) *(fechada)* | Pendente |
| 2 | **Tela Inicial (`/`)** | `index.tsx`, `index-content.tsx`, `StreakWeekCard.tsx`, `ProgressRing.tsx`, `EarnedStarNotice.tsx` | 0 | — | Pendente *(reauditar após `#373` e `#380`)* |
| 3 | **Tarefas** | `tasks.tsx`, `tasks-content.tsx`, `TaskCard.tsx`, `ExtendedFab.tsx`, `StrikeText.tsx`, `ContextualActionBar.tsx`, `DeleteConfirmSheet.tsx`, `OptionsMenu.tsx` | 2 | [#417](https://github.com/orbita83/Orbity/issues/417) *(fechada)*, [#423](https://github.com/orbita83/Orbity/issues/423) *(fechada)* | Pendente |
| 4 | **Nova Tarefa** | `new-task.tsx`, `new-task-content.tsx`, `HeroTitleField.tsx`, `CategoryChooser.tsx`, `DayStrip.tsx`, `DayTimeBar.tsx`, `TimeGridDialog.tsx`, `TaskPickerModal.tsx`, `SuccessDialog.tsx` | 9 | [#417](https://github.com/orbita83/Orbity/issues/417) *(fechada)*, [#418](https://github.com/orbita83/Orbity/issues/418) *(fechada)*, [#419](https://github.com/orbita83/Orbity/issues/419) *(fechada)*, [#423](https://github.com/orbita83/Orbity/issues/423) *(fechada)* | Pendente |
| 5 | **Detalhe da Tarefa** | `task-details.tsx`, `task-details-content.tsx` | 1 | [#415](https://github.com/orbita83/Orbity/issues/415) *(fechada)* | Pendente |
| 6 | **Rotinas** | `routines.tsx`, `routines-content.tsx` | 1 | [#417](https://github.com/orbita83/Orbity/issues/417) *(fechada)* | Pendente |
| 7 | **Nova Rotina** | `new-routine.tsx`, `new-routine-content.tsx`, `ConfirmDialog.tsx` | 3 | [#417](https://github.com/orbita83/Orbity/issues/417) *(fechada)*, [#419](https://github.com/orbita83/Orbity/issues/419) *(fechada)* | Pendente |
| 8 | **Detalhe da Rotina** | `routine-details.tsx`, `routine-details-content.tsx`, `Snackbar.tsx` | 1 | [#420](https://github.com/orbita83/Orbity/issues/420) *(fechada)* | Pendente |
| 9 | **Modo Foco** | `focus-session.tsx`, `focus-session-content.tsx`, `FocusSessionStage.tsx`, `ChargeBar.tsx`, `FocusWorldPlanet.tsx` | 6 | [#416](https://github.com/orbita83/Orbity/issues/416) *(fechada)*, [#417](https://github.com/orbita83/Orbity/issues/417) *(fechada)*, [#421](https://github.com/orbita83/Orbity/issues/421) *(fechada)* | Pendente *(reauditar após `#375`)* |
| 10 | **Cosmos** | `cosmos.tsx`, `cosmos-content.tsx`, `SkyMap.tsx`, `ConstellationMap.tsx`, `ProceduralPlanet.tsx`, `CosmicSky.tsx` | 2 | **[#422](https://github.com/orbita83/Orbity/issues/422) *(aberta)***, [#423](https://github.com/orbita83/Orbity/issues/423) *(fechada)* | Pendente *(reauditar após `#373`)* |
| 11 | **Conquistas** | `achievements.tsx`, `achievements-content.tsx`, `AchievementListItem.tsx`, `AchievementDetailDialog.tsx`, `AchievementBadge.tsx`, `CollectStarsButton.tsx`, `CoinBalance.tsx`, `CoinFlight.tsx` | 1 | [#417](https://github.com/orbita83/Orbity/issues/417) *(fechada)* | Pendente |
| 12 | **Configurações / Perfil** | `settings.tsx`, `ProfileHeaderCard.tsx`, `ProfileMetricsCard.tsx`, `ProfileShortcutItem.tsx`, `EditProfileNameModal.tsx` | 4 | [#418](https://github.com/orbita83/Orbity/issues/418) *(fechada)*, [#419](https://github.com/orbita83/Orbity/issues/419) *(fechada)*, [#420](https://github.com/orbita83/Orbity/issues/420) *(fechada)*, [#423](https://github.com/orbita83/Orbity/issues/423) *(fechada)* | Pendente *(reauditar após `#379`)* |
| 13 | **Categorias** | `categories.tsx`, `categories-content.tsx` | 3 | [#417](https://github.com/orbita83/Orbity/issues/417) *(fechada)*, [#420](https://github.com/orbita83/Orbity/issues/420) *(fechada)*, [#423](https://github.com/orbita83/Orbity/issues/423) *(fechada)* | Pendente |

---

## 2. Reprovações Verificadas em Código e Status das Issues

| Issue | Status | Sev. | Critério WCAG 2.2 | ID ODS | Tela(s) | Evidência (`arquivo:linha`) | Resumo do problema | Correção pelo ODS |
| :--- | :--- | :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| [#415](https://github.com/orbita83/Orbity/issues/415) | ✅ Fechada | **4** | 4.1.2 Nome, função, valor (A) · 2.1.1 Teclado (A) | `ACE-5` | Detalhe da Tarefa | `src/view/task-details-content.tsx:69-84` | `<View accessible>` envolve a mensagem de erro **e** o botão `"Tentar novamente"`, impedindo foco/acionamento no leitor de tela. | Aplicar `accessible` + `accessibilityRole="alert"` + `accessibilityLiveRegion="polite"` só no bloco de texto, deixando o `PrimaryButton` fora dele. |
| [#416](https://github.com/orbita83/Orbity/issues/416) | ✅ Fechada | **4** | 4.1.2 Nome, função, valor (A) | `ACE-5` | Modo Foco | `src/view/components/FocusSessionStage.tsx:218-226` | `accessibilityLabel="Cronômetro da sessão de foco"` sobrescreve `{timerLabel}`, impedindo o TalkBack/VoiceOver de ler o tempo restante. | Incluir `{timerLabel}` no `accessibilityLabel` ou expor em `accessibilityValue` sem ocultar o valor. |
| [#417](https://github.com/orbita83/Orbity/issues/417) | ✅ Fechada | **3** | 1.4.11 Contraste não textual (AA) | `ACE-1` | Tarefas, Nova Tarefa, Rotinas, Nova Rotina, Modo Foco, Conquistas, Categorias | `ContextualActionBar.tsx:240`; `new-task-content.tsx:624,676,691`; `CategoryChooser.tsx:77`; `DayStrip.tsx:89`; `TaskPickerModal.tsx:174`; `routines-content.tsx:436`; `new-routine-content.tsx:430,481`; `FocusSessionStage.tsx:460,615`; `achievements-content.tsx:209,322-332`; `categories-content.tsx:293-303,471-479` | Controles interativos usam `cosmicBorders.sheet` (1,51:1–1,71:1) ou `border-subtle` (1,16:1), abaixo de 3,0:1. | Trocar o contorno dos controles para `theme.color["border-control"]` (`#7A70B8`, ≥ 4,14:1). |
| [#414](https://github.com/orbita83/Orbity/issues/414) | ✅ Fechada | **3** | 1.3.4 Orientação (AA) · 1.4.4 Redimensionar texto (AA) | `ACE-11`, `ACE-3` | Onboarding | `src/view/onboarding-content.tsx:130-135`; `src/view/components/OnboardingIllustration.tsx:126,146,148,184` | Faltam `insets.left/right` nos passos em paisagem; no passo 3, `height: ARTBOARD` + `styles.week` absoluta podem cortar/sobrepor rótulos em 200%. | Aplicar `insets.left/right` no conteúdo e usar `minHeight: ARTBOARD` com `styles.week` no fluxo normal. |
| [#418](https://github.com/orbita83/Orbity/issues/418) | ✅ Fechada | **3** | 1.4.4 Redimensionar texto (AA) · 1.4.10 Refluxo (AA) | `ACE-3` | Nova Tarefa, Configurações / Perfil | `DayStrip.tsx:82`; `new-task-content.tsx:613`; `ProfileHeaderCard.tsx:63,67` | Largura fixa de 56 dp em `DayStrip`, `periods` sem `flexWrap: "wrap"` e `numberOfLines={1}` sem expansão no nome do perfil. | Usar `minWidth` + padding em `DayStrip`, `flexWrap: "wrap"` em `periods` e remover `numberOfLines={1}` em `ProfileHeaderCard`. |
| [#419](https://github.com/orbita83/Orbity/issues/419) | ✅ Fechada | **3** | 3.3.2 Rótulos ou instruções (A) · 1.3.5 Propósito de entrada (AA) | `MOB-9`, `MOB-10` | Nova Tarefa, Nova Rotina, Configurações / Perfil | `new-task-content.tsx:488-505`; `new-routine-content.tsx:299-317`; `EditProfileNameModal.tsx:80-89`; `TextField.tsx:56-79` | Campo de descrição depende só de `placeholder` (sem `<Text>` visível); campo de nome do perfil não expõe `autoComplete="name"`. | Exibir rótulo `<Text>` permanente acima da descrição e repassar `autoComplete="name"` no `TextField` / `EditProfileNameModal`. |
| [#420](https://github.com/orbita83/Orbity/issues/420) | ✅ Fechada | **3** | 4.1.2 Nome, função, valor (A) | `ACE-5` | Detalhe da Rotina, Configurações / Perfil, Categorias | `routine-details-content.tsx:223-228`; `EditProfileNameModal.tsx:63-76,104-116`; `categories-content.tsx:219-228,293-303` | Botões desabilitados ou no-op (`arrow_upward` no item 0, Fechar e Cancelar durante envio) omitem `accessibilityState={{ disabled }}`. | Declarar `disabled` e `accessibilityState={{ disabled }}` nesses controles. |
| [#421](https://github.com/orbita83/Orbity/issues/421) | ✅ Fechada | **3** | 2.5.3 Rótulo no nome (A) · 4.1.3 Mensagens de status (AA) | `ACE-6`, `ACE-15` | Modo Foco | `focus-session-content.tsx:312,414` (`focusCopy.ts:20,22`); `FocusSessionStage.tsx:290` | `"Escolher a atividade do foco"` quebra a correspondência literal com `"Escolher atividade"`; alertas inline de erro sem `accessibilityLiveRegion="polite"`. | Ajustar `targets.chooseA11y` para começar com `"Escolher atividade"` e adicionar `accessible accessibilityLiveRegion="polite"` nos alertas. |
| [#422](https://github.com/orbita83/Orbity/issues/422) | ⏳ Aberta | **3** | 1.4.1 Uso de cor (A) | `ACE-2` | Cosmos | `src/view/cosmos-content.tsx:142-156,421` | Abas de constelação (`planetTab`) diferenciam a selecionada apenas por cor. | Aplicar peso negrito (`styles.selectedLabel`) e/ou borda/ícone adicional na aba selecionada. |
| [#423](https://github.com/orbita83/Orbity/issues/423) | ✅ Fechada | **2** | 2.3.3 Animação a partir de interações (AAA adotado) · 2.5.8 Alvos (regra ODS) | `ACE-7`, `MOB-2` | Tarefas, Nova Tarefa, Cosmos, Perfil, Categorias | `TimeGridDialog.tsx:75`; `SkyMap.tsx:82-91`; `categories-content.tsx:190-197`; `ProfileHeaderCard.tsx:79,124`; `ProfileShortcutItem.tsx:52,112`; `TaskCard.tsx:186`; `CategoryChooser.tsx:71` | Animações (`fade`, `doubleTap` `withTiming`, `scalePressed`) sem consultar `useReduceMotion()`; `gap` de 4 dp entre alvos em `TaskCard` e `CategoryChooser`. | Aplicar `useReduceMotion()` nos cinco locais e trocar `gap` para `theme.space.sm` (8 dp). |

---

## 3. Pendências Antes de Encerrar a `#374` (Merge do PR)

### 3.1. Issue `[FIX]` da auditoria ainda aberta
- [ ] `#422` — Cosmos: indicador visual além da cor nas abas de constelação (`ACE-2`)

### 3.2. Reauditoria após mudanças de UI ainda abertas
- [ ] `#373` — Manter o céu de estrelas só na sessão de foco *(reauditar Tela Inicial, Cosmos e telas afetadas)*
- [ ] `#375` — Melhorar a interface da sessão de foco *(reauditar Modo Foco)*
- [ ] `#379` — Melhorar a interface do perfil *(reauditar Configurações / Perfil)*
- [ ] `#380` — Refinar a interface da Tela Inicial *(reauditar Tela Inicial)*

### 3.3. Teste rápido manual no aparelho (`design-system/09-fundamentos-ihc.md`, Seção 8.1)
- [ ] **TalkBack ligado:** percorrer o fluxo principal das 13 telas sem olhar para a tela (incl. `AchievementToast`, `Snackbar`, `TimeGridDialog`, `ConfirmDialog`, `EditProfileNameModal` e restauração de foco).
- [ ] **Fonte e tamanho de exibição no máximo (200%):** conferir `ProgressRing` (`100%`), `ProfileMetricsCard`, `DayStrip`, `DayTimeBar`, `Cosmos` (`+bonus`), `CategoryRow` e modais.
- [ ] **Tons de cinza (escala de cinza no Android):** conferir distinção de estados em tarefas, rotinas, conquistas, Cosmos e Onboarding.
- [ ] **Uso com uma mão só e orientação paisagem:** conferir alcance de ações principais, `SafeInputArea` com teclado aberto e foco não obscurecido atrás da `MainTabBar` / FAB / dock contextual.
- [ ] **"Remover animações" ativado no Android:** confirmar que `FocusWorldPlanet`, `ChargeBar`, `CosmicSky` e modais respeitam o ajuste visualmente.

### 3.4. Ferramentas externas (Android / Firebase)
- [ ] **Accessibility Scanner (Android):** executar nas 13 telas e anexar/registrar os achados.
- [ ] **Robo test (Firebase Test Lab):** executar no build atualizado e registrar os resultados de acessibilidade.
