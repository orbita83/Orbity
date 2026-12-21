import { createRoutineFixture } from "@/model/__fixtures__/routine.fixture";
import { LocalDate } from "@/model/entities/localDate";
import {
  buildRoutineReminderId,
  buildRoutineWeek,
  isRoutineActiveOn,
  isRoutineReminderId,
  nextActiveDay,
  routineReminderTriggers,
  weekdayOf,
} from "@/model/entities/routine";
import { isStandaloneTask } from "@/model/entities/task";
import { ValidationError } from "@/model/errors";

describe("dias ativos (RF-0012 CA-04)", () => {
  it("calcula o dia da semana da data local", () => {
    expect(weekdayOf(LocalDate.parse("2026-11-15"))).toBe(0); // domingo
    expect(weekdayOf(LocalDate.parse("2026-11-16"))).toBe(1); // segunda
    expect(weekdayOf(LocalDate.parse("2026-11-21"))).toBe(6); // sábado
  });

  it("uma rotina de Seg a Sex acontece na segunda e não no sábado", () => {
    const routine = createRoutineFixture({ days: [1, 2, 3, 4, 5] });
    expect(isRoutineActiveOn(routine, LocalDate.parse("2026-11-16"))).toBe(true);
    expect(isRoutineActiveOn(routine, LocalDate.parse("2026-11-21"))).toBe(false);
  });

  it("nextActiveDay: todos os dias marcados na segunda volta na terça (dia seguinte)", () => {
    const routine = createRoutineFixture({ days: [0, 1, 2, 3, 4, 5, 6] });
    const next = nextActiveDay(routine, LocalDate.parse("2026-11-16")); // segunda
    expect(next.date.toString()).toBe("2026-11-17");
    expect(next.weekday).toBe(2); // terça
    expect(next.daysAhead).toBe(1);
  });

  it("nextActiveDay: só segunda marcada na segunda volta na próxima segunda (7 dias)", () => {
    const routine = createRoutineFixture({ days: [1] });
    const next = nextActiveDay(routine, LocalDate.parse("2026-11-16")); // segunda
    expect(next.date.toString()).toBe("2026-11-23");
    expect(next.weekday).toBe(1); // próxima segunda
    expect(next.daysAhead).toBe(7);
  });

  it("nextActiveDay: segunda, quarta e sexta na segunda volta na quarta", () => {
    const routine = createRoutineFixture({ days: [1, 3, 5] });
    const next = nextActiveDay(routine, LocalDate.parse("2026-11-16")); // segunda
    expect(next.date.toString()).toBe("2026-11-18");
    expect(next.weekday).toBe(3); // quarta
    expect(next.daysAhead).toBe(2);
  });

  it("nextActiveDay: segunda, quarta e sexta na sexta volta na segunda seguinte", () => {
    const routine = createRoutineFixture({ days: [1, 3, 5] });
    const next = nextActiveDay(routine, LocalDate.parse("2026-11-20")); // sexta
    expect(next.date.toString()).toBe("2026-11-23");
    expect(next.weekday).toBe(1); // segunda seguinte
    expect(next.daysAhead).toBe(3);
  });

  it("nextActiveDay: terça e quinta consultada na quarta (fora do dia) volta na quinta", () => {
    const routine = createRoutineFixture({ days: [2, 4] });
    const next = nextActiveDay(routine, LocalDate.parse("2026-11-18")); // quarta
    expect(next.date.toString()).toBe("2026-11-19");
    expect(next.weekday).toBe(4); // quinta
    expect(next.daysAhead).toBe(1);
  });

  it("nextActiveDay: rejeita rotina sem dias válidos", () => {
    expect(() => nextActiveDay({ days: [] }, LocalDate.parse("2026-11-16"))).toThrow(ValidationError);
  });
});

describe("isStandaloneTask (RN-0002)", () => {
  it("só a tarefa sem rotina é avulsa", () => {
    expect(isStandaloneTask({})).toBe(true);
    expect(isStandaloneTask({ routineId: "routine-1" })).toBe(false);
  });
});

describe("buildRoutineWeek (#498)", () => {
  it("monta segunda a domingo contendo today com completed, scheduled, isToday e isFuture", () => {
    const routine = createRoutineFixture({ days: [1, 3, 5] });
    const wednesday = LocalDate.parse("2026-11-18");
    const week = buildRoutineWeek(
      routine,
      [LocalDate.parse("2026-11-16"), LocalDate.parse("2026-11-18"), LocalDate.parse("2026-11-20")],
      wednesday,
    );

    expect(week).toHaveLength(7);
    expect(week.map((day) => day.date.toString())).toEqual([
      "2026-11-16",
      "2026-11-17",
      "2026-11-18",
      "2026-11-19",
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
    ]);
    expect(week.map((day) => day.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    // Segunda e quarta concluídas; sexta é futura (não conta como concluída).
    expect(week.map((day) => day.completed)).toEqual([true, false, true, false, false, false, false]);
    expect(week.map((day) => day.scheduled)).toEqual([true, false, true, false, true, false, false]);
    expect(week.map((day) => day.isToday)).toEqual([false, false, true, false, false, false, false]);
    expect(week.map((day) => day.isFuture)).toEqual([false, false, false, true, true, true, true]);
  });

  it("quando today é domingo, a semana começa na segunda anterior e termina em today", () => {
    const routine = createRoutineFixture({ days: [0, 6] });
    const sunday = LocalDate.parse("2026-11-22");
    const week = buildRoutineWeek(routine, [LocalDate.parse("2026-11-21")], sunday);

    expect(week[0].date.toString()).toBe("2026-11-16");
    expect(week[6].date.toString()).toBe("2026-11-22");
    expect(week[6].isToday).toBe(true);
    expect(week[5].completed).toBe(true);
    expect(week.every((day) => !day.isFuture)).toBe(true);
  });
});

describe("lembrete da rotina (#501)", () => {
  const MONDAY = LocalDate.parse("2026-11-16");

  it("monta e reconhece o id do lembrete de um dia", () => {
    const id = buildRoutineReminderId("r-1", MONDAY);
    expect(id).toBe("routine-reminder:r-1:2026-11-16");
    expect(isRoutineReminderId(id)).toBe(true);
    expect(isRoutineReminderId("task-reminder:t-1")).toBe(false);
  });

  it("agenda os dias da rotina na próxima semana, no horário dela e com o fuso do relógio", () => {
    const routine = createRoutineFixture({ days: [1, 3, 5], startTime: "19:00", reminder: true });
    const triggers = routineReminderTriggers(routine, MONDAY, "2026-11-16T08:00:00-03:00", false);
    expect(triggers.map((item) => item.triggerAt)).toEqual([
      "2026-11-16T19:00:00-03:00",
      "2026-11-18T19:00:00-03:00",
      "2026-11-20T19:00:00-03:00",
    ]);
    expect(triggers[0].date.toString()).toBe("2026-11-16");
  });

  it("pula hoje quando o horário já passou ou a rotina já foi concluída", () => {
    const routine = createRoutineFixture({ days: [0, 1, 2, 3, 4, 5, 6], startTime: "07:00", reminder: true });
    const late = routineReminderTriggers(routine, MONDAY, "2026-11-16T08:00:00-03:00", false);
    const done = routineReminderTriggers({ ...routine, startTime: "20:00" }, MONDAY, "2026-11-16T08:00:00-03:00", true);
    expect(late[0].triggerAt).toBe("2026-11-17T07:00:00-03:00");
    expect(late).toHaveLength(6);
    expect(done[0].triggerAt).toBe("2026-11-17T20:00:00-03:00");
  });

  it("sem lembrete ou sem horário, não agenda nada", () => {
    const now = "2026-11-16T08:00:00-03:00";
    expect(routineReminderTriggers(createRoutineFixture({ days: [1], startTime: "19:00" }), MONDAY, now, false)).toEqual([]);
    expect(routineReminderTriggers(createRoutineFixture({ days: [1], reminder: true }), MONDAY, now, false)).toEqual([]);
  });
});
