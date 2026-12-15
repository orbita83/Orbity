import {
  ACHIEVEMENT_CATALOG,
  countComebacks,
  emptyAchievementMetrics,
  findNewlyReached,
  localHourOf,
  selectFeaturedAchievement,
  type AchievementProgress,
} from "@/model/entities/achievement";
import { LocalDate } from "@/model/entities/localDate";

const days = (...values: string[]) => values.map((value) => LocalDate.parse(value));

describe("catálogo de conquistas", () => {
  it("tem ids únicos, alvos positivos e 5 secretas", () => {
    const ids = ACHIEVEMENT_CATALOG.map((definition) => definition.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ACHIEVEMENT_CATALOG.every((definition) => definition.target > 0)).toBe(true);
    expect(ACHIEVEMENT_CATALOG.filter((definition) => definition.hidden).map((definition) => definition.id)).toEqual([
      "night-owl",
      "early-light",
      "marathon",
      "comeback",
      "deep-focus",
    ]);
  });
});

describe("findNewlyReached", () => {
  it("RN-0005 CA-01/CA-02: só devolve as que atingiram o alvo e ainda não foram registradas", () => {
    const metrics = { ...emptyAchievementMetrics(), completedTasks: 10 };

    const reached = findNewlyReached(ACHIEVEMENT_CATALOG, metrics, new Set(["first-task"]));

    expect(reached.map((definition) => definition.id)).toEqual(["tasks-10"]);
  });

  it("não devolve nada abaixo do alvo", () => {
    const metrics = { ...emptyAchievementMetrics(), completedTasks: 9, currentStreak: 2 };
    expect(findNewlyReached(ACHIEVEMENT_CATALOG, metrics, new Set(["first-task"]))).toEqual([]);
  });
});

describe("localHourOf", () => {
  it("lê a hora local escrita no instante, sem converter para UTC", () => {
    expect(localHourOf("2026-12-01T01:40:00-03:00")).toBe(1);
    expect(localHourOf("2026-12-01T23:59:00+09:00")).toBe(23);
    expect(localHourOf("sem hora")).toBeNull();
  });
});

describe("countComebacks", () => {
  const today = LocalDate.parse("2026-12-20");

  it("conta um retorno depois de 7 dias ou mais sem estudo", () => {
    // Do dia 1 ao dia 9 há 7 dias sem estudo (2 a 8).
    expect(countComebacks(days("2026-12-01", "2026-12-09"), today)).toBe(1);
  });

  it("não conta pausas menores que 7 dias nem dias depois de hoje", () => {
    expect(countComebacks(days("2026-12-01", "2026-12-08"), today)).toBe(0);
    expect(countComebacks(days("2026-12-19", "2026-12-30"), today)).toBe(0);
  });
});

describe("selectFeaturedAchievement (issue #282)", () => {
  const today = LocalDate.parse("2026-12-03");
  const byId = (id: string) => ACHIEVEMENT_CATALOG.find((definition) => definition.id === id)!;
  const progress = (id: string, current: number, unlockedDate: string | null = null): AchievementProgress => ({
    definition: byId(id),
    current,
    unlocked: unlockedDate !== null,
    unlockedDate: unlockedDate ? LocalDate.parse(unlockedDate) : null,
    collected: 0,
  });

  it("destaca a alcançada hoje, mesmo secreta", () => {
    const list = [progress("first-task", 1, "2026-12-01"), progress("night-owl", 1, "2026-12-03"), progress("tasks-10", 9)];

    expect(selectFeaturedAchievement(list, today)).toEqual({ kind: "unlockedToday", achievement: list[1] });
  });

  it("sem desbloqueio hoje, mostra a bloqueada e visível mais perto do alvo", () => {
    const list = [
      progress("first-task", 1, "2026-12-01"),
      progress("tasks-10", 4),
      progress("stars-5", 4),
      progress("marathon", 4),
    ];

    expect(selectFeaturedAchievement(list, today)).toEqual({ kind: "next", achievement: list[2] });
  });

  it("no empate fica a primeira do catálogo, e sem nada a mostrar devolve null", () => {
    const tie = [progress("tasks-10", 0), progress("stars-5", 0)];
    expect(selectFeaturedAchievement(tie, today)).toEqual({ kind: "next", achievement: tie[0] });
    expect(selectFeaturedAchievement([progress("first-task", 1, "2026-11-30"), progress("comeback", 0)], today)).toBeNull();
  });
});
