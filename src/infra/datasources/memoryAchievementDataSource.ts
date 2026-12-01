import type { UnlockedAchievement } from "@/model/entities/achievement";
import type { LocalDate } from "@/model/entities/localDate";
import type { IAchievementDataSource } from "@/model/datasources/iAchievementDataSource";

/** Mesmo comportamento do SQLite, em memória. Usado em testes. */
export class MemoryAchievementDataSource implements IAchievementDataSource {
  private readonly unlocked = new Map<string, UnlockedAchievement>();
  private readonly dailyTaskCompletions = new Map<string, number>();

  constructor(initial: readonly UnlockedAchievement[] = []) {
    for (const item of initial) {
      this.unlocked.set(item.achievementId, Object.freeze({ ...item }));
    }
  }

  async listUnlocked(): Promise<UnlockedAchievement[]> {
    return [...this.unlocked.values()].sort(
      (a, b) =>
        a.unlockedDate.compare(b.unlockedDate) ||
        a.unlockedAt.localeCompare(b.unlockedAt) ||
        a.achievementId.localeCompare(b.achievementId),
    );
  }

  async unlockIfNew(achievement: UnlockedAchievement): Promise<boolean> {
    if (this.unlocked.has(achievement.achievementId)) {
      return false;
    }
    this.unlocked.set(achievement.achievementId, Object.freeze({ ...achievement }));
    return true;
  }

  async incrementTaskCompletions(date: LocalDate): Promise<number> {
    const total = (this.dailyTaskCompletions.get(date.toString()) ?? 0) + 1;
    this.dailyTaskCompletions.set(date.toString(), total);
    return total;
  }

  async getTaskCompletions(date: LocalDate): Promise<number> {
    return this.dailyTaskCompletions.get(date.toString()) ?? 0;
  }
}
