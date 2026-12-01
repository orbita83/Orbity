import {
  ACHIEVEMENT_CATALOG,
  countComebacks,
  emptyAchievementMetrics,
  findNewlyReached,
  localHourOf,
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
