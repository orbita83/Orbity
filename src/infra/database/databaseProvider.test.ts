import { DatabaseProvider } from "@/infra/database/databaseProvider";
import type { ISqlExecutor } from "@/infra/database/iSqlExecutor";
import { MIGRATIONS, type Migration } from "@/infra/database/migrations";
import { DataSourceError, DomainError, SchemaVersionError } from "@/model/errors";
import { NodeSqliteExecutor } from "../../../tests/fixtures/node-sqlite-executor";

const userVersion = (executor: NodeSqliteExecutor) =>
  (executor.database.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;

/** Versão da última migração: os testes de atualização sobem o banco até ela. */
const LATEST_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

const tableExists = (executor: NodeSqliteExecutor, name: string) =>
  executor.database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) !==
  undefined;

describe("DatabaseProvider", () => {
  let executor: NodeSqliteExecutor;

  beforeEach(() => {
    executor = new NodeSqliteExecutor();
  });

  afterEach(() => {
    executor.close();
  });

  it("aplica todas as migrações num banco novo e grava a versão atual", async () => {
    await new DatabaseProvider(async () => executor).get();

    expect(userVersion(executor)).toBe(LATEST_VERSION);
    expect(tableExists(executor, "daily_activity")).toBe(true);
    expect(tableExists(executor, "tasks")).toBe(true);
    expect(tableExists(executor, "routines")).toBe(true);
    expect(tableExists(executor, "routine_occurrences")).toBe(true);
    expect(tableExists(executor, "routine_task_checks")).toBe(true);
    expect(tableExists(executor, "stars")).toBe(true);
    expect(tableExists(executor, "categories")).toBe(true);
    expect(tableExists(executor, "focus_sessions")).toBe(true);
    expect(tableExists(executor, "student_profile")).toBe(true);
    expect(tableExists(executor, "achievements")).toBe(true);
    expect(tableExists(executor, "achievement_daily_counts")).toBe(true);
    expect(tableExists(executor, "app_state")).toBe(true);
  });

  it("rotinas.md: atualiza um banco na v2 para a v3 e as tarefas existentes continuam avulsas", async () => {
    const v1AndV2 = new DatabaseProvider(async () => executor, MIGRATIONS.filter((migration) => migration.version <= 2));
    await v1AndV2.get();
    executor.database
      .prepare(
        "INSERT INTO tasks (id, title, completed, pinned, created_at, updated_at) VALUES ('t1', 'Revisar', 1, 0, 'a', 'a')",
      )
      .run();

    await new DatabaseProvider(async () => executor).get();

    expect(userVersion(executor)).toBe(LATEST_VERSION);
    expect(executor.database.prepare("SELECT id, completed, routine_id, position FROM tasks").all()).toEqual([
      { id: "t1", completed: 1, routine_id: null, position: null },
    ]);
  });

  it("issue #159: a v4 converte categorias e ícones gravados na v3 para os ids em inglês", async () => {
    await new DatabaseProvider(async () => executor, MIGRATIONS.filter((migration) => migration.version <= 3)).get();
    const insertTask = executor.database.prepare(
      "INSERT INTO tasks (id, title, category, created_at, updated_at) VALUES (?, 'Estudar', ?, 'a', 'a')",
    );
    const oldCategories = ["matematica", "leitura", "idiomas", "ciencias", "programacao", "musica", null, "outra"];
    oldCategories.forEach((category, index) => insertTask.run(`t${index}`, category));
    const insertRoutine = executor.database.prepare(
      "INSERT INTO routines (id, title, icon, days, created_at, updated_at) VALUES (?, 'Rotina', ?, '[1]', 'a', 'a')",
    );
    const oldIcons = ["track_changes", "menu_book", "calculate", "translate", "science", "code", "music_note", "rocket"];
    oldIcons.forEach((icon, index) => insertRoutine.run(`r${index}`, icon));

    await new DatabaseProvider(async () => executor).get();

    expect(userVersion(executor)).toBe(LATEST_VERSION);
    expect(executor.database.prepare("SELECT category FROM tasks ORDER BY id").all().map((row) => (row as { category: string | null }).category)).toEqual(
      ["mathematics", "reading", "languages", "science", "programming", "music", null, "outra"],
    );
    expect(executor.database.prepare("SELECT icon FROM routines ORDER BY id").all().map((row) => (row as { icon: string }).icon)).toEqual(
      ["general", "reading", "mathematics", "languages", "science", "programming", "music", "rocket"],
    );
  });

  it("atualiza um banco na v1 para a última versão preservando os registros anteriores e concedendo estrelas retroativas (issue #214)", async () => {
    executor.database.exec(`
      CREATE TABLE daily_activity (
        local_date  TEXT PRIMARY KEY
                    CHECK (local_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        recorded_at TEXT NOT NULL
      );
      INSERT INTO daily_activity (local_date, recorded_at) VALUES ('2026-11-14', '2026-11-14T20:00:00-03:00');
      PRAGMA user_version = 1;
    `);

    await new DatabaseProvider(async () => executor).get();

    expect(userVersion(executor)).toBe(LATEST_VERSION);
    expect(tableExists(executor, "tasks")).toBe(true);
    expect(executor.database.prepare("SELECT local_date FROM daily_activity").all()).toEqual([
      { local_date: "2026-11-14" },
    ]);
    expect(executor.database.prepare("SELECT id, source_type, event_key, earned_date FROM stars").all()).toEqual([
      {
        id: "star-streak-2026-11-14",
        source_type: "streak",
        event_key: "streak:2026-11-14",
        earned_date: "2026-11-14",
      },
    ]);
  });

  it("issue #212: a v6 de um banco novo cria as seis categorias padrão, sem nome próprio e com o ícone do id", async () => {
    await new DatabaseProvider(async () => executor).get();

    expect(
      executor.database
        .prepare("SELECT id, name, name_key, icon, is_default FROM categories ORDER BY is_default DESC, rowid ASC")
        .all(),
    ).toEqual(
      ["mathematics", "reading", "languages", "science", "programming", "music"].map((id) => ({
        id,
        name: null,
        name_key: null,
        icon: id,
        is_default: 1,
      })),
    );
  });

  it("issue #212 e #217: atualiza da v5 para a v7 mantendo tarefas, rotinas e categorias e criando focus_sessions", async () => {
    await new DatabaseProvider(async () => executor, MIGRATIONS.filter((migration) => migration.version <= 5)).get();
    executor.database.exec(`
      INSERT INTO tasks (id, title, category, completed, pinned, created_at, updated_at) VALUES
        ('t-1', 'Revisar', 'programming', 0, 0, '2026-11-15T08:00:00-03:00', '2026-11-15T08:00:00-03:00'),
        ('t-2', 'Ler', NULL, 1, 0, '2026-11-15T09:00:00-03:00', '2026-11-15T09:00:00-03:00');
      INSERT INTO routines (id, title, icon, days, created_at, updated_at) VALUES
        ('r-1', 'Música', 'music', '1,3', '2026-11-15T08:00:00-03:00', '2026-11-15T08:00:00-03:00'),
        ('r-2', 'Geral', 'general', '2', '2026-11-15T08:00:00-03:00', '2026-11-15T08:00:00-03:00');
    `);

    await new DatabaseProvider(async () => executor).get();

    expect(userVersion(executor)).toBe(LATEST_VERSION);
    expect(tableExists(executor, "focus_sessions")).toBe(true);
    expect(executor.database.prepare("SELECT id, category FROM tasks ORDER BY id").all()).toEqual([
      { id: "t-1", category: "programming" },
      { id: "t-2", category: null },
    ]);
    expect(executor.database.prepare("SELECT id, icon FROM routines ORDER BY id").all()).toEqual([
      { id: "r-1", icon: "music" },
      { id: "r-2", icon: "general" },
    ]);
    expect(executor.database.prepare("SELECT COUNT(*) AS total FROM categories").get()).toEqual({ total: 6 });
    expect(
      executor.database.prepare("SELECT COUNT(*) AS total FROM categories WHERE id IN ('programming', 'music')").get(),
    ).toEqual({ total: 2 });
  });

  it("issue #216: atualiza da v8 para a v9 mantendo as estrelas e criando as conquistas vazias", async () => {
    await new DatabaseProvider(async () => executor, MIGRATIONS.filter((migration) => migration.version <= 8)).get();
    executor.database.exec(`
      INSERT INTO stars (id, source_type, event_key, earned_date, created_at) VALUES
        ('star-streak-2026-11-30', 'streak', 'streak:2026-11-30', '2026-11-30', '2026-11-30T08:00:00-03:00');
    `);

    await new DatabaseProvider(async () => executor).get();

    expect(userVersion(executor)).toBe(LATEST_VERSION);
    expect(executor.database.prepare("SELECT COUNT(*) AS total FROM stars").get()).toEqual({ total: 1 });
    expect(executor.database.prepare("SELECT COUNT(*) AS total FROM achievements").get()).toEqual({ total: 0 });
  });

  it("issue #280: atualiza da v7 para a v8 mantendo as tarefas e criando o perfil vazio", async () => {
    await new DatabaseProvider(async () => executor, MIGRATIONS.filter((migration) => migration.version <= 7)).get();
    executor.database.exec(`
      INSERT INTO tasks (id, title, completed, pinned, created_at, updated_at) VALUES
        ('t-1', 'Revisar', 0, 0, '2026-11-27T08:00:00-03:00', '2026-11-27T08:00:00-03:00');
    `);

    await new DatabaseProvider(async () => executor).get();

    expect(userVersion(executor)).toBe(LATEST_VERSION);
    expect(tableExists(executor, "student_profile")).toBe(true);
    expect(executor.database.prepare("SELECT COUNT(*) AS total FROM student_profile").get()).toEqual({ total: 0 });
    expect(executor.database.prepare("SELECT id FROM tasks").all()).toEqual([{ id: "t-1" }]);
  });

  it("atualiza da v10 para a v11 mantendo o perfil e criando o estado do app vazio", async () => {
    await new DatabaseProvider(async () => executor, MIGRATIONS.filter((migration) => migration.version <= 10)).get();
    executor.database.exec("INSERT INTO student_profile (id, name) VALUES ('local-student', 'Ana')");

    await new DatabaseProvider(async () => executor).get();

    expect(userVersion(executor)).toBe(LATEST_VERSION);
    expect(executor.database.prepare("SELECT name FROM student_profile").all()).toEqual([{ name: "Ana" }]);
    expect(executor.database.prepare("SELECT COUNT(*) AS total FROM app_state").get()).toEqual({ total: 0 });
  });

  it("recupera um banco de desenvolvimento que ficou na v9 com app_state e sem as conquistas", async () => {
    // A branch do onboarding chegou a gravar a v9 com `app_state` antes de a v9 ser das conquistas.
    await new DatabaseProvider(async () => executor, MIGRATIONS.filter((migration) => migration.version <= 8)).get();
    executor.database.exec(`
      INSERT INTO student_profile (id, name) VALUES ('local-student', 'Ana');
      CREATE TABLE app_state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      INSERT INTO app_state (key, value) VALUES ('onboarding_completed', 'true');
      PRAGMA user_version = 9;
    `);

    await new DatabaseProvider(async () => executor).get();

    expect(userVersion(executor)).toBe(LATEST_VERSION);
    expect(tableExists(executor, "achievements")).toBe(true);
    expect(tableExists(executor, "achievement_daily_counts")).toBe(true);
    expect(executor.database.prepare("SELECT name FROM student_profile").all()).toEqual([{ name: "Ana" }]);
    expect(executor.database.prepare("SELECT value FROM app_state").all()).toEqual([{ value: "true" }]);
  });

  it("issue #497: atualiza da v11 para a v12 adicionando pinned = 0 nas rotinas existentes", async () => {
    await new DatabaseProvider(async () => executor, MIGRATIONS.filter((migration) => migration.version <= 11)).get();
    executor.database.exec(`
      INSERT INTO routines (id, title, icon, days, created_at, updated_at) VALUES
        ('r-1', 'Matemática', 'mathematics', '1,2,3,4,5', '2026-11-15T08:00:00-03:00', '2026-11-15T08:00:00-03:00');
    `);

    await new DatabaseProvider(async () => executor).get();

    expect(userVersion(executor)).toBe(LATEST_VERSION);
    expect(executor.database.prepare("SELECT id, pinned FROM routines").all()).toEqual([{ id: "r-1", pinned: 0 }]);
    expect(() =>
      executor.database.exec("UPDATE routines SET pinned = 2 WHERE id = 'r-1'"),
    ).toThrow();
  });

  it("chamar get() duas vezes roda as migrações pendentes uma vez só", async () => {
    const spy = jest.spyOn(executor, "runInTransaction");
    const provider = new DatabaseProvider(async () => executor);

    await provider.get();
    await provider.get();

    expect(spy).toHaveBeenCalledTimes(MIGRATIONS.length);
  });

  it("D14: banco mais novo que o app dá SchemaVersionError sem mexer nas tabelas", async () => {
    executor.database.exec("PRAGMA user_version = 99");
    const provider = new DatabaseProvider(async () => executor);

    await expect(provider.get()).rejects.toBeInstanceOf(SchemaVersionError);
    expect(tableExists(executor, "daily_activity")).toBe(false);
    expect(userVersion(executor)).toBe(99);
    // Fica guardado: a próxima chamada não tenta abrir de novo.
    await expect(provider.get()).rejects.toBeInstanceOf(SchemaVersionError);
  });

  it("migração com o segundo comando inválido faz ROLLBACK", async () => {
    const broken: Migration[] = [
      {
        version: 1,
        statements: [{ sql: "CREATE TABLE first_table (id TEXT)" }, { sql: "CREATE TABL invalid" }],
      },
    ];

    await expect(new DatabaseProvider(async () => executor, broken).get()).rejects.toBeInstanceOf(DataSourceError);
    expect(tableExists(executor, "first_table")).toBe(false);
    expect(userVersion(executor)).toBe(0);
  });

  it("se a primeira abertura falha, a segunda chamada tenta de novo", async () => {
    const open = jest
      .fn<Promise<ISqlExecutor>, []>()
      .mockRejectedValueOnce(new Error("disk I/O error"))
      .mockResolvedValue(executor);
    const provider = new DatabaseProvider(open);

    const first = provider.get();
    await expect(first).rejects.toBeInstanceOf(DomainError);
    await expect(first).rejects.toBeInstanceOf(DataSourceError);

    await expect(provider.get()).resolves.toBe(executor);
    expect(open).toHaveBeenCalledTimes(2);
  });

  it("duas chamadas simultâneas abrem o banco uma vez só", async () => {
    const open = jest.fn(async () => executor);
    const provider = new DatabaseProvider(open);

    const [a, b] = await Promise.all([provider.get(), provider.get()]);

    expect(a).toBe(b);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("não abre o banco só por ser criado", () => {
    const open = jest.fn(async () => executor);
    new DatabaseProvider(open);
    expect(open).not.toHaveBeenCalled();
  });
});
