import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseProvider } from "@/infra/database/databaseProvider";
import { describeOnboardingDataSourceContract } from "@/infra/datasources/onboardingDataSource.contract";
import { SqliteOnboardingDataSource } from "@/infra/datasources/sqliteOnboardingDataSource";
import { DataSourceError } from "@/model/errors";
import { NodeSqliteExecutor } from "../../../tests/fixtures/node-sqlite-executor";

describeOnboardingDataSourceContract("SqliteOnboardingDataSource", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "orbity-onboarding-db-"));
  const file = path.join(directory, "orbity.db");
  const opened: NodeSqliteExecutor[] = [];
  const open = () => {
    const executor = new NodeSqliteExecutor(file);
    opened.push(executor);
    return new SqliteOnboardingDataSource(new DatabaseProvider(async () => executor));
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

describe("SqliteOnboardingDataSource (falhas)", () => {
  it("converte erro técnico do SQLite em DataSourceError", async () => {
    const executor = new NodeSqliteExecutor();
    const dataSource = new SqliteOnboardingDataSource(new DatabaseProvider(async () => executor));
    await dataSource.isCompleted();
    executor.database.exec("DROP TABLE app_state");

    await expect(dataSource.isCompleted()).rejects.toBeInstanceOf(DataSourceError);
    await expect(dataSource.markCompleted()).rejects.toBeInstanceOf(DataSourceError);
    executor.close();
  });
});
