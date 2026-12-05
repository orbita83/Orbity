import { createPersistence, resolveCosmosDevStars } from "@/di/persistence";
import { MemoryCosmosDataSource } from "@/infra/datasources/memoryCosmosDataSource";
import { SqliteCosmosDataSource } from "@/infra/datasources/sqliteCosmosDataSource";

describe("resolveCosmosDevStars", () => {
  it("retorna o saldo configurado em __DEV__ fora do Jest para inteiros positivos", () => {
    expect(
      resolveCosmosDevStars(true, { EXPO_PUBLIC_COSMOS_DEV_STARS: "100" }),
    ).toBe(100);
  });

  it("retorna null fora de __DEV__, no Jest ou para valores inválidos", () => {
    expect(
      resolveCosmosDevStars(false, { EXPO_PUBLIC_COSMOS_DEV_STARS: "100" }),
    ).toBeNull();
    expect(
      resolveCosmosDevStars(true, {
        JEST_WORKER_ID: "1",
        EXPO_PUBLIC_COSMOS_DEV_STARS: "100",
      }),
    ).toBeNull();
    for (const value of [undefined, "", "0", "-10", "abc", "12.5"]) {
      expect(
        resolveCosmosDevStars(true, { EXPO_PUBLIC_COSMOS_DEV_STARS: value }),
      ).toBeNull();
    }
  });
});

describe("createPersistence", () => {
  const originalWorkerId = process.env.JEST_WORKER_ID;
  const originalDevStars = process.env.EXPO_PUBLIC_COSMOS_DEV_STARS;

  afterEach(() => {
    if (originalWorkerId === undefined) {
      delete process.env.JEST_WORKER_ID;
    } else {
      process.env.JEST_WORKER_ID = originalWorkerId;
    }
    if (originalDevStars === undefined) {
      delete process.env.EXPO_PUBLIC_COSMOS_DEV_STARS;
    } else {
      process.env.EXPO_PUBLIC_COSMOS_DEV_STARS = originalDevStars;
    }
  });

  it("usa MemoryCosmosDataSource(100) em __DEV__ fora do Jest com EXPO_PUBLIC_COSMOS_DEV_STARS=100", async () => {
    delete process.env.JEST_WORKER_ID;
    process.env.EXPO_PUBLIC_COSMOS_DEV_STARS = "100";

    const persistence = createPersistence();

    expect(persistence.cosmos).toBeInstanceOf(MemoryCosmosDataSource);
    expect(await persistence.cosmos.load()).toEqual({
      balance: 100,
      lit: [],
      equipped: "default-observatory",
    });
  });

  it("usa SqliteCosmosDataSource quando JEST_WORKER_ID está ativo ou a env está ausente", () => {
    process.env.JEST_WORKER_ID = "1";
    process.env.EXPO_PUBLIC_COSMOS_DEV_STARS = "100";
    expect(createPersistence().cosmos).toBeInstanceOf(SqliteCosmosDataSource);

    delete process.env.JEST_WORKER_ID;
    delete process.env.EXPO_PUBLIC_COSMOS_DEV_STARS;
    expect(createPersistence().cosmos).toBeInstanceOf(SqliteCosmosDataSource);
  });
});
