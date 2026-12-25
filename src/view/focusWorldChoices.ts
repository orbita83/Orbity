import type { CosmosState } from "../viewmodel/useCosmosViewModel";
import type { PlanetShopItem } from "./components/PlanetShopDialog";

/**
 * Astros que o Modo Foco oferece (#611): o Observatório de Índigo primeiro, sempre disponível, e depois
 * os astros das constelações, na ordem do Cosmos, com as estrelas acesas de cada uma. A liberação é a
 * mesma do Cosmos (RF-0018): só a constelação completa libera o astro.
 */
export function focusWorldChoices(
  worlds: CosmosState["worlds"],
  constellations: CosmosState["constellations"],
  lit: readonly string[],
): PlanetShopItem[] {
  const [first] = worlds;
  const initial: PlanetShopItem[] = first
    ? [{ id: first.id, name: "", worldId: first.id, worldName: first.name, lit: 0, total: 0, alwaysAvailable: true }]
    : [];
  return [
    ...initial,
    ...constellations.map((group) => ({
      id: group.id,
      name: group.name,
      worldId: group.worldId,
      worldName: worlds.find((candidate) => candidate.id === group.worldId)?.name ?? group.name,
      lit: group.stars.filter((star) => lit.includes(star.id)).length,
      total: group.stars.length,
    })),
  ];
}
