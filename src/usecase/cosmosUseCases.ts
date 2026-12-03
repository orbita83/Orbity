import type { ICosmosDataSource } from "@/model/datasources/iCosmosDataSource";
import {
  constellations,
  worlds,
  type UnlockedWorldEvent,
} from "@/model/entities/cosmos";
import { ValidationError } from "@/model/errors";
import type { ICosmosEvents } from "@/model/services/iCosmosEvents";
import type { ICosmosUseCases } from "./iCosmosUseCases";

export class CosmosUseCases implements ICosmosUseCases {
  constructor(
    private readonly store: ICosmosDataSource,
    private readonly events?: ICosmosEvents,
  ) {}

  load() {
    return this.store.load();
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
          "Complete a constelação para usar este planeta.",
        );
      }
    }
    await this.store.equip(worldId);
  }

  subscribeWorldUnlocked(listener: (event: UnlockedWorldEvent) => void) {
    return this.events ? this.events.subscribe(listener) : () => undefined;
  }
}
