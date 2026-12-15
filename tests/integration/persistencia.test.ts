import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseProvider } from "@/infra/database/databaseProvider";
import { MIGRATIONS } from "@/infra/database/migrations";
import { NodeSqliteExecutor } from "../fixtures/node-sqlite-executor";
import { createSqliteApp } from "../fixtures/sqliteAppContainer";

/** Última versão do esquema publicada (`v0.2.0`, 05/12/2026). As migrações até ela não mudam depois de publicadas. */
const PUBLISHED_SCHEMA_VERSION = 11;

// Integração (#548): o mesmo arquivo de banco entre aberturas do app e entre versões.
describe("integração com SQLite: persistência e migrações", () => {
  let directory: string;
  let filename: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "orbity-integracao-"));
    filename = join(directory, "orbity.db");
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it("fechar e reabrir o banco no mesmo arquivo mantém tarefas, rotinas, sequência, foco e Cosmos", async () => {
    // Fecha antes de reabrir e também se a preparação falhar: o `afterEach` só apaga o arquivo fechado.
    const first = createSqliteApp({ filename, now: "2026-11-16T10:00:00-03:00" });
    const { task, routine, profileBefore } = await (async () => {
      try {
        const { tasks, routines, focus, profile } = first.useCases;
        const created = await tasks.createTask({ title: "Revisar Cálculo", startDate: "16/11/2026", startTime: "18:00" });
        await tasks.toggleTaskCompletion(created.id);
        const morning = await routines.createRoutine({ title: "Rotina da manhã", days: [1], tasks: ["Ler", "Anotar"] });
        await routines.completeOccurrence(morning.id);
        await routines.setPinned(morning.id, true);
        await focus.startSession({ targetKind: "routine", targetId: morning.id, durationMinutes: 25 });
        first.clock.advanceMinutes(25);
        await focus.endSession();
        await focus.whenSideEffectsSettled?.();
        return { task: created, routine: morning, profileBefore: await profile.getProfile() };
      } finally {
        first.close();
      }
    })();

    const second = createSqliteApp({ filename, now: "2026-11-16T12:00:00-03:00" });
    try {
      expect(await second.useCases.tasks.getTask(task.id)).toMatchObject({ title: "Revisar Cálculo", completed: true, startTime: "18:00" });
      expect(await second.useCases.routines.getRoutine(routine.id)).toMatchObject({
        doneToday: true,
        taskCount: 2,
        routine: { pinned: true },
      });
      expect(await second.useCases.profile.getProfile()).toEqual(profileBefore);
      expect((await second.useCases.home.loadHome()).focus.lastSession).toMatchObject({ focusedMinutes: 25 });
      expect((await second.useCases.cosmos.load()).balance).toBe(1 + 3);
    } finally {
      second.close();
    }
  });

  it("um banco no esquema da última versão publicada chega ao esquema atual sem perder dados", async () => {
    // Abre o banco como a versão publicada: só as migrações até a dela.
    const legacy = new NodeSqliteExecutor(filename);
    try {
      await new DatabaseProvider(
        async () => legacy,
        MIGRATIONS.filter((migration) => migration.version <= PUBLISHED_SCHEMA_VERSION),
      ).get();
      const [{ user_version: legacyVersion }] = await legacy.all<{ user_version: number }>("PRAGMA user_version");
      expect(legacyVersion).toBe(PUBLISHED_SCHEMA_VERSION);

      // Dados gravados pela versão publicada, com as colunas que ela conhecia.
      const at = "2026-11-15T20:00:00-03:00";
      await legacy.run(
        `INSERT INTO tasks (id, title, completed, pinned, created_at, updated_at) VALUES
          ('t-done', 'Tarefa concluída', 1, 0, ?, ?), ('t-open', 'Tarefa pendente', 0, 1, ?, ?)`,
        [at, at, at, at],
      );
      await legacy.run(
        `INSERT INTO routines (id, title, icon, days, created_at, updated_at) VALUES ('r-old', 'Rotina antiga', 'general', '1,2,3,4,5', ?, ?)`,
        [at, at],
      );
      await legacy.run(
        `INSERT INTO tasks (id, title, completed, pinned, created_at, updated_at, routine_id, position) VALUES ('rt-1', 'Ler', 0, 0, ?, ?, 'r-old', 0)`,
        [at, at],
      );
      for (const day of ["2026-11-14", "2026-11-15"]) {
        await legacy.run("INSERT INTO daily_activity (local_date, recorded_at) VALUES (?, ?)", [day, at]);
        await legacy.run(
          "INSERT INTO stars (id, source_type, event_key, earned_date, created_at) VALUES (?, 'streak', ?, ?, ?)",
          [`star-streak-${day}`, `streak:${day}`, day, at],
        );
      }
    } finally {
      legacy.close();
    }

    // O app atual abre o mesmo arquivo e aplica as migrações que faltam.
    const current = createSqliteApp({ filename, now: "2026-11-16T10:00:00-03:00" });
    try {
      const { tasks, routines, home, streak } = current.useCases;
      expect((await tasks.listTasks()).map((task) => [task.id, task.completed, task.pinned])).toEqual(
        expect.arrayContaining([
          ["t-done", true, false],
          ["t-open", false, true],
        ]),
      );
      expect(await routines.getRoutine("r-old")).toMatchObject({
        routine: { title: "Rotina antiga", pinned: false },
        taskCount: 1,
        activeToday: true,
      });
      expect((await home.loadHome()).streak.currentDays).toBe(2);
      expect(await streak.getStarCount()).toBe(2);
      // O banco abre no primeiro uso: depois das leituras, ele já está no esquema atual.
      const [{ user_version: currentVersion }] = await current.executor.all<{ user_version: number }>("PRAGMA user_version");
      expect(currentVersion).toBe(Math.max(...MIGRATIONS.map((migration) => migration.version)));
    } finally {
      current.close();
    }
  });
});
