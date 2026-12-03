import { MemoryCosmosDataSource } from "@/infra/datasources/memoryCosmosDataSource";
import { MemoryCosmosEvents } from "@/infra/services/memoryCosmosEvents";
import { worlds } from "@/model/entities/cosmos";
import { ValidationError } from "@/model/errors";
import { CosmosUseCases } from "@/usecase/cosmosUseCases";

describe("CosmosUseCases", () => {
  it("publica exatamente um evento de planeta ao acender a última estrela e nunca em compras intermediárias ou repetidas", async () => {
    const store = new MemoryCosmosDataSource(30);
    const events = new MemoryCosmosEvents();
    const cosmos = new CosmosUseCases(store, events);
    const listener = jest.fn();
    const unsubscribe = cosmos.subscribeWorldUnlocked(listener);

    for (const id of ["lyra-1", "lyra-2", "lyra-3", "lyra-4"]) {
      const result = await cosmos.purchase(id);
      expect(result).toEqual({ completed: false });
    }
    expect(listener).not.toHaveBeenCalled();

    const concurrent = await Promise.allSettled([
      cosmos.purchase("lyra-5"),
      cosmos.purchase("lyra-5"),
    ]);
    expect(
      concurrent.filter((item) => item.status === "fulfilled"),
    ).toEqual([{ status: "fulfilled", value: { completed: true } }]);
    expect(
      concurrent.filter((item) => item.status === "rejected"),
    ).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({
      world: worlds.find((world) => world.id === "world-lyra"),
      constellationName: "Lyra",
      bonus: 4,
    });

    await expect(cosmos.purchase("lyra-5")).rejects.toThrow(ValidationError);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("conclui a compra mesmo quando um assinante do aviso de planeta falha", async () => {
    const store = new MemoryCosmosDataSource(30);
    const events = new MemoryCosmosEvents();
    const cosmos = new CosmosUseCases(store, events);
    cosmos.subscribeWorldUnlocked(() => {
      throw new Error("listener");
    });

    for (const id of ["lyra-1", "lyra-2", "lyra-3", "lyra-4"]) {
      await cosmos.purchase(id);
    }
    await expect(cosmos.purchase("lyra-5")).resolves.toEqual({ completed: true });
    expect((await cosmos.load()).lit).toContain("lyra-5");
  });
});
