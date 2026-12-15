import { MemoryCosmosDataSource } from "@/infra/datasources/memoryCosmosDataSource";
import { SqliteCosmosDataSource } from "@/infra/datasources/sqliteCosmosDataSource";
import type { ICosmosDataSource } from "@/model/datasources/iCosmosDataSource";
import { DatabaseProvider } from "@/infra/database/databaseProvider";
import { ExpoSqlExecutor } from "@/infra/database/expoSqlExecutor";
import { SqlWriteCounter, VersionedSqlExecutor } from "@/infra/database/versionedSqlExecutor";
import { SqliteAchievementDataSource } from "@/infra/datasources/sqliteAchievementDataSource";
import { SqliteCategoryDataSource } from "@/infra/datasources/sqliteCategoryDataSource";
import { SqliteDailyActivityDataSource } from "@/infra/datasources/sqliteDailyActivityDataSource";
import { SqliteFocusSessionDataSource } from "@/infra/datasources/sqliteFocusSessionDataSource";
import { SqliteOnboardingDataSource } from "@/infra/datasources/sqliteOnboardingDataSource";
import { SqliteProfileDataSource } from "@/infra/datasources/sqliteProfileDataSource";
import { SqliteRoutineDataSource } from "@/infra/datasources/sqliteRoutineDataSource";
import { SqliteStarDataSource } from "@/infra/datasources/sqliteStarDataSource";
import { SqliteTaskDataSource } from "@/infra/datasources/sqliteTaskDataSource";
import { TaskActivityDataSource } from "@/infra/datasources/taskActivityDataSource";
import type { IAchievementDataSource } from "@/model/datasources/iAchievementDataSource";
import type { IActivityDataSource } from "@/model/datasources/iActivityDataSource";
import type { ICategoryDataSource } from "@/model/datasources/iCategoryDataSource";
import type { IDataVersionDataSource } from "@/model/datasources/iDataVersionDataSource";
import type { IDailyActivityDataSource } from "@/model/datasources/iDailyActivityDataSource";
import type { IFocusSessionDataSource } from "@/model/datasources/iFocusSessionDataSource";
import type { IOnboardingDataSource } from "@/model/datasources/iOnboardingDataSource";
import type { IProfileDataSource } from "@/model/datasources/iProfileDataSource";
import type { IRoutineDataSource } from "@/model/datasources/iRoutineDataSource";
import type { IStarDataSource } from "@/model/datasources/iStarDataSource";
import type { ITaskDataSource } from "@/model/datasources/iTaskDataSource";

export type Persistence = {
  cosmos: ICosmosDataSource;
  dailyActivity: IDailyActivityDataSource;
  stars: IStarDataSource;
  tasks: ITaskDataSource;
  routines: IRoutineDataSource;
  categories: ICategoryDataSource;
  focusSessions: IFocusSessionDataSource;
  activities: IActivityDataSource;
  profile: IProfileDataSource;
  achievements: IAchievementDataSource;
  onboarding: IOnboardingDataSource;
  /** Versão dos dados (conta as gravações), para a Início pular releituras sem mudança (#402). */
  dataVersion?: IDataVersionDataSource;
};

/**
 * Resolve o saldo inicial do sandbox em memória do Cosmos apenas em desenvolvimento fora do Jest
 * quando `EXPO_PUBLIC_COSMOS_DEV_STARS` é um inteiro positivo.
 */
export function resolveCosmosDevStars(
  isDev: boolean,
  env: Record<string, string | undefined>,
): number | null {
  if (!isDev || env.JEST_WORKER_ID) return null;
  const raw = env.EXPO_PUBLIC_COSMOS_DEV_STARS;
  if (!raw || !/^[1-9]\d*$/.test(raw)) return null;
  return Number(raw);
}

/**
 * DataSources SQLite do app sobre um banco já configurado. O `createPersistence` liga ao `orbity.db` do
 * aparelho; os testes de integração ligam ao `node:sqlite` com o mesmo SQL e as mesmas migrações (#548).
 */
export function createSqliteDataSources(provider: DatabaseProvider, dataVersion?: IDataVersionDataSource): Persistence {
  const tasks = new SqliteTaskDataSource(provider);
  const routines = new SqliteRoutineDataSource(provider);
  return {
    cosmos: new SqliteCosmosDataSource(provider),
    dailyActivity: new SqliteDailyActivityDataSource(provider),
    stars: new SqliteStarDataSource(provider),
    tasks,
    routines,
    categories: new SqliteCategoryDataSource(provider),
    focusSessions: new SqliteFocusSessionDataSource(provider),
    activities: new TaskActivityDataSource(tasks, routines),
    profile: new SqliteProfileDataSource(provider),
    achievements: new SqliteAchievementDataSource(provider),
    onboarding: new SqliteOnboardingDataSource(provider),
    dataVersion,
  };
}

/**
 * Android/iOS: dados no SQLite do aparelho (ADR-0001). O banco só abre no primeiro uso.
 * No app, só o `container.ts` importa este módulo.
 */
export function createPersistence(): Persistence {
  const dataVersion = new SqlWriteCounter();
  const provider = new DatabaseProvider(
    async () => new VersionedSqlExecutor(await ExpoSqlExecutor.open("orbity.db"), dataVersion),
  );
  // O Expo só embute `process.env.EXPO_PUBLIC_*` por acesso estático; o objeto `process.env` inteiro chega vazio ao app.
  const devStars = resolveCosmosDevStars(typeof __DEV__ !== "undefined" && __DEV__, {
    EXPO_PUBLIC_COSMOS_DEV_STARS: process.env.EXPO_PUBLIC_COSMOS_DEV_STARS,
    JEST_WORKER_ID: process.env.JEST_WORKER_ID,
  });
  const persistence = createSqliteDataSources(provider, dataVersion);
  if (devStars === null) return persistence;
  // Com o Cosmos em memória (estrelas de teste), as compras não passam pelo SQLite: sem versão, a Início relê sempre.
  return { ...persistence, cosmos: new MemoryCosmosDataSource(devStars), dataVersion: undefined };
}
