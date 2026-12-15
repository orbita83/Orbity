import type { CosmosPreview } from "@/model/entities/cosmosPreview";
import type {
  CosmosPurchaseResult,
  CosmosSnapshot,
  UnlockedWorldEvent,
} from "@/model/entities/cosmos";

export interface ICosmosUseCases {
  load(): Promise<CosmosSnapshot>;
  purchase(starId: string): Promise<CosmosPurchaseResult>;
  equip(worldId: string): Promise<void>;
  /** Aplica um código especial: libera todos os astros para visualização por um tempo. */
  redeemCode(code: string): Promise<CosmosPreview>;
  /** Fim da visualização liberada, ou `null` quando não há visualização ativa. */
  getPreviewUntil(): Promise<string | null>;
  subscribeWorldUnlocked(
    listener: (event: UnlockedWorldEvent) => void,
  ): () => void;
}
