import type { CategoryId } from "@/model/entities/category";
import type { LocalDate } from "@/model/entities/localDate";
import type { RoutineOverview } from "@/model/entities/routine";
import { isStandaloneTask, type Task } from "@/model/entities/task";

/** Item da lista "Para hoje" da Tela Inicial (ODS 1.4). */
export type TodayAgendaItem = {
  readonly id: string;
  readonly kind: "task" | "routine";
  readonly title: string;
  readonly done: boolean;
  /** Categoria (tarefa) ou ícone de categoria (rotina), para a cor e o ícone; ausente sem categoria. */
  readonly categoryId?: CategoryId;
  /** Horário da tarefa ("08:00–09:00" ou "08:00"), quando houver. */
  readonly timeRange?: string;
  /** Quantas tarefas a rotina tem. */
  readonly taskCount?: number;
};

/** Itens que cabem no card "Para hoje"; o resto fica em Tarefas e Rotinas ("Ver tudo"). */
export const TODAY_AGENDA_LIMIT = 5;

/** `dd/mm/aaaa` (formato das tarefas, taskInputValidation) para `aaaa-mm-dd`, que ordena como texto. */
const isoKeyOf = (displayDate?: string): string | undefined => {
  const match = displayDate ? /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(displayDate) : null;
  return match ? `${match[3]}-${match[2]}-${match[1]}` : undefined;
};

const timeRangeOf = (task: Task): string | undefined => {
  if (!task.startTime) return undefined;
  return task.endTime ? `${task.startTime}–${task.endTime}` : task.startTime;
};

/**
 * Monta o "Para hoje": primeiro as rotinas de hoje (cada uma uma unidade, como no progresso do dia,
 * RN-0007), depois as tarefas avulsas que começam hoje e as pendentes sem data ou atrasadas, pela data e
 * hora de início. Concluídas vão para o fim. Nunca passa de `limit`.
 */
export function selectTodayAgenda(
  tasks: readonly Task[],
  routines: readonly RoutineOverview[],
  today: LocalDate,
  limit = TODAY_AGENDA_LIMIT,
): TodayAgendaItem[] {
  const todayText = today.toString();
  const routineItems: TodayAgendaItem[] = routines
    .filter((overview) => overview.activeToday)
    .map((overview) => ({
      id: overview.routine.id,
      kind: "routine",
      title: overview.routine.title,
      done: overview.doneToday,
      categoryId: overview.routine.icon === "general" ? undefined : overview.routine.icon,
      taskCount: overview.taskCount,
    }));

  const taskItems: TodayAgendaItem[] = tasks
    .filter(isStandaloneTask)
    .filter((task) => {
      const start = isoKeyOf(task.startDate);
      if (start === todayText) return true;
      // Pendentes sem data ou de dias anteriores continuam valendo para hoje; concluídas antigas, não.
      return !task.completed && (!start || start < todayText);
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const left = `${isoKeyOf(a.startDate) ?? "9999-12-31"}T${a.startTime ?? "99:99"}`;
      const right = `${isoKeyOf(b.startDate) ?? "9999-12-31"}T${b.startTime ?? "99:99"}`;
      return left.localeCompare(right);
    })
    .map((task) => ({
      id: task.id,
      kind: "task",
      title: task.title,
      done: task.completed,
      categoryId: task.category,
      timeRange: timeRangeOf(task),
    }));

  const all = [...routineItems, ...taskItems];
  // Pendentes primeiro, mantendo a ordem acima dentro de cada grupo.
  return [...all.filter((item) => !item.done), ...all.filter((item) => item.done)].slice(0, limit);
}
