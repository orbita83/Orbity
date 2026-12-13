# Conquistas: catálogo, desbloqueio na ação, estrela por conquista e toast

> **Status:** Implemented (sem `/egm:egm-review`) · **Autor:** MateusARJ · **Data:** 2026-12-01 · **Issues:** #216 e #333 (compartilhamento na #219)
>
> Continua o registro de estrelas da #214 (migração v5, `IStarDataSource`). A revisão `/egm:egm-review` foi dispensada pelo operador (EGM é opcional, `AGENTS.md`, Seção 4), que aprovou o design depois da prévia interativa em 01/12/2026.

> **Nome da moeda (#454):** nas telas, a estrela que se ganha e se gasta se chama **poeira estelar**. Este design e o código (`stars`, `collectStars`) mantêm "estrela" como nome interno.

## Atualização da 1.4: estrelas pela dificuldade e Coletar (03/12/2026)

Aprovada pelo operador junto com a página 0.4 do protótipo. Diverge deste design nestes pontos, e onde divergir vale esta seção:

- **Recompensa pela dificuldade (substitui "uma estrela por conquista"):** cada definição tem `reward`: 1 inicial, 2 média, 3 difícil, 5 épica e 2 nas secretas (`ACHIEVEMENT_REWARD` em `achievement.ts`). A meta continua sendo por ação, nunca por tempo sozinho.
- **Coleta manual:** desbloquear não credita mais a estrela. `IAchievementUseCases` ganha `collectStars(id)` e `collectAllStars()`; cada estrela usa a chave `achievement:<id>` (a primeira) ou `achievement:<id>:<n>`, então coletar de novo não duplica. A estrela que a versão anterior concedeu sozinha conta como a primeira coletada. `AchievementProgress` ganha `collected`.
- **Som:** coletar toca o som da moeda por `ISoundService` (implementado com `expo-audio` na infraestrutura, [ADR-0006](../05-architecture/decisions/ADR-0006.md)); a falha do som nunca quebra a coleta.
- **Som no desbloqueio (#376, 10/12/2026):** `checkAfterAction` toca a fanfarra (`"achievement"`) uma vez quando a ação libera uma ou mais conquistas, sem esperar o áudio; `syncSilently` (D4) continua mudo. Se o **Coletar** liberar uma conquista de estrelas, moeda e fanfarra tocam juntas.
- **Tela:** saldo `CoinBalance` no cabeçalho, aviso com **Coletar tudo**, chip com o valor e **Coletar** em cada conquista, moedas que voam até o saldo e anúncio para o leitor de tela. O toast diz "N de poeira estelar para coletar" (D5 e CUJ 1 passam a valer com essa troca; no CUJ 1, o total sobe 1 com a sequência e mais 1 quando o estudante coleta).
- **Economia em aberto:** com 1 estrela por dia e o foco a 1 estrela por 10 min, as 49 estrelas das quatro constelações acabam em cerca de 8 a 9 dias de uso; as conquistas são cerca de 20% da renda. O ritmo do foco e o preço das constelações não mudaram nesta entrega.

## Overview

As conquistas passam a fazer parte do domínio. Esta mudança cria:

- um catálogo fixo de conquistas com critérios mensuráveis;
- o registro das conquistas alcançadas (migração v9, SQLite e em memória);
- a verificação **no momento da ação** do estudante, com uma estrela por conquista;
- a tela Conquistas, com lista, busca e progresso;
- um aviso de desbloqueio em forma de **toast**, no estilo do aviso de conquista do Minecraft, que desliza do topo e vale para o app inteiro.

O detalhe da conquista (modal) veio depois, na #333 (D15), e o botão Compartilhar fica na #219.

## The Problem

A tela Conquistas é provisória (`ProfilePlaceholderScreen`). Nada no código calcula ou registra uma conquista. O `ProfileUseCases` devolve `achievementsCount: 0` fixo. O atalho do painel deslizante da Início está desabilitado com o texto "em breve" (`tela-inicial-base.md`, D16). O RF-0017 CA-02 pede uma estrela por conquista, e o `IStarDataSource` já aceita `source_type = 'achievement'`, mas ninguém a concede.

## Goals

- **G1:** Catálogo de conquistas puro no domínio, com métrica e alvo, e textos encorajadores (`01-principios.md`).
- **G2:** Uma conquista só é registrada quando o critério é atingido, uma única vez, e gera exatamente uma estrela (RN-0005 CA-01/CA-02, RF-0017 CA-02/CA-04).
- **G3:** A verificação acontece logo depois da ação que muda a métrica, nunca por data do calendário.
- **G4:** A cadeia estrela → conquista → estrela termina sempre.
- **G5:** Tela Conquistas com lista, busca e progresso "x de y" das não alcançadas, acessível pelo Perfil e pelo painel da Início.
- **G6:** Toast de desbloqueio global, com fila, acessível e com respeito à redução de movimento. Tocar nele abre a conquista.

## Non-Goals

- Modal de detalhe da conquista: entregue depois, na #333 (D15).
- Compartilhar (#219).
- Estrela de conquista desenhada no Cosmos (RF-0018; o registro de estrelas já a inclui).
- Conquistas configuráveis pelo estudante, ocultas ou com prazo.

## Decisions & Open Questions

| Id | Decisão |
| :-- | :------ |
| **D1** | **Desbloqueio na ação** (operador, 01/12/2026). Concluir tarefa, concluir rotina, encerrar sessão de foco e registrar atividade disparam a verificação. Nenhum temporizador nem data do calendário concede conquista. As de sequência continuam, mas só são verificadas quando há ação. A data guardada é só o registro de quando aconteceu. |
| **D2** | **Catálogo inicial** (operador): tarefas, rotinas, foco, estrelas e sequência (tabela em "Catálogo"). Os ids são estáveis porque entram na chave da estrela (`achievement:<id>`). |
| **D3** | **Não alcançadas visíveis** como meta, com progresso "x de y" (operador; resolve a pendência do FL-0013). |
| **D4** | **Retroativo silencioso** (operador). Na abertura do app, `syncSilently()` registra as conquistas já atingidas por quem vem da 0.1.0, com as estrelas, sem toast. |
| **D5** | **Toast estilo Minecraft** (operador): cartão escuro que desliza do topo, com medalha, "Conquista alcançada!", o nome e "+1 estrela". Fica cerca de 4 s, e vários entram em fila. Tocar abre a tela Conquistas com a conquista em destaque (o modal vem na #333). O visual é original, com tokens do ODS, sem arte nem som do jogo (o som do desbloqueio é próprio, #376). |
| **D6** | **Ponto fixo com limite.** Depois de desbloquear, só a métrica `stars` é recalculada, e o laço para quando não há conquista nova ou quando atinge o tamanho do catálogo. A estrela da conquista não chama a verificação de novo. |
| **D7** | **Ordem estrela → registro e reconciliação.** Para cada conquista nova, primeiro `awardIfNew(star)`, depois `unlockIfNew`. Cada verificação também chama `awardIfNew` para as conquistas já registradas, o que é idempotente e recupera uma estrela perdida numa falha entre os dois passos. |
| **D8** | **Conquistas nunca são retiradas** (RN-0003). Reabrir uma tarefa diminui o contador, mas a conquista registrada fica. |
| **D9** | **Gancho nos casos de uso**, e não nas ViewModels. `TaskUseCases`, `RoutineUseCases`, `FocusUseCases` e `StreakUseCases` recebem, como último parâmetro opcional, o contrato `IAchievementUseCases`, importado só por tipo, como o `ARCHITECTURE.md` permite. Assim, toda ação verifica, venha de qual tela vier. O próprio `checkAfterAction` absorve a falha e devolve `[]`, então a ação principal nunca é desfeita. |
| **D10** | **Aviso por porta de eventos.** `IAchievementEvents` (`src/model/services/`) com `publish` e `subscribe`, e a implementação em memória em `src/infra/services/`. A ViewModel do toast assina pelo caso de uso (`IAchievementUseCases.subscribeUnlocked`), sem acessar `container.services`. |
| **D11** | **Métricas.** `completedTasks` conta as tarefas avulsas concluídas agora (`taskDS.listAll()`). `completedRoutines` vem de `IRoutineDataSource.countCompletedOccurrences()`. `focusSessions` vem de `IFocusSessionDataSource.countCompletedSessions()`, que conta as sessões encerradas com pelo menos um ciclo de foco inteiro. `stars` vem de `IStarDataSource.countAll()`. `currentStreak` é `calculateStreak(dailyActivity.listDays(), hoje).current`. |
| **D13** | **Conquistas secretas** (operador, 01/12/2026). Cada definição tem `hidden`. Uma secreta não alcançada fica fora da lista e da busca. A tela mostra só a frase "Ainda há N conquistas secretas para descobrir". Ao ser descoberta, ela passa a aparecer na lista com o selo "Secreta", e o toast diz "Conquista secreta descoberta!". Dá estrela como as outras. |
| **D14** | **Métricas de contexto da ação** para as secretas. `checkAfterAction(context)` recebe `{ kind, at }`, com `kind` igual a `task`, `routine`, `focus` ou `activity`, e `at` igual ao instante local da ação.<br>As métricas derivadas são:<br>• `nightCompletions` e `earlyCompletions`: hora local de `at`, só quando `kind = task`.<br>• `tasksCompletedToday`: a `Task` não guarda o instante da conclusão. Por isso, a v9 cria também `achievement_daily_counts(date TEXT PRIMARY KEY, task_completions INTEGER)`, incrementada pelo `checkAfterAction` quando `kind = task`.<br>• `comebacks`: a ação registra o primeiro dia depois de um intervalo de 7 dias ou mais em `daily_activity`.<br>• `maxFocusCycles`: `completedFocusCycles` da sessão encerrada.<br>As de horário não entram no retroativo silencioso, porque o histórico não guarda a hora (D4). |
| **D15** | **Detalhe da conquista** (#333, operador, 01/12/2026). Tocar num item da lista abre o modal de detalhe (`modal.md`, variante Detalhe). Na conquista ainda não alcançada, o modal mostra a medalha pendente, o critério, o progresso "x de y" e quanto falta. O toque no toast abre a lista com o detalhe já aberto; ao fechar, a conquista fica em destaque. Uma secreta não descoberta nunca abre detalhe. |
| **D12** | **Migração v9:** tabela `achievements(achievement_id TEXT PRIMARY KEY, unlocked_at TEXT NOT NULL, unlocked_date TEXT NOT NULL)`. |

### Ainda em aberto

- **Q1:** O toast deve aparecer sobre o Modo Foco? A proposta é que sim, porque é curto e não interativo por padrão.

## Catálogo

| id | Título | Critério | Métrica | Alvo |
| :-- | :-- | :-- | :-- | :-: |
| `first-task` | Primeira tarefa | Conclua sua primeira tarefa. | completedTasks | 1 |
| `tasks-10` | Ritmo de estudo | Conclua 10 tarefas. | completedTasks | 10 |
| `tasks-50` | Mente em órbita | Conclua 50 tarefas. | completedTasks | 50 |
| `first-routine` | Primeira rotina | Conclua sua primeira rotina. | completedRoutines | 1 |
| `routines-10` | Rotina em dia | Conclua 10 rotinas. | completedRoutines | 10 |
| `first-focus` | Primeira sessão de foco | Conclua sua primeira sessão de foco. | focusSessions | 1 |
| `stars-5` | Primeira constelação | Reúna 5 de poeira estelar. | stars | 5 |
| `stars-20` | Céu estrelado | Reúna 20 de poeira estelar. | stars | 20 |
| `streak-3` | Sequência de 3 dias | Estude por 3 dias seguidos. | currentStreak | 3 |
| `streak-7` | Sequência de 7 dias | Estude por 7 dias seguidos. | currentStreak | 7 |
| `streak-14` | Sequência de 14 dias | Estude por 14 dias seguidos. | currentStreak | 14 |
| `streak-30` | Sequência de 30 dias | Estude por 30 dias seguidos. | currentStreak | 30 |

### Secretas (D13)

| id | Título | Critério (revelado só depois de descoberta) | Métrica | Alvo |
| :-- | :-- | :-- | :-- | :-: |
| `night-owl` | Coruja do cosmos | Conclua uma tarefa entre meia-noite e 5h. | nightCompletions | 1 |
| `early-light` | Primeira luz | Conclua uma tarefa entre 5h e 7h. | earlyCompletions | 1 |
| `marathon` | Maratona de estudos | Conclua 5 tarefas no mesmo dia. | tasksCompletedToday | 5 |
| `comeback` | De volta à órbita | Volte a estudar depois de uma pausa de 7 dias ou mais. | comebacks | 1 |
| `deep-focus` | Foco profundo | Complete 4 ciclos de foco numa mesma sessão. | maxFocusCycles | 4 |

"De volta à órbita" acolhe quem retorna, sem cobrar pela pausa (`01-principios.md`, RN-0003).

## Critical User Journeys

- **CUJ 1:** O estudante conclui sua primeira tarefa. O toast "Conquista alcançada! Primeira tarefa · +1 estrela" desliza do topo e some depois de cerca de 4 s. O total de estrelas sobe em 2: uma da sequência e uma da conquista.
- **CUJ 2:** O estudante toca no toast e cai na tela Conquistas, com a conquista em destaque.
- **CUJ 3:** O estudante abre Perfil → Conquistas, busca "sequência" e vê "Sequência de 7 dias" com a barra "5 de 7 dias".
- **CUJ 4:** Quem atualiza da 0.1.0 com 12 tarefas concluídas abre o app. "Primeira tarefa" e "Ritmo de estudo" aparecem desbloqueadas, com as estrelas, sem nenhum toast.

## Technical Plan

### 1. Domínio (`src/model/`)

- **`entities/achievement.ts`:**
  - `AchievementId`, `AchievementMetric`, `AchievementIcon` (ids de domínio; o glifo fica na view).
  - `AchievementDefinition`, `ACHIEVEMENT_CATALOG`, `AchievementMetrics` e `UnlockedAchievement { achievementId, unlockedAt, unlockedDate }`.
  - Função pura `findNewlyReached(catalog, metrics, unlockedIds)`.
- **`entities/star.ts`:** `achievementStarEventKey(id)` e `createAchievementStar(id, date, createdAt)`.
- **`datasources/iAchievementDataSource.ts`:** `listUnlocked()` e `unlockIfNew(u): Promise<boolean>`.
- **Contadores:** `IRoutineDataSource.countCompletedOccurrences()` e `IFocusSessionDataSource.countCompletedSessions()`.
- **`services/iAchievementEvents.ts`:** `publish(unlocked)` e `subscribe(listener) → unsubscribe`.

### 2. Casos de uso (`src/usecase/`)

- **`iAchievementUseCases.ts` / `achievementUseCases.ts`.** O construtor recebe `(achievementDS, starDS, taskDS, routineDS, focusSessionDS, dailyActivityDS, clock, events)`. Operações:
  - `listAchievements()`: devolve `AchievementProgress[]` (`definition`, `current`, `target`, `unlocked`, `unlockedDate`).
  - `checkAfterAction()`: desbloqueia (D6/D7) e publica as conquistas novas. Devolve as conquistas desbloqueadas.
  - `syncSilently()`: o mesmo, sem publicar (D4).
  - `getUnlockedCount()`.
  - `subscribeUnlocked(listener)`.
- **Ganchos (D9):** a verificação roda depois da ação, com `try/catch` interno que descarta a falha.
  - `TaskUseCases`: na transição para concluída, em `toggleTaskCompletion` e em `updateTask`.
  - `RoutineUseCases`: em `completeOccurrence`.
  - `FocusUseCases`: em `endSession` (só sessões encerradas contam para as métricas de foco).
  - `StreakUseCases`: em `recordActivity`.
- **`ProfileUseCases`:** `achievementsCount` vem do `IAchievementDataSource` (o Perfil depende de contratos do domínio, não de outro caso de uso).
- **`HomeUseCases`:** expõe as conquistas para a faixa do painel.

### 3. Persistência (`src/infra/`)

- **Migração v9** (D12).
- **DataSources de conquistas:** `sqliteAchievementDataSource.ts` (`INSERT OR IGNORE`, `toDataSourceError`) e `memoryAchievementDataSource.ts`, com a suíte compartilhada `achievementDataSource.contract.ts`.
- **Contadores novos:** implementados no SQLite e em memória, com as suítes de contrato de rotina e de foco estendidas.
- **`services/memoryAchievementEvents.ts`.**

### 4. Composição (`src/di/`)

- `achievements` em `Persistence` e em `AppDataSources`, e `achievementEvents` em `AppServices`.
- O `AchievementUseCases` é composto primeiro e injetado em tarefas, rotinas, foco, sequência, perfil e Início.

### 5. Apresentação

- **`useAchievementsViewModel.ts`:**
  - Carrega a lista e recarrega ao ganhar foco.
  - Guarda `query` e o filtro (sem acento e sem diferenciar maiúsculas).
  - Lê o parâmetro `id` da rota para destacar a conquista.
  - Mantém o voltar para o Perfil e o `BackHandler`.
- **Tela:** `achievements-content.tsx` (cabeçalho, subtítulo, busca, lista, estado vazio da busca, carregando e erro).
- **Componentes:**
  - `AchievementBadge.tsx` (`cartao-conquista.md`).
  - `AchievementListItem.tsx`: "Desbloqueada em dd/mm/aaaa" com ícone, ou progresso "x de y" com texto e barra.
  - `AchievementToast.tsx` (nova spec `toast-conquista.md`).
- **Toast:** `useAchievementToastViewModel.ts` assina os desbloqueios, controla a fila e o temporizador e, no toque, chama `router.navigate`. `AchievementToastHost.tsx` fica em `src/app/_layout.tsx`, ao lado do `AppLifecycle`. `useAppLifecycleViewModel` chama `syncSilently()` na abertura.
- **Painel da Início:** o atalho fica habilitado e as medalhas passam a ser as reais. D16 de `tela-inicial-base.md` atualizada.

## Alternatives Considered

### Alternative A: verificar nas ViewModels

- **Prós:** não muda os construtores dos casos de uso.
- **Contras:** cinco ViewModels repetindo a chamada, e uma ação nova pode esquecê-la.
- **Motivo da rejeição:** D9.

### Alternative B: verificar por temporizador ou na abertura do app

- **Motivo da rejeição:** contraria a decisão do operador (D1). A abertura só faz o retroativo silencioso (D4).

### Alternative C: contadores incrementais persistidos

- **Prós:** consultas mais baratas.
- **Contras:** pode divergir dos dados reais e exige migrar a contagem já existente.
- **Motivo da rejeição:** os volumes de uma pessoa são pequenos, e contar na hora mantém uma fonte de verdade só.

### Alternative D: reaproveitar o `Snackbar`

- **Motivo da rejeição:** o snackbar fica no rodapé de uma tela, e quem o usa controla a posição. O toast de conquista é global, vem do topo e entra em fila.

## Risks & Mitigations

| Risco | Mitigação |
| :---- | :-------- |
| Laço infinito estrela → conquista | D6, com teste do limite. |
| Estrela perdida entre `awardIfNew` e `unlockIfNew` | D7 (reconciliação idempotente). |
| A verificação falhar e quebrar a conclusão da tarefa | `try/catch` no gancho, com teste. |
| Rajada de toasts no primeiro uso | Retroativo silencioso (D4), mais a fila no host. |
| Conflito de número de migração | A `development` está na v8 em 01/12/2026. |

## Verification Plan

- **Testes:** domínio, contratos (memória e SQLite), `AchievementUseCases` (limiar, idempotência, uma estrela por conquista, ponto fixo, silencioso, reconciliação), ganchos, ViewModels, telas e componentes.
- **Validação local:** `npm run lint`, `npm run lint:architecture`, `npm run typecheck`, `npm test`, `npm run build-storybook` e `node tests/ods-theme.test.cjs`.
- **Aparelho:** CUJ 1 a 4 e leitura com TalkBack.
