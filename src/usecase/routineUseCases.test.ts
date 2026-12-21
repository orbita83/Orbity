import { MemoryCategoryDataSource } from "@/infra/datasources/memoryCategoryDataSource";
import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryRoutineDataSource } from "@/infra/datasources/memoryRoutineDataSource";
import { MemoryStarDataSource } from "@/infra/datasources/memoryStarDataSource";
import { MemoryTaskDataSource } from "@/infra/datasources/memoryTaskDataSource";
import { createCategoryFixture } from "@/model/__fixtures__/category.fixture";
import { LocalDate } from "@/model/entities/localDate";
import type { RoutineDetails } from "@/model/entities/routine";
import { DataSourceError, DayChangedError, RoutineTaskAddedError, RoutineTaskRemovalError, ValidationError } from "@/model/errors";
import type { IClockService } from "@/model/services/iClockService";
import { RoutineUseCases } from "@/usecase/routineUseCases";
import { FakeNotificationService } from "../../tests/fixtures/fakeNotificationService";

const MONDAY = "2026-11-16";
const TUESDAY = "2026-11-17";
const SATURDAY = "2026-11-21";

/** Relógio controlável: o dia muda entre os passos do teste. */
const createClock = (initial = MONDAY) => {
  let day = initial;
  const clock: IClockService = {
    now: () => `${day}T08:00:00-03:00`,
    todayLocal: () => LocalDate.parse(day),
  };
  return { clock, setDay: (next: string) => (day = next) };
};

const setup = (initialDay = MONDAY) => {
  const tasks = new MemoryTaskDataSource();
  const routines = new MemoryRoutineDataSource(tasks);
  const dailyActivity = new MemoryDailyActivityDataSource();
  const stars = new MemoryStarDataSource();
  const { clock, setDay } = createClock(initialDay);
  let seq = 0;
  const useCases = new RoutineUseCases(routines, tasks, dailyActivity, clock, () => `id-${++seq}`, undefined, stars);
  return { useCases, tasks, routines, dailyActivity, stars, setDay };
};

const createMath = (useCases: RoutineUseCases) =>
  useCases.createRoutine({
    title: "Matemática",
    icon: "mathematics",
    days: [1, 2, 3, 4, 5],
    tasks: ["Revisar", "Resolver", "Anotar"],
  });

const checked = (details: RoutineDetails) => details.tasks.filter((item) => item.checkedToday).map((item) => item.task.title);
const days = async (dailyActivity: MemoryDailyActivityDataSource) => (await dailyActivity.listDays()).map(String);

describe("RoutineUseCases", () => {
  it("RF-0007 e RF-0008: cria a rotina com as tarefas em ordem e a lista com o estado de hoje", async () => {
    const { useCases, tasks } = setup();
    const routine = await createMath(useCases);

    expect(routine).toMatchObject({ id: "id-1", title: "Matemática", icon: "mathematics", days: [1, 2, 3, 4, 5] });
    expect((await tasks.listByRoutine(routine.id)).map((task) => [task.title, task.position])).toEqual([
      ["Revisar", 0],
      ["Resolver", 1],
      ["Anotar", 2],
    ]);
    expect(await useCases.listRoutines()).toEqual([
      {
        routine,
        taskCount: 3,
        completedTaskCount: 0,
        activeToday: true,
        doneToday: false,
        nextActiveDay: {
          date: LocalDate.parse(TUESDAY),
          weekday: 2,
          daysAhead: 1,
        },
        occurrenceDate: MONDAY,
      },
    ]);
  });

  it("#505: as ações levam o dia da tela; depois da virada, nada é gravado e a ação rejeita com DayChangedError", async () => {
    const { useCases, setDay } = setup(MONDAY);
    const routine = await useCases.createRoutine({ title: "Matemática", days: [0, 1, 2, 3, 4, 5, 6], tasks: ["Revisar"] });
    const [monday] = await useCases.listRoutines();
    expect(monday.occurrenceDate).toBe(MONDAY);
    await useCases.completeOccurrence(routine.id, monday.occurrenceDate);

    // A tela ainda mostra segunda, mas já é terça.
    setDay(TUESDAY);
    await expect(useCases.reopenOccurrence(routine.id, MONDAY)).rejects.toBeInstanceOf(DayChangedError);
    await expect(useCases.completeOccurrence(routine.id, MONDAY)).rejects.toBeInstanceOf(DayChangedError);
    const taskId = (await useCases.getRoutine(routine.id))!.tasks[0].task.id;
    await expect(useCases.toggleRoutineTask(routine.id, taskId, MONDAY)).rejects.toBeInstanceOf(DayChangedError);

    // Terça continua aberta e sem marcação; segunda continua concluída.
    const tuesday = (await useCases.getRoutine(routine.id))!;
    expect(tuesday).toMatchObject({ occurrenceDate: TUESDAY, doneToday: false, completedTaskCount: 0 });
    setDay(MONDAY);
    expect((await useCases.getRoutine(routine.id))!.doneToday).toBe(true);

    // Com o dia certo, a ação grava normalmente.
    setDay(TUESDAY);
    expect((await useCases.completeOccurrence(routine.id, TUESDAY)).doneToday).toBe(true);
  });

  it("#492: listRoutines calcula completedTaskCount nas rotinas ativas hoje e mantém 0 fora do dia", async () => {
    const { useCases, setDay } = setup(MONDAY);
    const routine = await createMath(useCases);
    const details = await useCases.getRoutine(routine.id);

    await useCases.toggleRoutineTask(routine.id, details!.tasks[0].task.id);
    const activeOverview = (await useCases.listRoutines())[0];
    expect(activeOverview).toMatchObject({ taskCount: 3, completedTaskCount: 1, activeToday: true, doneToday: false });

    await useCases.completeOccurrence(routine.id);
    const doneOverview = (await useCases.listRoutines())[0];
    expect(doneOverview).toMatchObject({ taskCount: 3, completedTaskCount: 3, activeToday: true, doneToday: true });

    setDay(SATURDAY);
    const inactiveOverview = (await useCases.listRoutines())[0];
    expect(inactiveOverview).toMatchObject({ taskCount: 3, completedTaskCount: 0, activeToday: false, doneToday: false });
  });

  it("rejeita a criação sem nome ou sem dia, sem gravar nada", async () => {
    const { useCases } = setup();
    await expect(useCases.createRoutine({ title: " ", days: [1], tasks: [] })).rejects.toBeInstanceOf(ValidationError);
    await expect(useCases.createRoutine({ title: "Inglês", days: [], tasks: [] })).rejects.toBeInstanceOf(ValidationError);
    expect(await useCases.listRoutines()).toEqual([]);
  });

  it("RN-0004, RN-0002 e RN-0003: concluir marca todas as tarefas, registra o dia na sequência e concede a estrela", async () => {
    const { useCases, dailyActivity, stars } = setup();
    const routine = await createMath(useCases);

    const details = await useCases.completeOccurrence(routine.id);

    expect(details.doneToday).toBe(true);
    expect(checked(details)).toEqual(["Revisar", "Resolver", "Anotar"]);
    expect(await days(dailyActivity)).toEqual([MONDAY]);
    expect((await stars.listAll()).map((star) => star.eventKey)).toEqual([`streak:${MONDAY}`]);
  });

  it("EC-0005: tarefas já marcadas continuam marcadas ao concluir", async () => {
    const { useCases, dailyActivity } = setup();
    const routine = await createMath(useCases);
    const [first] = (await useCases.getRoutine(routine.id))!.tasks;

    const partial = await useCases.toggleRoutineTask(routine.id, first.task.id);
    expect(checked(partial)).toEqual(["Revisar"]);
    // RN-0002 e D1: marcar uma tarefa da rotina não conta sozinha para a sequência.
    expect(await days(dailyActivity)).toEqual([]);
    expect(partial.doneToday).toBe(false);

    const details = await useCases.completeOccurrence(routine.id);
    expect(checked(details)).toEqual(["Revisar", "Resolver", "Anotar"]);
  });

  it("R3 e EC-0006: desmarcar uma tarefa depois de concluir mantém a rotina concluída", async () => {
    const { useCases } = setup();
    const routine = await createMath(useCases);
    const completed = await useCases.completeOccurrence(routine.id);

    const details = await useCases.toggleRoutineTask(routine.id, completed.tasks[1].task.id);

    expect(checked(details)).toEqual(["Revisar", "Anotar"]);
    expect(details.doneToday).toBe(true);
  });

  it("R3: marcar todas as tarefas uma a uma não conclui a rotina sozinha", async () => {
    const { useCases } = setup();
    const routine = await createMath(useCases);
    let details = (await useCases.getRoutine(routine.id))!;
    for (const item of details.tasks) {
      details = await useCases.toggleRoutineTask(routine.id, item.task.id);
    }

    expect(checked(details)).toHaveLength(3);
    expect(details.doneToday).toBe(false);
  });

  it("RF-0011 CA-05: concluir de novo no mesmo dia não faz nada", async () => {
    const { useCases, dailyActivity } = setup();
    const routine = await createMath(useCases);
    await useCases.completeOccurrence(routine.id);
    const again = await useCases.completeOccurrence(routine.id);

    expect(again.doneToday).toBe(true);
    expect(await days(dailyActivity)).toEqual([MONDAY]);
  });

  it("R4 e RF-0014 CA-04: Desmarcar todos reabre a ocorrência e o dia continua na sequência", async () => {
    const { useCases, dailyActivity } = setup();
    const routine = await createMath(useCases);
    await useCases.completeOccurrence(routine.id);

    const details = await useCases.reopenOccurrence(routine.id);

    expect(details.doneToday).toBe(false);
    expect(checked(details)).toEqual([]);
    expect(await days(dailyActivity)).toEqual([MONDAY]);
  });

  it("R2 e RF-0011 CA-04: no dia seguinte a rotina recomeça desmarcada", async () => {
    const { useCases, setDay } = setup();
    const routine = await createMath(useCases);
    await useCases.completeOccurrence(routine.id);

    setDay(TUESDAY);
    const details = (await useCases.getRoutine(routine.id))!;

    expect(details.doneToday).toBe(false);
    expect(checked(details)).toEqual([]);
  });

  it("R6 e RF-0012 CA-04: fora dos dias configurados, a rotina aparece mas não pode ser concluída", async () => {
    const { useCases, dailyActivity } = setup(SATURDAY);
    const routine = await createMath(useCases);
    const [first] = (await useCases.getRoutine(routine.id))!.tasks;

    expect((await useCases.listRoutines())[0]).toMatchObject({ activeToday: false, doneToday: false });
    await expect(useCases.completeOccurrence(routine.id)).rejects.toThrow(new ValidationError("Esta rotina não é de hoje."));
    await expect(useCases.toggleRoutineTask(routine.id, first.task.id)).rejects.toBeInstanceOf(ValidationError);
    expect(await days(dailyActivity)).toEqual([]);
  });

  it("R7: excluir esconde a rotina, e desfazer a devolve com o estado do dia", async () => {
    const { useCases, dailyActivity } = setup();
    const routine = await createMath(useCases);
    await useCases.completeOccurrence(routine.id);

    await useCases.deleteRoutine(routine.id);
    expect(await useCases.listRoutines()).toEqual([]);
    expect(await useCases.getRoutine(routine.id)).toBeNull();
    // A sequência não muda ao excluir (protótipo 3.3).
    expect(await days(dailyActivity)).toEqual([MONDAY]);

    await useCases.restoreRoutine(routine.id);
    expect((await useCases.getRoutine(routine.id))?.doneToday).toBe(true);
  });

  it("a alça sobe a tarefa uma posição, e a nova ordem fica salva", async () => {
    const { useCases } = setup(SATURDAY);
    const routine = await createMath(useCases);

    const details = await useCases.moveRoutineTaskUp(routine.id, 2);
    expect(details.tasks.map((item) => item.task.title)).toEqual(["Revisar", "Anotar", "Resolver"]);

    const unchanged = await useCases.moveRoutineTaskUp(routine.id, 0);
    expect(unchanged.tasks.map((item) => item.task.title)).toEqual(["Revisar", "Anotar", "Resolver"]);
    expect((await useCases.getRoutine(routine.id))!.tasks.map((item) => item.task.position)).toEqual([0, 1, 2]);
  });

  it("#467: a versão dos dados muda a cada gravação e na virada do dia", () => {
    const tasks = new MemoryTaskDataSource();
    const { clock, setDay } = createClock();
    let writes = 1;
    const build = (source?: { current: () => number }) =>
      new RoutineUseCases(
        new MemoryRoutineDataSource(tasks),
        tasks,
        new MemoryDailyActivityDataSource(),
        clock,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        source,
      );
    const useCases = build({ current: () => writes });
    const first = useCases.dataVersion();
    expect(useCases.dataVersion()).toBe(first);
    writes = 2;
    const second = useCases.dataVersion();
    expect(second).not.toBe(first);
    setDay(TUESDAY);
    expect(useCases.dataVersion()).not.toBe(second);
    expect(build().dataVersion()).toBeUndefined();
  });

  describe("#504: adicionar tarefa direto na rotina (R12)", () => {
    it("entra no fim, desmarcada, com o nome sem espaços nas pontas, em qualquer dia", async () => {
      const { useCases, setDay } = setup();
      const routine = await createMath(useCases);
      setDay(SATURDAY);
      const details = await useCases.addRoutineTask(routine.id, "  Listar dúvidas ");
      expect(details.tasks.map(({ task }) => [task.title, task.position])).toEqual([
        ["Revisar", 0],
        ["Resolver", 1],
        ["Anotar", 2],
        ["Listar dúvidas", 3],
      ]);
      expect(details.routine.updatedAt).toBe(`${SATURDAY}T08:00:00-03:00`);
      expect((await useCases.listRoutines())[0].taskCount).toBe(4);
    });

    it("não muda a conclusão de hoje, as marcações nem a sequência", async () => {
      const { useCases, dailyActivity } = setup();
      const routine = await createMath(useCases);
      await useCases.completeOccurrence(routine.id);
      const details = await useCases.addRoutineTask(routine.id, "Nova");
      expect(details.doneToday).toBe(true);
      expect(checked(details)).toEqual(["Revisar", "Resolver", "Anotar"]);
      expect(await days(dailyActivity)).toEqual([MONDAY]);
    });

    it("#515: se a leitura depois da gravação falhar, avisa que a tarefa já foi gravada", async () => {
      const { useCases, routines } = setup();
      const routine = await createMath(useCases);
      jest.spyOn(routines, "listTaskChecks").mockRejectedValueOnce(new DataSourceError());

      const adding = useCases.addRoutineTask(routine.id, "Nova");
      await expect(adding).rejects.toBeInstanceOf(RoutineTaskAddedError);
      await expect(adding).rejects.toBeInstanceOf(DataSourceError);
      expect((await useCases.getRoutine(routine.id))!.tasks.map(({ task }) => task.title)).toEqual([
        "Revisar",
        "Resolver",
        "Anotar",
        "Nova",
      ]);
    });

    it("recusa nome vazio e rotina que não existe", async () => {
      const { useCases } = setup();
      const routine = await createMath(useCases);
      await expect(useCases.addRoutineTask(routine.id, "  ")).rejects.toThrow(new ValidationError("Dê um nome para a tarefa."));
      await expect(useCases.addRoutineTask("nada", "Nova")).rejects.toThrow(new ValidationError("Rotina não encontrada."));
      expect((await useCases.getRoutine(routine.id))!.tasks).toHaveLength(3);
    });
  });

  describe("#584: tirar uma tarefa da rotina e desfazer", () => {
    const titles = (details: RoutineDetails) => details.tasks.map(({ task }) => [task.title, task.position]);

    it("tira só a tarefa escolhida, mantém a ordem e a marcação de hoje das outras", async () => {
      const { useCases } = setup();
      const routine = await createMath(useCases);
      const before = (await useCases.getRoutine(routine.id))!;
      const [revisar, resolver, anotar] = before.tasks.map(({ task }) => task.id);
      await useCases.toggleRoutineTask(routine.id, revisar);
      await useCases.toggleRoutineTask(routine.id, anotar);
      const { details, removed } = await useCases.removeRoutineTask(routine.id, resolver);
      expect(details.tasks.map(({ task }) => task.title)).toEqual(["Revisar", "Anotar"]);
      expect(checked(details)).toEqual(["Revisar", "Anotar"]);
      expect(details.completedTaskCount).toBe(2);
      expect(details.taskCount).toBe(2);
      expect(removed).toMatchObject({ routineId: routine.id, index: 1, task: { id: resolver, title: "Resolver" } });
      expect(removed.checkedOn).toBeUndefined();
      expect((await useCases.listRoutines())[0].taskCount).toBe(2);
    });

    it("não muda a conclusão de hoje nem a sequência, e vale em qualquer dia", async () => {
      const { useCases, dailyActivity, setDay } = setup();
      const routine = await createMath(useCases);
      await useCases.completeOccurrence(routine.id);
      const first = (await useCases.getRoutine(routine.id))!.tasks[0].task.id;
      const { details } = await useCases.removeRoutineTask(routine.id, first);
      expect(details.doneToday).toBe(true);
      expect(await days(dailyActivity)).toEqual([MONDAY]);

      setDay(SATURDAY);
      const second = details.tasks[0].task.id;
      const later = await useCases.removeRoutineTask(routine.id, second);
      expect(later.details.tasks.map(({ task }) => task.title)).toEqual(["Anotar"]);
      expect(await days(dailyActivity)).toEqual([MONDAY]);
    });

    it("a rotina continua quando sai a última tarefa", async () => {
      const { useCases } = setup();
      const routine = await useCases.createRoutine({ title: "Leitura", days: [1], tasks: ["Ler"] });
      const only = (await useCases.getRoutine(routine.id))!.tasks[0].task.id;
      const { details } = await useCases.removeRoutineTask(routine.id, only);
      expect(details.tasks).toEqual([]);
      expect(await useCases.getRoutine(routine.id)).not.toBeNull();
      expect((await useCases.listRoutines()).map((item) => item.routine.title)).toEqual(["Leitura"]);
    });

    it("desfazer devolve a tarefa à mesma posição e com a marcação de hoje", async () => {
      const { useCases } = setup();
      const routine = await createMath(useCases);
      const resolver = (await useCases.getRoutine(routine.id))!.tasks[1].task.id;
      await useCases.toggleRoutineTask(routine.id, resolver);
      const { removed } = await useCases.removeRoutineTask(routine.id, resolver);
      expect(removed.checkedOn).toBe(MONDAY);
      const restored = await useCases.restoreRoutineTask(removed);
      expect(titles(restored)).toEqual([
        ["Revisar", 0],
        ["Resolver", 1],
        ["Anotar", 2],
      ]);
      expect(restored.tasks[1].task.id).toBe(resolver);
      expect(checked(restored)).toEqual(["Resolver"]);
      // Um segundo "Desfazer" não duplica a tarefa.
      expect((await useCases.restoreRoutineTask(removed)).tasks).toHaveLength(3);
    });

    it("devolve a tarefa e a marcação numa única gravação", async () => {
      const { useCases, routines } = setup();
      const routine = await createMath(useCases);
      const resolver = (await useCases.getRoutine(routine.id))!.tasks[1].task.id;
      await useCases.toggleRoutineTask(routine.id, resolver);
      const { removed } = await useCases.removeRoutineTask(routine.id, resolver);
      const update = jest.spyOn(routines, "update");
      const setCheck = jest.spyOn(routines, "setTaskCheck");
      await useCases.restoreRoutineTask(removed);
      expect(update).toHaveBeenCalledTimes(1);
      expect(update.mock.calls[0][1].checks).toEqual([{ taskId: resolver, date: LocalDate.parse(MONDAY) }]);
      expect(setCheck).not.toHaveBeenCalled();
    });

    it("se a leitura depois de remover falhar, a tarefa volta com a marcação e a falha é repassada", async () => {
      const { useCases, routines } = setup();
      const routine = await createMath(useCases);
      const resolver = (await useCases.getRoutine(routine.id))!.tasks[1].task.id;
      await useCases.toggleRoutineTask(routine.id, resolver);
      jest.spyOn(routines, "listCompletedDates").mockRejectedValueOnce(new Error("leitura"));
      await expect(useCases.removeRoutineTask(routine.id, resolver)).rejects.toThrow("leitura");
      const after = (await useCases.getRoutine(routine.id))!;
      expect(after.tasks.map(({ task }) => task.title)).toEqual(["Revisar", "Resolver", "Anotar"]);
      expect(checked(after)).toEqual(["Resolver"]);
    });

    it("se a leitura e a devolução falharem, o erro leva o retrato e o Desfazer ainda devolve a tarefa", async () => {
      const { useCases, routines } = setup();
      const routine = await createMath(useCases);
      const resolver = (await useCases.getRoutine(routine.id))!.tasks[1].task.id;
      await useCases.toggleRoutineTask(routine.id, resolver);
      jest.spyOn(routines, "listCompletedDates").mockRejectedValueOnce(new Error("leitura"));
      const update = routines.update.bind(routines);
      jest
        .spyOn(routines, "update")
        .mockImplementationOnce(update)
        .mockRejectedValueOnce(new Error("gravação"));
      const failure = await useCases.removeRoutineTask(routine.id, resolver).catch((error: unknown) => error);
      expect(failure).toBeInstanceOf(RoutineTaskRemovalError);
      const { removed } = failure as RoutineTaskRemovalError;
      expect(removed).toMatchObject({ index: 1, checkedOn: MONDAY, task: { id: resolver } });
      expect((await useCases.getRoutine(routine.id))!.tasks).toHaveLength(2);

      const restored = await useCases.restoreRoutineTask(removed);
      expect(restored.tasks.map(({ task }) => task.title)).toEqual(["Revisar", "Resolver", "Anotar"]);
      expect(checked(restored)).toEqual(["Resolver"]);
    });

    it("desfazer no dia seguinte devolve a tarefa desmarcada", async () => {
      const { useCases, setDay } = setup();
      const routine = await createMath(useCases);
      const revisar = (await useCases.getRoutine(routine.id))!.tasks[0].task.id;
      await useCases.toggleRoutineTask(routine.id, revisar);
      const { removed } = await useCases.removeRoutineTask(routine.id, revisar);
      setDay(TUESDAY);
      const restored = await useCases.restoreRoutineTask(removed);
      expect(restored.tasks.map(({ task }) => task.title)).toEqual(["Revisar", "Resolver", "Anotar"]);
      expect(checked(restored)).toEqual([]);
    });

    it("recusa tarefa ou rotina que não existe, sem mexer nas outras", async () => {
      const { useCases } = setup();
      const routine = await createMath(useCases);
      await expect(useCases.removeRoutineTask(routine.id, "nada")).rejects.toThrow(
        new ValidationError("Tarefa não encontrada nesta rotina."),
      );
      await expect(useCases.removeRoutineTask("nada", "id-2")).rejects.toThrow(new ValidationError("Rotina não encontrada."));
      expect((await useCases.getRoutine(routine.id))!.tasks).toHaveLength(3);
    });
  });

  describe("#501: horário da rotina", () => {
    it("cria com horário, troca, tira e recusa horário inválido", async () => {
      const { useCases } = setup();
      const routine = await useCases.createRoutine({ title: "Inglês", days: [1], startTime: " 07:30 ", tasks: [] });
      expect(routine.startTime).toBe("07:30");
      expect((await useCases.getRoutine(routine.id))!.routine.startTime).toBe("07:30");

      const base = { id: routine.id, title: "Inglês", days: [1], tasks: [] };
      expect((await useCases.updateRoutine({ ...base, startTime: "19:15" })).routine.startTime).toBe("19:15");
      const cleared = await useCases.updateRoutine({ ...base, startTime: null });
      expect(cleared.routine).not.toHaveProperty("startTime");
      expect((await useCases.listRoutines())[0].routine).not.toHaveProperty("startTime");

      for (const startTime of ["24:00", "7:30", "12:60", "meio-dia"]) {
        await expect(useCases.updateRoutine({ ...base, startTime })).rejects.toThrow(new ValidationError("Escolha um horário válido."));
      }
    });

    it("a cópia leva o horário", async () => {
      const { useCases } = setup();
      const routine = await useCases.createRoutine({ title: "Inglês", days: [1], startTime: "07:30", tasks: [] });
      expect((await useCases.duplicateRoutine(routine.id)).startTime).toBe("07:30");
    });
  });

  describe("#137: editar rotina (RF-0009, UC-0007)", () => {
    const draftsOf = (details: RoutineDetails) => details.tasks.map(({ task }) => ({ id: task.id, title: task.title }));

    it("altera os dados e as tarefas: renomeia, reordena, adiciona e remove", async () => {
      const { useCases, setDay } = setup();
      const routine = await createMath(useCases);
      const [revisar, resolver, anotar] = draftsOf((await useCases.getRoutine(routine.id))!);
      setDay(TUESDAY);

      const details = await useCases.updateRoutine({
        id: routine.id,
        title: "  Cálculo ",
        description: "Derivadas",
        icon: "science",
        days: [2, 4],
        tasks: [anotar, { ...revisar, title: "Revisar teoria" }, { title: "Listar dúvidas" }],
      });

      expect(details.routine).toMatchObject({
        title: "Cálculo",
        description: "Derivadas",
        icon: "science",
        days: [2, 4],
        createdAt: routine.createdAt,
        updatedAt: `${TUESDAY}T08:00:00-03:00`,
      });
      expect(details.tasks.map(({ task }) => [task.title, task.position])).toEqual([
        ["Anotar", 0],
        ["Revisar teoria", 1],
        ["Listar dúvidas", 2],
      ]);
      expect(details.tasks.some(({ task }) => task.id === resolver.id)).toBe(false);
      expect((await useCases.listRoutines())[0]).toMatchObject({ taskCount: 3, routine: { title: "Cálculo" } });
    });

    it("rotina concluída hoje continua concluída: a tarefa nova entra desmarcada e a sequência não muda", async () => {
      const { useCases, dailyActivity } = setup();
      const routine = await createMath(useCases);
      const before = await useCases.completeOccurrence(routine.id);
      const [revisar, resolver] = draftsOf(before);

      const details = await useCases.updateRoutine({
        id: routine.id,
        title: "Matemática",
        days: [1, 2, 3, 4, 5],
        tasks: [{ ...revisar, title: "Revisar tudo" }, resolver, { title: "Nova" }],
      });

      expect(details.doneToday).toBe(true);
      expect(checked(details)).toEqual(["Revisar tudo", "Resolver"]);
      expect(await days(dailyActivity)).toEqual([MONDAY]);
    });

    it("tirar o dia de hoje de uma rotina concluída mantém a conclusão de hoje", async () => {
      const { useCases } = setup();
      const routine = await createMath(useCases);
      const before = await useCases.completeOccurrence(routine.id);

      const details = await useCases.updateRoutine({ id: routine.id, title: "Matemática", days: [6], tasks: draftsOf(before) });

      expect(details).toMatchObject({ activeToday: false, doneToday: true });
    });

    it("#515: só remove as tarefas que o formulário conhecia; a gravada depois vai para o fim", async () => {
      const { useCases } = setup();
      const routine = await createMath(useCases);
      const opened = draftsOf((await useCases.getRoutine(routine.id))!);
      await useCases.addRoutineTask(routine.id, "Adicionada no detalhe");
      const [revisar, , anotar] = opened;

      const details = await useCases.updateRoutine({
        id: routine.id,
        title: "Matemática",
        days: [1, 2, 3, 4, 5],
        tasks: [anotar, revisar],
        knownTaskIds: opened.map((task) => task.id),
      });

      expect(details.tasks.map(({ task }) => [task.title, task.position])).toEqual([
        ["Anotar", 0],
        ["Revisar", 1],
        ["Adicionada no detalhe", 2],
      ]);
    });

    it("pode editar fora dos dias da rotina", async () => {
      const { useCases } = setup(SATURDAY);
      const routine = await createMath(useCases);

      const details = await useCases.updateRoutine({ id: routine.id, title: "Fim de semana", days: [0, 6], tasks: [] });

      expect(details).toMatchObject({ activeToday: true, taskCount: 0 });
    });

    it("recusa nome vazio, nenhum dia, tarefa de outra rotina e rotina inexistente, sem gravar nada", async () => {
      const { useCases } = setup();
      const routine = await createMath(useCases);
      const other = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: ["Ler"] });
      const [foreign] = draftsOf((await useCases.getRoutine(other.id))!);
      const base = { id: routine.id, title: "Matemática", days: [1], tasks: [] };

      await expect(useCases.updateRoutine({ ...base, title: " " })).rejects.toThrow(new ValidationError("Dê um nome para a rotina."));
      await expect(useCases.updateRoutine({ ...base, days: [] })).rejects.toThrow(new ValidationError("Escolha pelo menos um dia."));
      await expect(useCases.updateRoutine({ ...base, tasks: [foreign] })).rejects.toThrow(
        new ValidationError("Tarefa não encontrada nesta rotina."),
      );
      await expect(useCases.updateRoutine({ ...base, id: "nada" })).rejects.toThrow(new ValidationError("Rotina não encontrada."));
      expect((await useCases.getRoutine(routine.id))!.tasks).toHaveLength(3);
      expect((await useCases.getRoutine(other.id))!.tasks).toHaveLength(1);
    });
  });

  it("rotina inexistente: o detalhe é nulo e as ações avisam", async () => {
    const { useCases } = setup();
    expect(await useCases.getRoutine("nada")).toBeNull();
    await expect(useCases.completeOccurrence("nada")).rejects.toThrow(new ValidationError("Rotina não encontrada."));
  });

  it("issue #210: delega a inscrição de mudança de dia para o IDayChangeService", () => {
    const tasks = new MemoryTaskDataSource();
    const routines = new MemoryRoutineDataSource(tasks);
    const dailyActivity = new MemoryDailyActivityDataSource();
    const { clock } = createClock(MONDAY);
    let capturedListener: ((today: LocalDate) => void) | undefined;
    const unsubscribeSpy = jest.fn();
    const useCases = new RoutineUseCases(routines, tasks, dailyActivity, clock, undefined, {
      subscribe: (listener) => {
        capturedListener = listener;
        return unsubscribeSpy;
      },
    });
    const received: string[] = [];
    const unsubscribe = useCases.subscribeDayChange((today) => received.push(today.toString()));

    capturedListener?.(LocalDate.parse(TUESDAY));
    expect(received).toEqual([TUESDAY]);

    unsubscribe();
    expect(unsubscribeSpy).toHaveBeenCalledTimes(1);
  });
});

describe("RoutineUseCases com categorias persistidas (issue #212)", () => {
  const setupWithCategories = () => {
    const tasks = new MemoryTaskDataSource();
    const routines = new MemoryRoutineDataSource(tasks);
    const categories = new MemoryCategoryDataSource(tasks, routines);
    const { clock } = createClock();
    let seq = 0;
    const useCases = new RoutineUseCases(
      routines,
      tasks,
      new MemoryDailyActivityDataSource(),
      clock,
      () => `id-${++seq}`,
      undefined,
      undefined,
      categories,
    );
    return { useCases, categories };
  };

  it("aceita como ícone o geral e as categorias criadas pelo estudante", async () => {
    const { useCases, categories } = setupWithCategories();
    await categories.create(createCategoryFixture({ id: "c-1", name: "Física" }), "fisica");

    const general = await useCases.createRoutine({ title: "Geral", days: [1], tasks: [] });
    const custom = await useCases.createRoutine({ title: "Física", icon: "c-1", days: [1], tasks: [] });

    expect(general.icon).toBe("general");
    expect(custom.icon).toBe("c-1");
  });

  it("recusa ícone que não é categoria existente ao criar e ao editar", async () => {
    const { useCases } = setupWithCategories();
    const routine = await useCases.createRoutine({ title: "Música", icon: "music", days: [1], tasks: [] });

    await expect(useCases.createRoutine({ title: "X", icon: "inexistente", days: [1], tasks: [] })).rejects.toThrow(
      "Ícone de rotina inválido.",
    );
    await expect(
      useCases.updateRoutine({ id: routine.id, title: "Música", icon: "inexistente", days: [1], tasks: [] }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect((await useCases.getRoutine(routine.id))?.routine.icon).toBe("music");
  });

  it("recusa o ícone de uma categoria que o estudante excluiu", async () => {
    const { useCases, categories } = setupWithCategories();
    await categories.delete("music", "2026-11-16T08:00:00-03:00");

    await expect(useCases.createRoutine({ title: "Violão", icon: "music", days: [1], tasks: [] })).rejects.toThrow(
      "Ícone de rotina inválido.",
    );
  });

  it("sem o DataSource de categorias, só aceita as padrão e o geral, como antes", async () => {
    const { useCases } = setup();

    await expect(useCases.createRoutine({ title: "X", icon: "music", days: [1], tasks: [] })).resolves.toMatchObject({
      icon: "music",
    });
    await expect(useCases.createRoutine({ title: "X", icon: "c-1", days: [1], tasks: [] })).rejects.toThrow(
      "Ícone de rotina inválido.",
    );
    expect((await useCases.listCategories()).map((cat) => cat.id)).toEqual([
      "mathematics",
      "reading",
      "languages",
      "science",
      "programming",
      "music",
    ]);
  });

  it("listCategories retorna as categorias salvas no DataSource (issue #213)", async () => {
    const { useCases, categories } = setupWithCategories();
    await categories.create(createCategoryFixture({ id: "c-1", name: "Física", icon: "rocket" }), "fisica");
    await categories.delete("music", "2026-11-16T08:00:00-03:00");

    expect((await useCases.listCategories()).map((cat) => cat.id)).toEqual([
      "mathematics",
      "reading",
      "languages",
      "science",
      "programming",
      "c-1",
    ]);
  });

  it("#498: getRoutine preenche week com os dias concluídos da semana atual e ignora semanas anteriores", async () => {
    const { useCases, setDay } = setup("2026-11-13"); // sexta da semana anterior
    const routine = await createMath(useCases);
    await useCases.completeOccurrence(routine.id);

    setDay(MONDAY); // 2026-11-16
    await useCases.completeOccurrence(routine.id);

    setDay("2026-11-18"); // quarta da mesma semana
    const details = await useCases.getRoutine(routine.id);

    expect(details?.week).toHaveLength(7);
    expect(details?.week.map((day) => day.date.toString())).toEqual([
      "2026-11-16",
      "2026-11-17",
      "2026-11-18",
      "2026-11-19",
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
    ]);
    expect(details?.week.map((day) => day.completed)).toEqual([true, false, false, false, false, false, false]);
    expect(details?.week[2].isToday).toBe(true);
  });

  it("#497: setPinned fixa e desafixa uma rotina existente e rejeita rotina inexistente ou excluída", async () => {
    const { useCases } = setup();
    const created = await createMath(useCases);
    expect(created.pinned).toBe(false);

    const pinned = await useCases.setPinned(created.id, true);
    expect(pinned.pinned).toBe(true);
    expect((await useCases.listRoutines())[0].routine.pinned).toBe(true);

    const unpinned = await useCases.setPinned(created.id, false);
    expect(unpinned.pinned).toBe(false);
    expect((await useCases.listRoutines())[0].routine.pinned).toBe(false);

    await expect(useCases.setPinned("inexistente", true)).rejects.toBeInstanceOf(ValidationError);

    await useCases.deleteRoutine(created.id);
    await expect(useCases.setPinned(created.id, true)).rejects.toBeInstanceOf(ValidationError);
  });

  it("#496: duplicateRoutine copia nome com sufixo, descrição, ícone, dias e tarefas sem levar marcações nem conclusão de hoje", async () => {
    const { useCases } = setup();
    const original = await useCases.createRoutine({
      title: "Matemática",
      description: "Bloco da manhã",
      icon: "mathematics",
      days: [1, 3, 5],
      tasks: ["Revisar", "Resolver", "Anotar"],
    });
    await useCases.completeOccurrence(original.id);

    const copy = await useCases.duplicateRoutine(original.id);
    expect(copy.id).not.toBe(original.id);
    expect(copy).toMatchObject({
      title: "Matemática (cópia)",
      description: "Bloco da manhã",
      icon: "mathematics",
      days: [1, 3, 5],
    });

    const copyDetails = await useCases.getRoutine(copy.id);
    expect(copyDetails?.doneToday).toBe(false);
    expect(copyDetails?.tasks.map((item) => ({ title: item.task.title, checkedToday: item.checkedToday }))).toEqual([
      { title: "Revisar", checkedToday: false },
      { title: "Resolver", checkedToday: false },
      { title: "Anotar", checkedToday: false },
    ]);

    await expect(useCases.duplicateRoutine("inexistente")).rejects.toThrow(new ValidationError("Rotina não encontrada."));
  });
});

describe("lembrete da rotina (#501)", () => {
  const setupWithNotifications = (status: "granted" | "denied" | "undetermined" = "granted") => {
    const tasks = new MemoryTaskDataSource();
    const routines = new MemoryRoutineDataSource(tasks);
    const notifications = new FakeNotificationService(status);
    const { clock, setDay } = createClock();
    let seq = 0;
    const useCases = new RoutineUseCases(
      routines,
      tasks,
      new MemoryDailyActivityDataSource(),
      clock,
      () => `id-${++seq}`,
      undefined,
      undefined,
      undefined,
      undefined,
      notifications,
    );
    return { useCases, notifications, setDay };
  };
  const scheduledIds = async (notifications: FakeNotificationService) =>
    (await notifications.listScheduled()).map((item) => item.id).sort();

  it("agenda os dias da semana seguinte ao criar com lembrete e leva ao detalhe da rotina", async () => {
    const { useCases, notifications } = setupWithNotifications();
    await useCases.createRoutine({ title: "Inglês", days: [1, 3], startTime: "19:30", reminder: true, tasks: [] });
    await useCases.reconcileRoutineReminders();

    expect(await scheduledIds(notifications)).toEqual([
      "routine-reminder:id-1:2026-11-16",
      "routine-reminder:id-1:2026-11-18",
    ]);
    const [first] = await notifications.listScheduled();
    expect(first.triggerAt).toBe("2026-11-16T19:30:00-03:00");
    expect(first.body).toBe("Inglês começa às 19:30. Bons estudos!");
    expect(first.data).toEqual({ route: "/routine-details", routineId: "id-1" });
  });

  it("editar o horário troca o disparo; desligar o lembrete ou tirar o horário cancela", async () => {
    const { useCases, notifications } = setupWithNotifications();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], startTime: "19:30", reminder: true, tasks: [] });
    const base = { id: routine.id, title: "Inglês", days: [1], tasks: [] };

    await useCases.updateRoutine({ ...base, startTime: "20:00", reminder: true });
    await useCases.reconcileRoutineReminders();
    expect((await notifications.listScheduled())[0].triggerAt).toBe("2026-11-16T20:00:00-03:00");

    await useCases.updateRoutine({ ...base, startTime: "20:00", reminder: false });
    await useCases.reconcileRoutineReminders();
    expect(await scheduledIds(notifications)).toEqual([]);

    await useCases.updateRoutine({ ...base, startTime: null, reminder: true });
    expect((await useCases.getRoutine(routine.id))?.routine.reminder).toBeUndefined();
  });

  it("excluir cancela, desfazer agenda de novo; concluir hoje tira só o de hoje", async () => {
    const { useCases, notifications } = setupWithNotifications();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1, 2], startTime: "19:30", reminder: true, tasks: [] });

    await useCases.deleteRoutine(routine.id);
    await useCases.reconcileRoutineReminders();
    expect(await scheduledIds(notifications)).toEqual([]);

    await useCases.restoreRoutine(routine.id);
    await useCases.reconcileRoutineReminders();
    expect(await scheduledIds(notifications)).toHaveLength(2);

    await useCases.completeOccurrence(routine.id);
    await useCases.reconcileRoutineReminders();
    expect(await scheduledIds(notifications)).toEqual([`routine-reminder:${routine.id}:2026-11-17`]);

    await useCases.reopenOccurrence(routine.id);
    await useCases.reconcileRoutineReminders();
    expect(await scheduledIds(notifications)).toHaveLength(2);
  });

  it("não mexe nos lembretes de tarefas nem agenda sem a permissão concedida", async () => {
    const { useCases, notifications } = setupWithNotifications("denied");
    await useCases.createRoutine({ title: "Inglês", days: [1], startTime: "19:30", reminder: true, tasks: [] });
    await useCases.reconcileRoutineReminders();
    expect(await scheduledIds(notifications)).toEqual([]);

    notifications.setPermissionStatus("granted");
    await notifications.schedule({ id: "task-reminder:t-1", title: "T", body: "B", triggerAt: "2026-11-16T10:00:00-03:00" });
    await useCases.reconcileRoutineReminders();
    expect(await scheduledIds(notifications)).toEqual(["routine-reminder:id-1:2026-11-16", "task-reminder:t-1"]);
  });

  it("ensureReminderPermission pede só quando ainda não foi decidida", async () => {
    const undecided = setupWithNotifications("undetermined");
    expect(await undecided.useCases.ensureReminderPermission()).toBe("granted");

    const denied = setupWithNotifications("denied");
    expect(await denied.useCases.ensureReminderPermission()).toBe("denied");
  });
});
