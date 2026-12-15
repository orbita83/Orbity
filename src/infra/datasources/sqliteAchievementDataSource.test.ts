import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseProvider } from "@/infra/database/databaseProvider";
import { describeAchievementDataSourceContract } from "@/infra/datasources/achievementDataSource.contract";
import { SqliteAchievementDataSource } from "@/infra/datasources/sqliteAchievementDataSource";
import { LocalDate } from "@/model/entities/localDate";
import { DataSourceError } from "@/model/errors";
import { NodeSqliteExecutor } from "../../../tests/fixtures/node-sqlite-executor";

describeAchievementDataSourceContract("SqliteAchievementDataSource", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "orbity-achievements-db-"));
  const file = path.join(directory, "orbity.db");
  const opened: NodeSqliteExecutor[] = [];
  const open = () => {
    const executor = new NodeSqliteExecutor(file);
    opened.push(executor);
    return new SqliteAchievementDataSource(new DatabaseProvider(async () => executor));
  };

  return {
    dataSource: open(),
    reopen: async () => {
      opened.forEach((executor) => executor.close());
      return open();
    },
    cleanup: () => {
      opened.forEach((executor) => {
        if (executor.database.isOpen) executor.close();
      });
      fs.rmSync(directory, { recursive: true, force: true });
    },
  };
});

describe("SqliteAchievementDataSource (concorrência)", () => {
  it("#533: dois desbloqueios simultâneos da mesma conquista informam só uma conquista nova", async () => {
    const executor = new NodeSqliteExecutor();
    const dataSource = new SqliteAchievementDataSource(new DatabaseProvider(async () => executor));
    const day = LocalDate.parse("2026-12-01");

    const results = await Promise.all([
      dataSource.unlockIfNew({ achievementId: "first-task", unlockedAt: "2026-12-01T10:00:00-03:00", unlockedDate: day }),
      dataSource.unlockIfNew({ achievementId: "first-task", unlockedAt: "2026-12-01T10:00:01-03:00", unlockedDate: day }),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await dataSource.listUnlocked()).toHaveLength(1);
    executor.close();
  });
});

describe("SqliteAchievementDataSource (falhas)", () => {
  it("converte erro técnico do SQLite em DataSourceError", async () => {
    const executor = new NodeSqliteExecutor();
    const dataSource = new SqliteAchievementDataSource(new DatabaseProvider(async () => executor));
    await dataSource.listUnlocked();
    executor.database.exec("DROP TABLE achievements");
    executor.database.exec("DROP TABLE achievement_daily_counts");
    const day = LocalDate.parse("2026-12-01");

    await expect(dataSource.listUnlocked()).rejects.toBeInstanceOf(DataSourceError);
    await expect(
      dataSource.unlockIfNew({ achievementId: "first-task", unlockedAt: "2026-12-01T10:00:00-03:00", unlockedDate: day }),
    ).rejects.toBeInstanceOf(DataSourceError);
    await expect(dataSource.incrementTaskCompletions(day)).rejects.toBeInstanceOf(DataSourceError);
    await expect(dataSource.getTaskCompletions(day)).rejects.toBeInstanceOf(DataSourceError);
    executor.close();
  });
});
