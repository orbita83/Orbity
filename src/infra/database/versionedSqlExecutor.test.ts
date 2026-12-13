import type { ISqlExecutor } from "@/infra/database/iSqlExecutor";
import { SqlWriteCounter, VersionedSqlExecutor, isWriteStatement } from "@/infra/database/versionedSqlExecutor";

const fakeExecutor = (fail = false): ISqlExecutor => ({
  all: jest.fn().mockResolvedValue([]),
  run: fail ? jest.fn().mockRejectedValue(new Error("falha")) : jest.fn().mockResolvedValue(undefined),
  runInTransaction: jest.fn().mockResolvedValue(undefined),
});

describe("VersionedSqlExecutor (#402)", () => {
  it("conta gravações e transações, mas não leituras", async () => {
    const counter = new SqlWriteCounter();
    const executor = new VersionedSqlExecutor(fakeExecutor(), counter);

    await executor.all("SELECT 1");
    expect(counter.current()).toBe(0);
    await executor.run("UPDATE t SET a = 1");
    await executor.runInTransaction([{ sql: "DELETE FROM t" }]);
    expect(counter.current()).toBe(2);
  });

  it("conta também a gravação que falhou, para a tela reler na dúvida", async () => {
    const counter = new SqlWriteCounter();
    const executor = new VersionedSqlExecutor(fakeExecutor(true), counter);

    await expect(executor.run("UPDATE t SET a = 1")).rejects.toThrow("falha");
    expect(counter.current()).toBe(1);
  });

  it("conta a gravação que retorna linhas por all, como a compra no Cosmos", async () => {
    const counter = new SqlWriteCounter();
    const executor = new VersionedSqlExecutor(fakeExecutor(), counter);

    await executor.all("INSERT OR IGNORE INTO cosmos_purchases(star) SELECT ? RETURNING star", ["a"]);
    expect(counter.current()).toBe(1);
    await executor.all("SELECT star FROM cosmos_purchases");
    expect(counter.current()).toBe(1);
  });

  it("reconhece gravações, inclusive com WITH, e deixa leituras de fora", () => {
    expect(isWriteStatement("  insert into t values (1)")).toBe(true);
    expect(isWriteStatement("WITH x AS (SELECT 1) UPDATE t SET a = 1")).toBe(true);
    expect(isWriteStatement("DELETE FROM t")).toBe(true);
    expect(isWriteStatement("SELECT * FROM t")).toBe(false);
    expect(isWriteStatement("WITH x AS (SELECT 1) SELECT * FROM x")).toBe(false);
  });
});
