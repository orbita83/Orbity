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

/** Comandos que gravam mesmo quando passam por `all` (ex.: `INSERT ... RETURNING` da compra no Cosmos). */
const WRITE_STATEMENT = /^\s*(?:WITH\b[\s\S]*?\b)?(?:INSERT|UPDATE|DELETE|REPLACE|UPSERT)\b/i;

/** Diz se o comando grava no banco; `SELECT` e `PRAGMA` de leitura não gravam. */
export function isWriteStatement(sql: string): boolean {
  return WRITE_STATEMENT.test(sql);
}

/**
 * Envolve o executor e conta cada gravação (`run`, `runInTransaction` e as gravações que retornam linhas
 * por `all`). Conta também as que falham: na dúvida, a tela relê. As leituras passam direto.
 */
export class VersionedSqlExecutor implements ISqlExecutor {
  constructor(
    private readonly inner: ISqlExecutor,
    private readonly counter: SqlWriteCounter,
  ) {}

  async all<T>(sql: string, params?: readonly unknown[]): Promise<T[]> {
    if (!isWriteStatement(sql)) {
      return this.inner.all<T>(sql, params);
    }
    try {
      return await this.inner.all<T>(sql, params);
    } finally {
      this.counter.bump();
    }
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
