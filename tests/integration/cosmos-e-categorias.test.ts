import { createSqliteApp, type SqliteApp } from "../fixtures/sqliteAppContainer";

// Integração (#548): Cosmos e categorias com o SQLite real.
describe("integração com SQLite: Cosmos e categorias", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    sqlite = createSqliteApp({ now: "2026-11-16T08:00:00-03:00" });
  });

  afterEach(() => sqlite.close());

  /** Cada ciclo completo de 25 min rende 3 de poeira estelar (um a cada 10 min, para cima). */
  async function focusCycles(count: number): Promise<void> {
    const { tasks, focus } = sqlite.useCases;
    const task = await tasks.createTask({ title: "Estudar para a prova" });
    for (let index = 0; index < count; index += 1) {
      await focus.startSession({ targetKind: "standalone-task", targetId: task.id, durationMinutes: 25 });
      sqlite.clock.advanceMinutes(25);
      await focus.endSession();
      await focus.whenSideEffectsSettled?.();
    }
  }

  it("a poeira do foco acende as estrelas de Lyra, a última desbloqueia o planeta e o saldo e o perfil mostram o resultado", async () => {
    const { cosmos, profile } = sqlite.useCases;
    const unlocked = jest.fn();
    cosmos.subscribeWorldUnlocked(unlocked);
    await focusCycles(7);
    expect((await cosmos.load()).balance).toBe(21);

    // Sem saldo suficiente, a compra é recusada e nada muda.
    for (const starId of ["lyra-1", "lyra-2", "lyra-3", "lyra-4"]) {
      expect(await cosmos.purchase(starId)).toEqual({ completed: false });
    }
    expect((await cosmos.load()).balance).toBe(21 - (3 + 3 + 4 + 4));
    await expect(cosmos.equip("world-lyra")).rejects.toThrow("Complete a constelação para usar este planeta.");

    // A última estrela custa 5, mas o bônus de 4 da constelação volta ao saldo.
    expect(await cosmos.purchase("lyra-5")).toEqual({ completed: true });
    expect(unlocked).toHaveBeenCalledWith(expect.objectContaining({ constellationName: "Lyra", bonus: 4 }));
    await cosmos.equip("world-lyra");

    expect(await cosmos.load()).toMatchObject({ balance: 21 - 15, equipped: "world-lyra" });
    expect((await cosmos.load()).lit).toHaveLength(5);
    expect(await profile.getProfile()).toMatchObject({ litStars: 5, studyMinutes: 7 * 25 });
  });

  it("comprar sem saldo é recusado sem gastar nada", async () => {
    const { cosmos } = sqlite.useCases;

    await expect(cosmos.purchase("lyra-1")).rejects.toThrow("Confira o saldo e as estrelas já acesas.");
    expect(await cosmos.load()).toMatchObject({ balance: 0, lit: [] });
  });

  it("excluir uma categoria em uso mantém as tarefas e as rotinas, sem a categoria (EC-0009)", async () => {
    const { categories, tasks, routines, profile } = sqlite.useCases;
    const before = (await profile.getProfile()).categoriesCount;
    const physics = await categories.createCategory({ name: "Física", icon: "science" });
    const task = await tasks.createTask({ title: "Lista de mecânica", category: physics.id });
    const routine = await routines.createRoutine({ title: "Revisão de Física", icon: physics.id, days: [1], tasks: ["Ler"] });
    expect((await profile.getProfile()).categoriesCount).toBe(before + 1);

    await categories.deleteCategory(physics.id);

    expect(await tasks.getTask(task.id)).toMatchObject({ title: "Lista de mecânica", category: undefined });
    expect((await routines.getRoutine(routine.id))?.routine).toMatchObject({ title: "Revisão de Física", icon: "general" });
    expect((await routines.getRoutine(routine.id))?.taskCount).toBe(1);
    expect((await profile.getProfile()).categoriesCount).toBe(before);
    await expect(tasks.createTask({ title: "Outra", category: physics.id })).rejects.toThrow("Categoria de tarefa inválida.");
  });
});
