import type { AchievementDefinition } from "@/model/entities/achievement";

export type AchievementUnlockedListener = (unlocked: readonly AchievementDefinition[]) => void;

/**
 * Canal de avisos de conquistas desbloqueadas (conquistas.md D10). Quem verifica publica; o toast
 * global assina. O retroativo silencioso não publica (D4).
 */
export interface IAchievementEvents {
  publish(unlocked: readonly AchievementDefinition[]): void;
  subscribe(listener: AchievementUnlockedListener): () => void;
}
