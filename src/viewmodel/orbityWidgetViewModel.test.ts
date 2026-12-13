import { ACHIEVEMENT_CATALOG, type AchievementProgress } from "@/model/entities/achievement";
import type { FocusSession } from "@/model/entities/focusSession";
import type { Task } from "@/model/entities/task";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import type { IFocusUseCases } from "@/usecase/iFocusUseCases";
import type { IStreakUseCases } from "@/usecase/iStreakUseCases";
import type { ITaskUseCases } from "@/usecase/iTaskUseCases";
import { LocalDate } from "@/model/entities/localDate";
import {
  loadOrbityWidgetState,
  runOrbityWidgetAction,
  type OrbityWidgetUseCases,
} from "@/viewmodel/orbityWidgetViewModel";

const NOW = "2026-12-03T14:30:00-03:00";

const task = (id: string, startDate?: string, startTime?: string, extra: Partial<Task> = {}): Task => ({
  id,
  title: `Tarefa ${id}`,
  startDate,
  startTime,
  completed: false,
  pinned: false,
  createdAt: NOW,
  updatedAt: NOW,
  ...extra,
});

const session = (extra: Partial<FocusSession>): FocusSession => ({
  id: "s1",
  targetKind: "standalone-task",
  targetId: "t1",
  targetTitle: "Revisar cálculo",
  focusDurationMinutes: 25,
  phase: "focus",
  status: "running",
  completedFocusCycles: 0,
  cycleDurationMs: 25 * 60_000,
  cycleStartedAt: "2026-12-03T14:20:00-03:00",
  cycleEndsAt: "2026-12-03T14:45:00-03:00",
  pausedRemainingMs: null,
  accumulatedFocusMs: 0,
  startedAt: "2026-12-03T14:20:00-03:00",
  endedAt: null,
  updatedAt: NOW,
  ...extra,
});

const progress = (id: string, current: number, unlockedDate: string | null = null): AchievementProgress => ({
  definition: ACHIEVEMENT_CATALOG.find((definition) => definition.id === id)!,
  current,
  unlocked: unlockedDate !== null,
  unlockedDate: unlockedDate ? LocalDate.parse(unlockedDate) : null,
  collected: 0,
});

function createUseCases(options: {
  tasks?: Task[];
  active?: FocusSession | null;
  streakDays?: number;
  stars?: number;
  achievements?: AchievementProgress[];
  failTasks?: boolean;
} = {}) {
  const tasks = {
    listTasks: jest.fn(async () => {
      if (options.failTasks) throw new Error("banco indisponível");
      return options.tasks ?? [];
    }),
    toggleTaskCompletion: jest.fn(async (id: string) => task(id, "03/12/2026", "15:00", { completed: true })),
  } as unknown as ITaskUseCases;
  const focus = {
    loadSnapshot: jest.fn(async () => ({
      targets: [],
      activeSession: options.active ?? null,
      lastEndedSession: null,
      streakDays: options.streakDays ?? 0,
      nowIso: NOW,
    })),
    pauseSession: jest.fn(async () => session({ status: "paused" })),
    resumeSession: jest.fn(async () => session({})),
  } as unknown as IFocusUseCases;
  const streak = {
    getStreak: jest.fn(async () => ({ currentDays: options.streakDays ?? 0, lastActiveDate: null, asOf: LocalDate.parse("2026-12-03") })),
    getStarCount: jest.fn(async () => options.stars ?? 0),
  } as unknown as IStreakUseCases;
  const achievements = {
    listAchievements: jest.fn(async () => options.achievements ?? []),
  } as unknown as IAchievementUseCases;
  return { tasks, focus, streak, achievements } satisfies OrbityWidgetUseCases;
}

describe("orbityWidgetViewModel (issue #282)", () => {
  it("mostra a próxima tarefa, a seguinte e quantas faltam, com o dia em texto", async () => {
    const useCases = createUseCases({
      tasks: [
        task("amanha", "04/12/2026", "07:00"),
        task("hoje", "03/12/2026", "15:00"),
        task("passou", "03/12/2026", "09:00"),
        task("semana", "10/12/2026"),
        task("rotina", "03/12/2026", "16:00", { routineId: "r1" }),
      ],
    });

    const { snapshot, error } = await loadOrbityWidgetState(null, useCases);

    expect(error).toBe(false);
    expect(snapshot?.nextTask).toMatchObject({ id: "hoje", when: "Hoje, 15:00", completed: false });
    expect(snapshot?.followingTask).toMatchObject({ id: "amanha", when: "Amanhã, 07:00" });
    expect(snapshot?.moreCount).toBe(1);
  });

  it("mantém a tarefa recém-concluída à mostra para poder reabrir", async () => {
    const useCases = createUseCases({ tasks: [task("depois", "04/12/2026")] });
    const toggled = await runOrbityWidgetAction("TOGGLE_TASK", { id: "agora" }, useCases);

    const { snapshot } = await loadOrbityWidgetState(toggled, useCases);

    expect(useCases.tasks.toggleTaskCompletion).toHaveBeenCalledWith("agora");
    expect(snapshot?.nextTask).toMatchObject({ id: "agora", completed: true });
    expect(snapshot?.followingTask).toMatchObject({ id: "depois", when: "Amanhã" });
  });

  it("descreve o foco pelo horário de término, pelo tempo restante ou pelo ciclo concluído", async () => {
    const running = await loadOrbityWidgetState(null, createUseCases({ active: session({}) }));
    expect(running.snapshot?.focus).toEqual({ kind: "running", phase: "focus", endsAt: "14:45", target: "Revisar cálculo" });
    expect(running.snapshot?.planetStage).toBe(2);

    const paused = await loadOrbityWidgetState(
      null,
      createUseCases({ active: session({ status: "paused", cycleEndsAt: null, pausedRemainingMs: 11 * 60_000 + 1 }) }),
    );
    expect(paused.snapshot?.focus).toMatchObject({ kind: "paused", remainingMinutes: 12 });

    const done = await loadOrbityWidgetState(null, createUseCases({ active: session({ cycleEndsAt: "2026-12-03T14:29:00-03:00" }) }));
    expect(done.snapshot?.focus).toMatchObject({ kind: "cycleDone" });

    const idle = await loadOrbityWidgetState(null, createUseCases());
    expect(idle.snapshot?.focus).toEqual({ kind: "idle" });
    expect(idle.snapshot?.planetStage).toBe(0);
  });

  it("traz a sequência, as estrelas e a conquista em destaque", async () => {
    const state = await loadOrbityWidgetState(
      null,
      createUseCases({ streakDays: 4, stars: 9, achievements: [progress("tasks-10", 4), progress("stars-5", 4)] }),
    );

    expect(state.snapshot).toMatchObject({ streakDays: 4, stars: 9 });
    expect(state.achievement).toMatchObject({ kind: "next", current: 4, target: 5, progress: 0.8 });
  });

  it("pausa e retoma o foco pelos casos de uso do app", async () => {
    const useCases = createUseCases();

    await runOrbityWidgetAction("PAUSE_FOCUS", {}, useCases);
    await runOrbityWidgetAction("RESUME_FOCUS", {}, useCases);

    expect(useCases.focus.pauseSession).toHaveBeenCalledTimes(1);
    expect(useCases.focus.resumeSession).toHaveBeenCalledTimes(1);
  });

  it("sinaliza erro de leitura sem lançar, e ignora ação que falha", async () => {
    const useCases = createUseCases({ failTasks: true });
    (useCases.focus.pauseSession as jest.Mock).mockRejectedValueOnce(new Error("sem sessão"));

    await expect(runOrbityWidgetAction("PAUSE_FOCUS", {}, useCases)).resolves.toBeNull();
    await expect(loadOrbityWidgetState(null, useCases)).resolves.toEqual({ snapshot: null, achievement: null, error: true });
  });
});
