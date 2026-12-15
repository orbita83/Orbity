import type { CategoryId } from "@/model/entities/category";
import { parseDisplayDate } from "@/model/entities/displayDate";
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
  /** Rotina: dia ("aaaa-mm-dd") da ocorrência mostrada, que concluir e reabrir recebem (#505). */
  readonly occurrenceDate?: string;
};

/** Itens que cabem no card "Para hoje"; o resto fica em Tarefas e Rotinas ("Ver tarefas" e a aba Rotinas). */
export const TODAY_AGENDA_LIMIT = 5;

/** `dd/mm/aaaa` (formato das tarefas) para `aaaa-mm-dd`, que ordena como texto. */
const isoKeyOf = (displayDate?: string): string | undefined =>
  (displayDate ? parseDisplayDate(displayDate) : null)?.toString();

const timeRangeOf = (task: Task): string | undefined => {
  if (!task.startTime) return undefined;
  return task.endTime ? `${task.startTime}–${task.endTime}` : task.startTime;
};

/** Identifica um item do "Para hoje": tarefa e rotina podem ter o mesmo id. */
const keyOf = (item: Pick<TodayAgendaItem, "id" | "kind">): string => `${item.kind}:${item.id}`;

/**
 * Todos os itens de hoje, na ordem da lista e sem limite: primeiro as rotinas de hoje (cada uma uma
 * unidade, como no progresso do dia, RN-0007), depois as tarefas avulsas que começam hoje e as pendentes
 * sem data ou atrasadas, pela data e hora de início. Concluir não muda a ordem (#438). Uma tarefa sem data
 * ou atrasada sai ao ser concluída, a não ser que já esteja na tela (`shownKeys`).
 */
function listTodayItems(
  tasks: readonly Task[],
  routines: readonly RoutineOverview[],
  today: LocalDate,
  shownKeys: ReadonlySet<string> = new Set(),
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
      occurrenceDate: overview.occurrenceDate,
    }));

  const taskItems: TodayAgendaItem[] = tasks
    .filter(isStandaloneTask)
    .filter((task) => {
      const start = isoKeyOf(task.startDate);
      if (start === todayText) return true;
      // Pendentes sem data ou de dias anteriores continuam valendo para hoje; concluídas antigas, não.
      const stillCounts = !task.completed || shownKeys.has(keyOf({ id: task.id, kind: "task" }));
      return stillCounts && (!start || start < todayText);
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

  return [...routineItems, ...taskItems];
}

/**
 * Monta o "Para hoje" ao abrir a tela, com até `limit` itens. Quando há mais do que cabe, as pendentes têm
 * prioridade para aparecer, mas a lista não separa concluídas de pendentes (#438).
 */
export function selectTodayAgenda(
  tasks: readonly Task[],
  routines: readonly RoutineOverview[],
  today: LocalDate,
  limit = TODAY_AGENDA_LIMIT,
): TodayAgendaItem[] {
  const all = listTodayItems(tasks, routines, today);
  const chosen = new Set([...all.filter((item) => !item.done), ...all.filter((item) => item.done)].slice(0, limit));
  return all.filter((item) => chosen.has(item));
}

/**
 * Atualiza o "Para hoje" que já está na tela, depois de concluir ou desmarcar um item: cada item fica no
 * mesmo lugar e nenhum outro toma a vez dele (#438). Só sai o que não é mais de hoje (excluído ou
 * reagendado), e só então entram outros itens, no fim, até `limit`.
 */
export function refreshTodayAgenda(
  shown: readonly Pick<TodayAgendaItem, "id" | "kind">[],
  tasks: readonly Task[],
  routines: readonly RoutineOverview[],
  today: LocalDate,
  limit = TODAY_AGENDA_LIMIT,
): TodayAgendaItem[] {
  const shownKeys = new Set(shown.map(keyOf));
  const byKey = new Map(listTodayItems(tasks, routines, today, shownKeys).map((item) => [keyOf(item), item]));
  const kept = shown.flatMap((item) => byKey.get(keyOf(item)) ?? []);
  const added = selectTodayAgenda(tasks, routines, today, Number.POSITIVE_INFINITY).filter(
    (item) => !shownKeys.has(keyOf(item)),
  );
  return [...kept, ...[...added.filter((item) => !item.done), ...added.filter((item) => item.done)]].slice(0, limit);
}
