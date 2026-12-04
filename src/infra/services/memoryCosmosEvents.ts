import type { UnlockedWorldEvent } from "@/model/entities/cosmos";
import type {
  ICosmosEvents,
  WorldUnlockedListener,
} from "@/model/services/iCosmosEvents";

/** Canal de avisos de planetas desbloqueados em memória enquanto o app está aberto. */
export class MemoryCosmosEvents implements ICosmosEvents {
  private readonly listeners = new Set<WorldUnlockedListener>();

  publish(event: UnlockedWorldEvent): void {
    for (const listener of [...this.listeners]) {
      listener(event);
    }
  }

  subscribe(listener: WorldUnlockedListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
