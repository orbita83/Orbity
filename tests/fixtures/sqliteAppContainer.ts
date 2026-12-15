import { createAppContainer } from "@/di/container";
import { createSqliteDataSources } from "@/di/persistence";
import { DatabaseProvider } from "@/infra/database/databaseProvider";
import { SqlWriteCounter, VersionedSqlExecutor } from "@/infra/database/versionedSqlExecutor";
import { LocalDate } from "@/model/entities/localDate";
import type { IClockService } from "@/model/services/iClockService";
import type { NotificationPermissionStatus } from "@/model/services/iNotificationService";
import { FakeDayChangeService } from "./fakeDayChangeService";
import { FakeNotificationService } from "./fakeNotificationService";
import { NodeSqliteExecutor } from "./node-sqlite-executor";

/** Relógio que o teste avança: o instante é um ISO-8601 com o fuso de Brasília, como no aparelho. */
export class MutableClock implements IClockService {
  constructor(private current: string) {}

  now(): string {
    return this.current;
  }

  todayLocal(): LocalDate {
    return LocalDate.parse(this.current.slice(0, 10));
  }

  set(iso: string): void {
    this.current = iso;
  }

  /** Avança `minutes` minutos mantendo o fuso -03:00 (o Brasil não tem horário de verão desde 2019). */
  advanceMinutes(minutes: number): void {
    const next = new Date(Date.parse(this.current) + minutes * 60_000);
    const local = new Date(next.getTime() - 3 * 3_600_000);
    this.current = `${local.toISOString().slice(0, 19)}-03:00`;
  }

  /** Vai para o mesmo horário `days` dias depois. */
  advanceDays(days: number): void {
    this.advanceMinutes(days * 24 * 60);
  }
}

export type SqliteAppOptions = {
  /** `:memory:` (padrão) ou o caminho de um arquivo, para fechar e reabrir o mesmo banco. */
  readonly filename?: string;
  readonly now?: string;
  readonly notificationPermission?: NotificationPermissionStatus;
};

/**
 * Container do app (`createAppContainer`) com os DataSources SQLite reais do app sobre o `node:sqlite`,
 * com todas as migrações, o relógio controlado pelo teste e os dublês de notificação e virada do dia (#548).
 * Nível 2 do `docs/06-quality/guia-testes.md`: só os serviços do sistema são trocados.
 */
export function createSqliteApp(options: SqliteAppOptions = {}) {
  const executor = new NodeSqliteExecutor(options.filename ?? ":memory:");
  const dataVersion = new SqlWriteCounter();
  const provider = new DatabaseProvider(async () => new VersionedSqlExecutor(executor, dataVersion));
  const clock = new MutableClock(options.now ?? "2026-11-16T10:00:00-03:00");
  const notifications = new FakeNotificationService(options.notificationPermission ?? "granted");
  const dayChange = new FakeDayChangeService();
  const app = createAppContainer({
    dataSources: createSqliteDataSources(provider, dataVersion),
    services: { clock, notifications, dayChange },
  });
  return { app, useCases: app.useCases, executor, clock, notifications, dayChange, close: () => executor.close() };
}

export type SqliteApp = ReturnType<typeof createSqliteApp>;
