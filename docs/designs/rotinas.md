# Rotinas: domínio, persistência e integração com a sequência

> **Status:** Implemented (PR #130; sem `/egm:egm-review`) · **Autor:** MateusARJ · **Data:** 2026-11-15 · **Issue:** #132
>
> Continua o PR #130, que trouxe só o visual das telas 3, 3.1, 3.2, 3.3 e 3.4 do protótipo do Claude Design, e se apoia no domínio de Tarefas do PR #129 ([tarefas.md](tarefas.md)).

## Overview

A aba Rotinas deixa de guardar o estado só em memória. Esta mudança cria a entidade `Routine` e as tabelas de rotinas, ocorrências e marcações por dia (migração v3). Também traz os casos de uso de criar, consultar, excluir, desfazer, concluir e reabrir a ocorrência do dia, e liga tudo às ViewModels do #130.

Concluir a rotina do dia registra o dia na sequência (RN-0002). As tarefas de uma rotina são a mesma entidade `Task` de Tarefas, com um vínculo opcional à rotina.

## The Problem

- As ViewModels do #130 agem só em memória. A lista começa vazia, o detalhe mostra "Rotina indisponível" e criar ou concluir não persiste nada.
- Rotinas não registram atividade, então a sequência só conta tarefas avulsas.
- O Modo Foco só é liberado por tarefas, mas a RN-0001 também aceita rotinas.

## Goals

- **G1:** Criar (RF-0007, RF-0012), consultar (RF-0008) e excluir com "Desfazer" (RF-0010, protótipo 3.4) rotinas, com os dados mantidos entre aberturas do app no Android.
- **G2:** Concluir a ocorrência do dia (RF-0011), uma vez por dia (CA-05). Concluir marca todas as tarefas do dia (RN-0004), preserva as que já estavam marcadas (EC-0005) e registra o dia na sequência (RN-0002).
- **G3:** "Desmarcar todos" reabre a ocorrência sem apagar o dia da sequência (RF-0014 CA-04, padrão F8 do ODS: "reverter sem perda punitiva de sequência").
- **G4:** Uma rotina só pode ser concluída nos dias configurados para ela (RF-0012 CA-04).
- **G5:** Manter o MVVM do [ARCHITECTURE.md](../../ARCHITECTURE.md): regras no domínio e nos casos de uso, e estado de tela nas ViewModels, sem mudar o visual do #130 além do bloqueio em dia inativo.

## Non-Goals

- Horário da rotina. Nenhum requisito define o horário, e o formulário não tem esse campo. O `timeLabel` do detalhe fica vazio.
- Arraste de verdade das tarefas. A alça continua subindo uma posição por toque, como no #130, mas a nova ordem passa a ser salva.
- Apagar fisicamente as rotinas excluídas (ver R1).

## Decisions & Open Questions

- **R1 — Tarefas da rotina:** são `Task` com `routineId` e `position`. A tabela `tasks` ganha as colunas `routine_id` e `position`. Tarefas com `routineId` não aparecem na tela Tarefas e não contam como tarefa avulsa para a sequência (RN-0002, D1 de [tela-inicial-base.md](tela-inicial-base.md)). Isso resolve a lacuna "Tarefas de Rotina vs. Gerais" do `05-padroes.md`. "+ Adicionar tarefa" cria uma tarefa nova, ligada à rotina, e não associa uma tarefa já existente (pendência do FL-0005).
- **R2 — Estado por dia e virada do dia (issue #210):** a conclusão da ocorrência (`routine_occurrences`) e as marcações das tarefas (`routine_task_checks`) são guardadas por data local. No dia seguinte, tudo começa desmarcado. O campo `completed` do `Task` não é usado pelas tarefas de rotina. O serviço `IDayChangeService` (`src/model/services/iDayChangeService.ts`), implementado por `SystemDayChangeService` (`src/infra/services/systemDayChangeService.ts`), combina `AppState` (retorno do segundo plano), agendamento para a próxima meia-noite local e detecção de mudança de data/fuso do aparelho. As ViewModels de Rotinas, Detalhe da rotina e Tela Inicial assinam a mudança de dia via Use Cases (`subscribeDayChange`) e recarregam automaticamente quando a data local muda, sem alterar ocorrências nem a sequência dos dias anteriores.
  - **Toque antes da releitura (#505):** cada leitura devolve o dia que usou (`RoutineOverview.occurrenceDate`), e concluir, reabrir e marcar tarefa recebem esse dia de volta. Se ele já não for hoje, o caso de uso não grava nada e rejeita com `DayChangedError`; a ViewModel relê e mostra o estado de hoje, sem aviso de falha. Se a rotina não é do novo dia, aparece o aviso de quando ela volta, como na recusa por dia inativo (#344).
- **R3 — Desmarcar uma tarefa depois de concluir (EC-0006):** só aquela tarefa volta a pendente, e a ocorrência continua concluída. Marcar todas as tarefas, uma a uma, **não** conclui a rotina sozinha nem registra o dia na sequência; quando todas as tarefas de uma rotina ativa de hoje estão marcadas e a ocorrência ainda está pendente, o detalhe apresenta uma sugestão opcional de conclusão (#494): desde a #600, uma linha "Todas as tarefas marcadas" no rodapé, acima do botão, sem card nem botão próprio. A rotina só é concluída pelo botão "Concluir rotina" do rodapé (antes "Marcar como concluída") ou pelo círculo da lista, com o mesmo nome nos dois lugares.
- **R4 — "Desmarcar todos" e o círculo de uma rotina concluída:** reabrem a ocorrência e desmarcam as tarefas do dia. O dia continua na sequência (RF-0014 CA-04).
- **R5 — Concluir de novo no mesmo dia:** não faz nada. Não há segundo registro nem mensagem de erro, para ficar sem punição (RF-0011 CA-05, EC-0004).
- **R6 — Dia não configurado e indicação de próximo retorno (RF-0012 CA-04 e CA-05, issue #210):**
  - A lista segue a de Tarefas (issue #467). Em **Todos**, mostra todas as rotinas: as de hoje primeiro, depois as de outros dias sob o título "Outros dias" e, no fim, o grupo "Concluídas (N)", fechado por padrão. Dentro de cada grupo, as rotinas fixadas aparecem primeiro (#497), mantendo a ordem de criação entre fixadas e entre não fixadas.
  - **Fixar rotinas (#497):** o estudante pode fixar ou desafixar uma rotina pelo menu de opções (`•••`) ou várias de uma vez pela seleção múltipla (`ContextualActionBar`). A fixação é persistida na coluna `routines.pinned` (migração v12) e indicada no card pelo mesmo alfinete (`push_pin`) e anúncio acessível (`"Fixada"`) de Tarefas.
  - Os filtros **Pendentes** e **Concluídas** mostram só as rotinas de hoje. A busca pelo nome vale junto com o filtro escolhido.
  - Em **Todos**, a rotina concluída na visita atual fica riscada no lugar e vai para o grupo ao trocar de filtro ou sair da aba. Em **Pendentes**, ela sai da lista assim que é concluída.
  - Recolher "Concluídas" durante a seleção desmarca as rotinas do grupo: só é excluído o que está à vista.
  - Se uma gravação falhar e a releitura também, vale o erro de leitura, com **Tentar novamente**.
  - O resumo do cabeçalho ("2 rotinas pendentes hoje", "Tudo concluído por hoje" ou "Nenhuma rotina para hoje") conta só as rotinas de hoje.
  - Ao voltar para a aba, a lista só é relida se houve gravação, inclusive uma que ainda não terminou (#512), ou mudou o dia desde a última leitura (`dataVersion` junta os dois) ou se a leitura anterior falhou. Com a aba aberta, a virada do dia relê por `subscribeDayChange`.
  - A função pura `nextActiveDay(routine, from)` calcula no domínio (`src/model/entities/routine.ts`) a próxima data local em que a rotina volta (`date`, `weekday`, `daysAhead` de 1 a 7).
  - Em dia inativo ou quando a ocorrência de hoje já foi concluída, o card e o detalhe exibem quando a rotina volta (`"Volta amanhã"`, `"Volta na quarta-feira"`, `"Volta no sábado"`, `"Volta na próxima segunda-feira"` quando `daysAhead === 7`), substituindo o antigo texto estático `"Esta rotina não é de hoje."`.
  - Em dia inativo, o círculo da lista, os círculos das tarefas, "Concluir rotina" e "Desmarcar todos" mantêm a aparência suavizada, mas continuam acionáveis para que a ViewModel exiba um aviso (`Snackbar`) explicando os dias da rotina e quando ela volta (issue #344).
  - O domínio também recusa a conclusão nesses dias (`ValidationError`).
  - A reordenação continua liberada.
- **R7 — Excluir com "Desfazer":**
  - A exclusão é um *soft delete*: `routines.deleted_at` recebe a data, e "Desfazer" limpa esse campo.
  - Rotinas excluídas não aparecem na lista nem no detalhe, e não liberam o Modo Foco.
  - Ocorrências e dias registrados não mudam: "Sua sequência, sua poeira estelar e suas conquistas continuam do mesmo jeito".
  - A remoção física fica para depois.
- **R8 — Ícone (a lista de categorias passou a ser persistida na issue #212, ver [categorias.md](categorias.md)):** o UC-0005 fala em "categoria (opcional)", e o protótipo 3.1 usa o ícone, com "Geral" como padrão. Desde a issue #159, o domínio guarda um id, e não o nome do ícone: `RoutineIcon = "general" | TaskCategoryId` (`ROUTINE_ICONS`, com `DEFAULT_ROUTINE_ICON = "general"`). Os ids são os mesmos das categorias de tarefa (`tarefas.md`, T3), mais "general". O símbolo do Material Symbols e o rótulo de cada id ficam em `src/view/routinesCopy.ts` (`ROUTINE_ICON_SYMBOLS` e `ROUTINE_ICON_LABELS`), e os rótulos da rotina podem continuar diferentes dos da categoria (ex.: "Livro" e "Leitura" para `reading`). A migração v4 converte os ícones já gravados (`track_changes` → `general`, `menu_book` → `reading`, `calculate` → `mathematics`, `translate` → `languages`, `science` → `science`, `code` → `programming` e `music_note` → `music`).
- **R9 — Modo Foco:** há alvo quando existe ao menos uma tarefa avulsa **ou** uma rotina não excluída (RN-0001). O `TaskActivityDataSource` passa a receber o DataSource de rotinas.
- **R10 — Progresso da Início (RN-0007, issue #138):** o card passa a se chamar "Seu progresso". `concluídas = tarefas avulsas concluídas + rotinas de hoje concluídas hoje` e `total = tarefas avulsas + rotinas de hoje`. As tarefas de rotina não contam sozinhas, e uma rotina fora do dia não entra no total. `IActivityDataSource.getProgressCounts(today)` recebe o dia do `HomeUseCases`, que o lê do relógio.
- **R11 — Editar rotina (RF-0009, UC-0007, FL-0007, issue #137):** reaproveita o formulário de Nova rotina (`new-routine?id=<id>`), como a edição de tarefas. As tarefas chegam ao caso de uso na ordem final, com `id` quando já existem. As que têm `id` são mantidas (renomear ou reordenar preserva a marcação de hoje), as novas entram desmarcadas, e as ausentes são removidas com as marcações delas. Só sai o que o formulário conhecia ao abrir (`knownTaskIds`): uma tarefa gravada depois, como a adicionada no detalhe com a edição aberta, continua no fim da lista (#515). A ocorrência do dia e a sequência nunca mudam por uma edição, e a edição vale em qualquer dia. Sair com alterações pergunta "Descartar alterações?". O atalho "Adicionar tarefas" do detalhe abria a edição até a #504 (R12).
- **R12 — Adicionar tarefa no detalhe (RF-0009, issue #504):** "Adicionar tarefas" abre um campo no próprio detalhe, com ou sem tarefas na rotina e em qualquer dia. `addRoutineTask(routineId, title)` grava a tarefa no fim, desmarcada, sem mudar a ocorrência do dia nem a sequência. O campo continua aberto para a próxima; nome vazio não é gravado, e numa falha o texto fica. "Fechar" e o voltar do Android fecham o campo; reaberto durante uma gravação, ele não perde o texto novo. Se outra leitura terminar durante a gravação, a lista é relida depois da confirmação, e só se a rotina gravada ainda for a aberta. Se a tarefa foi gravada e a leitura seguinte falhar (`RoutineTaskAddedError`), a tela tenta ler de novo e limpa o campo assim mesmo, para um novo toque não duplicar a tarefa (#515).
- **R13 — Dias concluídos da semana atual no detalhe (issue #498):** o card de resumo do Detalhe da Rotina exibe a faixa "Esta semana" (segunda a domingo contendo `today`), calculada no domínio por `buildRoutineWeek(routine, completedDates, today)` a partir de `routine_occurrences` consultadas por `listCompletedDates(routineId, from, to)`. Os dias da rotina exibem preenchimento dourado (`cosmicColors.streakFlame`) com ícone `check` (`ACE-2`); a conclusão de cada dia fica no rótulo acessível; os dias fora da rotina ficam só com o contorno dourado, sem indicação punitiva de "falta" (Princípio 1), e hoje é marcado pelo rótulo "Hoje". Desde a #567, a faixa reaproveita o visual da semana da Tela Inicial (`WeekDayDot`), com os dias fixos. Ao concluir ou desmarcar hoje no detalhe, o dia atual é atualizado otimisticamente.

- **R14 — Tirar uma tarefa no detalhe (RF-0009, issue #584):** cada tarefa do detalhe tem um ✕ próprio ("Remover {nome}", quadrado de 32 dp com o contorno de controle, dentro de um alvo de 48 dp), em qualquer dia e com a rotina concluída ou não. `removeRoutineTask(routineId, taskId)` apaga só aquela tarefa, com as marcações dela, como a edição (R11): as outras mantêm a ordem e a marcação de hoje, e a ocorrência do dia e a sequência não mudam. O progresso do dia é recontado com as que ficaram; se todas elas estão marcadas, aparece a sugestão de concluir (R3), sem concluir sozinho. O caso de uso devolve o detalhe e o que o "Desfazer" precisa (`RemovedRoutineTask`: a tarefa, a posição e o dia em que estava marcada).
  - **Desfazer:** o aviso "Tarefa “…” removida." com **Desfazer** fica `UNDO_WINDOW_MS` (6 s, o prazo único do app, #588) na tela. `restoreRoutineTask(removed)` devolve a mesma tarefa à mesma posição e, se ainda for o mesmo dia e a rotina for de hoje, a marcação de hoje; no dia seguinte, ela volta desmarcada (R2). Um segundo "Desfazer" não duplica a tarefa.
  - **Última tarefa:** a rotina continua, como uma rotina criada sem tarefas. O aviso diz "A rotina ficou sem tarefas; dá para adicionar outras quando quiser.", com **Desfazer**, e a tela mostra o estado vazio com **Adicionar tarefas** (R12). Nada de excluir a rotina junto nem de mensagem de perda.
  - **Falha ao gravar:** a releitura devolve a tarefa à lista, o aviso de erro de salvamento aparece e não há "Desfazer". Se a exclusão foi gravada, mas a leitura seguinte falhou, o caso de uso devolve a tarefa antes de repassar a falha.
  - **Desfazer seguro:** a tarefa e a marcação de hoje voltam na mesma transação (`RoutineTaskChanges.checks`). O aviso só some depois de confirmar; numa falha, ele continua para outra tentativa, e toques repetidos gravam uma vez só. Depois de "Desmarcar todos" (R4), o "Desfazer" devolve a tarefa desmarcada.
  - **Concorrência:** se uma releitura (foco ou virada do dia) terminar durante a remoção ou o "Desfazer", a tela relê a rotina quando a gravação termina, como em R12. As gravações do detalhe (remover, desfazer, mover, marcar, concluir e desmarcar todos) entram numa fila na ViewModel: cada caso de uso, com as leituras e a gravação, termina antes do próximo, e o resultado é o da sequência dos toques. "Desmarcar todos" só tira a marcação guardada para o "Desfazer" depois de gravar. Com o "Desfazer" aceito e gravando, o prazo do aviso não corre; numa falha, o aviso volta com uma janela nova. Se a tarefa saiu e nem a devolução automática gravou, o caso de uso rejeita com `RoutineTaskRemovalError`, que leva o retrato da tarefa, e a tela mostra o erro junto com o "Desfazer".
  - No formulário de edição (R11), o ✕ de cada tarefa ganhou o mesmo visual de controle: ícone de 20 dp em `color.on-surface`, quadrado de 32 dp com contorno `color.border-control` e fundo `color.action-subtle`, dentro de um alvo de 48 dp.

### Ainda em aberto

- **R15 — Horário da rotina (issue #501):** a rotina pode ter um horário opcional (`Routine.startTime`, "hh:mm"), escolhido no card "Quando" do formulário com a mesma grade de Tarefas (a hora e depois os quartos de hora, das 6h às 23h45). "Sem horário" tira o horário; sem ele, a rotina vale o dia todo, como antes. O horário aparece no fim da linha do card da lista ("3 tarefas · Seg a Sex · 07:30") e no chip com o ícone `schedule` do detalhe. A cópia (#496) leva o horário. Horário fora do formato é recusado com `ValidationError`.
- **R16 — Lembrete da rotina (issue #501, segunda parte):** com horário, a rotina pode ter lembrete (`Routine.reminder`), ligado ao escolher o primeiro horário e desligável no chip **Com lembrete / Sem lembrete** (papel `switch`). Sem horário, não há lembrete: "Sem horário" o desliga e o caso de uso ignora `reminder` sem `startTime`. Como o serviço de notificações só agenda disparos únicos, `RoutineUseCases.reconcileRoutineReminders` deixa agendados os dias da rotina nos próximos 7 dias (`routine-reminder:<id>:<aaaa-mm-dd>`, no horário da rotina com o fuso do relógio), pulando hoje se o horário já passou ou se a rotina já foi concluída. A reconciliação roda, em sequência e sem lançar, depois de criar, editar, copiar, excluir, desfazer, concluir e reabrir, e também na abertura do app e quando ele volta ao primeiro plano (`useAppLifecycleViewModel`), o que faz a janela andar. Só age com a permissão concedida e só mexe nos ids com o prefixo de rotina. Ao salvar com lembrete, o formulário pede a permissão se ela ainda não foi decidida; sem ela, a rotina é salva e o aviso de sucesso explica como ativar. O toque no lembrete ("Hora da sua rotina", "<nome> começa às <hh:mm>. Bons estudos!") abre o detalhe da rotina, também no início a frio.
- **Q1 (resolvida na issue #159):** os ícones de rotina usam os mesmos ids das categorias de tarefa, mais "general". Os rótulos continuam separados (R8).
- **Q2 (resolvida):** as pendências da RN-0007 foram decididas na issue #138 (opção A, ver R10). A RN-0007 e o ODS (F1/F2, `barra-progresso.md`) agora dizem a mesma coisa.

## Critical User Journeys (CUJs)

### CUJ 1: Criar uma rotina
O estudante toca em "Nova rotina", informa o nome, escolhe os dias e adiciona tarefas, e então toca em "Criar rotina". A rotina aparece na lista. As tarefas dela não aparecem na aba Tarefas. Sem nome ou sem dia, as mensagens aparecem e nada do que foi digitado se perde.

### CUJ 2: Concluir a rotina do dia
Numa segunda-feira, o estudante abre "Matemática" (Seg a Sex) e marca uma tarefa: a sequência não muda. Ele toca em "Concluir rotina": todas as tarefas ficam marcadas, a comemoração aparece, o rodapé vira "Desmarcar todos" e a sequência da Início sobe uma vez.

### CUJ 3: Reverter sem punição
Depois de concluir, o estudante desmarca uma tarefa: a rotina continua concluída. "Desmarcar todos" reabre a rotina, e a sequência continua igual.

### CUJ 4: Rotina fora do dia
Num sábado, "Matemática" aparece na lista indicando quando volta (ex.: "Volta na segunda-feira"), com o círculo em aparência inativa e acionável. Ao tocar no círculo da lista ou nos controles do detalhe, o app exibe um aviso informativo (`Snackbar`) explicando os dias da rotina e quando ela volta, sem concluí-la. O resumo "Hoje" não conta essa rotina.

### CUJ 5: Excluir e desfazer
No detalhe, o estudante toca em "Excluir rotina" e confirma. A lista mostra "Rotina Matemática excluída." com "Desfazer". Desfazer devolve a rotina com as tarefas e o estado do dia.

### CUJ 6: Editar a rotina
No detalhe, o estudante toca em "Editar", troca o nome, remove uma tarefa e adiciona outra, e toca em "Salvar alterações". Aparece "Rotina atualizada!", e "Ver rotina" mostra o detalhe já atualizado. Se a rotina estava concluída hoje, continua concluída, e a tarefa nova aparece desmarcada.

### CUJ 7: Tirar uma tarefa errada
No detalhe, o estudante vê que "Resolvr lista" foi criada errada e toca no ✕ dela. Só ela sai da lista; as outras continuam na mesma ordem e com as marcações de hoje. Aparece "Tarefa “Resolvr lista” removida." com "Desfazer". Se era a última tarefa, a rotina continua, agora com "Nenhuma tarefa nesta rotina" e o atalho "Adicionar tarefas".

## Technical Plan (Architecture)

### 1. Domínio (`src/model/`)
- `entities/routine.ts`:
  - tipos: `Routine`, `RoutineIcon`, `ROUTINE_ICONS`, `DEFAULT_ROUTINE_ICON`, `Weekday` (0 = domingo), `CreateRoutineInput`, `RoutineTaskDraft { id?, title }`, `RoutineWeekDay`, `RoutineOverview` (lista) e `RoutineDetails` (detalhe);
  - funções: `isRoutineIcon`, `isWeekday`, `weekdayOf(LocalDate)`, `isRoutineActiveOn(routine, date)` e `buildRoutineWeek(routine, completedDates, today)`.
- `entities/task.ts`: `routineId?` e `position?`, mais `isStandaloneTask`.
- `datasources/iRoutineDataSource.ts`:
  - consulta: `listActive`, `findById`, `listCompletedOn(date)` e `listCompletedDates(routineId, from, to)`;
  - criação, edição, fixação e exclusão: `create(routine, tasks)`, `update(routine, { created, updated, deletedIds })` (transações), `setPinned(id, pinned, updatedAt)` (#497) e `markDeleted`/`restore`;
  - ocorrência do dia: `completeOccurrence(id, date, taskIds, at)` (transação) e `reopenOccurrence(id, date)`;
  - marcações: `listTaskChecks(id, date)` e `setTaskCheck(id, taskId, date, checked)`.
- `datasources/iTaskDataSource.ts`: ganha `listByRoutine(routineId)`, em ordem de posição.

### 2. Casos de uso (`src/usecase/`)
- `IRoutineUseCases` e `RoutineUseCases`, que dependem de `IRoutineDataSource`, `ITaskDataSource`, `IDailyActivityDataSource` e `IClockService`:
  - `listRoutines` e `getRoutine` (devolve `null` se não existir);
  - `createRoutine`, `updateRoutine` (R11), `setPinned` (#497), `addRoutineTask` (R12), `removeRoutineTask` e `restoreRoutineTask` (R14), `deleteRoutine` e `restoreRoutine`;
  - `completeOccurrence`, `reopenOccurrence`, `toggleRoutineTask` e `moveRoutineTaskUp`.
- `routineInputValidation.ts`: `validateCreateRoutineInput` e `validateUpdateRoutineInput`, com as mesmas regras. Saíram da entidade na issue #159 (`ARCHITECTURE.md`, §5).
- `TaskUseCases.listTasks` passa a devolver só as tarefas avulsas.

### 3. Persistência (`src/infra/`)
- Migração v3:
  - `routines` (com `deleted_at`);
  - `routine_occurrences (routine_id, local_date, completed_at)`, com chave composta;
  - `routine_task_checks (routine_id, task_id, local_date)`, com chave composta;
  - `tasks.routine_id` e `tasks.position`, com o índice `idx_tasks_routine`.
- Migração v4 (issue #159): converte `routines.icon` e `tasks.category` para os ids em inglês (R8 e `tarefas.md`, T8).
- Migração v12 (issue #497): acrescenta `routines.pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1))`.
- Migração v13 (issue #501): acrescenta `routines.start_time TEXT`, nulo sem horário, com `CHECK (start_time IS NULL OR start_time GLOB '[0-2][0-9]:[0-5][0-9]')`.
- Migração v14 (issue #501, lembrete): acrescenta `routines.reminder INTEGER NOT NULL DEFAULT 0 CHECK (reminder IN (0, 1))`; as rotinas existentes ficam sem lembrete.
- `SqliteRoutineDataSource` e `MemoryRoutineDataSource` passam pela mesma suíte de contrato (`routineDataSource.contract.ts`). A versão em memória recebe o `MemoryTaskDataSource`, para criar as tarefas da rotina.
- `TaskActivityDataSource(tasks, routines)`, conforme R9 e R10.

### 4. Composição (`src/di/`)
- `createPersistence()` devolve `routines`, e o container registra `useCases.routines`.

### 5. Apresentação (`src/viewmodel/` e `src/view/`)
- As três ViewModels usam `IRoutineUseCases` e ganham `loading` e `errorKey`. Elas aceitam um array de protótipo, como o `useTasksViewModel`, para o Storybook e as fixtures continuarem sem `@/di`.
- `RoutineListItem` e `RoutineDetails` ganham `activeToday`, e o detalhe ganha `doneToday`, vindo da ocorrência e não de "todas as tarefas marcadas".
- `RoutineDetailsScreen` lê o `id` da rota. As telas recarregam ao ganhar foco (`useFocusEffect`), como em Tarefas (T6).
- **ODS 1.2.0:** depois de criar, "Rotina criada!" (`SuccessDialog`, passo 4 do F7); esqueleto dos cards ao carregar (`SkeletonCards`, F8); barra de progresso do detalhe com contador e porcentagem fora da barra (`barra-progresso.md`); estado vazio "Nenhuma tarefa nesta rotina" (F8), com o atalho "Adicionar tarefas" para a edição (R11).
- **Edição (R11):** `useNewRoutineViewModel(useCases, routineId)` carrega a rotina e ganha `editing`, `loading`, `discardVisible`, `requestLeave` e `cancelLeave`. O formulário troca o título, o botão e a mensagem de sucesso ("Rotina atualizada!"), e usa a variante Confirmação do modal para "Descartar alterações?". Ao sair ou fechar o aviso no ✕, `NewRoutineScreen` volta para a tela em que a edição começou (a lista, com `from=routines`, ou o detalhe); "Ver rotina" abre o detalhe (issue #461).

## Alternatives Considered

### Alternative A: Tarefas próprias da rotina (`routine_tasks`)
Isolaria Rotinas do código de Tarefas, mas criaria duas entidades de tarefa. Também deixaria sem resposta a regra da RN-0002 de "tarefa sem rotina associada". Rejeitada pelo autor.

### Alternative B: Excluir de vez e recriar no "Desfazer"
Exigiria guardar um retrato completo da rotina, com tarefas, ocorrências e marcações, na ViewModel. O *soft delete* é mais simples e não perde o histórico.

## Risks & Mitigations

- **Migração v3 em bancos que já estão na v2:** o `ALTER TABLE` acrescenta colunas que aceitam nulo, e as tarefas existentes continuam avulsas. Um teste cobre a passagem de v2 para v3.
- **Mudança no código de Tarefas (#129):** as alterações em `Task`, `TaskUseCases` e `TaskActivityDataSource` são pequenas e cobertas pelos testes que já existem. Combinadas com o Vitor.
- **Duas fontes de "concluída" para a mesma tarefa:** as tarefas de rotina não usam `Task.completed`. Só o `routine_task_checks` vale para elas, e nenhuma tela de Tarefas as mostra.
