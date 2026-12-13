import { DEFAULT_CATEGORY_IDS, isDefaultCategoryId, type CategoryId } from "@/model/entities/category";
import { LocalDate } from "@/model/entities/localDate";

export type TaskFilter = "all" | "pending" | "completed";

/**
 * Categorias padrão de estudo (tarefas.md, T3), agora definidas em `category.ts`. Rótulo e ícone
 * de cada um ficam na apresentação (issue #159).
 */
export const TASK_CATEGORY_IDS = DEFAULT_CATEGORY_IDS;

export type TaskCategoryId = CategoryId;

export type Task = {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly startDate?: string;
  readonly startTime?: string;
  readonly endDate?: string;
  readonly endTime?: string;
  readonly category?: TaskCategoryId;
  readonly completed: boolean;
  readonly pinned: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
  /**
   * Rotina a que a tarefa pertence (rotinas.md, R1). Sem rotina, a tarefa é avulsa e aparece na
   * aba Tarefas. Uma tarefa de rotina não usa `completed`: a marcação dela vale por dia (R2).
   */
  readonly routineId?: string;
  /** Ordem dentro da rotina, começando em 0. */
  readonly position?: number;
};

/** Tarefa sem rotina associada (RN-0002): a única que aparece na aba Tarefas e conta sozinha. */
export function isStandaloneTask(task: Pick<Task, "routineId">): boolean {
  return task.routineId === undefined;
}

export type CreateTaskInput = {
  readonly title: string;
  readonly description?: string;
  readonly startDate?: string;
  readonly startTime?: string;
  readonly endDate?: string;
  readonly endTime?: string;
  readonly category?: TaskCategoryId;
};

export type NormalizedCreateTaskInput = {
  readonly title: string;
  readonly description?: string;
  readonly startDate?: string;
  readonly startTime?: string;
  readonly endDate?: string;
  readonly endTime?: string;
  readonly category?: TaskCategoryId;
};

export type UpdateTaskInput = {
  readonly id: string;
  readonly title?: string;
  readonly description?: string | null;
  readonly startDate?: string | null;
  readonly startTime?: string | null;
  readonly endDate?: string | null;
  readonly endTime?: string | null;
  readonly category?: TaskCategoryId | null;
  readonly completed?: boolean;
  readonly pinned?: boolean;
};

/** Diz se o id é de uma categoria padrão. Existir de fato é verificado pelo DataSource nos casos de uso. */
export function isTaskCategoryId(value: string): boolean {
  return isDefaultCategoryId(value);
}

/** Filtra tarefas por status e ordena colocando as fixadas no topo preservando a ordem relativa. */
export function filterAndSortTasks<T extends { readonly completed: boolean; readonly pinned: boolean }>(
  tasks: readonly T[],
  filter: TaskFilter,
): T[] {
  const filtered = tasks.filter((task) => {
    if (filter === "pending") {
      return !task.completed;
    }
    if (filter === "completed") {
      return task.completed;
    }
    return true;
  });

  return [...filtered].sort((a, b) => Number(b.pinned) - Number(a.pinned));
}

export const TASK_REMINDER_PREFIX = "task-reminder:";

/** Rota gravada nos metadados (`data.route`) do lembrete de tarefa; o toque no lembrete abre essa aba. */
export const TASK_REMINDER_ROUTE = "/tasks";

/** Monta o identificador determinístico do lembrete local de uma tarefa avulsa (RN-0011). */
export function buildTaskReminderId(taskId: string): string {
  return `${TASK_REMINDER_PREFIX}${taskId}`;
}

/** Verifica se o identificador pertence a um lembrete de tarefa avulsa. */
export function isTaskReminderId(id: string): boolean {
  return id.startsWith(TASK_REMINDER_PREFIX) && id.length > TASK_REMINDER_PREFIX.length;
}

/**
 * Calcula o instante ISO-8601 com deslocamento local para o disparo do lembrete de uma tarefa
 * avulsa pendente com `startDate` (`dd/mm/aaaa`) e `startTime` (`hh:mm`) estritamente no futuro
 * em relação a `referenceIso` (RN-0011). Retorna `null` quando a tarefa não deve gerar lembrete.
 */
export function getTaskReminderTriggerAt(
  task: Pick<Task, "startDate" | "startTime" | "completed" | "routineId">,
  referenceIso: string,
): string | null {
  if (!isStandaloneTask(task) || task.completed || !task.startDate || !task.startTime) {
    return null;
  }

  const dateMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(task.startDate.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(task.startTime.trim());
  if (!dateMatch || !timeMatch) {
    return null;
  }

  const day = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const year = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  const offsetMatch = /([+-]\d{2}:\d{2}|Z)$/.exec(referenceIso.trim());
  const offset = offsetMatch ? offsetMatch[1] : "";
  const candidateIso = `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}T${timeMatch[1]}:${timeMatch[2]}:00${offset}`;

  const triggerMs = Date.parse(candidateIso);
  const referenceMs = Date.parse(referenceIso);
  if (Number.isNaN(triggerMs) || Number.isNaN(referenceMs) || triggerMs <= referenceMs) {
    return null;
  }

  return candidateIso;
}

/**
 * Tarefas que o widget mostra como próximas (issue #282), em ordem: só avulsas pendentes com
 * `startDate` válida; ficam de fora as de dias anteriores e as de hoje cujo horário já passou.
 * Dentro de um dia, as com horário vêm primeiro, por horário, e depois as sem horário; assim, uma
 * tarefa de hoje sem horário entra antes das de amanhã. Empates mantêm a ordem recebida.
 * `referenceIso` é o instante local com deslocamento (IClockService.now).
 */
export function listUpcomingTasks<T extends Pick<Task, "startDate" | "startTime" | "completed" | "routineId">>(
  tasks: readonly T[],
  referenceIso: string,
): T[] {
  const reference = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})/.exec(referenceIso.trim());
  if (!reference) {
    return [];
  }
  const [, today, nowTime] = reference;

  const ranked: { task: T; key: string }[] = [];
  for (const task of tasks) {
    if (!isStandaloneTask(task) || task.completed || !task.startDate) continue;
    const date = toIsoDate(task.startDate);
    if (!date || date < today) continue;
    const time = task.startTime ? toTime(task.startTime) : null;
    if (task.startTime && !time) continue;
    if (date === today && time && `${time}:00` <= nowTime) continue;
    // "~" ordena depois de qualquer horário: sem horário fica no fim do dia.
    ranked.push({ task, key: `${date} ${time ?? "~"}` });
  }

  return ranked.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)).map((item) => item.task);
}

/** Converte `dd/mm/aaaa` em `aaaa-mm-dd`, ou `null` se a data não existir. */
function toIsoDate(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  try {
    return LocalDate.parse(iso).toString();
  } catch {
    return null;
  }
}

/** Valida `hh:mm` (00:00 a 23:59). */
function toTime(value: string): string | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  return match ? `${match[1]}:${match[2]}` : null;
}
