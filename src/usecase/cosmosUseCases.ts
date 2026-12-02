import type { ICosmosDataSource } from "@/model/datasources/iCosmosDataSource";
import { constellations, worlds } from "@/model/entities/cosmos";
import { ValidationError } from "@/model/errors";
import type { ICosmosUseCases } from "./iCosmosUseCases";

export class CosmosUseCases implements ICosmosUseCases {
  constructor(private readonly store: ICosmosDataSource) {}

  load() {
    return this.store.load();
  }

  async purchase(starId: string) {
    for (const group of constellations) {
      const star = group.stars.find((item) => item.id === starId);
      if (star)
        return this.store.purchase(
          star.id,
          group.id,
          star.cost,
          group.stars.length,
          group.bonus,
        );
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
}
