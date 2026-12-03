import { DatabaseProvider } from "@/infra/database/databaseProvider";
import { SqliteCosmosDataSource } from "./sqliteCosmosDataSource";
import { SqliteFocusSessionDataSource } from "./sqliteFocusSessionDataSource";
import { CosmosUseCases } from "@/usecase/cosmosUseCases";
import { createFocusSessionFixture } from "@/model/__fixtures__/focusSession.fixture";
import { NodeSqliteExecutor } from "../../../tests/fixtures/node-sqlite-executor";

it("credita blocos completos uma vez, protege compras concorrentes e libera Lyra só após a última estrela", async () => {
  const executor = new NodeSqliteExecutor();
  try {
    const provider = new DatabaseProvider(async () => executor);
    const sessions = new SqliteFocusSessionDataSource(provider);
    const cosmos = new CosmosUseCases(new SqliteCosmosDataSource(provider));
    const session = createFocusSessionFixture({
      focusDurationMinutes: 45,
      status: "ended",
      accumulatedFocusMs: 45 * 60000 - 1,
    });
    await sessions.save(session);
    expect((await cosmos.load()).balance).toBe(0);
    await expect(cosmos.purchase("lyra-1")).rejects.toThrow();
    await expect(cosmos.equip("world-lyra")).rejects.toThrow();
    const finished = { ...session, accumulatedFocusMs: 3 * 45 * 60000 };
    await sessions.save(finished);
    await sessions.save(finished);
    expect((await cosmos.load()).balance).toBe(15);
    const results = await Promise.allSettled([
      cosmos.purchase("lyra-1"),
      cosmos.purchase("lyra-1"),
    ]);
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toEqual([{ status: "fulfilled", value: { completed: false } }]);
    for (const id of ["lyra-2", "lyra-3", "lyra-4"]) {
      expect(await cosmos.purchase(id)).toEqual({ completed: false });
    }
    expect(await cosmos.purchase("lyra-5")).toEqual({ completed: true });
    await expect(cosmos.purchase("lyra-5")).rejects.toThrow();
    await cosmos.equip("world-lyra");
    expect(await cosmos.load()).toMatchObject({
      balance: 7,
      equipped: "world-lyra",
      lit: ["lyra-1", "lyra-2", "lyra-3", "lyra-4", "lyra-5"],
    });
  } finally {
    executor.close();
  }
});
