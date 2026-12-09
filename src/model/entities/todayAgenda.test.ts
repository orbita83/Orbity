import { createTaskFixture } from "@/model/__fixtures__/task.fixture";
import { LocalDate } from "@/model/entities/localDate";
import type { RoutineOverview } from "@/model/entities/routine";
import { selectTodayAgenda } from "@/model/entities/todayAgenda";

const today = LocalDate.parse("2026-12-03");

const routine = (id: string, overrides: Partial<RoutineOverview> = {}): RoutineOverview => ({
  routine: {
    id,
    title: `Rotina ${id}`,
    icon: "languages",
    days: [4],
    createdAt: "2026-11-01T10:00:00-03:00",
    updatedAt: "2026-11-01T10:00:00-03:00",
  },
  taskCount: 2,
  activeToday: true,
  doneToday: false,
  ...overrides,
});

describe("selectTodayAgenda (Tela Inicial, ODS 1.4)", () => {
  it("junta as rotinas de hoje e as tarefas do dia, com as pendentes antes das concluídas", () => {
    const tasks = [
      createTaskFixture({ id: "late", title: "Atrasada", startDate: "01/12/2026", completed: false }),
      createTaskFixture({ id: "today-done", title: "Feita hoje", startDate: "03/12/2026", startTime: "08:00", endTime: "09:00", completed: true }),
      createTaskFixture({ id: "old-done", title: "Feita antes", startDate: "01/12/2026", completed: true }),
      createTaskFixture({ id: "future", title: "Amanhã", startDate: "04/12/2026", completed: false }),
      createTaskFixture({ id: "today", title: "Hoje 19h", startDate: "03/12/2026", startTime: "19:00", completed: false }),
      createTaskFixture({ id: "of-routine", title: "Da rotina", routineId: "r1", completed: false }),
      createTaskFixture({ id: "no-date", title: "Sem data", startDate: undefined, startTime: undefined, completed: false }),
    ];
    const routines = [routine("r1"), routine("r2", { activeToday: false }), routine("r3", { doneToday: true })];

    const agenda = selectTodayAgenda(tasks, routines, today);

    expect(agenda.map((item) => item.id)).toEqual(["r1", "late", "today", "no-date", "r3"]);
    expect(selectTodayAgenda(tasks, routines, today, 10).find((item) => item.id === "today-done")).toMatchObject({
      kind: "task",
      done: true,
      timeRange: "08:00–09:00",
    });
    expect(agenda.find((item) => item.id === "r1")).toMatchObject({ kind: "routine", taskCount: 2, categoryId: "languages" });
  });

  it("nunca passa do limite e põe as fixadas primeiro", () => {
    const tasks = Array.from({ length: 8 }, (_, index) =>
      createTaskFixture({ id: `t${index}`, title: `T${index}`, startDate: undefined, startTime: undefined, pinned: index === 7, completed: false }),
    );

    const agenda = selectTodayAgenda(tasks, [], today);

    expect(agenda).toHaveLength(5);
    expect(agenda[0].id).toBe("t7");
  });

  it("rotina geral fica sem categoria", () => {
    const agenda = selectTodayAgenda([], [routine("g", { routine: { ...routine("g").routine, icon: "general" } })], today);
    expect(agenda[0].categoryId).toBeUndefined();
  });
});
