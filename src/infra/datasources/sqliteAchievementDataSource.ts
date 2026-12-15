import type { DatabaseProvider } from "@/infra/database/databaseProvider";
import { toDataSourceError } from "@/infra/database/persistenceError";
import type { UnlockedAchievement } from "@/model/entities/achievement";
import { LocalDate } from "@/model/entities/localDate";
import type { IAchievementDataSource } from "@/model/datasources/iAchievementDataSource";

type AchievementRow = {
  achievement_id: string;
  unlocked_at: string;
  unlocked_date: string;
};

const toUnlocked = (row: AchievementRow): UnlockedAchievement =>
  Object.freeze({
    achievementId: row.achievement_id,
    unlockedAt: row.unlocked_at,
    unlockedDate: LocalDate.parse(row.unlocked_date),
  });

/** Persistência em SQLite das conquistas alcançadas (RN-0005, issue #216, migração v9). */
export class SqliteAchievementDataSource implements IAchievementDataSource {
  constructor(private readonly provider: DatabaseProvider) {}

  async listUnlocked(): Promise<UnlockedAchievement[]> {
    try {
      const executor = await this.provider.get();
      const rows = await executor.all<AchievementRow>(
        "SELECT achievement_id, unlocked_at, unlocked_date FROM achievements ORDER BY unlocked_date ASC, unlocked_at ASC, achievement_id ASC",
      );
      return rows.map(toUnlocked);
    } catch (error) {
      throw toDataSourceError(error);
    }
  }

  /**
   * Verifica e grava numa única operação: o `RETURNING` só devolve a linha quando ela foi inserida. Um
   * desbloqueio ignorado pela chave primária não é informado como conquista nova (#533, como a #362 nas estrelas).
   */
  async unlockIfNew(achievement: UnlockedAchievement): Promise<boolean> {
    try {
      const executor = await this.provider.get();
      const inserted = await executor.all<{ achievement_id: string }>(
        "INSERT OR IGNORE INTO achievements (achievement_id, unlocked_at, unlocked_date) VALUES (?, ?, ?) RETURNING achievement_id",
        [achievement.achievementId, achievement.unlockedAt, achievement.unlockedDate.toString()],
      );
      return inserted.length > 0;
    } catch (error) {
      throw toDataSourceError(error);
    }
  }

  async incrementTaskCompletions(date: LocalDate): Promise<number> {
    try {
      const executor = await this.provider.get();
      await executor.run(
        `INSERT INTO achievement_daily_counts (local_date, task_completions) VALUES (?, 1)
ON CONFLICT (local_date) DO UPDATE SET task_completions = task_completions + 1`,
        [date.toString()],
      );
      return await this.readTaskCompletions(date);
    } catch (error) {
      throw toDataSourceError(error);
    }
  }

  async getTaskCompletions(date: LocalDate): Promise<number> {
    try {
      return await this.readTaskCompletions(date);
    } catch (error) {
      throw toDataSourceError(error);
    }
  }

  private async readTaskCompletions(date: LocalDate): Promise<number> {
    const executor = await this.provider.get();
    const rows = await executor.all<{ task_completions: number }>(
      "SELECT task_completions FROM achievement_daily_counts WHERE local_date = ?",
      [date.toString()],
    );
    return Number(rows[0]?.task_completions ?? 0);
  }
}
