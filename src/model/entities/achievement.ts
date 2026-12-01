import type { LocalDate } from "@/model/entities/localDate";

/**
 * Métricas que uma conquista pode exigir (RN-0005, conquistas.md D11 e D14). Todas são medidas no
 * momento da ação do estudante, nunca pela data do calendário (D1).
 */
export type AchievementMetric =
  | "completedTasks"
  | "completedRoutines"
  | "focusSessions"
  | "stars"
  | "currentStreak"
  | "nightCompletions"
  | "earlyCompletions"
  | "tasksCompletedToday"
  | "comebacks"
  | "maxFocusCycles";

/** Ids de domínio dos símbolos das conquistas; o glifo de cada um fica na apresentação. */
export type AchievementIcon =
  | "task"
  | "list"
  | "orbit"
  | "routine"
  | "timer"
  | "star"
  | "sky"
  | "fire"
  | "target"
  | "bolt"
  | "trophy"
  | "moon"
  | "sun";

export type AchievementDefinition = {
  /** Id estável: entra na chave da estrela `achievement:<id>` (RF-0017). */
  readonly id: string;
  readonly title: string;
  readonly criterion: string;
  readonly metric: AchievementMetric;
  readonly target: number;
  readonly icon: AchievementIcon;
  /** Secreta: fica fora da lista e da busca até ser descoberta (conquistas.md D13). */
  readonly hidden: boolean;
};

export type AchievementMetrics = Readonly<Record<AchievementMetric, number>>;

export type UnlockedAchievement = {
  readonly achievementId: string;
  /** Instante ISO-8601 com deslocamento local em que foi registrada. */
  readonly unlockedAt: string;
  /** Data local do desbloqueio. */
  readonly unlockedDate: LocalDate;
};

/** Conquista do catálogo com o estado e o progresso atuais, para a tela. */
export type AchievementProgress = {
  readonly definition: AchievementDefinition;
  /** Progresso limitado ao alvo (0 até `target`). */
  readonly current: number;
  readonly unlocked: boolean;
  readonly unlockedDate: LocalDate | null;
};

/** Ação do estudante que disparou a verificação (conquistas.md D14). */
export type AchievementActionKind = "task" | "routine" | "focus" | "activity";

export type AchievementActionContext = {
  readonly kind: AchievementActionKind;
  /** Instante ISO-8601 local da ação (ex.: 2026-12-01T01:40:00-03:00). */
  readonly at: string;
};

const define = (
  id: string,
  title: string,
  criterion: string,
  metric: AchievementMetric,
  target: number,
  icon: AchievementIcon,
  hidden = false,
): AchievementDefinition => Object.freeze({ id, title, criterion, metric, target, icon, hidden });

/** Catálogo inicial da 0.2.0 (conquistas.md, "Catálogo"). Textos encorajadores (01-principios.md). */
export const ACHIEVEMENT_CATALOG: readonly AchievementDefinition[] = Object.freeze([
  define("first-task", "Primeira tarefa", "Conclua sua primeira tarefa.", "completedTasks", 1, "task"),
  define("tasks-10", "Ritmo de estudo", "Conclua 10 tarefas.", "completedTasks", 10, "list"),
  define("tasks-50", "Mente em órbita", "Conclua 50 tarefas.", "completedTasks", 50, "orbit"),
  define("first-routine", "Primeira rotina", "Conclua sua primeira rotina.", "completedRoutines", 1, "routine"),
  define("routines-10", "Rotina em dia", "Conclua 10 rotinas.", "completedRoutines", 10, "routine"),
  define("first-focus", "Primeira sessão de foco", "Conclua sua primeira sessão de foco.", "focusSessions", 1, "timer"),
  define("stars-5", "Primeira constelação", "Reúna 5 estrelas.", "stars", 5, "star"),
  define("stars-20", "Céu estrelado", "Reúna 20 estrelas.", "stars", 20, "sky"),
  define("streak-3", "Sequência de 3 dias", "Estude por 3 dias seguidos.", "currentStreak", 3, "fire"),
  define("streak-7", "Sequência de 7 dias", "Estude por 7 dias seguidos.", "currentStreak", 7, "target"),
  define("streak-14", "Sequência de 14 dias", "Estude por 14 dias seguidos.", "currentStreak", 14, "bolt"),
  define("streak-30", "Sequência de 30 dias", "Estude por 30 dias seguidos.", "currentStreak", 30, "trophy"),
  define("night-owl", "Coruja do cosmos", "Conclua uma tarefa entre meia-noite e 5h.", "nightCompletions", 1, "moon", true),
  define("early-light", "Primeira luz", "Conclua uma tarefa entre 5h e 7h.", "earlyCompletions", 1, "sun", true),
  define("marathon", "Maratona de estudos", "Conclua 5 tarefas no mesmo dia.", "tasksCompletedToday", 5, "bolt", true),
  define(
    "comeback",
    "De volta à órbita",
    "Volte a estudar depois de uma pausa de 7 dias ou mais.",
    "comebacks",
    1,
    "orbit",
    true,
  ),
  define("deep-focus", "Foco profundo", "Complete 4 ciclos de foco numa mesma sessão.", "maxFocusCycles", 4, "timer", true),
]);

/** Pausa mínima, em dias sem estudo, para contar um retorno (conquista "De volta à órbita"). */
export const COMEBACK_PAUSE_DAYS = 7;

/** Métricas zeradas: base para montar as métricas de uma verificação. */
export function emptyAchievementMetrics(): Record<AchievementMetric, number> {
  return {
    completedTasks: 0,
    completedRoutines: 0,
    focusSessions: 0,
    stars: 0,
    currentStreak: 0,
    nightCompletions: 0,
    earlyCompletions: 0,
    tasksCompletedToday: 0,
    comebacks: 0,
    maxFocusCycles: 0,
  };
}

/** Conquistas do catálogo que atingiram o alvo e ainda não foram registradas (RN-0005 CA-01/CA-02). */
export function findNewlyReached(
  catalog: readonly AchievementDefinition[],
  metrics: AchievementMetrics,
  unlockedIds: ReadonlySet<string>,
): AchievementDefinition[] {
  return catalog.filter((definition) => !unlockedIds.has(definition.id) && metrics[definition.metric] >= definition.target);
}

/**
 * Hora local (0–23) de um instante ISO-8601 com deslocamento. Lê a hora escrita no texto, que já é a
 * hora local do aparelho (IClockService.now), sem converter para UTC.
 */
export function localHourOf(isoWithOffset: string): number | null {
  const match = /T(\d{2}):/.exec(isoWithOffset);
  return match ? Number(match[1]) : null;
}

/** Retornos depois de uma pausa de `COMEBACK_PAUSE_DAYS` dias ou mais, contados no histórico de dias. */
export function countComebacks(days: readonly LocalDate[], today: LocalDate): number {
  const unique = new Map<string, LocalDate>();
  for (const day of days) {
    if (day.compare(today) <= 0) unique.set(day.toString(), day);
  }
  const sorted = [...unique.values()].sort((a, b) => a.compare(b));
  let comebacks = 0;
  for (let index = 1; index < sorted.length; index += 1) {
    if (sorted[index - 1].addDays(COMEBACK_PAUSE_DAYS + 1).compare(sorted[index]) <= 0) comebacks += 1;
  }
  return comebacks;
}
