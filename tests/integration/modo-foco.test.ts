import { FOCUS_CYCLE_NOTIFICATION_ID } from "@/model/entities/focusSession";
import { createSqliteApp, type SqliteApp } from "../fixtures/sqliteAppContainer";

// Integração (#548): Modo Foco com o SQLite real, do início ao encerramento.
describe("integração com SQLite: Modo Foco", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    sqlite = createSqliteApp({ now: "2026-11-16T10:00:00-03:00" });
  });

  afterEach(() => sqlite.close());

  it("iniciar, pausar, retomar e encerrar conta só o tempo focado na Última sessão, no perfil (#540) e no saldo", async () => {
    const { tasks, focus, home, profile, cosmos } = sqlite.useCases;
    const task = await tasks.createTask({ title: "Estudar Algoritmos" });

    await focus.startSession({ targetKind: "standalone-task", targetId: task.id, durationMinutes: 25 });
    sqlite.clock.advanceMinutes(10);
    await focus.pauseSession();
    // Tempo pausado não conta.
    sqlite.clock.advanceMinutes(30);
    await focus.resumeSession();
    sqlite.clock.advanceMinutes(5);
    await focus.endSession();
    await focus.whenSideEffectsSettled?.();

    const summary = await home.loadHome();
    expect(summary.focus.activeSession).toBeNull();
    expect(summary.focus.lastSession).toMatchObject({ targetTitle: "Estudar Algoritmos", focusedMinutes: 15 });
    expect((await profile.getProfile()).studyMinutes).toBe(15);
    // Sem um bloco completo de 25 min, a sessão não rende poeira estelar.
    expect((await cosmos.load()).balance).toBe(0);
    // Encerrar não conclui a tarefa (EC-0007 CA-02).
    expect((await tasks.getTask(task.id)).completed).toBe(false);
  });

  it("um ciclo completo rende poeira estelar, libera a Primeira sessão de foco e soma ao perfil a sessão ativa", async () => {
    const { tasks, focus, achievements, profile, cosmos } = sqlite.useCases;
    const task = await tasks.createTask({ title: "Revisar Banco de Dados" });

    await focus.startSession({ targetKind: "standalone-task", targetId: task.id, durationMinutes: 25 });
    sqlite.clock.advanceMinutes(25);
    await focus.advanceCycle();
    await focus.whenSideEffectsSettled?.();

    // A sessão continua (pausa curta), e o perfil já conta o ciclo concluído.
    expect((await profile.getProfile()).studyMinutes).toBe(25);
    await focus.endSession();
    await focus.whenSideEffectsSettled?.();

    const firstFocus = (await achievements.listAchievements()).find((item) => item.definition.id === "first-focus");
    expect(firstFocus).toMatchObject({ unlocked: true });
    expect((await profile.getProfile()).studyMinutes).toBe(25);
    // Um bloco de 25 min rende 3 de poeira (um a cada 10 min, arredondando para cima).
    expect((await cosmos.load()).balance).toBe(3);
  });

  it("excluir a tarefa vinculada encerra a sessão ativa e cancela o aviso do ciclo (EC-0008)", async () => {
    const { tasks, focus, home } = sqlite.useCases;
    const task = await tasks.createTask({ title: "Lista de Física" });
    await focus.startSession({ targetKind: "standalone-task", targetId: task.id, durationMinutes: 25 });
    await focus.whenSideEffectsSettled?.();
    const cycleNotices = async () =>
      (await sqlite.notifications.listScheduled()).filter((notice) => notice.id === FOCUS_CYCLE_NOTIFICATION_ID);
    expect(await cycleNotices()).toHaveLength(1);

    await tasks.deleteTasks([task.id]);
    await tasks.whenSideEffectsSettled?.();

    // A exclusão em si encerra e cancela: confere antes de `loadSnapshot`, que também repara sessões órfãs.
    expect(await sqlite.app.dataSources.focusSessions.getActive()).toBeNull();
    expect(await cycleNotices()).toEqual([]);
    expect((await focus.loadSnapshot()).activeSession).toBeNull();
    expect((await home.loadHome()).focus.activeSession).toBeNull();
    expect(await sqlite.notifications.listScheduled()).toEqual([]);
  });
});
