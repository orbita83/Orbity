import { container, resolveUseCase } from "@/di/container";
import { selectFeaturedAchievement, type AchievementMetric } from "@/model/entities/achievement";
import {
  computePlanetFocusStage,
  computeRemainingMs,
  type FocusPhase,
  type FocusSession,
  type PlanetFocusStage,
} from "@/model/entities/focusSession";
import { LocalDate } from "@/model/entities/localDate";
import { listUpcomingTasks, type Task } from "@/model/entities/task";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import type { IFocusUseCases } from "@/usecase/iFocusUseCases";
import type { IStreakUseCases } from "@/usecase/iStreakUseCases";
import type { ITaskUseCases } from "@/usecase/iTaskUseCases";

/** Uma tarefa como os widgets a mostram (issue #282). */
export type WidgetTask = {
  readonly id: string;
  readonly title: string;
  /** "Hoje, 15:00", "Amanhã" ou "12/12, 08:00". */
  readonly when: string;
  readonly completed: boolean;
};

/** Estado do Modo Foco no widget. Sem contagem ao vivo (ADR-0007, item 6). */
export type WidgetFocus =
  | { readonly kind: "idle" }
  | { readonly kind: "running"; readonly phase: FocusPhase; readonly endsAt: string; readonly target: string }
  | { readonly kind: "paused"; readonly phase: FocusPhase; readonly remainingMinutes: number; readonly target: string }
  | { readonly kind: "cycleDone"; readonly phase: FocusPhase; readonly target: string };

export type WidgetAchievement = {
  readonly kind: "next" | "unlockedToday";
  readonly title: string;
  /** O que a meta conta (tarefas, dias...), para o texto "x de y" igual ao do app. */
  readonly metric: AchievementMetric;
  readonly current: number;
  readonly target: number;
  /** De 0 a 1. */
  readonly progress: number;
};

export type OrbityWidgetSnapshot = {
  readonly nextTask: WidgetTask | null;
  readonly followingTask: WidgetTask | null;
  /** Próximas tarefas além das duas mostradas ("+K tarefas"). */
  readonly moreCount: number;
  readonly focus: WidgetFocus;
  readonly planetStage: PlanetFocusStage;
  readonly streakDays: number;
  readonly stars: number;
};

/** O que os widgets desenham: o snapshot ou a indicação de que a leitura falhou. */
export type OrbityWidgetState = {
  readonly snapshot: OrbityWidgetSnapshot | null;
  readonly achievement: WidgetAchievement | null;
  readonly error: boolean;
};

/** Ações que os widgets executam sem abrir o app. */
export type OrbityWidgetAction = "TOGGLE_TASK" | "PAUSE_FOCUS" | "RESUME_FOCUS";

export type OrbityWidgetUseCases = {
  readonly tasks: ITaskUseCases;
  readonly focus: IFocusUseCases;
  readonly streak: IStreakUseCases;
  readonly achievements: IAchievementUseCases;
};

const MS_PER_MINUTE = 60_000;

function resolveUseCases(overrides?: Partial<OrbityWidgetUseCases>): OrbityWidgetUseCases {
  return {
    tasks: resolveUseCase(overrides?.tasks, container.useCases.tasks),
    focus: resolveUseCase(overrides?.focus, container.useCases.focus),
    streak: resolveUseCase(overrides?.streak, container.useCases.streak),
    achievements: resolveUseCase(overrides?.achievements, container.useCases.achievements),
  };
}

/** "21:35" a partir de um instante ISO local (o relógio já grava com o deslocamento do fuso). */
function clockTime(iso: string): string {
  return /T(\d{2}:\d{2})/.exec(iso)?.[1] ?? "";
}

function toIsoDate(ddmmyyyy: string): string {
  const [day, month, year] = ddmmyyyy.split("/");
  return `${year}-${month}-${day}`;
}

function describeWhen(task: Task, today: LocalDate): string {
  const date = task.startDate ? toIsoDate(task.startDate) : "";
  const day =
    date === today.toString()
      ? "Hoje"
      : date === today.addDays(1).toString()
        ? "Amanhã"
        : (task.startDate ?? "").slice(0, 5);
  return task.startTime ? `${day}, ${task.startTime}` : day;
}

function toWidgetTask(task: Task, today: LocalDate): WidgetTask {
  return { id: task.id, title: task.title, when: describeWhen(task, today), completed: task.completed };
}

function describeFocus(session: FocusSession | null, nowIso: string): WidgetFocus {
  if (!session || session.status === "ended") return { kind: "idle" };
  const target = session.targetTitle;
  if (session.status === "paused") {
    const remainingMinutes = Math.max(1, Math.ceil(computeRemainingMs(session, nowIso) / MS_PER_MINUTE));
    return { kind: "paused", phase: session.phase, remainingMinutes, target };
  }
  if (!session.cycleEndsAt || computeRemainingMs(session, nowIso) === 0) {
    return { kind: "cycleDone", phase: session.phase, target };
  }
  return { kind: "running", phase: session.phase, endsAt: clockTime(session.cycleEndsAt), target };
}

/**
 * Monta o estado dos widgets com os casos de uso do app, sem regra de negócio própria (ADR-0007).
 * `justToggled` é a tarefa que o estudante acabou de concluir pelo widget: ela fica à mostra, marcada,
 * para que um segundo toque a reabra (Princípio 2 do design system).
 */
export async function loadOrbityWidgetState(
  justToggled: Task | null = null,
  overrides?: Partial<OrbityWidgetUseCases>,
): Promise<OrbityWidgetState> {
  const useCases = resolveUseCases(overrides);
  try {
    const [tasks, focus, streak, stars, achievements] = await Promise.all([
      useCases.tasks.listTasks(),
      useCases.focus.loadSnapshot(),
      useCases.streak.getStreak(),
      useCases.streak.getStarCount(),
      useCases.achievements.listAchievements(),
    ]);
    const nowIso = focus.nowIso;
    const today = LocalDate.parse(nowIso.slice(0, 10));
    const upcoming = listUpcomingTasks(tasks, nowIso).map((task) => toWidgetTask(task, today));
    const shown = justToggled?.completed ? [toWidgetTask(justToggled, today), ...upcoming] : upcoming;
    const featured = selectFeaturedAchievement(achievements, today);

    return {
      snapshot: {
        nextTask: shown[0] ?? null,
        followingTask: shown[1] ?? null,
        moreCount: Math.max(0, shown.length - 2),
        focus: describeFocus(focus.activeSession, nowIso),
        planetStage: computePlanetFocusStage(focus.activeSession, nowIso),
        streakDays: streak.currentDays,
        stars,
      },
      achievement: featured
        ? {
            kind: featured.kind,
            title: featured.achievement.definition.title,
            metric: featured.achievement.definition.metric,
            current: Math.min(featured.achievement.current, featured.achievement.definition.target),
            target: featured.achievement.definition.target,
            progress: Math.min(1, featured.achievement.current / featured.achievement.definition.target),
          }
        : null,
      error: false,
    };
  } catch {
    return { snapshot: null, achievement: null, error: true };
  }
}

/**
 * Executa uma ação tocada no widget pelos mesmos casos de uso do app. Concluir uma tarefa passa por
 * `toggleTaskCompletion`, que já registra a atividade, a estrela e as conquistas. Devolve a tarefa
 * alterada, quando houver, para o próximo desenho.
 */
export async function runOrbityWidgetAction(
  action: string,
  data: Record<string, unknown>,
  overrides?: Partial<OrbityWidgetUseCases>,
): Promise<Task | null> {
  const useCases = resolveUseCases(overrides);
  try {
    if (action === "TOGGLE_TASK" && typeof data.id === "string") {
      return await useCases.tasks.toggleTaskCompletion(data.id);
    }
    if (action === "PAUSE_FOCUS") {
      await useCases.focus.pauseSession();
    } else if (action === "RESUME_FOCUS") {
      await useCases.focus.resumeSession();
    }
  } catch {
    // A ação falhou (tarefa excluída, sessão já encerrada): o redesenho mostra o estado atual.
  }
  return null;
}
