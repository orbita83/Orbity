import type {
  CosmosPurchaseResult,
  CosmosSnapshot,
  UnlockedWorldEvent,
} from "@/model/entities/cosmos";

export interface ICosmosUseCases {
  load(): Promise<CosmosSnapshot>;
  purchase(starId: string): Promise<CosmosPurchaseResult>;
  equip(worldId: string): Promise<void>;
  subscribeWorldUnlocked(
    listener: (event: UnlockedWorldEvent) => void,
  ): () => void;
}
