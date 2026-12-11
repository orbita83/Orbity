import type { ISqlExecutor, SqlStatement } from "@/infra/database/iSqlExecutor";
import type { IDataVersionDataSource } from "@/model/datasources/iDataVersionDataSource";

/** Contador de gravações do banco, compartilhado entre o executor e quem lê a versão (#402). */
export class SqlWriteCounter implements IDataVersionDataSource {
  private value = 0;

  current(): number {
    return this.value;
  }

  bump(): void {
    this.value += 1;
  }
}

/**
 * Envolve o executor e conta cada gravação (`run` e `runInTransaction`). Conta também as que falham:
 * na dúvida, a tela relê. As leituras (`all`) passam direto.
 */
export class VersionedSqlExecutor implements ISqlExecutor {
  constructor(
    private readonly inner: ISqlExecutor,
    private readonly counter: SqlWriteCounter,
  ) {}

  all<T>(sql: string, params?: readonly unknown[]): Promise<T[]> {
    return this.inner.all<T>(sql, params);
  }

  async run(sql: string, params?: readonly unknown[]): Promise<void> {
    try {
      await this.inner.run(sql, params);
    } finally {
      this.counter.bump();
    }
  }

  async runInTransaction(statements: readonly SqlStatement[]): Promise<void> {
    try {
      await this.inner.runInTransaction(statements);
    } finally {
      this.counter.bump();
    }
  }
}
