import type { ICosmosDataSource } from "@/model/datasources/iCosmosDataSource";
import type {
  CosmosPurchaseResult,
  CosmosSnapshot,
} from "@/model/entities/cosmos";
import { ValidationError } from "@/model/errors";

/** Fonte em memória usada apenas no sandbox de desenvolvimento do Cosmos. */
export class MemoryCosmosDataSource implements ICosmosDataSource {
  private balance: number;
  private readonly lit = new Set<string>();
  private readonly constellationLit = new Map<string, number>();
  private equipped = "default-observatory";
  private previewUntil: string | null = null;

  constructor(initialBalance = 0) {
    this.balance = initialBalance;
  }

  async load(): Promise<CosmosSnapshot> {
    return {
      balance: this.balance,
      lit: [...this.lit],
      equipped: this.equipped,
    };
  }

  async purchase(
    star: string,
    group: string,
    cost: number,
    count: number,
    bonus: number,
  ): Promise<CosmosPurchaseResult> {
    if (this.lit.has(star) || this.balance < cost) {
      throw new ValidationError("Confira o saldo e as estrelas já acesas.");
    }
    this.lit.add(star);
    const nextCount = (this.constellationLit.get(group) ?? 0) + 1;
    this.constellationLit.set(group, nextCount);
    const completed = nextCount === count;
    this.balance = this.balance - cost + (completed ? bonus : 0);
    return { completed };
  }

  async equip(worldId: string): Promise<void> {
    this.equipped = worldId;
  }

  async getPreviewUntil(): Promise<string | null> {
    return this.previewUntil;
  }

  async startPreview(until: string): Promise<boolean> {
    if (this.previewUntil !== null) return false;
    this.previewUntil = until;
    return true;
  }
}
