import { createAppContainer } from "@/di/container";
import { DatabaseProvider } from "@/infra/database/databaseProvider";
import { MIGRATIONS } from "@/infra/database/migrations";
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
import { LocalDate } from "@/model/entities/localDate";
import type { IClockService } from "@/model/services/iClockService";
import { FakeNotificationService } from "../../tests/fixtures/fakeNotificationService";
import { NodeSqliteExecutor } from "../../tests/fixtures/node-sqlite-executor";

const monday: IClockService = {
  now: () => "2026-11-16T10:00:00-03:00",
  todayLocal: () => LocalDate.parse("2026-11-16"),
};

const sqliteContainer = (executor: NodeSqliteExecutor) => {
  const provider = new DatabaseProvider(async () => executor);
  const tasks = new SqliteTaskDataSource(provider);
  const routines = new SqliteRoutineDataSource(provider);
  return createAppContainer({
    dataSources: {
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
    },
    services: { clock: monday, notifications: new FakeNotificationService() },
  });
};

/** Banco que a branch do onboarding deixou na v9 antiga: com `app_state` e sem as tabelas das conquistas. */
const staleV9 = (executor: NodeSqliteExecutor) => {
  executor.database.exec(`
    CREATE TABLE app_state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    PRAGMA user_version = 9;
  `);
};

describe.each([
  ["banco novo", () => undefined],
  ["banco antigo na v9 do onboarding", staleV9],
])("tarefas e rotinas no SQLite real (%s)", (_name, prepare) => {
  let executor: NodeSqliteExecutor;

  beforeEach(async () => {
    executor = new NodeSqliteExecutor();
    if (prepare === staleV9) {
      await new DatabaseProvider(async () => executor, MIGRATIONS.filter((migration) => migration.version <= 8)).get();
      prepare(executor);
    }
  });

  afterEach(() => executor.close());

  it("marca e desmarca uma tarefa e soma na sequência", async () => {
    const { useCases } = sqliteContainer(executor);
    const task = await useCases.tasks.createTask({ title: "Revisar" });

    const done = await useCases.tasks.toggleTaskCompletion(task.id);
    expect(done.completed).toBe(true);
    expect((await useCases.tasks.listTasks())[0].completed).toBe(true);
    expect((await useCases.home.loadHome()).streak.currentDays).toBe(1);

    const reopened = await useCases.tasks.toggleTaskCompletion(task.id);
    expect(reopened.completed).toBe(false);
  });

  it("conclui a rotina marcando as tarefas dela e reabre", async () => {
    const { useCases } = sqliteContainer(executor);
    const routine = await useCases.routines.createRoutine({ title: "Matemática", days: [1], tasks: ["A", "B"] });

    const details = await useCases.routines.completeOccurrence(routine.id);
    expect(details.tasks.every((item) => item.checkedToday)).toBe(true);

    const reopened = await useCases.routines.reopenOccurrence(routine.id);
    expect(reopened.tasks.every((item) => !item.checkedToday)).toBe(true);
  });

  it("marca uma tarefa da rotina individualmente", async () => {
    const { useCases } = sqliteContainer(executor);
    const routine = await useCases.routines.createRoutine({ title: "Matemática", days: [1], tasks: ["A", "B"] });
    const first = (await useCases.routines.getRoutine(routine.id))!.tasks[0].task;

    const details = await useCases.routines.toggleRoutineTask(routine.id, first.id);

    expect(details.tasks.find((item) => item.task.id === first.id)?.checkedToday).toBe(true);
  });
});
