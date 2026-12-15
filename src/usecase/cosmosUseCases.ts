import type { ICosmosDataSource } from "@/model/datasources/iCosmosDataSource";
import {
  constellations,
  worlds,
  type CosmosSnapshot,
  type UnlockedWorldEvent,
} from "@/model/entities/cosmos";
import {
  COSMOS_PREVIEW_MINUTES,
  isCosmosPreviewCode,
  type CosmosPreview,
} from "@/model/entities/cosmosPreview";
import { ValidationError } from "@/model/errors";
import type { IClockService } from "@/model/services/iClockService";
import type { ICosmosEvents } from "@/model/services/iCosmosEvents";
import type { ICosmosUseCases } from "./iCosmosUseCases";

export class CosmosUseCases implements ICosmosUseCases {
  constructor(
    private readonly store: ICosmosDataSource,
    private readonly events?: ICosmosEvents,
    private readonly clock?: IClockService,
  ) {}

  /**
   * Com a visualização liberada por código ativa, todas as estrelas aparecem acesas e todos os astros
   * podem ser equipados, sem gravar nada: saldo e compras continuam os reais. Sem ela, um astro
   * equipado durante a visualização e ainda bloqueado volta ao Observatório.
   */
  async load() {
    const snapshot = await this.store.load();
    const previewUntil = await this.getPreviewUntil();
    if (previewUntil) {
      return {
        ...snapshot,
        lit: constellations.flatMap((group) => group.stars.map((star) => star.id)),
        previewUntil,
      };
    }
    return this.releaseLockedWorld(snapshot);
  }

  async redeemCode(code: string): Promise<CosmosPreview> {
    if (!isCosmosPreviewCode(code)) {
      throw new ValidationError("Código não reconhecido. Confira e tente de novo.");
    }
    const previewUntil = new Date(this.nowMs() + COSMOS_PREVIEW_MINUTES * 60_000).toISOString();
    if (!(await this.store.startPreview(previewUntil))) {
      throw new ValidationError("Este código já foi usado.");
    }
    return { previewUntil };
  }

  async getPreviewUntil() {
    const until = await this.store.getPreviewUntil();
    return until !== null && Date.parse(until) > this.nowMs() ? until : null;
  }

  private nowMs() {
    return Date.parse(this.clock?.now() ?? new Date().toISOString());
  }

  private async releaseLockedWorld(snapshot: CosmosSnapshot): Promise<CosmosSnapshot> {
    const group = constellations.find((item) => item.worldId === snapshot.equipped);
    if (!group || group.stars.every((star) => snapshot.lit.includes(star.id))) return snapshot;
    await this.store.equip(worlds[0].id);
    return { ...snapshot, equipped: worlds[0].id };
  }

  async purchase(starId: string) {
    for (const group of constellations) {
      const star = group.stars.find((item) => item.id === starId);
      if (star) {
        const result = await this.store.purchase(
          star.id,
          group.id,
          star.cost,
          group.stars.length,
          group.bonus,
        );
        if (result.completed) {
          const world = worlds.find((item) => item.id === group.worldId);
          if (world) {
            // A compra já foi gravada: uma falha no aviso não pode fazê-la parecer falha.
            try {
              this.events?.publish({
                world,
                constellationName: group.name,
                bonus: group.bonus,
              });
            } catch {
              // O aviso de planeta é acessório; a carteira e o mapa já refletem a compra.
            }
          }
        }
        return result;
      }
    }
    throw new ValidationError("Estrela desconhecida.");
  }

  async equip(worldId: string) {
    if (worldId !== worlds[0].id) {
      const group = constellations.find((item) => item.worldId === worldId);
      const { lit } = await this.load();
      if (!group || !group.stars.every((star) => lit.includes(star.id))) {
        throw new ValidationError(
          "Complete a constelação para usar este astro.",
        );
      }
    }
    await this.store.equip(worldId);
  }

  subscribeWorldUnlocked(listener: (event: UnlockedWorldEvent) => void) {
    return this.events ? this.events.subscribe(listener) : () => undefined;
  }
}
