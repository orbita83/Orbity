import type { LocalDate } from "@/model/entities/localDate";
import type { CategoryId } from "@/model/entities/category";
import type { Task } from "@/model/entities/task";
import { ValidationError } from "@/model/errors";

/**
 * Ícones que o formulário de rotina oferece hoje (protótipo 3.1), na ordem dele; a lista de categorias do DataSource substitui esta na #213.
 * São ids: os mesmos das categorias de tarefa, mais "general", o padrão (rotinas.md, R8). O símbolo
 * e o rótulo de cada id ficam na apresentação (issue #159).
 */
export const ROUTINE_ICONS: readonly RoutineIcon[] = ["general", "reading", "mathematics", "languages", "science", "programming", "music"];
/** "general" ou o id de uma categoria (categorias.md, issue #212): quais categorias existem é decidido pelo DataSource. */
export type RoutineIcon = "general" | CategoryId;
export const DEFAULT_ROUTINE_ICON: RoutineIcon = "general";

/** Dia da semana, 0 = domingo (RF-0012). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Routine = {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly icon: RoutineIcon;
  /** Dias ativos, sem repetição e em ordem crescente. */
  readonly days: readonly Weekday[];
  readonly pinned: boolean;
  /** Horário em que a rotina acontece, "hh:mm" (#501); sem ele, a rotina vale o dia todo. */
  readonly startTime?: string;
  /** Lembrete nos dias da rotina, no horário dela (#501). Só vale com `startTime`. */
  readonly reminder?: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
};

export type CreateRoutineInput = {
  readonly title: string;
  readonly description?: string;
  readonly icon?: string;
  readonly days: readonly number[];
  /** Horário opcional, "hh:mm" (#501). `null` ou ausente: sem horário. */
  readonly startTime?: string | null;
  /** Liga o lembrete nos dias da rotina (#501); sem horário, é ignorado. */
  readonly reminder?: boolean;
  /** Títulos das tarefas, na ordem em que devem aparecer. */
  readonly tasks: readonly string[];
};

export type NormalizedCreateRoutineInput = {
  readonly title: string;
  readonly description?: string;
  readonly icon: RoutineIcon;
  readonly days: readonly Weekday[];
  readonly startTime?: string;
  readonly reminder?: boolean;
  readonly tasks: readonly string[];
};

/** Tarefa no formulário de edição: com `id`, é uma tarefa que já existe; sem, é nova (#137). */
export type RoutineTaskDraft = {
  readonly id?: string;
  readonly title: string;
};

/** Edição de rotina (RF-0009, UC-0007): os mesmos campos da criação, e as tarefas na ordem final. */
export type UpdateRoutineInput = Omit<CreateRoutineInput, "tasks"> & {
  readonly id: string;
  readonly tasks: readonly RoutineTaskDraft[];
  /**
   * Tarefas que o formulário conhecia ao abrir. Só elas podem sair da rotina: uma tarefa gravada depois, como a
   * adicionada no detalhe enquanto a edição estava aberta, continua no fim da lista (#515). Sem a lista, toda
   * tarefa fora de `tasks` sai.
   */
  readonly knownTaskIds?: readonly string[];
};

export type NormalizedUpdateRoutineInput = Omit<NormalizedCreateRoutineInput, "tasks"> & {
  readonly id: string;
  readonly tasks: readonly RoutineTaskDraft[];
  readonly knownTaskIds?: readonly string[];
};

/** Próximo dia em que a rotina volta a acontecer após uma data de referência (RF-0012 CA-04 e CA-05). */
export type NextActiveDay = {
  /** Próxima data local em que a rotina acontece (sempre posterior à data de referência). */
  readonly date: LocalDate;
  /** Dia da semana correspondente (0 = domingo .. 6 = sábado). */
  readonly weekday: Weekday;
  /** Quantidade de dias à frente (1 = amanhã .. 7 = próxima ocorrência no mesmo dia da semana). */
  readonly daysAhead: 1 | 2 | 3 | 4 | 5 | 6 | 7;
};

/** Rotina como a lista a apresenta: o estado de hoje já calculado. */
export type RoutineOverview = {
  readonly routine: Routine;
  readonly taskCount: number;
  /** Quantas tarefas da rotina foram marcadas na ocorrência de hoje (#492). */
  readonly completedTaskCount: number;
  /** Hoje é um dos dias configurados (RF-0012 CA-04). */
  readonly activeToday: boolean;
  /** A ocorrência de hoje está concluída (RF-0011). */
  readonly doneToday: boolean;
  /** Próximo retorno da rotina após a data de hoje (issue #210). */
  readonly nextActiveDay?: NextActiveDay;
  /**
   * Data local ("aaaa-mm-dd") do "hoje" desta leitura. As ações da ocorrência a recebem de volta para não
   * gravar no dia seguinte o que a tela mostrava do dia anterior (#505).
   */
  readonly occurrenceDate: string;
};

export type RoutineTaskState = {
  readonly task: Task;
  /** Marcada na ocorrência de hoje; recomeça desmarcada no dia seguinte (R2). */
  readonly checkedToday: boolean;
};

/** Um dia da semana atual (segunda a domingo) no Detalhe da Rotina (#498). */
export type RoutineWeekDay = {
  readonly date: LocalDate;
  readonly weekday: Weekday;
  readonly completed: boolean;
  readonly scheduled: boolean;
  readonly isToday: boolean;
  readonly isFuture: boolean;
};

/** Rotina como o detalhe a apresenta, com as tarefas em ordem e a semana atual (#498). */
export type RoutineDetails = RoutineOverview & {
  readonly tasks: readonly RoutineTaskState[];
  readonly week: readonly RoutineWeekDay[];
};

/**
 * Tarefa tirada da rotina no detalhe (#584), guardada para o "Desfazer": a tarefa como estava, a posição e o dia
 * ("aaaa-mm-dd") em que estava marcada, se estava.
 */
export type RemovedRoutineTask = {
  readonly routineId: string;
  readonly task: Task;
  readonly index: number;
  readonly checkedOn?: string;
};

/** Resultado de tirar uma tarefa da rotina: o detalhe já sem ela e o que o "Desfazer" devolve. */
export type RoutineTaskRemoval = {
  readonly details: RoutineDetails;
  readonly removed: RemovedRoutineTask;
};

export function isWeekday(value: number): value is Weekday {
  return Number.isInteger(value) && value >= 0 && value <= 6;
}

/** Dia da semana de uma data local, sem depender do fuso do aparelho. */
export function weekdayOf(date: LocalDate): Weekday {
  return new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay() as Weekday;
}

/** A rotina acontece nesta data (RF-0012 CA-04)? */
export function isRoutineActiveOn(routine: Pick<Routine, "days">, date: LocalDate): boolean {
  return routine.days.includes(weekdayOf(date));
}

/**
 * Calcula o próximo dia ativo da rotina estritamente posterior a `from` (RF-0012 CA-04, issue #210).
 * Cobre todos os casos: todos os dias (1), dia único (7), múltiplos dias e virada de semana.
 */
export function nextActiveDay(routine: Pick<Routine, "days">, from: LocalDate): NextActiveDay {
  if (!routine.days.some(isWeekday)) {
    throw new ValidationError("Escolha pelo menos um dia.");
  }
  for (let offset = 1; offset <= 7; offset += 1) {
    const candidate = from.addDays(offset);
    if (isRoutineActiveOn(routine, candidate)) {
      return Object.freeze({
        date: candidate,
        weekday: weekdayOf(candidate),
        daysAhead: offset as 1 | 2 | 3 | 4 | 5 | 6 | 7,
      });
    }
  }
  throw new ValidationError("Escolha pelo menos um dia.");
}

/**
 * Semana atual (segunda a domingo) que contém `today`, com os dias concluídos da rotina (#498).
 * Espelha `buildStreakWeek`: dias sem conclusão ficam neutros (sem indicação de falta).
 */
export function buildRoutineWeek(
  routine: Pick<Routine, "days">,
  completedDates: readonly LocalDate[],
  today: LocalDate,
): RoutineWeekDay[] {
  const completed = new Set(completedDates.map((date) => date.toString()));
  // weekdayOf: 0 = domingo; a semana começa na segunda.
  const monday = today.addDays(-((weekdayOf(today) + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const date = monday.addDays(index);
    const weekday = weekdayOf(date);
    return Object.freeze({
      date,
      weekday,
      completed: completed.has(date.toString()) && date.compare(today) <= 0,
      scheduled: routine.days.includes(weekday),
      isToday: date.equals(today),
      isFuture: date.compare(today) > 0,
    });
  });
}

/** Prefixo dos lembretes de rotina: `routine-reminder:<id da rotina>:<aaaa-mm-dd>` (#501). */
export const ROUTINE_REMINDER_PREFIX = "routine-reminder:";

/** Rota gravada nos metadados (`data.route`) do lembrete de rotina; o toque abre o detalhe dela. */
export const ROUTINE_REMINDER_ROUTE = "/routine-details";

/**
 * Quantos dias à frente ficam agendados. O agendamento é refeito ao abrir o app e a cada gravação, então
 * a janela anda sozinha; um app sem abrir por mais de uma semana só deixa de lembrar, sem cobrar nada.
 */
export const ROUTINE_REMINDER_WINDOW_DAYS = 7;

export function buildRoutineReminderId(routineId: string, date: LocalDate): string {
  return `${ROUTINE_REMINDER_PREFIX}${routineId}:${date.toString()}`;
}

export function isRoutineReminderId(id: string): boolean {
  return id.startsWith(ROUTINE_REMINDER_PREFIX) && id.length > ROUTINE_REMINDER_PREFIX.length;
}

/**
 * Disparos do lembrete da rotina nos próximos dias (#501): um por dia da rotina, no horário dela, estritamente
 * depois de `nowIso`. Hoje fica de fora se a rotina já foi concluída. Sem horário ou sem lembrete, nenhum.
 * `nowIso` é o instante local com deslocamento (IClockService.now), usado também no horário do disparo.
 */
export function routineReminderTriggers(
  routine: Pick<Routine, "days" | "startTime" | "reminder">,
  today: LocalDate,
  nowIso: string,
  doneToday: boolean,
): { date: LocalDate; triggerAt: string }[] {
  const time = routine.startTime ? /^(\d{2}):(\d{2})$/.exec(routine.startTime) : null;
  if (!routine.reminder || !time) return [];
  const offset = /([+-]\d{2}:\d{2}|Z)$/.exec(nowIso.trim())?.[1] ?? "";
  const nowMs = Date.parse(nowIso);
  const triggers: { date: LocalDate; triggerAt: string }[] = [];
  for (let ahead = 0; ahead < ROUTINE_REMINDER_WINDOW_DAYS; ahead += 1) {
    const date = today.addDays(ahead);
    if (!isRoutineActiveOn(routine, date) || (ahead === 0 && doneToday)) continue;
    const triggerAt = `${date.toString()}T${time[1]}:${time[2]}:00${offset}`;
    if (Date.parse(triggerAt) > nowMs) triggers.push({ date, triggerAt });
  }
  return triggers;
}
