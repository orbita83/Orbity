import { MemoryAchievementDataSource } from "@/infra/datasources/memoryAchievementDataSource";
import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryFocusSessionDataSource } from "@/infra/datasources/memoryFocusSessionDataSource";
import { MemoryRoutineDataSource } from "@/infra/datasources/memoryRoutineDataSource";
import { MemoryStarDataSource } from "@/infra/datasources/memoryStarDataSource";
import { MemoryTaskDataSource } from "@/infra/datasources/memoryTaskDataSource";
import { MemoryAchievementEvents } from "@/infra/services/memoryAchievementEvents";
import { createFocusSessionFixture } from "@/model/__fixtures__/focusSession.fixture";
import { createTaskFixture } from "@/model/__fixtures__/task.fixture";
import { ACHIEVEMENT_CATALOG, type AchievementDefinition } from "@/model/entities/achievement";
import { endFocusSession } from "@/model/entities/focusSession";
import { LocalDate } from "@/model/entities/localDate";
import { achievementStarEventKey } from "@/model/entities/star";
import type { IClockService } from "@/model/services/iClockService";
import { SilentSoundService } from "@/infra/services/silentSoundService";
import { AchievementUseCases } from "@/usecase/achievementUseCases";

class FakeClock implements IClockService {
  constructor(
    public today = "2026-12-01",
    public time = "15:00:00",
  ) {}

  now(): string {
    return `${this.today}T${this.time}-03:00`;
  }

  todayLocal(): LocalDate {
    return LocalDate.parse(this.today);
  }
}

const setup = (catalog: readonly AchievementDefinition[] = ACHIEVEMENT_CATALOG) => {
  const tasks = new MemoryTaskDataSource();
  const deps = {
    achievements: new MemoryAchievementDataSource(),
    stars: new MemoryStarDataSource(),
    tasks,
    routines: new MemoryRoutineDataSource(tasks),
    focusSessions: new MemoryFocusSessionDataSource(),
    dailyActivity: new MemoryDailyActivityDataSource(),
    clock: new FakeClock(),
    events: new MemoryAchievementEvents(),
    sound: new SilentSoundService(),
  };
  const useCases = new AchievementUseCases(
    deps.achievements,
    deps.stars,
    deps.tasks,
    deps.routines,
    deps.focusSessions,
    deps.dailyActivity,
    deps.clock,
    deps.events,
    catalog,
    deps.sound,
  );
  return { ...deps, useCases };
};

let taskSequence = 0;
const completeTasks = async (tasks: MemoryTaskDataSource, count: number) => {
  for (let index = 0; index < count; index += 1) {
    taskSequence += 1;
    await tasks.create(createTaskFixture({ id: `t-${taskSequence}`, completed: true }));
  }
};

const TASK_AT = "2026-12-01T15:00:00-03:00";
const ids = (list: readonly AchievementDefinition[]) => list.map((definition) => definition.id);

describe("AchievementUseCases", () => {
  it("D1: concluir a primeira tarefa libera a conquista na hora e avisa; as estrelas ficam para coletar", async () => {
    const { useCases, tasks, stars, events } = setup();
    const listener = jest.fn();
    events.subscribe(listener);
    await completeTasks(tasks, 1);

    const unlocked = await useCases.checkAfterAction({ kind: "task", at: TASK_AT });

    expect(ids(unlocked)).toEqual(["first-task"]);
    expect(listener).toHaveBeenCalledWith(unlocked);
    expect(await stars.countAll()).toBe(0);
    const firstTask = (await useCases.listAchievements()).find((item) => item.definition.id === "first-task");
    expect(firstTask).toMatchObject({ unlocked: true, collected: 0 });
  });

  it("RN-0005 CA-02: verificar de novo não registra outra vez", async () => {
    const { useCases, tasks } = setup();
    await completeTasks(tasks, 1);
    await useCases.checkAfterAction({ kind: "task", at: TASK_AT });

    expect(await useCases.checkAfterAction({ kind: "activity", at: TASK_AT })).toEqual([]);
    expect(await useCases.getUnlockedCount()).toBe(1);
  });

  describe("som de conquista desbloqueada (#376)", () => {
    it("toca uma vez só quando a ação libera várias conquistas", async () => {
      const { useCases, tasks, sound } = setup();
      await completeTasks(tasks, 10);

      const unlocked = await useCases.checkAfterAction({ kind: "task", at: TASK_AT });

      expect(unlocked.length).toBeGreaterThan(1);
      expect(sound.played).toEqual(["achievement"]);
    });

    it("não toca quando a verificação não libera nada", async () => {
      const { useCases, tasks, sound } = setup();
      await useCases.checkAfterAction({ kind: "activity", at: TASK_AT });
      expect(sound.played).toEqual([]);

      await completeTasks(tasks, 1);
      await useCases.checkAfterAction({ kind: "task", at: TASK_AT });
      await useCases.checkAfterAction({ kind: "activity", at: TASK_AT });

      expect(sound.played).toEqual(["achievement"]);
    });

    it("a sincronização na abertura do app é silenciosa", async () => {
      const { useCases, tasks, sound } = setup();
      await completeTasks(tasks, 1);

      await useCases.syncSilently();

      expect(await useCases.getUnlockedCount()).toBe(1);
      expect(sound.played).toEqual([]);
    });
  });

  describe("coleta de estrelas (ODS 1.4)", () => {
    it("credita o valor da conquista, uma estrela por unidade, e toca o som", async () => {
      const { useCases, tasks, stars, sound } = setup();
      await completeTasks(tasks, 10);
      await useCases.checkAfterAction({ kind: "task", at: TASK_AT });

      expect(await useCases.collectStars("tasks-10")).toBe(2);

      expect((await stars.listAll()).map((star) => star.eventKey)).toEqual([
        achievementStarEventKey("tasks-10"),
        achievementStarEventKey("tasks-10", 2),
      ]);
      expect(sound.played).toEqual(["achievement", "coin"]);
      const item = (await useCases.listAchievements()).find((entry) => entry.definition.id === "tasks-10");
      expect(item).toMatchObject({ collected: 2 });
    });

    it("RF-0017 CA-04: coletar de novo não credita em dobro nem toca o som", async () => {
      const { useCases, tasks, stars, sound } = setup();
      await completeTasks(tasks, 1);
      await useCases.checkAfterAction({ kind: "task", at: TASK_AT });
      await useCases.collectStars("first-task");

      expect(await useCases.collectStars("first-task")).toBe(0);
      expect(await stars.countAll()).toBe(1);
      expect(sound.played).toEqual(["achievement", "coin"]);
    });

    it("não coleta conquista bloqueada", async () => {
      const { useCases, stars } = setup();

      expect(await useCases.collectStars("streak-30")).toBe(0);
      expect(await stars.countAll()).toBe(0);
    });

    it("quem já tinha a estrela automática da versão anterior coleta só o restante", async () => {
      const { useCases, achievements, stars } = setup();
      await achievements.unlockIfNew({
        achievementId: "streak-7",
        unlockedAt: "2026-11-30T10:00:00-03:00",
        unlockedDate: LocalDate.parse("2026-11-30"),
      });
      await stars.awardIfNew({
        id: "star-achievement-streak-7",
        sourceType: "achievement",
        eventKey: achievementStarEventKey("streak-7"),
        earnedDate: LocalDate.parse("2026-11-30"),
        createdAt: "2026-11-30T10:00:00-03:00",
      });

      const before = (await useCases.listAchievements()).find((item) => item.definition.id === "streak-7");
      expect(before).toMatchObject({ collected: 1 });
      expect(await useCases.collectStars("streak-7")).toBe(1);
      expect(await stars.countAll()).toBe(2);
    });

    it("Coletar tudo junta as pendentes e pode liberar a conquista de estrelas", async () => {
      const { useCases, tasks, stars } = setup();
      // 10 tarefas liberam first-task (1) e tasks-10 (2); 2 estrelas de sequência completam as 5.
      await completeTasks(tasks, 10);
      for (const day of ["2026-11-30", "2026-12-01"]) {
        await stars.awardIfNew({
          id: `s-${day}`,
          sourceType: "streak",
          eventKey: `streak:${day}`,
          earnedDate: LocalDate.parse(day),
          createdAt: `${day}T10:00:00-03:00`,
        });
      }
      await useCases.checkAfterAction({ kind: "task", at: TASK_AT });

      expect(await useCases.collectAllStars()).toBe(3);

      expect(await stars.countAll()).toBe(5);
      const list = await useCases.listAchievements();
      expect(list.find((item) => item.definition.id === "stars-5")).toMatchObject({ unlocked: true, collected: 0 });
    });
  });

  it("D6: o laço termina numa passada, mesmo com um catálogo longo", async () => {
    const chain: AchievementDefinition[] = Array.from({ length: 30 }, (_, index) => ({
      id: `chain-${index}`,
      title: `Elo ${index}`,
      criterion: "Teste",
      metric: "stars",
      target: index,
      icon: "star",
      hidden: false,
      reward: 1,
    }));
    const { useCases, stars } = setup(chain);

    const unlocked = await useCases.checkAfterAction({ kind: "activity", at: TASK_AT });

    expect(unlocked).toHaveLength(1);
    expect(await stars.countAll()).toBe(0);
  });

  it("D4: syncSilently libera o progresso antigo sem avisar", async () => {
    const { useCases, tasks, events } = setup();
    const listener = jest.fn();
    events.subscribe(listener);
    await completeTasks(tasks, 12);

    await useCases.syncSilently();

    expect(listener).not.toHaveBeenCalled();
    expect(await useCases.getUnlockedCount()).toBe(2);
  });

  it("D7: uma conquista registrada sem estrela fica pendente para coletar, sem crédito automático", async () => {
    const { useCases, achievements, stars } = setup();
    await achievements.unlockIfNew({
      achievementId: "first-task",
      unlockedAt: "2026-11-30T10:00:00-03:00",
      unlockedDate: LocalDate.parse("2026-11-30"),
    });

    await useCases.syncSilently();

    expect(await stars.countAll()).toBe(0);
    const item = (await useCases.listAchievements()).find((entry) => entry.definition.id === "first-task");
    expect(item).toMatchObject({ unlocked: true, collected: 0 });
  });

  it("D8: reabrir uma tarefa não retira a conquista", async () => {
    const { useCases, tasks } = setup();
    await tasks.create(createTaskFixture({ id: "t-reopen", completed: true }));
    await useCases.checkAfterAction({ kind: "task", at: TASK_AT });
    await tasks.update(createTaskFixture({ id: "t-reopen", completed: false }));

    const list = await useCases.listAchievements();
    expect(list.find((item) => item.definition.id === "first-task")).toMatchObject({ unlocked: true, current: 1 });
  });

  it("D9: uma falha na verificação devolve [] em vez de lançar", async () => {
    const { useCases, tasks } = setup();
    jest.spyOn(tasks, "listAll").mockRejectedValueOnce(new Error("falha"));

    await expect(useCases.checkAfterAction({ kind: "task", at: TASK_AT })).resolves.toEqual([]);
  });

  it("listAchievements mostra o progresso limitado ao alvo e a data de desbloqueio", async () => {
    const { useCases, tasks } = setup();
    await completeTasks(tasks, 3);
    await useCases.checkAfterAction({ kind: "task", at: TASK_AT });

    const list = await useCases.listAchievements();
    expect(list).toHaveLength(ACHIEVEMENT_CATALOG.length);
    expect(list.find((item) => item.definition.id === "first-task")).toMatchObject({
      unlocked: true,
      current: 1,
      unlockedDate: LocalDate.parse("2026-12-01"),
    });
    expect(list.find((item) => item.definition.id === "tasks-10")).toMatchObject({ unlocked: false, current: 3 });
  });

  describe("secretas (D13 e D14)", () => {
    it("Coruja do cosmos: concluir uma tarefa de madrugada", async () => {
      const { useCases, tasks } = setup();
      await completeTasks(tasks, 1);
      const unlocked = await useCases.checkAfterAction({ kind: "task", at: "2026-12-01T01:40:00-03:00" });
      expect(ids(unlocked)).toContain("night-owl");
      expect(ids(unlocked)).not.toContain("early-light");
    });

    it("Primeira luz: concluir uma tarefa entre 5h e 7h", async () => {
      const { useCases, tasks } = setup();
      await completeTasks(tasks, 1);
      const unlocked = await useCases.checkAfterAction({ kind: "task", at: "2026-12-01T06:20:00-03:00" });
      expect(ids(unlocked)).toContain("early-light");
    });

    it("o horário só conta em conclusão de tarefa", async () => {
      const { useCases } = setup();
      const unlocked = await useCases.checkAfterAction({ kind: "routine", at: "2026-12-01T01:40:00-03:00" });
      expect(ids(unlocked)).not.toContain("night-owl");
    });

    it("Maratona de estudos: 5 tarefas concluídas no mesmo dia", async () => {
      const { useCases, tasks } = setup();
      const found: string[] = [];
      for (let index = 0; index < 5; index += 1) {
        await completeTasks(tasks, 1);
        found.push(...ids(await useCases.checkAfterAction({ kind: "task", at: TASK_AT })));
      }
      expect(found).toContain("marathon");
    });

    it("De volta à órbita: voltar depois de 7 dias sem estudo", async () => {
      const { useCases, dailyActivity } = setup();
      await dailyActivity.recordDay(LocalDate.parse("2026-11-20"));
      await dailyActivity.recordDay(LocalDate.parse("2026-12-01"));

      const unlocked = await useCases.checkAfterAction({ kind: "activity", at: TASK_AT });
      expect(ids(unlocked)).toContain("comeback");
    });

    it("Foco profundo: sessão encerrada com 4 ciclos inteiros", async () => {
      const { useCases, focusSessions } = setup();
      await focusSessions.save(
        endFocusSession(createFocusSessionFixture({ id: "s-1", completedFocusCycles: 4 }), "2026-12-01T16:00:00-03:00"),
      );

      const unlocked = await useCases.checkAfterAction({ kind: "focus", at: "2026-12-01T16:00:00-03:00" });
      expect(ids(unlocked)).toEqual(expect.arrayContaining(["first-focus", "deep-focus"]));
    });
  });
});
