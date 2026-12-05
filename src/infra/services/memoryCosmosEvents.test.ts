import { MemoryCosmosEvents } from "@/infra/services/memoryCosmosEvents";
import { worlds } from "@/model/entities/cosmos";

describe("MemoryCosmosEvents", () => {
  it("entrega eventos de planeta desbloqueado aos assinantes e para após cancelar assinatura", () => {
    const events = new MemoryCosmosEvents();
    const listener = jest.fn();
    const unsubscribe = events.subscribe(listener);
    const payload = {
      world: worlds[1],
      constellationName: "Lyra",
      bonus: 4,
    };

    events.publish(payload);
    expect(listener).toHaveBeenCalledWith(payload);

    unsubscribe();
    events.publish({
      world: worlds[2],
      constellationName: "Cygnus",
      bonus: 4,
    });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
