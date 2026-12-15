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
  /**
   * Estrelas que a conquista vale, coletadas pelo estudante (ODS 1.4, economia de estrelas): 1 inicial,
   * 2 média, 3 difícil e 5 épica; as secretas valem 2.
   */
  readonly reward: number;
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
  /** Estrelas desta conquista já coletadas (0 até `definition.reward`). */
  readonly collected: number;
};

/** Estrelas que faltam coletar de uma conquista (0 se bloqueada ou já coletada). */
export const pendingStarsOf = (item: AchievementProgress): number =>
  item.unlocked ? Math.max(item.definition.reward - item.collected, 0) : 0;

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
  reward: number,
  hidden = false,
): AchievementDefinition => Object.freeze({ id, title, criterion, metric, target, icon, hidden, reward });

/** Valor de cada conquista por dificuldade (ODS 1.4): nenhuma vale mais que cerca de um dia de estudo, exceto a épica. */
export const ACHIEVEMENT_REWARD = Object.freeze({ initial: 1, medium: 2, hard: 3, epic: 5, secret: 2 });
const R = ACHIEVEMENT_REWARD;

/** Catálogo inicial da 0.2.0 (conquistas.md, "Catálogo"). Textos encorajadores (01-principios.md). */
export const ACHIEVEMENT_CATALOG: readonly AchievementDefinition[] = Object.freeze([
  define("first-task", "Primeira tarefa", "Conclua sua primeira tarefa.", "completedTasks", 1, "task", R.initial),
  define("tasks-10", "Ritmo de estudo", "Conclua 10 tarefas.", "completedTasks", 10, "list", R.medium),
  define("tasks-50", "Mente em órbita", "Conclua 50 tarefas.", "completedTasks", 50, "orbit", R.hard),
  define("first-routine", "Primeira rotina", "Conclua sua primeira rotina.", "completedRoutines", 1, "routine", R.initial),
  define("routines-10", "Rotina em dia", "Conclua 10 rotinas.", "completedRoutines", 10, "routine", R.medium),
  define("first-focus", "Primeira sessão de foco", "Conclua sua primeira sessão de foco.", "focusSessions", 1, "timer", R.initial),
  define("stars-5", "Primeira constelação", "Reúna 5 de poeira estelar.", "stars", 5, "star", R.initial),
  define("stars-20", "Céu estrelado", "Reúna 20 de poeira estelar.", "stars", 20, "sky", R.medium),
  define("streak-3", "Sequência de 3 dias", "Estude por 3 dias seguidos.", "currentStreak", 3, "fire", R.initial),
  define("streak-7", "Sequência de 7 dias", "Estude por 7 dias seguidos.", "currentStreak", 7, "target", R.medium),
  define("streak-14", "Sequência de 14 dias", "Estude por 14 dias seguidos.", "currentStreak", 14, "bolt", R.hard),
  define("streak-30", "Sequência de 30 dias", "Estude por 30 dias seguidos.", "currentStreak", 30, "trophy", R.epic),
  define("night-owl", "Coruja do cosmos", "Conclua uma tarefa entre meia-noite e 5h.", "nightCompletions", 1, "moon", R.secret, true),
  define("early-light", "Primeira luz", "Conclua uma tarefa entre 5h e 7h.", "earlyCompletions", 1, "sun", R.secret, true),
  define("marathon", "Maratona de estudos", "Conclua 5 tarefas no mesmo dia.", "tasksCompletedToday", 5, "bolt", R.secret, true),
  define(
    "comeback",
    "De volta à órbita",
    "Volte a estudar depois de uma pausa de 7 dias ou mais.",
    "comebacks",
    1,
    "orbit",
    R.secret,
    true,
  ),
  define("deep-focus", "Foco profundo", "Complete 4 ciclos de foco numa mesma sessão.", "maxFocusCycles", 4, "timer", R.secret, true),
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

/** Conquista que o widget destaca (issue #282). */
export type FeaturedAchievement =
  | { readonly kind: "unlockedToday"; readonly achievement: AchievementProgress }
  | { readonly kind: "next"; readonly achievement: AchievementProgress };

/**
 * Escolhe a conquista do widget: no dia de um desbloqueio, a alcançada hoje (a última da lista);
 * senão, a bloqueada e não secreta mais perto do alvo, em proporção (empate: ordem do catálogo).
 * Retorna `null` quando não há o que mostrar.
 */
export function selectFeaturedAchievement(
  progress: readonly AchievementProgress[],
  today: LocalDate,
): FeaturedAchievement | null {
  const unlockedToday = progress.filter((item) => item.unlocked && item.unlockedDate?.equals(today));
  if (unlockedToday.length > 0) {
    return { kind: "unlockedToday", achievement: unlockedToday[unlockedToday.length - 1] };
  }

  let best: AchievementProgress | null = null;
  for (const item of progress) {
    if (item.unlocked || item.definition.hidden) continue;
    if (!best || ratio(item) > ratio(best)) best = item;
  }
  return best ? { kind: "next", achievement: best } : null;
}

const ratio = (item: AchievementProgress): number => item.current / item.definition.target;
