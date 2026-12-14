import { container, createAppContainer } from "@/di/container";
import { DatabaseProvider } from "@/infra/database/databaseProvider";
import { MemoryAchievementDataSource } from "@/infra/datasources/memoryAchievementDataSource";
import { MemoryCategoryDataSource } from "@/infra/datasources/memoryCategoryDataSource";
import { MemoryCosmosDataSource } from "@/infra/datasources/memoryCosmosDataSource";
import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryFocusSessionDataSource } from "@/infra/datasources/memoryFocusSessionDataSource";
import { MemoryOnboardingDataSource } from "@/infra/datasources/memoryOnboardingDataSource";
import { MemoryProfileDataSource } from "@/infra/datasources/memoryProfileDataSource";
import { MemoryRoutineDataSource } from "@/infra/datasources/memoryRoutineDataSource";
import { MemoryStarDataSource } from "@/infra/datasources/memoryStarDataSource";
import { MemoryTaskDataSource } from "@/infra/datasources/memoryTaskDataSource";
import { TaskActivityDataSource } from "@/infra/datasources/taskActivityDataSource";
import { createFocusSessionFixture } from "@/model/__fixtures__/focusSession.fixture";
import { ACHIEVEMENT_CATALOG } from "@/model/entities/achievement";
import { LocalDate } from "@/model/entities/localDate";
import type { IClockService } from "@/model/services/iClockService";
import { FakeNotificationService } from "../../tests/fixtures/fakeNotificationService";

const fixedClock: IClockService = {
  now: () => "2026-11-14T10:00:00-03:00",
  todayLocal: () => LocalDate.parse("2026-11-14"),
};

const memoryDataSources = () => {
  const tasks = new MemoryTaskDataSource();
  const routines = new MemoryRoutineDataSource(tasks);
  return {
    dailyActivity: new MemoryDailyActivityDataSource(),
    stars: new MemoryStarDataSource(),
    tasks,
    routines,
    categories: new MemoryCategoryDataSource(tasks, routines),
    focusSessions: new MemoryFocusSessionDataSource(),
    activities: new TaskActivityDataSource(tasks, routines),
    profile: new MemoryProfileDataSource(),
    achievements: new MemoryAchievementDataSource(),
    onboarding: new MemoryOnboardingDataSource(),
    cosmos: new MemoryCosmosDataSource(),
  };
};

describe("container da aplicação", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("importar o container não abre o banco", () => {
    const get = jest.spyOn(DatabaseProvider.prototype, "get");

    jest.isolateModules(() => {
      // Import dinâmico de propósito: o módulo precisa ser carregado depois do spy.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("@/di/container");
    });

    expect(get).not.toHaveBeenCalled();
  });

  it("o caso de uso da sequência usa o DataSource passado em overrides", async () => {
    const dataSources = memoryDataSources();
    const { dailyActivity } = dataSources;
    const isolated = createAppContainer({ dataSources, services: { clock: fixedClock } });

    await isolated.useCases.streak.recordActivity({ kind: "routine", id: "r1" });

    expect((await dailyActivity.listDays()).map(String)).toEqual(["2026-11-14"]);
    expect((await isolated.useCases.home.loadHome()).streak.currentDays).toBe(1);
  });

  it("rotinas.md: concluir uma rotina no container libera o foco e sobe a sequência e conta no progresso como uma unidade (RN-0007)", async () => {
    const monday: IClockService = {
      now: () => "2026-11-16T10:00:00-03:00",
      todayLocal: () => LocalDate.parse("2026-11-16"),
    };
    const isolated = createAppContainer({ dataSources: memoryDataSources(), services: { clock: monday } });

    const routine = await isolated.useCases.routines.createRoutine({ title: "Matemática", days: [1], tasks: ["Revisar"] });
    expect(await isolated.useCases.home.loadHome()).toMatchObject({
      focus: { canStart: true },
      progress: { completed: 0, total: 1 },
      streak: { currentDays: 0 },
    });
    expect(await isolated.useCases.tasks.listTasks()).toEqual([]);

    await isolated.useCases.routines.completeOccurrence(routine.id);

    expect(await isolated.useCases.home.loadHome()).toMatchObject({
      progress: { completed: 1, total: 1 },
      streak: { currentDays: 1 },
    });
  });

  it("concluir uma tarefa no container reflete no progresso, nas metas e na sequência da Home", async () => {
    const isolated = createAppContainer({ dataSources: memoryDataSources(), services: { clock: fixedClock } });

    const created = await isolated.useCases.tasks.createTask({ title: "Estudar estrutura de dados" });
    expect(await isolated.useCases.home.loadHome()).toMatchObject({
      focus: { canStart: true },
      progress: { completed: 0, total: 1 },
      streak: { currentDays: 0 },
    });

    await isolated.useCases.tasks.toggleTaskCompletion(created.id);

    expect(await isolated.useCases.home.loadHome()).toMatchObject({
      focus: { canStart: true },
      progress: { completed: 1, total: 1 },
      streak: { currentDays: 1 },
      // Só a estrela da sequência: a da conquista "Primeira tarefa" espera o estudante coletar (ODS 1.4).
      stars: { total: 1, earnedToday: true },
    });
  });

  it("issue #212: tarefas e rotinas só aceitam categorias existentes, e excluir uma categoria limpa as duas sem apagá-las", async () => {
    const isolated = createAppContainer({ dataSources: memoryDataSources(), services: { clock: fixedClock } });
    const { categories, tasks, routines } = isolated.useCases;

    const physics = await categories.createCategory({ name: "Física", icon: "science" });
    const task = await tasks.createTask({ title: "Lista de mecânica", category: physics.id });
    const routine = await routines.createRoutine({ title: "Física", icon: physics.id, days: [1], tasks: [] });
    await expect(tasks.createTask({ title: "Outra", category: "inexistente" })).rejects.toThrow(
      "Categoria de tarefa inválida.",
    );
    await expect(routines.createRoutine({ title: "Outra", icon: "inexistente", days: [1], tasks: [] })).rejects.toThrow(
      "Ícone de rotina inválido.",
    );

    await categories.deleteCategory(physics.id);

    expect((await tasks.getTask(task.id)).category).toBeUndefined();
    expect((await routines.getRoutine(routine.id))?.routine.icon).toBe("general");
    expect((await categories.listCategories()).map((category) => category.id)).not.toContain(physics.id);
  });

  it("issue #188: sem dados, o perfil do app começa sem nome e com as métricas zeradas", async () => {
    const isolated = createAppContainer({ dataSources: memoryDataSources(), services: { clock: fixedClock } });

    const defaultCategories = (await isolated.useCases.categories.listCategories()).length;

    expect(await isolated.useCases.profile.getProfile()).toEqual({
      id: "local-student",
      name: "",
      streakDays: 0,
      achievementsCount: 0,
      achievementsTotal: ACHIEVEMENT_CATALOG.length,
      studyMinutes: 0,
      litStars: 0,
      categoriesCount: defaultCategories,
      cosmos: { worldName: "Observatório de Índigo", constellationName: "Lyra", constellationLit: 0, constellationTotal: 5 },
    });
  });

  it("issue #249: o Perfil mostra a mesma sequência da Tela Inicial depois de concluir uma tarefa", async () => {
    const isolated = createAppContainer({ dataSources: memoryDataSources(), services: { clock: fixedClock } });
    const { tasks, home, profile } = isolated.useCases;

    const task = await tasks.createTask({ title: "Revisar Geometria" });
    await tasks.toggleTaskCompletion(task.id);

    const homeStreak = (await home.loadHome()).streak.currentDays;
    expect(homeStreak).toBe(1);
    expect((await profile.getProfile()).streakDays).toBe(homeStreak);
  });

  it("issue #216 e ODS 1.4: concluir a primeira tarefa libera a conquista, avisa, conta no Perfil e a estrela vem ao coletar", async () => {
    const isolated = createAppContainer({ dataSources: memoryDataSources(), services: { clock: fixedClock } });
    const { tasks, achievements, profile, streak } = isolated.useCases;
    const listener = jest.fn();
    achievements.subscribeUnlocked(listener);

    const task = await tasks.createTask({ title: "Revisar Geometria" });
    await tasks.toggleTaskCompletion(task.id);
    await tasks.whenSideEffectsSettled?.();

    expect(listener).toHaveBeenCalledWith([expect.objectContaining({ id: "first-task" })]);
    expect(await streak.getStarCount()).toBe(1);
    expect((await profile.getProfile()).achievementsCount).toBe(1);

    await achievements.collectStars("first-task");
    expect(await streak.getStarCount()).toBe(2);
  });

  it("o container e seus registros ficam congelados", () => {
    expect(Object.isFrozen(container)).toBe(true);
    expect(Object.isFrozen(container.dataSources)).toBe(true);
    expect(Object.isFrozen(container.services)).toBe(true);
    expect(Object.isFrozen(container.useCases)).toBe(true);
  });

  it("issue #269: o caso de uso de notificações configura a apresentação no serviço injetado", () => {
    const notifications = new FakeNotificationService("granted");
    const isolated = createAppContainer({
      dataSources: memoryDataSources(),
      services: { clock: fixedClock, notifications },
    });

    isolated.useCases.notifications.startForegroundPresentation();

    expect(notifications.foregroundPresentationCalls).toBe(1);
  });

  it("issue #211: o caso de uso de tarefas usa o serviço de notificações injetado no container", async () => {
    const notifications = new FakeNotificationService("granted");
    const isolated = createAppContainer({
      dataSources: memoryDataSources(),
      services: { clock: fixedClock, notifications },
    });

    const created = await isolated.useCases.tasks.createTask({
      title: "Revisar Geometria",
      startDate: "14/11/2026",
      startTime: "15:00",
    });

    expect(await notifications.listScheduled()).toEqual([
      expect.objectContaining({
        id: `task-reminder:${created.id}`,
        triggerAt: "2026-11-14T15:00:00-03:00",
      }),
    ]);
  });

  it("issue #217: compõe o Modo Foco no container e encerra a sessão ativa ao excluir a tarefa vinculada (EC-0008)", async () => {
    const notifications = new FakeNotificationService("granted");
    const isolated = createAppContainer({
      dataSources: memoryDataSources(),
      services: { clock: fixedClock, notifications },
    });

    const task = await isolated.useCases.tasks.createTask({ title: "Estudar Algoritmos" });
    const session = await isolated.useCases.focus.startSession({
      targetKind: "standalone-task",
      targetId: task.id,
      durationMinutes: 15,
    });
    expect(session.status).toBe("running");
    expect((await isolated.useCases.home.loadHome()).focus.activeSession?.id).toBe(session.id);

    await isolated.useCases.tasks.deleteTasks([task.id]);
    expect((await isolated.useCases.focus.loadSnapshot()).activeSession).toBeNull();
    expect((await isolated.useCases.home.loadHome()).focus.activeSession).toBeNull();
  });
  it("issue #335: compõe a tela acesa do Modo Foco com o serviço e o relógio injetados", async () => {
    const setActive = jest.fn().mockResolvedValue(undefined);
    const isolated = createAppContainer({
      dataSources: memoryDataSources(),
      services: {
        clock: { ...fixedClock, now: () => "2026-11-25T14:01:00-03:00" },
        keepAwake: { setActive },
      },
    });

    const result = await isolated.useCases.focusScreen.syncKeepAwake({
      ownerId: "owner-1",
      session: createFocusSessionFixture(),
      visibility: { appActive: true, screenFocused: true, sessionConfirmed: true },
    });

    expect(result).toEqual({ keepAwake: true, available: true });
    expect(setActive).toHaveBeenCalledWith("owner-1", true);
  });
});
