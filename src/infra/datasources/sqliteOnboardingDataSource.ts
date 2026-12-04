import type { DatabaseProvider } from "@/infra/database/databaseProvider";
import { toDataSourceError } from "@/infra/database/persistenceError";
import type { IOnboardingDataSource } from "@/model/datasources/iOnboardingDataSource";

const ONBOARDING_KEY = "onboarding_completed";

/**
 * Persistência em SQLite do estado do onboarding: uma linha em `app_state` indica que a apresentação já foi vista.
 */
export class SqliteOnboardingDataSource implements IOnboardingDataSource {
  constructor(private readonly provider: DatabaseProvider) {}

  async isCompleted(): Promise<boolean> {
    try {
      const executor = await this.provider.get();
      const rows = await executor.all<{ value: string }>("SELECT value FROM app_state WHERE key = ?", [ONBOARDING_KEY]);
      return rows[0]?.value === "true";
    } catch (error) {
      throw toDataSourceError(error);
    }
  }

  async markCompleted(): Promise<void> {
    try {
      const executor = await this.provider.get();
      await executor.run(
        "INSERT INTO app_state (key, value) VALUES (?, 'true') ON CONFLICT (key) DO UPDATE SET value = excluded.value",
        [ONBOARDING_KEY],
      );
    } catch (error) {
      throw toDataSourceError(error);
    }
  }
}
