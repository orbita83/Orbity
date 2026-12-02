import type {
  CosmosPurchaseResult,
  CosmosSnapshot,
} from "@/model/entities/cosmos";

export interface ICosmosDataSource {
  load(): Promise<CosmosSnapshot>;
  purchase(
    star: string,
    group: string,
    cost: number,
    count: number,
    bonus: number,
  ): Promise<CosmosPurchaseResult>;
  equip(worldId: string): Promise<void>;
}
