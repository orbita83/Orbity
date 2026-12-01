import { MemoryAchievementEvents } from "@/infra/services/memoryAchievementEvents";
import { ACHIEVEMENT_CATALOG } from "@/model/entities/achievement";

describe("MemoryAchievementEvents", () => {
  it("entrega as conquistas a quem assina e para depois de cancelar", () => {
    const events = new MemoryAchievementEvents();
    const listener = jest.fn();
    const unsubscribe = events.subscribe(listener);

    events.publish([ACHIEVEMENT_CATALOG[0]]);
    expect(listener).toHaveBeenCalledWith([ACHIEVEMENT_CATALOG[0]]);

    unsubscribe();
    events.publish([ACHIEVEMENT_CATALOG[1]]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("não avisa quando a lista está vazia", () => {
    const events = new MemoryAchievementEvents();
    const listener = jest.fn();
    events.subscribe(listener);
    events.publish([]);
    expect(listener).not.toHaveBeenCalled();
  });
});
