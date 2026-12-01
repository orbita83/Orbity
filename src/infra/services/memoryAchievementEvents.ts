import type { AchievementDefinition } from "@/model/entities/achievement";
import type { AchievementUnlockedListener, IAchievementEvents } from "@/model/services/iAchievementEvents";

/** Canal de avisos de conquistas em memória, vivo enquanto o app está aberto (conquistas.md D10). */
export class MemoryAchievementEvents implements IAchievementEvents {
  private readonly listeners = new Set<AchievementUnlockedListener>();

  publish(unlocked: readonly AchievementDefinition[]): void {
    if (unlocked.length === 0) return;
    for (const listener of [...this.listeners]) {
      listener(unlocked);
    }
  }

  subscribe(listener: AchievementUnlockedListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
