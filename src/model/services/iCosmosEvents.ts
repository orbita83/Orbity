import type { UnlockedWorldEvent } from "@/model/entities/cosmos";

export type WorldUnlockedListener = (event: UnlockedWorldEvent) => void;

/** Canal de avisos de planetas desbloqueados no Cosmos. */
export interface ICosmosEvents {
  publish(event: UnlockedWorldEvent): void;
  subscribe(listener: WorldUnlockedListener): () => void;
}
