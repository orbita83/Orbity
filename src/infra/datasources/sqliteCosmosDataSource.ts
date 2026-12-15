import type { DatabaseProvider } from "@/infra/database/databaseProvider";
import { toDataSourceError } from "@/infra/database/persistenceError";
import type { ICosmosDataSource } from "@/model/datasources/iCosmosDataSource";
import { ValidationError } from "@/model/errors";

// O tempo persistido já desconta pausas. A divisão inteira conta apenas blocos completos.
const balance = `(SELECT COUNT(*) FROM stars)
  + (SELECT COALESCE(SUM((accumulated_focus_ms / (60000 * focus_duration_minutes))
    * ((focus_duration_minutes + 9) / 10)), 0) FROM focus_sessions)
  - (SELECT COALESCE(SUM(net_cost), 0) FROM cosmos_purchases)`;

// Chave de `app_state` com o fim da visualização liberada por código (ISO-8601).
const PREVIEW_KEY = "cosmos_preview_until";

export class SqliteCosmosDataSource implements ICosmosDataSource {
  constructor(private readonly provider: DatabaseProvider) {}

  async load() {
    try {
      const db = await this.provider.get();
      const [row] = await db.all<{
        balance: number;
        equipped: string;
        lit: string;
      }>(
        `SELECT ${balance} AS balance, equipped,
          (SELECT json_group_array(star) FROM cosmos_purchases) AS lit FROM cosmos_settings`,
      );
      return {
        balance: row.balance,
        equipped: row.equipped,
        lit: JSON.parse(row.lit) as string[],
      };
    } catch (error) {
      throw toDataSourceError(error);
    }
  }

  async purchase(
    star: string,
    group: string,
    cost: number,
    count: number,
    bonus: number,
  ) {
    try {
      const db = await this.provider.get();
      const rows = await db.all<{ star: string; net_cost: number }>(
        `INSERT OR IGNORE INTO cosmos_purchases(star, constellation, net_cost)
        SELECT ?, ?, ? - CASE WHEN (SELECT COUNT(*) FROM cosmos_purchases WHERE constellation = ?) = ?
          THEN ? ELSE 0 END WHERE (${balance}) >= ? RETURNING star, net_cost`,
        [star, group, cost, group, count - 1, bonus, cost],
      );
      if (!rows.length)
        throw new ValidationError("Confira o saldo e as estrelas já acesas.");
      return { completed: rows[0].net_cost < cost };
    } catch (error) {
      throw toDataSourceError(error);
    }
  }

  async equip(worldId: string) {
    try {
      await (
        await this.provider.get()
      ).run("UPDATE cosmos_settings SET equipped = ?", [worldId]);
    } catch (error) {
      throw toDataSourceError(error);
    }
  }

  async getPreviewUntil() {
    try {
      const db = await this.provider.get();
      const rows = await db.all<{ value: string }>("SELECT value FROM app_state WHERE key = ?", [PREVIEW_KEY]);
      return rows[0]?.value ?? null;
    } catch (error) {
      throw toDataSourceError(error);
    }
  }

  async startPreview(until: string) {
    try {
      // Uma só linha por vida do app: se já existe (mesmo vencida), nada é inserido e o código está gasto.
      const rows = await (
        await this.provider.get()
      ).all<{ key: string }>(
        "INSERT OR IGNORE INTO app_state (key, value) VALUES (?, ?) RETURNING key",
        [PREVIEW_KEY, until],
      );
      return rows.length > 0;
    } catch (error) {
      throw toDataSourceError(error);
    }
  }
}
