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
 *
 * A versão muda quando a gravação **começa**, não quando termina (#512): quem volta a uma aba com uma gravação
 * ainda na fila já vê a versão nova e relê, e essa leitura entra na fila do executor depois da gravação.
 */
export class VersionedSqlExecutor implements ISqlExecutor {
  constructor(
    private readonly inner: ISqlExecutor,
    private readonly counter: SqlWriteCounter,
  ) {}

  async all<T>(sql: string, params?: readonly unknown[]): Promise<T[]> {
    if (isWriteStatement(sql)) this.counter.bump();
    return this.inner.all<T>(sql, params);
  }

  async run(sql: string, params?: readonly unknown[]): Promise<void> {
    this.counter.bump();
    await this.inner.run(sql, params);
  }

  async runInTransaction(statements: readonly SqlStatement[]): Promise<void> {
    this.counter.bump();
    await this.inner.runInTransaction(statements);
  }
}
