import { createSqliteApp, type SqliteApp } from "../fixtures/sqliteAppContainer";

// Integração (#548): rotinas com o SQLite real. 16/11/2026 é segunda-feira.
describe("integração com SQLite: rotinas, sequência e conquistas", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    sqlite = createSqliteApp({ now: "2026-11-16T10:00:00-03:00" });
  });

  afterEach(() => sqlite.close());

  const createMorning = () =>
    sqlite.useCases.routines.createRoutine({ title: "Rotina da manhã", days: [1, 2, 3, 4, 5], tasks: ["Ler", "Revisar", "Anotar"] });

  it("concluir só uma rotina sobe a sequência, libera a Primeira rotina e conta como uma unidade no progresso (RN-0002 D1, EC-0002)", async () => {
    const { routines, home, achievements, tasks } = sqlite.useCases;
    const routine = await createMorning();
    await tasks.createTask({ title: "Tarefa avulsa" });

    await routines.completeOccurrence(routine.id);
    await tasks.whenSideEffectsSettled?.();

    expect(await home.loadHome()).toMatchObject({
      progress: { completed: 1, total: 2 },
      streak: { currentDays: 1 },
      stars: { total: 1, earnedToday: true },
    });
    const firstRoutine = (await achievements.listAchievements()).find((item) => item.definition.id === "first-routine");
    expect(firstRoutine).toMatchObject({ unlocked: true });
  });

  it("marcar todas as tarefas não conclui a ocorrência; concluir marca todas e conta uma vez só no dia (R3, EC-0004)", async () => {
    const { routines, home, tasks } = sqlite.useCases;
    const routine = await createMorning();
    const taskIds = (await routines.getRoutine(routine.id))!.tasks.map(({ task }) => task.id);

    for (const taskId of taskIds) await routines.toggleRoutineTask(routine.id, taskId);
    expect(await routines.getRoutine(routine.id)).toMatchObject({ doneToday: false, completedTaskCount: 3 });
    expect((await home.loadHome()).streak.currentDays).toBe(0);

    await routines.completeOccurrence(routine.id);
    await routines.completeOccurrence(routine.id);
    const standalone = await tasks.createTask({ title: "Outra" });
    await tasks.toggleTaskCompletion(standalone.id);

    expect(await routines.getRoutine(routine.id)).toMatchObject({ doneToday: true, completedTaskCount: 3 });
    expect(await home.loadHome()).toMatchObject({ streak: { currentDays: 1 }, stars: { total: 1 } });
  });

  it("concluir com tarefas já marcadas as mantém marcadas, e desmarcar uma depois não reabre a rotina (EC-0005, EC-0006)", async () => {
    const { routines, home } = sqlite.useCases;
    const routine = await createMorning();
    const [first, second] = (await routines.getRoutine(routine.id))!.tasks.map(({ task }) => task.id);
    await routines.toggleRoutineTask(routine.id, first);

    await routines.completeOccurrence(routine.id);
    expect((await routines.getRoutine(routine.id))!.tasks.every((task) => task.checkedToday)).toBe(true);

    await routines.toggleRoutineTask(routine.id, second);
    const details = (await routines.getRoutine(routine.id))!;
    expect(details).toMatchObject({ doneToday: true, completedTaskCount: 2 });
    expect(details.tasks.find(({ task }) => task.id === second)?.checkedToday).toBe(false);
    expect((await home.loadHome()).streak.currentDays).toBe(1);
  });

  it("reabrir a ocorrência não apaga o dia da sequência (RF-0014 CA-04)", async () => {
    const { routines, home } = sqlite.useCases;
    const routine = await createMorning();
    await routines.completeOccurrence(routine.id);

    await routines.reopenOccurrence(routine.id);

    expect(await routines.getRoutine(routine.id)).toMatchObject({ doneToday: false, completedTaskCount: 0 });
    expect((await home.loadHome()).streak.currentDays).toBe(1);
  });

  it("excluir e restaurar a rotina devolve as tarefas e a conclusão de hoje (RF-0010)", async () => {
    const { routines } = sqlite.useCases;
    const routine = await createMorning();
    await routines.completeOccurrence(routine.id);

    await routines.deleteRoutine(routine.id);
    expect(await routines.listRoutines()).toEqual([]);
    await routines.restoreRoutine(routine.id);

    expect(await routines.getRoutine(routine.id)).toMatchObject({ doneToday: true, taskCount: 3 });
  });
});
