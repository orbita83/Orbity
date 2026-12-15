import { createSqliteApp, type SqliteApp } from "../fixtures/sqliteAppContainer";

// Integração (#548): casos de uso do container com o SQLite real e as migrações do app.
describe("integração com SQLite: tarefa até a Tela Inicial", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    sqlite = createSqliteApp();
  });

  afterEach(() => sqlite.close());

  it("criar e concluir uma tarefa muda o progresso, a sequência, a poeira estelar e libera a Primeira tarefa", async () => {
    const { tasks, home, achievements, streak, profile, cosmos } = sqlite.useCases;

    const task = await tasks.createTask({ title: "Revisar Cálculo" });
    expect(await home.loadHome()).toMatchObject({
      progress: { completed: 0, total: 1 },
      streak: { currentDays: 0 },
      stars: { total: 0, earnedToday: false },
    });

    await tasks.toggleTaskCompletion(task.id);
    await tasks.whenSideEffectsSettled?.();

    expect(await home.loadHome()).toMatchObject({
      progress: { completed: 1, total: 1 },
      streak: { currentDays: 1 },
      stars: { total: 1, earnedToday: true },
    });
    const firstTask = (await achievements.listAchievements()).find((item) => item.definition.id === "first-task");
    expect(firstTask).toMatchObject({ unlocked: true });
    expect(await profile.getProfile()).toMatchObject({ streakDays: 1, achievementsCount: 1 });

    // A estrela da conquista entra no saldo só ao coletar (ODS 1.4).
    expect((await cosmos.load()).balance).toBe(1);
    await achievements.collectStars("first-task");
    expect(await streak.getStarCount()).toBe(2);
    expect((await cosmos.load()).balance).toBe(2);
  });

  it("reabrir a tarefa tira do progresso, mas não apaga o dia da sequência nem a estrela do dia", async () => {
    const { tasks, home } = sqlite.useCases;
    const task = await tasks.createTask({ title: "Lista de Física" });
    await tasks.toggleTaskCompletion(task.id);

    await tasks.toggleTaskCompletion(task.id);

    expect(await home.loadHome()).toMatchObject({
      progress: { completed: 0, total: 1 },
      streak: { currentDays: 1 },
      stars: { total: 1, earnedToday: true },
    });
  });

  it("excluir uma tarefa concluída a tira do progresso e da lista, mantendo a sequência", async () => {
    const { tasks, home } = sqlite.useCases;
    const done = await tasks.createTask({ title: "Concluída" });
    await tasks.createTask({ title: "Pendente" });
    await tasks.toggleTaskCompletion(done.id);

    await tasks.deleteTasks([done.id]);

    expect((await tasks.listTasks()).map((item) => item.title)).toEqual(["Pendente"]);
    expect(await home.loadHome()).toMatchObject({ progress: { completed: 0, total: 1 }, streak: { currentDays: 1 } });
  });

  it("uma tarefa com horário futuro agenda o lembrete, e concluir a cancela (FL-0016)", async () => {
    const { tasks } = sqlite.useCases;
    const task = await tasks.createTask({ title: "Prova", startDate: "16/11/2026", startTime: "18:00" });
    await tasks.whenSideEffectsSettled?.();
    expect(await sqlite.notifications.listScheduled()).toEqual([
      expect.objectContaining({ id: `task-reminder:${task.id}` }),
    ]);

    await tasks.toggleTaskCompletion(task.id);
    await tasks.whenSideEffectsSettled?.();

    expect(await sqlite.notifications.listScheduled()).toEqual([]);
  });
});
