import { LocalDate } from "@/model/entities/localDate";
import {
  achievementStarEventKey,
  countCollectedAchievementStars,
  createAchievementStar,
  createStreakStar,
  streakStarEventKey,
} from "@/model/entities/star";

describe("Star (RF-0017, RN-0003)", () => {
  it("gera chave de evento determinística por data local para aumento de sequência", () => {
    const date = LocalDate.parse("2026-11-22");
    expect(streakStarEventKey(date)).toBe("streak:2026-11-22");
  });

  it("cria entidade Star congelada com id determinístico para aumento de sequência", () => {
    const date = LocalDate.parse("2026-11-22");
    const star = createStreakStar(date, "2026-11-22T10:00:00-03:00");

    expect(Object.isFrozen(star)).toBe(true);
    expect(star).toEqual({
      id: "star-streak-2026-11-22",
      sourceType: "streak",
      eventKey: "streak:2026-11-22",
      earnedDate: date,
      createdAt: "2026-11-22T10:00:00-03:00",
    });
  });

  it("a primeira unidade da conquista mantém a chave antiga; as demais ganham o número", () => {
    expect(achievementStarEventKey("tasks-10")).toBe("achievement:tasks-10");
    expect(achievementStarEventKey("tasks-10", 1)).toBe("achievement:tasks-10");
    expect(achievementStarEventKey("tasks-10", 2)).toBe("achievement:tasks-10:2");
    expect(createAchievementStar("tasks-10", LocalDate.parse("2026-12-03"), "2026-12-03T10:00:00-03:00", 2)).toMatchObject({
      id: "star-achievement-tasks-10-2",
      sourceType: "achievement",
      eventKey: "achievement:tasks-10:2",
    });
  });

  it("conta as unidades coletadas de uma conquista, sem passar do valor", () => {
    const date = LocalDate.parse("2026-12-03");
    const stars = [
      createAchievementStar("tasks-10", date, "2026-12-03T10:00:00-03:00"),
      createAchievementStar("tasks-10", date, "2026-12-03T10:00:00-03:00", 2),
      createAchievementStar("first-task", date, "2026-12-03T10:00:00-03:00"),
      createStreakStar(date, "2026-12-03T10:00:00-03:00"),
    ];
    expect(countCollectedAchievementStars(stars, "tasks-10", 2)).toBe(2);
    expect(countCollectedAchievementStars(stars, "tasks-10", 1)).toBe(1);
    expect(countCollectedAchievementStars(stars, "streak-30", 5)).toBe(0);
  });
});
