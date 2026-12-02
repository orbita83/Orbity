import type { CosmosSnapshot } from "@/model/entities/cosmos";

export interface ICosmosUseCases {
  load(): Promise<CosmosSnapshot>;
  purchase(starId: string): Promise<void>;
  equip(worldId: string): Promise<void>;
}
