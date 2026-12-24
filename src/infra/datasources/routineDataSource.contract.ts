import { createRoutineFixture } from "@/model/__fixtures__/routine.fixture";
import { createTaskFixture } from "@/model/__fixtures__/task.fixture";
import { LocalDate } from "@/model/entities/localDate";
import type { IRoutineDataSource } from "@/model/datasources/iRoutineDataSource";
import type { ITaskDataSource } from "@/model/datasources/iTaskDataSource";

export type RoutineDataSourceHarness = {
  routines: IRoutineDataSource;
  tasks: ITaskDataSource;
};

const MONDAY = LocalDate.parse("2026-11-16");
const TUESDAY = LocalDate.parse("2026-11-17");
const AT = "2026-11-16T08:00:00-03:00";

const routineTasks = () => [
  createTaskFixture({ id: "t1", title: "Revisar", routineId: "routine-1", position: 0 }),
  createTaskFixture({ id: "t2", title: "Resolver", routineId: "routine-1", position: 1 }),
];

/** Suíte única que toda implementação de IRoutineDataSource deve passar (rotinas.md). */
export function runRoutineDataSourceContractTests(createHarness: () => Promise<RoutineDataSourceHarness>): void {
  describe("contrato IRoutineDataSource", () => {
    it("começa sem rotinas", async () => {
      const { routines } = await createHarness();
      expect(await routines.listActive()).toEqual([]);
      expect(await routines.findById("routine-1")).toBeNull();
    });

    it("RF-0007: cria a rotina com as tarefas dela e lista da mais antiga para a mais nova", async () => {
      const { routines, tasks } = await createHarness();
      const first = createRoutineFixture();
      const second = createRoutineFixture({
        id: "routine-2",
        title: "Inglês",
        description: undefined,
        icon: "languages",
        days: [1, 3, 5],
        createdAt: "2026-11-16T09:00:00-03:00",
      });

      await routines.create(first, routineTasks());
      await routines.create(second, []);

      expect(await routines.listActive()).toEqual([first, second]);
      expect(await routines.findById("routine-2")).toEqual(second);
      expect((await tasks.listByRoutine("routine-1")).map((task) => task.id)).toEqual(["t1", "t2"]);
    });

    it("R7: excluir esconde a rotina, e restaurar a devolve", async () => {
      const { routines } = await createHarness();
      const routine = createRoutineFixture();
      await routines.create(routine, []);

      await routines.markDeleted(routine.id, AT);
      expect(await routines.listActive()).toEqual([]);
      expect(await routines.findById(routine.id)).toBeNull();

      await routines.restore(routine.id);
      expect(await routines.findById(routine.id)).toEqual(routine);
    });

    it("RN-0004 e EC-0005: concluir marca as tarefas do dia sem duplicar o que já estava marcado", async () => {
      const { routines } = await createHarness();
      await routines.create(createRoutineFixture(), routineTasks());

      await routines.setTaskCheck("routine-1", "t1", MONDAY, true);
      await routines.completeOccurrence("routine-1", MONDAY, ["t1", "t2"], AT);
      await routines.completeOccurrence("routine-1", MONDAY, ["t1", "t2"], AT);

      expect(await routines.listCompletedOn(MONDAY)).toEqual(["routine-1"]);
      expect((await routines.listTaskChecks("routine-1", MONDAY)).sort()).toEqual(["t1", "t2"]);
    });

    it("R2: a ocorrência e as marcações valem só para o dia", async () => {
      const { routines } = await createHarness();
      await routines.create(createRoutineFixture(), routineTasks());
      await routines.completeOccurrence("routine-1", MONDAY, ["t1", "t2"], AT);

      expect(await routines.listCompletedOn(TUESDAY)).toEqual([]);
      expect(await routines.listTaskChecks("routine-1", TUESDAY)).toEqual([]);
    });

    it("R3: desmarcar uma tarefa mantém a ocorrência concluída", async () => {
      const { routines } = await createHarness();
      await routines.create(createRoutineFixture(), routineTasks());
      await routines.completeOccurrence("routine-1", MONDAY, ["t1", "t2"], AT);

      await routines.setTaskCheck("routine-1", "t2", MONDAY, false);

      expect(await routines.listTaskChecks("routine-1", MONDAY)).toEqual(["t1"]);
      expect(await routines.listCompletedOn(MONDAY)).toEqual(["routine-1"]);
    });

    it("#216: conta as ocorrências concluídas em todos os dias, sem duplicar e descontando as reabertas", async () => {
      const { routines } = await createHarness();
      await routines.create(createRoutineFixture(), routineTasks());
      expect(await routines.countCompletedOccurrences()).toBe(0);

      await routines.completeOccurrence("routine-1", MONDAY, ["t1"], AT);
      await routines.completeOccurrence("routine-1", MONDAY, ["t1"], AT);
      await routines.completeOccurrence("routine-1", TUESDAY, ["t1"], AT);
      expect(await routines.countCompletedOccurrences()).toBe(2);

      await routines.reopenOccurrence("routine-1", TUESDAY);
      expect(await routines.countCompletedOccurrences()).toBe(1);
    });

    it("R4: reabrir desfaz a ocorrência e as marcações só daquele dia", async () => {
      const { routines } = await createHarness();
      await routines.create(createRoutineFixture(), routineTasks());
      await routines.completeOccurrence("routine-1", MONDAY, ["t1", "t2"], AT);
      await routines.completeOccurrence("routine-1", TUESDAY, ["t1"], AT);

      await routines.reopenOccurrence("routine-1", MONDAY);

      expect(await routines.listCompletedOn(MONDAY)).toEqual([]);
      expect(await routines.listTaskChecks("routine-1", MONDAY)).toEqual([]);
      expect(await routines.listCompletedOn(TUESDAY)).toEqual(["routine-1"]);
      expect(await routines.listTaskChecks("routine-1", TUESDAY)).toEqual(["t1"]);
    });

    it("#137: editar grava a rotina e cria, altera e remove as tarefas de uma vez", async () => {
      const { routines, tasks } = await createHarness();
      await routines.create(createRoutineFixture(), routineTasks());
      await routines.setTaskCheck("routine-1", "t1", MONDAY, true);
      await routines.completeOccurrence("routine-1", MONDAY, ["t1", "t2"], AT);
      const edited = createRoutineFixture({ title: "Cálculo", description: undefined, days: [0, 6], updatedAt: AT });
      const [t1] = routineTasks();

      await routines.update(edited, {
        created: [createTaskFixture({ id: "t3", title: "Ler", routineId: "routine-1", position: 0 })],
        updated: [{ ...t1, title: "Revisar tudo", position: 1, updatedAt: AT }],
        deletedIds: ["t2"],
      });

      expect(await routines.findById("routine-1")).toEqual(edited);
      expect((await tasks.listByRoutine("routine-1")).map((task) => [task.id, task.title, task.position])).toEqual([
        ["t3", "Ler", 0],
        ["t1", "Revisar tudo", 1],
      ]);
      // A tarefa removida leva a marcação; a renomeada mantém a dela, e a ocorrência continua concluída.
      expect(await routines.listTaskChecks("routine-1", MONDAY)).toEqual(["t1"]);
      expect(await routines.listCompletedOn(MONDAY)).toEqual(["routine-1"]);
    });

    it("#584: grava a marcação de uma tarefa devolvida junto com ela", async () => {
      const { routines, tasks } = await createHarness();
      await routines.create(createRoutineFixture(), routineTasks());
      await routines.update(createRoutineFixture({ updatedAt: AT }), {
        created: [createTaskFixture({ id: "t3", title: "Ler", routineId: "routine-1", position: 2 })],
        updated: [],
        deletedIds: [],
        checks: [{ taskId: "t3", date: MONDAY }],
      });

      expect((await tasks.listByRoutine("routine-1")).map((task) => task.id)).toEqual(["t1", "t2", "t3"]);
      expect(await routines.listTaskChecks("routine-1", MONDAY)).toEqual(["t3"]);
      expect(await routines.listTaskChecks("routine-1", TUESDAY)).toEqual([]);
    });

    it("#137: editar uma rotina excluída não muda nada", async () => {
      const { routines } = await createHarness();
      const routine = createRoutineFixture();
      await routines.create(routine, []);
      await routines.markDeleted(routine.id, AT);

      await routines.update({ ...routine, title: "Outra" }, { created: [], updated: [], deletedIds: [] });
      await routines.restore(routine.id);

      expect(await routines.findById(routine.id)).toEqual(routine);
    });

    it("#498: listCompletedDates retorna em ordem crescente só as datas concluídas da rotina no intervalo", async () => {
      const { routines } = await createHarness();
      await routines.create(createRoutineFixture({ id: "routine-1" }), []);
      await routines.create(createRoutineFixture({ id: "routine-2", title: "Inglês" }), []);

      const prevSunday = LocalDate.parse("2026-11-15");
      const wednesday = LocalDate.parse("2026-11-18");
      const nextMonday = LocalDate.parse("2026-11-23");

      await routines.completeOccurrence("routine-1", prevSunday, [], AT);
      await routines.completeOccurrence("routine-1", wednesday, [], AT);
      await routines.completeOccurrence("routine-1", MONDAY, [], AT);
      await routines.completeOccurrence("routine-1", nextMonday, [], AT);
      await routines.completeOccurrence("routine-2", TUESDAY, [], AT);

      const dates = await routines.listCompletedDates(
        "routine-1",
        LocalDate.parse("2026-11-16"),
        LocalDate.parse("2026-11-22"),
      );
      expect(dates.map(String)).toEqual(["2026-11-16", "2026-11-18"]);

      await routines.reopenOccurrence("routine-1", MONDAY);
      const afterReopen = await routines.listCompletedDates(
        "routine-1",
        LocalDate.parse("2026-11-16"),
        LocalDate.parse("2026-11-22"),
      );
      expect(afterReopen.map(String)).toEqual(["2026-11-18"]);
    });

    it("#497: fixa e desafixa uma rotina ativa, preserva pinned ao editar e ignora excluídas", async () => {
      const { routines } = await createHarness();
      const routine = createRoutineFixture();
      await routines.create(routine, []);

      await routines.setPinned(routine.id, true, "2026-11-16T09:00:00-03:00");
      expect(await routines.findById(routine.id)).toEqual({
        ...routine,
        pinned: true,
        updatedAt: "2026-11-16T09:00:00-03:00",
      });

      // Editar a rotina sem mexer na fixação mantém `pinned`.
      const edited = createRoutineFixture({ title: "Cálculo", pinned: true, updatedAt: "2026-11-16T10:00:00-03:00" });
      await routines.update(edited, { created: [], updated: [], deletedIds: [] });
      expect((await routines.findById(routine.id))?.pinned).toBe(true);

      await routines.setPinned(routine.id, false, "2026-11-16T11:00:00-03:00");
      expect(await routines.findById(routine.id)).toEqual({
        ...edited,
        pinned: false,
        updatedAt: "2026-11-16T11:00:00-03:00",
      });

      // Excluída: setPinned não altera.
      await routines.markDeleted(routine.id, AT);
      await routines.setPinned(routine.id, true, "2026-11-16T12:00:00-03:00");
      await routines.restore(routine.id);
      expect((await routines.findById(routine.id))?.pinned).toBe(false);
    });

    it("#501: grava, troca e tira o horário da rotina", async () => {
      const { routines } = await createHarness();
      const { startTime: _none, ...withoutTime } = createRoutineFixture();
      const routine = { ...withoutTime, startTime: "07:30" };
      await routines.create(routine, []);
      expect(await routines.findById(routine.id)).toEqual(routine);

      const changed = { ...routine, startTime: "18:45", updatedAt: "2026-11-16T10:00:00-03:00" };
      await routines.update(changed, { created: [], updated: [], deletedIds: [] });
      expect((await routines.findById(routine.id))?.startTime).toBe("18:45");

      const cleared = { ...withoutTime, updatedAt: "2026-11-16T11:00:00-03:00" };
      await routines.update(cleared, { created: [], updated: [], deletedIds: [] });
      expect(await routines.findById(routine.id)).toEqual(cleared);
      expect((await routines.listActive())[0]).not.toHaveProperty("startTime");
    });

    it("#501: grava e desliga o lembrete da rotina", async () => {
      const { routines } = await createHarness();
      const routine = { ...createRoutineFixture(), startTime: "07:30", reminder: true };
      await routines.create(routine, []);
      expect(await routines.findById(routine.id)).toEqual(routine);

      const { reminder: _on, ...off } = routine;
      await routines.update(off, { created: [], updated: [], deletedIds: [] });
      expect(await routines.findById(routine.id)).toEqual(off);
    });
  });
}
