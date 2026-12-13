import { createTaskFixture } from "@/model/__fixtures__/task.fixture";
import {
  TASK_CATEGORY_IDS,
  buildTaskReminderId,
  filterAndSortTasks,
  getTaskReminderTriggerAt,
  isTaskCategoryId,
  isTaskReminderId,
  listUpcomingTasks,
} from "@/model/entities/task";

describe("Entidade Task", () => {
  describe("filterAndSortTasks", () => {
    it("filtra por status e mantém fixadas no topo preservando ordem relativa", () => {
      const a = createTaskFixture({ id: "a", completed: false, pinned: false });
      const b = createTaskFixture({ id: "b", completed: true, pinned: false });
      const c = createTaskFixture({ id: "c", completed: false, pinned: true });

      expect(filterAndSortTasks([a, b, c], "all").map((item) => item.id)).toEqual(["c", "a", "b"]);
      expect(filterAndSortTasks([a, b, c], "pending").map((item) => item.id)).toEqual(["c", "a"]);
      expect(filterAndSortTasks([a, b, c], "completed").map((item) => item.id)).toEqual(["b"]);
    });

    it("#405: pendentes por data e horário (sem data no fim), concluídas por último, das mais recentes", () => {
      const noDate = { startDate: undefined, startTime: undefined };
      const tasks = [
        createTaskFixture({ id: "sem-data", completed: false, pinned: false, ...noDate }),
        createTaskFixture({ id: "dia-20-tarde", completed: false, pinned: false, startDate: "20/12/2026", startTime: "14:00" }),
        createTaskFixture({ id: "dia-20-sem-hora", completed: false, pinned: false, startDate: "20/12/2026", startTime: undefined }),
        createTaskFixture({ id: "dia-20-manha", completed: false, pinned: false, startDate: "20/12/2026", startTime: "08:00" }),
        createTaskFixture({ id: "dia-03-ano-seguinte", completed: false, pinned: false, startDate: "03/01/2027", startTime: "08:00" }),
        createTaskFixture({ id: "feita-antes", completed: true, pinned: false, updatedAt: "2026-12-01T10:00:00.000Z" }),
        createTaskFixture({ id: "feita-depois", completed: true, pinned: false, updatedAt: "2026-12-09T10:00:00.000Z" }),
        createTaskFixture({ id: "fixada-sem-data", completed: false, pinned: true, ...noDate }),
      ];

      expect(filterAndSortTasks(tasks, "all").map((item) => item.id)).toEqual([
        "fixada-sem-data",
        "dia-20-manha",
        "dia-20-tarde",
        "dia-20-sem-hora",
        "dia-03-ano-seguinte",
        "sem-data",
        "feita-depois",
        "feita-antes",
      ]);
      expect(filterAndSortTasks(tasks, "completed").map((item) => item.id)).toEqual(["feita-depois", "feita-antes"]);
    });
  });

  describe("categorias (tarefas.md, T3)", () => {
    it("reconhece só os ids de categoria do domínio", () => {
      expect(TASK_CATEGORY_IDS).toEqual(["mathematics", "reading", "languages", "science", "programming", "music"]);
      expect(isTaskCategoryId("programming")).toBe(true);
      expect(isTaskCategoryId("programacao")).toBe(false);
      expect(isTaskCategoryId("code")).toBe(false);
    });
  });

  describe("lembretes de tarefa agendada (RN-0011)", () => {
    const referenceIso = "2026-11-15T09:00:00-03:00";

    it("gera e reconhece o identificador determinístico task-reminder:<id>", () => {
      expect(buildTaskReminderId("t-42")).toBe("task-reminder:t-42");
      expect(isTaskReminderId("task-reminder:t-42")).toBe(true);
      expect(isTaskReminderId("task-reminder:")).toBe(false);
      expect(isTaskReminderId("focus-cycle-end")).toBe(false);
    });

    it("calcula o instante ISO com fuso para tarefa avulsa pendente com início futuro", () => {
      const task = createTaskFixture({
        id: "t-1",
        startDate: "15/11/2026",
        startTime: "14:30",
        completed: false,
      });

      expect(getTaskReminderTriggerAt(task, referenceIso)).toBe("2026-11-15T14:30:00-03:00");
    });

    it("retorna null para tarefa sem data/hora, concluída, de rotina ou com horário no passado", () => {
      expect(
        getTaskReminderTriggerAt(
          createTaskFixture({ startDate: "15/11/2026", startTime: undefined }),
          referenceIso,
        ),
      ).toBeNull();
      expect(
        getTaskReminderTriggerAt(
          createTaskFixture({ startDate: undefined, startTime: "14:30" }),
          referenceIso,
        ),
      ).toBeNull();
      expect(
        getTaskReminderTriggerAt(
          createTaskFixture({ startDate: "15/11/2026", startTime: "14:30", completed: true }),
          referenceIso,
        ),
      ).toBeNull();
      expect(
        getTaskReminderTriggerAt(
          createTaskFixture({ startDate: "15/11/2026", startTime: "14:30", routineId: "r-1", position: 0 }),
          referenceIso,
        ),
      ).toBeNull();
      expect(
        getTaskReminderTriggerAt(
          createTaskFixture({ startDate: "15/11/2026", startTime: "09:00" }),
          referenceIso,
        ),
      ).toBeNull();
      expect(
        getTaskReminderTriggerAt(
          createTaskFixture({ startDate: "15/11/2026", startTime: "08:59" }),
          referenceIso,
        ),
      ).toBeNull();
    });
  });
});

const NOW = "2026-12-03T14:30:20-03:00";

const task = (id: string, startDate?: string, startTime?: string, extra: Parameters<typeof createTaskFixture>[0] = {}) =>
  createTaskFixture({ id, startDate, startTime, ...extra });

const ids = (tasks: readonly { id: string }[]) => tasks.map((item) => item.id);

describe("listUpcomingTasks (issue #282)", () => {
  it("ordena por data e horário, com a de hoje sem horário antes das de amanhã", () => {
    const tasks = [
      task("amanha-cedo", "04/12/2026", "07:00"),
      task("hoje-sem-horario", "03/12/2026"),
      task("hoje-noite", "03/12/2026", "21:00"),
      task("hoje-tarde", "03/12/2026", "15:00"),
      task("semana-que-vem", "10/12/2026", "08:00"),
    ];

    expect(ids(listUpcomingTasks(tasks, NOW))).toEqual([
      "hoje-tarde",
      "hoje-noite",
      "hoje-sem-horario",
      "amanha-cedo",
      "semana-que-vem",
    ]);
  });

  it("tira as de horário já passado, inclusive a do minuto atual, e as de dias anteriores", () => {
    const tasks = [
      task("passou", "03/12/2026", "09:00"),
      task("agora", "03/12/2026", "14:30"),
      task("proximo-minuto", "03/12/2026", "14:31"),
      task("ontem", "02/12/2026", "23:00"),
      task("ontem-sem-horario", "02/12/2026"),
    ];

    expect(ids(listUpcomingTasks(tasks, NOW))).toEqual(["proximo-minuto"]);
  });

  it("tira as sem data, as concluídas, as de rotina e as de data ou horário inválidos", () => {
    const tasks = [
      task("sem-data", undefined, undefined),
      task("concluida", "04/12/2026", "08:00", { completed: true }),
      task("de-rotina", "04/12/2026", "08:00", { routineId: "r-1" }),
      task("data-invalida", "31/02/2026", "08:00"),
      task("horario-invalido", "04/12/2026", "25:00"),
      task("valida", "05/12/2026"),
    ];

    expect(ids(listUpcomingTasks(tasks, NOW))).toEqual(["valida"]);
  });

  it("mantém a ordem recebida nos empates e devolve vazio sem próximas", () => {
    const tasks = [task("b", "04/12/2026", "08:00"), task("a", "04/12/2026", "08:00")];

    expect(ids(listUpcomingTasks(tasks, NOW))).toEqual(["b", "a"]);
    expect(listUpcomingTasks([task("passou", "01/12/2026")], NOW)).toEqual([]);
    expect(listUpcomingTasks(tasks, "instante inválido")).toEqual([]);
  });
});
