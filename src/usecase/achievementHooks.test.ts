import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryFocusSessionDataSource } from "@/infra/datasources/memoryFocusSessionDataSource";
import { MemoryRoutineDataSource } from "@/infra/datasources/memoryRoutineDataSource";
import { MemoryStarDataSource } from "@/infra/datasources/memoryStarDataSource";
import { MemoryTaskDataSource } from "@/infra/datasources/memoryTaskDataSource";
import { TaskActivityDataSource } from "@/infra/datasources/taskActivityDataSource";
import { createFocusSessionFixture } from "@/model/__fixtures__/focusSession.fixture";
import { createTaskFixture } from "@/model/__fixtures__/task.fixture";
import { LocalDate } from "@/model/entities/localDate";
import type { IClockService } from "@/model/services/iClockService";
import { FocusUseCases } from "@/usecase/focusUseCases";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import { RoutineUseCases } from "@/usecase/routineUseCases";
import { StreakUseCases } from "@/usecase/streakUseCases";
import { TaskUseCases } from "@/usecase/taskUseCases";

const NOW = "2026-11-16T08:00:00-03:00";
const clock: IClockService = { now: () => NOW, todayLocal: () => LocalDate.parse("2026-11-16") };

const fakeAchievements = () => {
  const checkAfterAction = jest.fn().mockResolvedValue([]);
  const achievements: IAchievementUseCases = {
    listAchievements: jest.fn(),
    checkAfterAction,
    syncSilently: jest.fn(),
    getUnlockedCount: jest.fn(),
    subscribeUnlocked: jest.fn(),
    collectStars: jest.fn(),
    collectAllStars: jest.fn(),
  };
  return { achievements, checkAfterAction };
};

describe("verificação de conquistas depois das ações (conquistas.md D1 e D9)", () => {
  it("concluir uma tarefa verifica as conquistas; reabrir não verifica", async () => {
    const tasks = new MemoryTaskDataSource();
    await tasks.create(createTaskFixture({ id: "t1", completed: false }));
    const { achievements, checkAfterAction } = fakeAchievements();
    const useCases = new TaskUseCases(
      tasks,
      new MemoryDailyActivityDataSource(),
      clock,
      undefined,
      new MemoryStarDataSource(),
      undefined,
      undefined,
      undefined,
      achievements,
    );

    await useCases.toggleTaskCompletion("t1");
    await useCases.whenSideEffectsSettled();
    expect(checkAfterAction).toHaveBeenCalledWith({ kind: "task", at: NOW });

    await useCases.toggleTaskCompletion("t1");
    await useCases.whenSideEffectsSettled();
    expect(checkAfterAction).toHaveBeenCalledTimes(1);
  });

  it("concluir a tarefa responde sem esperar a verificação das conquistas (#398)", async () => {
    const tasks = new MemoryTaskDataSource();
    await tasks.create(createTaskFixture({ id: "t1", completed: false }));
    const { achievements, checkAfterAction } = fakeAchievements();
    let finishCheck: () => void = () => undefined;
    checkAfterAction.mockImplementationOnce(() => new Promise<never[]>((resolve) => (finishCheck = () => resolve([]))));
    const useCases = new TaskUseCases(
      tasks,
      new MemoryDailyActivityDataSource(),
      clock,
      undefined,
      new MemoryStarDataSource(),
      undefined,
      undefined,
      undefined,
      achievements,
    );

    const completed = await useCases.toggleTaskCompletion("t1");
    expect(completed.completed).toBe(true);
    expect((await tasks.findById("t1"))?.completed).toBe(true);

    let settled = false;
    const waiting = useCases.whenSideEffectsSettled().then(() => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    finishCheck();
    await waiting;
    expect(checkAfterAction).toHaveBeenCalledTimes(1);
  });

  it("reabrir logo depois de concluir espera a verificação das conquistas da conclusão (#398)", async () => {
    const tasks = new MemoryTaskDataSource();
    await tasks.create(createTaskFixture({ id: "t1", completed: false }));
    const { achievements, checkAfterAction } = fakeAchievements();
    let finishCheck: () => void = () => undefined;
    let completedWhenChecked: boolean | undefined;
    checkAfterAction.mockImplementationOnce(async () => {
      completedWhenChecked = (await tasks.findById("t1"))?.completed;
      await new Promise<void>((resolve) => (finishCheck = resolve));
      return [];
    });
    const useCases = new TaskUseCases(
      tasks,
      new MemoryDailyActivityDataSource(),
      clock,
      undefined,
      new MemoryStarDataSource(),
      undefined,
      undefined,
      undefined,
      achievements,
    );

    await useCases.toggleTaskCompletion("t1");
    const reopening = useCases.toggleTaskCompletion("t1");
    await Promise.resolve();
    expect((await tasks.findById("t1"))?.completed).toBe(true);
    finishCheck();
    await reopening;
    expect(completedWhenChecked).toBe(true);
    expect((await tasks.findById("t1"))?.completed).toBe(false);
  });

  it("pausar usa o instante do toque mesmo esperando os efeitos do comando anterior (#398)", async () => {
    const tasks = new MemoryTaskDataSource();
    const focusSessions = new MemoryFocusSessionDataSource([createFocusSessionFixture({ id: "s-1" })]);
    const { achievements, checkAfterAction } = fakeAchievements();
    let now = NOW;
    const movingClock: IClockService = { now: () => now, todayLocal: () => LocalDate.parse("2026-11-16") };
    const useCases = new FocusUseCases(
      focusSessions,
      new TaskActivityDataSource(tasks, new MemoryRoutineDataSource(tasks)),
      movingClock,
      undefined,
      undefined,
      undefined,
      achievements,
    );

    // Encerrar deixa a verificação de conquistas pendente; uma nova sessão começa em seguida.
    let finishCheck: () => void = () => undefined;
    checkAfterAction.mockImplementationOnce(() => new Promise<never[]>((resolve) => (finishCheck = () => resolve([]))));
    await useCases.endSession();
    await focusSessions.save(createFocusSessionFixture({ id: "s-2" }));

    const pausing = useCases.pauseSession();
    now = "2026-11-16T08:00:10-03:00";
    finishCheck();
    const paused = await pausing;
    expect(paused.status).toBe("paused");
    expect(paused.updatedAt).toBe(NOW);
  });

  it("concluir uma rotina verifica as conquistas uma vez por dia", async () => {
    const tasks = new MemoryTaskDataSource();
    const { achievements, checkAfterAction } = fakeAchievements();
    const useCases = new RoutineUseCases(
      new MemoryRoutineDataSource(tasks),
      tasks,
      new MemoryDailyActivityDataSource(),
      clock,
      () => `id-${Math.random()}`,
      undefined,
      new MemoryStarDataSource(),
      undefined,
      undefined,
      undefined,
      achievements,
    );
    const routine = await useCases.createRoutine({
      title: "Matemática",
      icon: "general",
      days: [0, 1, 2, 3, 4, 5, 6],
      tasks: ["Revisar"],
    });

    await useCases.completeOccurrence(routine.id);
    await useCases.completeOccurrence(routine.id);

    expect(checkAfterAction).toHaveBeenCalledTimes(1);
    expect(checkAfterAction).toHaveBeenCalledWith({ kind: "routine", at: NOW });
  });

  it("encerrar a sessão de foco verifica as conquistas", async () => {
    const tasks = new MemoryTaskDataSource();
    const focusSessions = new MemoryFocusSessionDataSource([createFocusSessionFixture({ id: "s-1" })]);
    const { achievements, checkAfterAction } = fakeAchievements();
    const useCases = new FocusUseCases(
      focusSessions,
      new TaskActivityDataSource(tasks, new MemoryRoutineDataSource(tasks)),
      clock,
      undefined,
      undefined,
      undefined,
      achievements,
    );

    await useCases.endSession();
    await useCases.whenSideEffectsSettled();

    expect(checkAfterAction).toHaveBeenCalledWith({ kind: "focus", at: NOW });
  });

  it("registrar atividade verifica as conquistas", async () => {
    const { achievements, checkAfterAction } = fakeAchievements();
    const useCases = new StreakUseCases(new MemoryDailyActivityDataSource(), clock, new MemoryStarDataSource(), achievements);

    await useCases.recordActivity({ kind: "standalone-task", id: "t1" });

    expect(checkAfterAction).toHaveBeenCalledWith({ kind: "activity", at: NOW });
  });
});
