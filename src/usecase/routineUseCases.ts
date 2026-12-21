import { FOCUS_CYCLE_NOTIFICATION_ID } from "@/model/entities/focusSession";
import type { LocalDate } from "@/model/entities/localDate";
import {
  type CreateRoutineInput,
  type RemovedRoutineTask,
  type Routine,
  type RoutineDetails,
  type RoutineOverview,
  type RoutineTaskRemoval,
  type UpdateRoutineInput,
  DEFAULT_ROUTINE_ICON,
  ROUTINE_REMINDER_ROUTE,
  buildRoutineReminderId,
  buildRoutineWeek,
  isRoutineActiveOn,
  isRoutineReminderId,
  routineReminderTriggers,
  nextActiveDay,
  weekdayOf,
} from "@/model/entities/routine";
import { createDefaultCategories, isDefaultCategoryId, type Category } from "@/model/entities/category";
import { createStreakStar } from "@/model/entities/star";
import type { Task } from "@/model/entities/task";
import { DayChangedError, RoutineTaskAddedError, RoutineTaskRemovalError, ValidationError } from "@/model/errors";
import type { ICategoryDataSource } from "@/model/datasources/iCategoryDataSource";
import type { IDataVersionDataSource } from "@/model/datasources/iDataVersionDataSource";
import type { IDailyActivityDataSource } from "@/model/datasources/iDailyActivityDataSource";
import type { IFocusSessionDataSource } from "@/model/datasources/iFocusSessionDataSource";
import type { IRoutineDataSource } from "@/model/datasources/iRoutineDataSource";
import type { IStarDataSource } from "@/model/datasources/iStarDataSource";
import type { ITaskDataSource } from "@/model/datasources/iTaskDataSource";
import type { IClockService } from "@/model/services/iClockService";
import type { DayChangeListener, IDayChangeService } from "@/model/services/iDayChangeService";
import type {
  INotificationService,
  NotificationPermissionStatus,
  ScheduleNotificationInput,
} from "@/model/services/iNotificationService";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import type { IRoutineUseCases } from "@/usecase/iRoutineUseCases";
import { validateCreateRoutineInput, validateRoutineTaskTitle, validateUpdateRoutineInput } from "@/usecase/routineInputValidation";

const defaultGenerateId = (): string => {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

/** Título do lembrete da rotina (#501): convite, sem cobrança (Princípio 1). */
export const ROUTINE_REMINDER_NOTIFICATION_TITLE = "Hora da sua rotina";

const NOT_FOUND = "Rotina não encontrada.";
const NOT_TODAY = "Esta rotina não é de hoje.";
const TASK_NOT_FOUND = "Tarefa não encontrada nesta rotina.";

/** Regras de Rotinas (rotinas.md). Depende só dos contratos do domínio (ARCHITECTURE.md §3.1). */

export class RoutineUseCases implements IRoutineUseCases {
  constructor(
    private readonly routineDataSource: IRoutineDataSource,
    private readonly taskDataSource: ITaskDataSource,
    private readonly dailyActivityDataSource: IDailyActivityDataSource,
    private readonly clock: IClockService,
    private readonly generateId: () => string = defaultGenerateId,
    private readonly dayChangeService?: IDayChangeService,
    private readonly starDataSource?: IStarDataSource,
    private readonly categoryDataSource?: ICategoryDataSource,
    private readonly focusSessionDataSource?: IFocusSessionDataSource,
    private readonly notificationService?: INotificationService,
    private readonly achievements?: IAchievementUseCases,
    private readonly dataVersionDataSource?: IDataVersionDataSource,
  ) {}

  dataVersion(): string | undefined {
    const version = this.dataVersionDataSource?.current();
    // O dia entra na versão: na virada, o estado de hoje muda sem nenhuma gravação.
    return version === undefined ? undefined : `${version}|${this.clock.todayLocal().toString()}`;
  }

  /**
   * O ícone é "general" ou uma categoria que existe (categorias.md, RF-0020). Sem o DataSource de
   * categorias, só as padrão são aceitas, como antes da issue #212.
   */
  private async assertIconExists(icon: string): Promise<void> {
    if (icon === DEFAULT_ROUTINE_ICON) {
      return;
    }
    const exists = this.categoryDataSource
      ? (await this.categoryDataSource.findById(icon)) !== null
      : isDefaultCategoryId(icon);
    if (!exists) {
      throw new ValidationError("Ícone de rotina inválido.");
    }
  }

  subscribeDayChange(listener: DayChangeListener): () => void {
    return this.dayChangeService ? this.dayChangeService.subscribe(listener) : () => undefined;
  }

  /** Lista as categorias persistidas no DataSource, com fallback para as 6 padrão (issue #213). */
  async listCategories(): Promise<Category[]> {
    if (this.categoryDataSource) {
      return this.categoryDataSource.listAll();
    }
    return [...createDefaultCategories(this.clock.now())];
  }

  async listRoutines(): Promise<RoutineOverview[]> {
    const today = this.clock.todayLocal();
    const [routines, completedToday] = await Promise.all([
      this.routineDataSource.listActive(),
      this.routineDataSource.listCompletedOn(today),
    ]);
    const done = new Set(completedToday);
    return Promise.all(
      routines.map(async (routine) => {
        const activeToday = isRoutineActiveOn(routine, today);
        const [tasks, checks] = await Promise.all([
          this.taskDataSource.listByRoutine(routine.id),
          activeToday ? this.routineDataSource.listTaskChecks(routine.id, today) : Promise.resolve([]),
        ]);
        const checked = new Set(checks);
        const completedTaskCount = tasks.filter((task) => checked.has(task.id)).length;
        return {
          routine,
          taskCount: tasks.length,
          completedTaskCount,
          activeToday,
          doneToday: done.has(routine.id),
          nextActiveDay: nextActiveDay(routine, today),
          occurrenceDate: today.toString(),
        };
      }),
    );
  }

  /** Agendamentos em sequência: uma gravação nunca reconcilia em paralelo com a anterior (#501). */
  private reminderSync: Promise<void> = Promise.resolve();

  /**
   * Deixa agendados os lembretes das rotinas para os próximos dias (#501): agenda o que falta, troca o que mudou
   * e cancela o que não vale mais (rotina excluída, lembrete desligado, concluída hoje). Só age com a permissão
   * de notificações concedida, sem pedir. Nunca lança: uma falha não impede usar as rotinas.
   */
  reconcileRoutineReminders(): Promise<void> {
    this.reminderSync = this.reminderSync.then(() => this.reconcileRoutineRemindersOnce());
    return this.reminderSync;
  }

  private async reconcileRoutineRemindersOnce(): Promise<void> {
    const service = this.notificationService;
    if (!service) return;
    try {
      if ((await service.getPermissionStatus()) !== "granted") return;
      const today = this.clock.todayLocal();
      const nowIso = this.clock.now();
      const [routines, completedToday, scheduled] = await Promise.all([
        this.routineDataSource.listActive(),
        this.routineDataSource.listCompletedOn(today),
        service.listScheduled(),
      ]);
      const done = new Set(completedToday);
      const desired = new Map<string, ScheduleNotificationInput>();
      for (const routine of routines) {
        for (const { date, triggerAt } of routineReminderTriggers(routine, today, nowIso, done.has(routine.id))) {
          const id = buildRoutineReminderId(routine.id, date);
          desired.set(
            id,
            Object.freeze({
              id,
              title: ROUTINE_REMINDER_NOTIFICATION_TITLE,
              body: `${routine.title} começa às ${routine.startTime}. Bons estudos!`,
              triggerAt,
              data: Object.freeze({ route: ROUTINE_REMINDER_ROUTE, routineId: routine.id }),
            }),
          );
        }
      }
      const current = new Map(scheduled.map((item) => [item.id, item]));
      for (const item of scheduled) {
        if (isRoutineReminderId(item.id) && !desired.has(item.id)) {
          await service.cancel(item.id).catch(() => undefined);
        }
      }
      for (const reminder of desired.values()) {
        const existing = current.get(reminder.id);
        const aligned =
          existing !== undefined &&
          existing.title === reminder.title &&
          existing.body === reminder.body &&
          existing.triggerAt === reminder.triggerAt;
        if (!aligned) await service.schedule(reminder).catch(() => undefined);
      }
    } catch {
      // Sem o serviço nativo, as rotinas continuam funcionando; só o lembrete não chega.
    }
  }

  /**
   * Antes de ligar um lembrete: devolve a permissão de notificações, pedindo-a só se ainda não foi decidida
   * (#501). Nunca lança; numa falha, responde `denied`.
   */
  async ensureReminderPermission(): Promise<NotificationPermissionStatus> {
    if (!this.notificationService) return "granted";
    try {
      const current = await this.notificationService.getPermissionStatus();
      if (current !== "undetermined") return current;
      return await this.notificationService.requestPermission();
    } catch {
      return "denied";
    }
  }

  async getRoutine(id: string): Promise<RoutineDetails | null> {
    const routine = await this.routineDataSource.findById(id);
    return routine ? this.loadDetails(routine, this.clock.todayLocal()) : null;
  }

  async createRoutine(input: CreateRoutineInput): Promise<Routine> {
    const normalized = validateCreateRoutineInput(input);
    await this.assertIconExists(normalized.icon);
    const now = this.clock.now();
    const routine: Routine = Object.freeze({
      id: this.generateId(),
      title: normalized.title,
      description: normalized.description,
      icon: normalized.icon,
      days: Object.freeze([...normalized.days]),
      pinned: false,
      ...(normalized.startTime ? { startTime: normalized.startTime } : {}),
      ...(normalized.reminder ? { reminder: true } : {}),
      createdAt: now,
      updatedAt: now,
    });
    // As tarefas da rotina são Task com routineId (R1); `completed` não é usado por elas (R2).
    const tasks = normalized.tasks.map((title, position) => this.newRoutineTask(routine.id, title, position, now));
    await this.routineDataSource.create(routine, tasks);
    void this.reconcileRoutineReminders();
    return routine;
  }

  async duplicateRoutine(id: string): Promise<Routine> {
    const current = await this.requireRoutine(id);
    const tasks = await this.taskDataSource.listByRoutine(current.id);
    return this.createRoutine({
      title: `${current.title} (cópia)`,
      description: current.description,
      icon: current.icon,
      days: current.days,
      startTime: current.startTime,
      reminder: current.reminder,
      tasks: tasks.map((task) => task.title),
    });
  }

  async updateRoutine(input: UpdateRoutineInput): Promise<RoutineDetails> {
    const normalized = validateUpdateRoutineInput(input);
    await this.assertIconExists(normalized.icon);
    const current = await this.requireRoutine(normalized.id);
    const existing = new Map((await this.taskDataSource.listByRoutine(current.id)).map((task) => [task.id, task]));
    const now = this.clock.now();

    const kept = new Set<string>();
    const created: Task[] = [];
    const updated: Task[] = [];
    normalized.tasks.forEach((draft, position) => {
      const task = draft.id === undefined ? undefined : existing.get(draft.id);
      if (draft.id !== undefined && (!task || kept.has(draft.id))) {
        throw new ValidationError(TASK_NOT_FOUND);
      }
      if (!task) {
        // Tarefa nova: entra desmarcada, mesmo com a rotina já concluída hoje (RN-0004).
        created.push(this.newRoutineTask(current.id, draft.title, position, now));
        return;
      }
      kept.add(task.id);
      // Renomear ou reordenar mantém a mesma tarefa e, com ela, a marcação de hoje.
      if (task.title !== draft.title || task.position !== position) {
        updated.push(Object.freeze({ ...task, title: draft.title, position, updatedAt: now }));
      }
    });
    // Só sai o que o formulário conhecia e tirou; o que foi gravado depois de ele abrir vai para o fim (#515).
    const known = normalized.knownTaskIds ? new Set(normalized.knownTaskIds) : undefined;
    const outside = [...existing.values()].filter((task) => !kept.has(task.id));
    const deletedIds = outside.filter((task) => !known || known.has(task.id)).map((task) => task.id);
    outside
      .filter((task) => known && !known.has(task.id))
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .forEach((task, offset) => {
        const position = normalized.tasks.length + offset;
        if (task.position !== position) updated.push(Object.freeze({ ...task, position, updatedAt: now }));
      });

    // Sem horário no formulário, a rotina perde o que tinha (#501).
    const { startTime: _previousTime, reminder: _previousReminder, ...unchanged } = current;
    const routine: Routine = Object.freeze({
      ...unchanged,
      title: normalized.title,
      description: normalized.description,
      icon: normalized.icon,
      days: Object.freeze([...normalized.days]),
      ...(normalized.startTime ? { startTime: normalized.startTime } : {}),
      ...(normalized.reminder ? { reminder: true } : {}),
      updatedAt: now,
    });
    await this.routineDataSource.update(routine, { created, updated, deletedIds });
    void this.reconcileRoutineReminders();
    return this.loadDetails(routine, this.clock.todayLocal());
  }

  async setPinned(id: string, pinned: boolean): Promise<Routine> {
    const current = await this.requireRoutine(id);
    const now = this.clock.now();
    await this.routineDataSource.setPinned(current.id, pinned, now);
    return Object.freeze({ ...current, pinned, updatedAt: now });
  }

  async deleteRoutine(id: string): Promise<void> {
    const nowIso = this.clock.now();
    await this.routineDataSource.markDeleted(id, nowIso);
    if (this.focusSessionDataSource) {
      const ended = await this.focusSessionDataSource.endActiveByTarget("routine", id, nowIso);
      if (ended && this.notificationService) {
        await this.notificationService.cancel(FOCUS_CYCLE_NOTIFICATION_ID).catch(() => undefined);
      }
    }
    void this.reconcileRoutineReminders();
  }

  async restoreRoutine(id: string): Promise<void> {
    await this.routineDataSource.restore(id);
    void this.reconcileRoutineReminders();
  }

  async completeOccurrence(id: string, occurrenceDate?: string): Promise<RoutineDetails> {
    const today = this.todayFor(occurrenceDate);
    const routine = await this.requireActiveToday(id, today);
    const alreadyDone = (await this.routineDataSource.listCompletedOn(today)).includes(id);
    // Concluir de novo no mesmo dia não faz nada (RF-0011 CA-05; R5).
    if (!alreadyDone) {
      const now = this.clock.now();
      const tasks = await this.taskDataSource.listByRoutine(id);
      await this.routineDataSource.completeOccurrence(id, today, tasks.map((task) => task.id), now);
      // Concluir a rotina conta para a sequência e concede a estrela do dia (RN-0002, RN-0003); o registro é idempotente.
      await this.dailyActivityDataSource.recordDay(today, now);
      await this.starDataSource?.awardIfNew(createStreakStar(today, now));
      await this.achievements?.checkAfterAction({ kind: "routine", at: now });
      // Concluída hoje: o lembrete de hoje sai (#501).
      void this.reconcileRoutineReminders();
    }
    return this.loadDetails(routine, today);
  }

  async reopenOccurrence(id: string, occurrenceDate?: string): Promise<RoutineDetails> {
    const today = this.todayFor(occurrenceDate);
    const routine = await this.requireActiveToday(id, today);
    // O dia registrado continua valendo (RF-0014 CA-04).
    await this.routineDataSource.reopenOccurrence(id, today);
    void this.reconcileRoutineReminders();
    return this.loadDetails(routine, today);
  }

  async toggleRoutineTask(routineId: string, taskId: string, occurrenceDate?: string): Promise<RoutineDetails> {
    const today = this.todayFor(occurrenceDate);
    const routine = await this.requireActiveToday(routineId, today);
    const tasks = await this.taskDataSource.listByRoutine(routineId);
    if (!tasks.some((task) => task.id === taskId)) {
      throw new ValidationError(TASK_NOT_FOUND);
    }
    const checked = (await this.routineDataSource.listTaskChecks(routineId, today)).includes(taskId);
    // Só a marcação do dia: não registra atividade (RN-0002, D1) nem mexe na ocorrência (R3).
    await this.routineDataSource.setTaskCheck(routineId, taskId, today, !checked);
    return this.loadDetails(routine, today);
  }

  async addRoutineTask(routineId: string, title: string): Promise<RoutineDetails> {
    const normalizedTitle = validateRoutineTaskTitle(title);
    const routine = await this.requireRoutine(routineId);
    const tasks = await this.taskDataSource.listByRoutine(routineId);
    const now = this.clock.now();
    // Entra desmarcada, mesmo com a rotina já concluída hoje, como na edição (R11).
    const position = tasks.reduce((last, task) => Math.max(last, task.position ?? -1), -1) + 1;
    const updated: Routine = Object.freeze({ ...routine, updatedAt: now });
    await this.routineDataSource.update(updated, {
      created: [this.newRoutineTask(routineId, normalizedTitle, position, now)],
      updated: [],
      deletedIds: [],
    });
    try {
      return await this.loadDetails(updated, this.clock.todayLocal());
    } catch {
      // A tarefa já está gravada: a tela limpa o campo, para um novo toque não criá-la de novo (#515).
      throw new RoutineTaskAddedError();
    }
  }

  async removeRoutineTask(routineId: string, taskId: string): Promise<RoutineTaskRemoval> {
    const routine = await this.requireRoutine(routineId);
    const today = this.clock.todayLocal();
    const tasks = await this.taskDataSource.listByRoutine(routineId);
    const index = tasks.findIndex((task) => task.id === taskId);
    if (index < 0) {
      throw new ValidationError(TASK_NOT_FOUND);
    }
    const checked = (await this.routineDataSource.listTaskChecks(routineId, today)).includes(taskId);
    const now = this.clock.now();
    const updated: Routine = Object.freeze({ ...routine, updatedAt: now });
    const removed: RemovedRoutineTask = Object.freeze({
      routineId,
      task: tasks[index],
      index,
      ...(checked ? { checkedOn: today.toString() } : {}),
    });
    // Sai com as marcações dela, como na edição (R11); a ocorrência do dia e a sequência ficam como estão.
    await this.routineDataSource.update(updated, { created: [], updated: [], deletedIds: [taskId] });
    try {
      return { details: await this.loadDetails(updated, today), removed };
    } catch (error) {
      // Sem a releitura, a tela não receberia o "Desfazer": a tarefa volta, e a falha aparece com ela na lista.
      // Se nem a devolução gravar, o retrato vai no erro, e a tela ainda oferece "Desfazer".
      const restored = await this.restoreRoutineTask(removed).then(
        () => true,
        () => false,
      );
      throw restored ? error : new RoutineTaskRemovalError(removed);
    }
  }

  async restoreRoutineTask(removed: RemovedRoutineTask): Promise<RoutineDetails> {
    const routine = await this.requireRoutine(removed.routineId);
    const today = this.clock.todayLocal();
    const tasks = await this.taskDataSource.listByRoutine(routine.id);
    // Um segundo toque em "Desfazer" não duplica a tarefa.
    if (tasks.some((task) => task.id === removed.task.id)) {
      return this.loadDetails(routine, today);
    }
    const now = this.clock.now();
    const index = Math.min(Math.max(removed.index, 0), tasks.length);
    const reordered = [...tasks.slice(0, index), removed.task, ...tasks.slice(index)];
    const shifted = reordered
      .map((task, position) => ({ task, position }))
      .filter(({ task, position }) => task.id !== removed.task.id && task.position !== position)
      .map(({ task, position }) => Object.freeze({ ...task, position, updatedAt: now }));
    const updated: Routine = Object.freeze({ ...routine, updatedAt: now });
    // A marcação só volta no mesmo dia: no dia seguinte, tudo começa desmarcado (R2). Ela entra na mesma
    // transação da tarefa, para o "Desfazer" não ficar pela metade.
    const restoreCheck = removed.checkedOn === today.toString() && isRoutineActiveOn(routine, today);
    await this.routineDataSource.update(updated, {
      created: [Object.freeze({ ...removed.task, routineId: routine.id, position: index })],
      updated: shifted,
      deletedIds: [],
      ...(restoreCheck ? { checks: [{ taskId: removed.task.id, date: today }] } : {}),
    });
    return this.loadDetails(updated, today);
  }

  async moveRoutineTaskUp(routineId: string, index: number): Promise<RoutineDetails> {
    const today = this.clock.todayLocal();
    const routine = await this.requireRoutine(routineId);
    const tasks = await this.taskDataSource.listByRoutine(routineId);
    if (Number.isInteger(index) && index > 0 && index < tasks.length) {
      const reordered = [...tasks];
      [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
      const now = this.clock.now();
      const changed = reordered
        .map((task, position) => ({ task, position }))
        .filter(({ task, position }) => task.position !== position)
        .map(({ task, position }) => Object.freeze({ ...task, position, updatedAt: now }));
      await this.taskDataSource.updateMany(changed);
    }
    return this.loadDetails(routine, today);
  }

  private newRoutineTask(routineId: string, title: string, position: number, now: string): Task {
    return Object.freeze({
      id: this.generateId(),
      title,
      completed: false,
      pinned: false,
      createdAt: now,
      updatedAt: now,
      routineId,
      position,
    });
  }

  /** O hoje do relógio, se for o dia que a tela mostrava; senão, nada é gravado (#505). */
  private todayFor(occurrenceDate?: string): LocalDate {
    const today = this.clock.todayLocal();
    if (occurrenceDate !== undefined && occurrenceDate !== today.toString()) {
      throw new DayChangedError();
    }
    return today;
  }

  private async requireRoutine(id: string): Promise<Routine> {
    const routine = await this.routineDataSource.findById(id);
    if (!routine) {
      throw new ValidationError(NOT_FOUND);
    }
    return routine;
  }

  /** Concluir e marcar só nos dias configurados (RF-0012 CA-04; R6). */
  private async requireActiveToday(id: string, today: LocalDate): Promise<Routine> {
    const routine = await this.requireRoutine(id);
    if (!isRoutineActiveOn(routine, today)) {
      throw new ValidationError(NOT_TODAY);
    }
    return routine;
  }

  private async loadDetails(routine: Routine, today: LocalDate): Promise<RoutineDetails> {
    const monday = today.addDays(-((weekdayOf(today) + 6) % 7));
    const sunday = monday.addDays(6);
    const [tasks, checks, completed, completedWeekDates] = await Promise.all([
      this.taskDataSource.listByRoutine(routine.id),
      this.routineDataSource.listTaskChecks(routine.id, today),
      this.routineDataSource.listCompletedOn(today),
      this.routineDataSource.listCompletedDates(routine.id, monday, sunday),
    ]);
    const checked = new Set(checks);
    const completedTaskCount = tasks.filter((task) => checked.has(task.id)).length;
    return {
      routine,
      taskCount: tasks.length,
      completedTaskCount,
      activeToday: isRoutineActiveOn(routine, today),
      doneToday: completed.includes(routine.id),
      nextActiveDay: nextActiveDay(routine, today),
      occurrenceDate: today.toString(),
      tasks: tasks.map((task) => ({ task, checkedToday: checked.has(task.id) })),
      week: buildRoutineWeek(routine, completedWeekDates, today),
    };
  }
}
