import { MemoryCosmosDataSource } from "@/infra/datasources/memoryCosmosDataSource";

describe("MemoryCosmosDataSource", () => {
  it("inicia com saldo configurável em memória, debita estrelas e credita bônus ao completar constelação", async () => {
    const store = new MemoryCosmosDataSource(100);
    expect(await store.load()).toEqual({
      balance: 100,
      lit: [],
      equipped: "default-observatory",
    });

    await store.purchase("lyra-1", "lyra", 2, 5, 4);
    expect(await store.load()).toEqual({
      balance: 98,
      lit: ["lyra-1"],
      equipped: "default-observatory",
    });

    await store.purchase("lyra-2", "lyra", 2, 5, 4);
    await store.purchase("lyra-3", "lyra", 2, 5, 4);
    await store.purchase("lyra-4", "lyra", 3, 5, 4);
    await store.purchase("lyra-5", "lyra", 3, 5, 4);
    await store.equip("world-lyra");

    expect(await store.load()).toEqual({
      balance: 92,
      lit: ["lyra-1", "lyra-2", "lyra-3", "lyra-4", "lyra-5"],
      equipped: "world-lyra",
    });

    const restarted = new MemoryCosmosDataSource(100);
    expect(await restarted.load()).toEqual({
      balance: 100,
      lit: [],
      equipped: "default-observatory",
    });
  });

  it("rejeita compra repetida ou com saldo insuficiente", async () => {
    const store = new MemoryCosmosDataSource(3);
    await store.purchase("lyra-1", "lyra", 2, 5, 4);

    await expect(store.purchase("lyra-1", "lyra", 2, 5, 4)).rejects.toThrow();
    await expect(store.purchase("lyra-2", "lyra", 2, 5, 4)).rejects.toThrow();
  });
});
