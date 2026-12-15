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
  /** Fim da visualização liberada por código (ISO-8601), ou `null` se nunca foi liberada. */
  getPreviewUntil(): Promise<string | null>;
  /**
   * Libera a visualização até `until`, uma única vez na vida do app. Resolve `false`, sem alterar
   * nada, se o código já foi usado (mesmo que a visualização anterior já tenha acabado).
   */
  startPreview(until: string): Promise<boolean>;
}
