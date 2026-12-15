import { LocalDate } from "@/model/entities/localDate";
import { createSqliteApp, type SqliteApp } from "../fixtures/sqliteAppContainer";

// Integração (#548): o relógio avança para o dia seguinte com o mesmo banco. 16/11/2026 é segunda-feira.
describe("integração com SQLite: virada do dia", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    sqlite = createSqliteApp({ now: "2026-11-16T22:00:00-03:00" });
  });

  afterEach(() => sqlite.close());

  it("no dia seguinte, a rotina começa desmarcada, o progresso recomeça e a sequência continua", async () => {
    const { routines, tasks, home } = sqlite.useCases;
    const routine = await routines.createRoutine({ title: "Rotina da noite", days: [1, 2], tasks: ["Revisar"] });
    await routines.completeOccurrence(routine.id);
    const tomorrowTask = await tasks.createTask({ title: "Prova de terça", startDate: "17/11/2026" });
    // Tarefas avulsas contam no total sem recorte por dia; a rotina, só nos dias dela (RN-0007).
    expect((await home.loadHome()).progress).toMatchObject({ completed: 1, total: 2 });

    sqlite.clock.advanceMinutes(3 * 60);

    expect(await routines.getRoutine(routine.id)).toMatchObject({ doneToday: false, activeToday: true });
    expect(await home.loadHome()).toMatchObject({ progress: { completed: 0, total: 2 }, streak: { currentDays: 1 } });

    await tasks.toggleTaskCompletion(tomorrowTask.id);
    expect(await home.loadHome()).toMatchObject({ streak: { currentDays: 2 }, stars: { total: 2, earnedToday: true } });

    // O dia anterior continua concluído.
    sqlite.clock.set("2026-11-16T23:00:00-03:00");
    expect((await routines.getRoutine(routine.id))?.doneToday).toBe(true);
  });

  it("a versão dos dados das rotinas muda com o dia, e a Início e as Rotinas ouvem a virada", async () => {
    const { routines, home } = sqlite.useCases;
    const versionBefore = routines.dataVersion?.();
    const onHome = jest.fn();
    const onRoutines = jest.fn();
    home.subscribeDayChange?.(onHome);
    routines.subscribeDayChange?.(onRoutines);

    sqlite.clock.advanceMinutes(3 * 60);
    sqlite.dayChange.emitDayChange(LocalDate.parse("2026-11-17"));

    expect(routines.dataVersion?.()).not.toBe(versionBefore);
    expect(onHome).toHaveBeenCalledTimes(1);
    expect(onRoutines).toHaveBeenCalledTimes(1);
  });

  it("uma ação com o dia que a tela mostrava não grava no dia novo (#505)", async () => {
    const { routines } = sqlite.useCases;
    const routine = await routines.createRoutine({ title: "Rotina da noite", days: [1, 2], tasks: [] });
    const shown = (await routines.listRoutines())[0].occurrenceDate;

    sqlite.clock.advanceMinutes(3 * 60);

    await expect(routines.completeOccurrence(routine.id, shown)).rejects.toThrow("O dia mudou");
    expect((await routines.getRoutine(routine.id))?.doneToday).toBe(false);
    sqlite.clock.set("2026-11-16T23:00:00-03:00");
    expect((await routines.getRoutine(routine.id))?.doneToday).toBe(false);
  });

});
