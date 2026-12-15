import { DatabaseProvider } from "@/infra/database/databaseProvider";
import { COSMOS_PREVIEW_CODE } from "@/model/entities/cosmosPreview";
import { LocalDate } from "@/model/entities/localDate";
import { CosmosUseCases } from "@/usecase/cosmosUseCases";
import { NodeSqliteExecutor } from "../../../tests/fixtures/node-sqlite-executor";
import { SqliteCosmosDataSource } from "./sqliteCosmosDataSource";

it("guarda o fim da visualização no banco e a mantém ao recriar a fonte de dados", async () => {
  const executor = new NodeSqliteExecutor();
  try {
    const provider = new DatabaseProvider(async () => executor);
    const clock = { now: () => "2026-12-14T15:00:00-03:00", todayLocal: () => LocalDate.parse("2026-12-14") };
    expect(await new SqliteCosmosDataSource(provider).getPreviewUntil()).toBeNull();

    const cosmos = new CosmosUseCases(new SqliteCosmosDataSource(provider), undefined, clock);
    const { previewUntil } = await cosmos.redeemCode(COSMOS_PREVIEW_CODE);
    expect(previewUntil).toBe("2026-12-14T18:40:00.000Z");

    // Como depois de fechar e abrir o app: outra instância sobre o mesmo banco.
    const reopened = new CosmosUseCases(new SqliteCosmosDataSource(provider), undefined, clock);
    expect(await reopened.getPreviewUntil()).toBe(previewUntil);
    expect((await reopened.load()).lit.length).toBeGreaterThan(30);

    // O código só vale uma vez: nem a mesma instância nem uma nova conseguem aplicá-lo de novo.
    await expect(cosmos.redeemCode(COSMOS_PREVIEW_CODE)).rejects.toThrow("Este código já foi usado.");
    await expect(reopened.redeemCode(COSMOS_PREVIEW_CODE)).rejects.toThrow("Este código já foi usado.");
    expect(await new SqliteCosmosDataSource(provider).getPreviewUntil()).toBe(previewUntil);
  } finally {
    executor.close();
  }
});
