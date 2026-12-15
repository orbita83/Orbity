# Modo Foco: cronômetro pomodoro, persistência e evolução visual

> **Status:** Implemented (PR #257; sem `/egm:egm-review`) · **Autor:** AlissonSena7 · **Data:** 2026-11-25 · **Issue:** #217
> **Complemento #335:** Implemented ([PR #382](https://github.com/orbita83/Orbity/pull/382); validação manual no Android confirmada pelo operador em 10/12/2026) · **Responsável:** Cassiosampaio2016 · **Data:** 2026-12-01 (implementação em 2026-12-10). A revisão `/egm:egm-review` do complemento #335 foi dispensada pelo operador em 10/12/2026.
>
> Continua `tela-inicial-base.md` (D2, D5, D10, D11, D19 e D23) e reutiliza o serviço de notificações locais do [ADR-0002](../05-architecture/decisions/ADR-0002.md) (#209). A revisão `/egm:egm-review` é opcional (`AGENTS.md`, Seção 4).

## Atualização da 1.4: configuração enxuta e carga da barra (03/12/2026)

Aprovada pelo operador com a página 0.4 do protótipo. Só a apresentação mudou; a ViewModel, os casos de uso e a persistência continuam como abaixo.

- **Entrada:** o Modo Foco abre pelo card do Modo Foco da nova Tela Inicial (o `FocusBottomSheet` citado em D1 saiu).
- **Configuração (revista na #557):** o planeta, a atividade num botão que abre o seletor (`TaskPickerModal`, itens `radio`), a duração em número grande entre os botões −/+ sobre `FOCUS_DURATIONS` (papel `adjustable`, ações de aumentar e diminuir) o rendimento por bloco com a moeda e, abaixo, as durações da pausa curta e da longa. O **Iniciar foco**, com o reflexo laminado, fica fixo no rodapé, abaixo da última sessão, limitada a duas linhas.
- **Sessão:** a barra do ciclo usa `ChargeBar` (`effect.charge.*`, versão calma) e o aviso de pausa ou de ciclo concluído fica num espaço de altura fixa, para nada saltar.

## Atualização #433: sair pausa o foco (12/12/2026)

Pedida pelo operador. Substitui a contagem do foco em segundo plano (parte da CUJ 2); o cálculo por `cycleEndsAt` continua valendo para as pausas e para a tela aberta.

- **Regra:** `shouldPauseOnLeave` (domínio) vale só para a fase de foco em execução e com tempo restante. Pausas curta e longa continuam contando, com o aviso `focus-cycle-end`.
- **Voltar (cabeçalho ou Android):** abre o `ConfirmDialog` "Sair do Modo Foco?". **Pausar e sair** salva a pausa antes de navegar; se a gravação falhar, a tela fica aberta com o erro. **Continuar focando** fecha o aviso, e o ciclo não para enquanto ele está aberto.
- **Saídas sem confirmação:** `AppState` em `background` (inclui o bloqueio da tela, que o `AppState` não distingue de sair do app) e perda de foco da rota pausam direto. Um comando que termina depois da saída também deixa o foco pausado.
- **Comando em andamento:** a saída vira uma pausa devida com o instante dela (`pauseSession(at)`), que sobrevive à volta ao app até o comando terminar. A exceção é a ida a `background` causada pelo pedido de permissão do sistema: o caso de uso informa que ele está aberto (`isRequestingPermission`), e a volta dele não deve pausa; uma saída real durante a gravação do início pausa. Antes do primeiro carregamento, a pausa devida também espera o snapshot mostrar se havia foco em andamento. O voltar tocado durante um comando ou antes do primeiro carregamento espera o resultado dele e o da pausa devida, e só sai com a sessão salva. **Pausar e sair** não navega se outra tela já tiver sido aberta enquanto a pausa era salva.
- **Falha ao salvar:** há uma tentativa por saída. Se ela falhar com o estudante fora, é refeita na volta com o instante original; se falhar com a tela visível, o erro aparece e ele decide. Uma nova saída enquanto a primeira pausa é gravada mantém o instante da primeira.
- **Encerramento vence:** o data source ignora `running` ou `paused` gravados sobre uma sessão encerrada, para uma pausa atrasada não desfazer a EC-0008, e devolve `false`. O caso de uso então falha como sem sessão ativa, sem anunciar nem agendar a transição.
- **Tela acesa (#335):** na volta, a sessão está pausada; a tela só volta a ficar acesa quando o estudante retoma.
- **Limite:** se o sistema encerrar o processo antes de a pausa ser salva, a sessão segue como em execução e o tempo é recalculado por `cycleEndsAt`.

## Overview

O Modo Foco deixa de ser apenas uma trava estática no painel da Tela Inicial e passa a contar o tempo de verdade por meio de um cronômetro pomodoro persistido em SQLite (migração **v7**). Toda sessão exige vínculo obrigatório com uma tarefa avulsa ou rotina ativa ([RN-0001](../02-requirements/business-rules/RN-0001.md)), usa as durações de foco de 5 a 30 minutos e o bloco de 45 minutos ([RF-0019](../02-requirements/functional/RF-0019.md)), alterna com pausas curtas (5 min) e longas (15 min a cada 4 ciclos), agenda aviso local de término de ciclo (`focus-cycle-end`) e evolui os atributos visuais do planeta durante o foco ([RN-0006](../02-requirements/business-rules/RN-0006.md)).

## The Problem

Em `tela-inicial-base.md`, o motor da sessão de foco foi adiado porque Tarefas, Rotinas e o serviço de notificações locais ainda não existiam. Com esses módulos prontos, o botão `"Iniciar foco"` na Tela Inicial continua sem ação (`onPress={() => undefined}`), o card `"Última sessão"` está sempre vazio e o estudante não dispõe de um cronômetro confiável que sobreviva ao segundo plano, bloqueio de tela ou fechamento do aplicativo.

## Goals

- **G1:** Máquina de estados pura de sessão pomodoro no domínio (`FocusSession`), cobrindo foco, pausa curta, pausa longa, pausar, retomar, avançar fase e encerrar, 100% testável com `IClockService`.
- **G2:** Contagem de tempo baseada em carimbo de término (`cycleEndsAt`) salvo no SQLite (migração v7), imune a congelamento de timers em segundo plano ou reinício do processo.
- **G3:** Vínculo obrigatório com tarefa avulsa ou rotina ativa ([RN-0001](../02-requirements/business-rules/RN-0001.md)) e encerramento automático caso a atividade vinculada seja excluída ([EC-0008](../04-specifications/edge-cases/EC-0008-alteracao-tarefa-ou-rotina-vinculada-ao-modo-foco.md)).
- **G4:** Aviso de fim de ciclo via `INotificationService` (`id: "focus-cycle-end"`), sem bloquear o foco se a permissão for negada. No Android 12+, o aviso só chega no instante exato com a permissão de alarmes exatos; sem ela, chega no horário aproximado, e os avisos futuros são reagendados quando a permissão muda (#293, D7 de [`notificacoes-tarefas.md`](notificacoes-tarefas.md)).
- **G5:** Evolução progressiva do `PlanetStreakView` durante a sessão ativa ([RN-0006](../02-requirements/business-rules/RN-0006.md)), respeitando `useReduceMotion`, e atualização do card **Última sessão** na Tela Inicial sem linguagem punitiva ([EC-0007](../04-specifications/edge-cases/EC-0007-interrupcao-sessao-modo-foco-em-andamento.md)).

## Non-Goals

- Entrada livre de minutos ou personalização das durações de pausa nesta versão.
- Contabilizar sessões de foco na sequência diária ou na concessão de estrelas ([RF-0019](../02-requirements/functional/RF-0019.md) CA-04, [RN-0002](../02-requirements/business-rules/RN-0002.md)).
- Tela de estatísticas históricas detalhadas de múltiplas sessões passadas.

## Decisions & Open Questions

| Id | Decisão |
| :-- | :------ |
| **D1** | O pomodoro é o próprio motor do **Modo Foco** já existente (acessado pelo botão `"Iniciar foco"` do `FocusBottomSheet` rumo à rota `/focus-session`), preservando as durações de foco de `5, 10, 15, 20, 25, 30 e 45 min` com `15 min` por padrão (RF-0019, D12, D23). |
| **D2** | As pausas usam durações fixas: **5 min** para pausa curta (após os ciclos 1, 2 e 3) e **15 min** para pausa longa (a cada 4 ciclos de foco concluídos). |
| **D3** | Concluir ou encerrar sessões de foco **não** registra dia em `daily_activity` nem concede estrelas (RN-0002, RF-0019 CA-04). Apenas os minutos inteiros efetivamente focados são gravados na sessão e exibidos no card **Última sessão** da Tela Inicial (padrão F2, passo 7). |
| **D4** | O tempo restante nunca depende de decrementar estado em `setInterval`: quando `status = 'running'`, `remainingMs = max(0, Date.parse(cycleEndsAt) - Date.parse(clock.now()))`; quando `status = 'paused'`, usa `pausedRemainingMs`. Um intervalo na ViewModel serve apenas para atualizar a pintura da tela em primeiro plano. |
| **D5** | Excluir uma tarefa ou rotina vinculada a uma sessão ativa encerra a sessão ativa e cancela `focus-cycle-end` (EC-0008), evitando sessão órfã sem impedir o estudante de gerir suas listas. |
| **D6** | Acessibilidade do cronômetro: o visor `MM:SS` **não** usa `accessibilityLiveRegion` contínua; apenas marcos discretos (início, pausa, retomada, falta 1 minuto e término do ciclo) são anunciados em região separada, e `useReduceMotion` desliga pulsos/rotações da arte. |

## Critical User Journeys

- **CUJ 1 (Foco completo e pausas):** O estudante toca em `"Iniciar foco"` na Home, escolhe a tarefa `"Estudar Cálculo"` e `15 min`, inicia a sessão, vê o planeta ganhar atributos conforme o foco avança e, ao fim dos 15 min, transita para a pausa curta de 5 min.
- **CUJ 2 (Segundo plano e reabertura; no foco, substituída pela #433):** Com 10 min restantes, o estudante bloqueia o aparelho por 6 min (ou fecha e reabre o app). Ao voltar, o cronômetro exibe `04:00` restantes calculados por `cycleEndsAt`. Se os 10 min se esgotarem em segundo plano, a notificação local `"focus-cycle-end"` avisa o fim do ciclo.
- **CUJ 3 (Pausar, retomar e encerrar sem punição):** O estudante pausa a sessão (cancelando a notificação agendada), retoma minutos depois (recalculando `cycleEndsAt`) e decide encerrar antes do fim. A sessão fecha com mensagem acolhedora, o planeta volta ao estado normal da sequência e o card **Última sessão** mostra os minutos efetivamente focados.

## Technical Plan

### 1. Domínio (`src/model/`)

- `entities/focusSession.ts`: tipos `FocusPhase` (`"focus" | "short-break" | "long-break"`), `FocusSessionStatus` (`"running" | "paused" | "ended"`), `FocusTarget`, `FocusSession`, constantes (`SHORT_BREAK_MINUTES = 5`, `LONG_BREAK_MINUTES = 15`, `CYCLES_BEFORE_LONG_BREAK = 4`, `FOCUS_CYCLE_NOTIFICATION_ID = "focus-cycle-end"`) e funções puras (`computeRemainingMs`, `isCycleCompleted`, `computePhaseProgress`, `computePlanetFocusStage`, `computeTotalFocusedMinutes`).
- `entities/homeSummary.ts`: acrescenta resumo opcional de sessão ativa (`activeSession`) e última sessão encerrada (`lastSession`) em `FocusAvailability`.
- `datasources/iFocusSessionDataSource.ts`: `getActive()`, `getLatestEnded()`, `save(session)` e `endActiveByTarget(targetKind, targetId, endedAt)`.
- `datasources/iActivityDataSource.ts`: acrescenta `listFocusTargets(): Promise<FocusTarget[]>`.

### 2. Persistência (`src/infra/`)

- Migração **v7** em `migrations.ts`: tabela `focus_sessions` guardando estado completo do ciclo atual, vínculo (`target_kind`, `target_id`, `target_title`), `cycle_ends_at`, `paused_remaining_ms`, `accumulated_focus_ms` e `ended_at`.
- `sqliteFocusSessionDataSource.ts` e `memoryFocusSessionDataSource.ts` validados pela mesma suíte `focusSessionDataSource.contract.ts`.
- `taskActivityDataSource.ts`: implementa `listFocusTargets()` listando tarefas avulsas pendentes/ativas e rotinas ativas.

### 3. Casos de uso e Composição (`src/usecase/` e `src/di/`)

- `iFocusUseCases.ts` / `focusUseCases.ts`: `listTargets`, `getSessionSnapshot`, `startSession`, `pauseSession`, `resumeSession`, `advanceCycle`, `endSession` e `onCycleNotificationPress`. Coordena `IFocusSessionDataSource`, `IActivityDataSource`, `IClockService` e `INotificationService`.
- `taskUseCases.ts` e `routineUseCases.ts`: ao excluir tarefa(s) ou rotina, invocam `focusSessionDataSource?.endActiveByTarget(...)` e cancelam `focus-cycle-end` (EC-0008).
- `homeUseCases.ts`: preenche `activeSession` e `lastSession` em `HomeSummary.focus`.
- `container.ts` e `persistence.ts`: compõem `focusSessions` e `focus`.

### 4. Apresentação (`src/viewmodel/`, `src/view/` e `src/app/`)

- `useFocusSessionViewModel.ts`: estado da tela `/focus-session`, atualização visual de segundo em primeiro plano via `IClockService`, reconciliação em `AppState` e `useFocusEffect`, ocultação da `MainTabBar` enquanto houver ciclo ativo e anúncios acessíveis discretos.
- `useHomeViewModel.ts`: expõe `handleOpenFocus()` e navega para `/focus-session` ao tocar na notificação de fim de ciclo, inclusive quando o toque abriu o app (resposta de inicialização entregue pelo `INotificationService`, D6 de [`notificacoes-tarefas.md`](notificacoes-tarefas.md)).
- `PlanetIllustration.tsx` e `PlanetStreakView.tsx`: suporte a `focusActive`, `focusStage` (`0..4`) e `reduceMotion` para cumprir o RN-0006 sem afetar a aparência fora do foco.
- `src/app/focus-session.tsx`, `src/view/focus-session.tsx`, `src/view/focus-session-content.tsx` e `src/view/focusCopy.ts`: tela de seleção e condução do pomodoro com tokens de `themes.cosmic`, histórias do Storybook e testes de componente.

## Alternatives Considered

### Alternative A: Decrementar segundos em memória com `setInterval`
Descartada: o sistema operacional suspende timers em segundo plano ou com tela bloqueada, atrasando a contagem e perdendo a sessão se o processo morrer.

### Alternative B: Contar conclusão de pomodoro como atividade diária da sequência
Descartada: contraria expressamente `RF-0019 CA-04` e `RN-0002`.

## Risks & Mitigations

| Risco | Mitigação |
| :---- | :-------- |
| Leitor de tela repetir a contagem a cada segundo | Visor `MM:SS` sem `accessibilityLiveRegion`; anúncios restritos a transições e marcos discretos (D6). |
| Sessão ficar ativa após exclusão da tarefa/rotina | Limpeza em `deleteTasks` e `deleteRoutine` via `endActiveByTarget` + validação ao carregar a sessão (EC-0008). |
| Aviso de fim de ciclo atrasado por alarme inexato no Android 12+ (#293) | O `focus-cycle-end` é reagendado como exato quando o estudante permite alarmes e lembretes (D7 de [`notificacoes-tarefas.md`](notificacoes-tarefas.md)). Com o app aberto, o cronômetro marca o fim do ciclo pelo `cycleEndsAt`, sem depender do aviso. |
| Permissão de notificação negada no Android | Falha/negativa tratada de forma silenciosa e acolhedora, mantendo o cronômetro funcional (RF-0019 CA-06). |

## Verification Plan

Testes unitários de domínio (`focusSession.test.ts`), contrato SQLite/memória e migração v6 → v7, casos de uso com relógio falso e `FakeNotificationService`, ViewModels (`renderHook`) e telas (`@testing-library/react-native`), seguidos de `npm run lint`, `npm run typecheck`, `npm test`, `npm run build-storybook`, `node tests/ods-theme.test.cjs` e `npm run lint:architecture`.

## Complemento — tela acesa no estudo ativo (#335)

Este complemento estende o comportamento entregue pela #217 e segue a [ADR-0005](../05-architecture/decisions/ADR-0005.md), em estado `Proposed`. Não altera o status histórico do pomodoro entregue. A revisão EGM deste complemento foi dispensada pelo operador em 10/12/2026, conforme AGENTS.md, Seção 4; a revisão humana acontece no PR da implementação.

### Comportamento e limites

| Situação observada | Intenção para a tela |
| --- | --- |
| App ativo, rota Modo Foco visível, sessão em execução, fase de estudo e tempo restante positivo | Manter acesa |
| Seleção inicial, carregamento ou erro que impeça confirmar a sessão atual | Liberar |
| Sessão pausada, encerrada ou ciclo concluído, mesmo aguardando ação do estudante | Liberar |
| Pausa curta ou longa do pomodoro | Liberar |
| Rota perdeu foco, app não está ativo ou consumidor desmontou | Liberar |
| Retorno à tela/app ou retomada do estudo | Reconciliar sessão e relógio; ativar somente se elegível |

Bloquear o aparelho manualmente continua permitido: o foco em andamento pausa com o tempo que falta (#433), e as pausas curta e longa continuam contando por `cycleEndsAt`. O recurso não acorda a tela nem mantém CPU em execução em segundo plano. Não há preferência global persistida, mudança de banco, alteração de durações ou concessão de progresso. O consumo adicional de bateria fica restrito ao estudo ativo visível.

### Plano por camada

- **Model:** contrato `IKeepAwakeService.setActive(ownerId, active)` e `KeepAwakeServiceError`, sem tipos nativos. Reutilizar `computeRemainingMs` e os tipos de sessão; não duplicar regras do pomodoro.
- **Infra:** `ExpoKeepAwakeService` com carregamento sob demanda de `expo-keep-awake`, tag própria por consumidor, estado desejado e reconciliação serializada. Operações repetidas com a mesma intenção não repetem aquisições já confirmadas. Registrar sucesso real somente após a promessa nativa resolver.
- **Use Case:** `IFocusScreenUseCases` / `FocusScreenUseCases`, injetados com serviço e relógio. Uma sincronização recebe sessão, contexto de visibilidade e identificador do consumidor; decide a elegibilidade e devolve resultado puro de disponibilidade. A liberação de limpeza é incondicional e tem tratamento de falha sem rejeição não observada. Não depende da classe concreta de `FocusUseCases`.
- **DI:** registrar serviço e caso de uso no container, sem efeito nativo no construtor/importação. Declarar diretamente a dependência compatível com SDK 58 e manter o lockfile sincronizado na implementação.
- **ViewModel:** `useFocusSessionViewModel` resolve o novo contrato, com substituição por parâmetro para testes. Mantém um identificador por montagem e acompanha foco da rota, `AppState`, sessão e elegibilidade. Ao perder visibilidade, invalida pedidos de carregamento capazes de reativar a tela e solicita liberação. No retorno, aguarda a reconciliação do snapshot antes de ativar. A troca de callbacks/listeners não deve criar consumidores ou ativações extras.
- **View:** continua consumindo estado e ações. Se a integração estiver indisponível e a tela visível, um aviso discreto e dispensável (`notice.keepAwake` em `focusCopy.ts`, no palco da sessão ativa) informa que a tela pode apagar e que isso pausa o foco (texto da #433): "Não conseguimos manter a tela acesa agora, então ela pode apagar sozinha. Se isso acontecer, seu foco pausa e o tempo que falta fica guardado." Sem modal bloqueante ou anúncio contínuo. Sem novo controle de configuração neste corte.

### Concorrência e tratamento de falhas

1. Uma chamada atualiza imediatamente a intenção do consumidor. As operações nativas usam uma fila compartilhada na instância do adapter; consumidores diferentes têm tags e intenções próprias. A fila inclui a recuperação de liberações pendentes antes de novas ativações.
2. Se a ativação ainda estiver pendente quando chegar uma liberação, a conclusão tardia deve ser seguida da liberação da mesma tag. Uma intenção antiga não reativa a tela após a intenção atual de liberar.
3. Na sobreposição de montagem/limpeza, a liberação do consumidor antigo não altera a tag do novo. Chamadas de limpeza repetidas são idempotentes.
4. Falhas nativas viram `KeepAwakeServiceError` no adapter e indisponibilidade no caso de uso. Não modificar a sessão, gravar progresso ou bloquear seus controles em resposta à falha.
5. Falha de liberação deixa o estado nativo incerto. O adapter conserva a tag e a intenção inativa no registro de liberações pendentes mesmo após a desmontagem do consumidor; ela não conta como aquisição válida. Antes do próximo `setActive(ownerId, true)`, inclusive de outra montagem, a fila compartilhada tenta liberar essas tags inativas. Se alguma tentativa falhar, não executar a nova ativação nativa: devolver indisponibilidade e manter a pendência. Não liberar tags cuja intenção continue ativa. Sem nova solicitação, não há recuperação imediata garantida nem loop de tentativas; a recuperação não depende da ViewModel desmontada.
6. O tick visual pode mudar a elegibilidade ao atingir zero, mas não dispara uma chamada nativa a cada segundo. Modo protótipo e Storybook não acionam o SDK.

### Jornadas e verificação do complemento

- **Estudo visível:** iniciar foco e aguardar além do tempo de suspensão configurado; a tela permanece acesa. Pausar ou concluir o ciclo permite a suspensão normal.
- **Saída e retorno:** sair da rota ou ir para segundo plano libera o recurso; retornar recarrega a sessão e ativa somente se ainda houver estudo em execução e tempo restante.
- **Bloqueio manual:** com 10 minutos de foco restantes, bloquear e desbloquear o aparelho deixa a sessão pausada com os mesmos 10 minutos, e o recurso só volta ao retomar (#433). Numa pausa curta ou longa, a contagem segue por `cycleEndsAt`. Caso à parte: se o sistema encerrar o processo antes de a pausa ser salva, a sessão continua em execução, o tempo é recalculado por `cycleEndsAt` e o retorno após a expiração não reativa o recurso.
- **Falha e corrida:** simular ativação pendente, saída e conclusão tardia; confirmar liberação final. Simular falhas de ativação/liberação e consumidor novo sobreposto, preservando contagem e tags independentes. Simular falha na liberação de A, desmontagem de A e ativação de B: verificar a ordem liberação pendente de A → ativação de B. Se a limpeza de A falhar novamente, B recebe indisponibilidade, sem ativação nativa nem perda do registro pendente; uma solicitação posterior pode recuperar. Uma intenção ativa de terceiro não é liberada pela limpeza.

Testar adapter com SDK controlado por dublê, Use Case com relógio falso e ViewModel com foco/AppState simulados. Cobrir todas as linhas da tabela, limpeza/desmontagem, rejeições, nova montagem e retorno com sessão expirada. A sequência mínima de validação segue AGENTS.md: lint, typecheck, Jest e arquitetura; Storybook e skills ODS se houver alteração de tela/componente, além dos demais checks condicionais.

A verificação manual ocorre em Android com versão/commit e configuração de suspensão identificados. Usar caso de controle sem foco e distinguir keep-awake do cliente de desenvolvimento antes de atribuir resultado ao recurso. Não enviar builds à Play, iniciar testes distribuídos ou publicar para validar esta tarefa.

**Validação manual de 10/12/2026:** o operador @Cassiosampaio2016 confirmou no Android as jornadas desta seção: inatividade com foco em execução, pausas, segundo plano e retorno, bloqueio manual, caso de controle sem foco e leitura com TalkBack. Com essa confirmação, a [#335](https://github.com/orbita83/Orbity/issues/335) foi encerrada. Condições informadas pelo operador:

- **Build:** versões mais recentes da `development` na data do teste, sem commit ou `versionCode` específico informado.
- **Aparelho:** Samsung Galaxy S20 FE, Android 13.
- **Suspensão da tela:** o tempo de tela configurado no aparelho, sem valor exato informado.
- **Cliente de desenvolvimento ou build de release:** não informado.

Sem o tipo de build, este registro não permite confirmar a distinção entre o keep-awake do recurso e o do cliente de desenvolvimento, exigida acima e na [ADR-0005](../05-architecture/decisions/ADR-0005.md). O registro também não traz resultados por caso além da confirmação do operador.
