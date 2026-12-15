import { constellations, currentConstellationProgress, worlds } from "./cosmos";

/**
 * Palco mais estreito em que o mapa da constelação aparece (dp): numa tela de 320 dp, menos o padding do
 * conteúdo (`space.lg`, 24 dp) e o do cartão (`space.md`, 16 dp) dos dois lados. O alvo de cada estrela tem 48 dp.
 */
const NARROW_STAGE = 240;
const TARGET = 48;
const TARGET_GAP = 8;

describe("catálogo do Cosmos", () => {
  it("cada constelação libera um mundo próprio, e todo mundo (menos o inicial) vem de uma constelação", () => {
    const worldIds = new Set(worlds.map((world) => world.id));
    constellations.forEach((group) => expect(worldIds.has(group.worldId)).toBe(true));
    expect(new Set(constellations.map((group) => group.worldId)).size).toBe(constellations.length);
    expect(worlds.map((world) => world.id).slice(1)).toEqual(constellations.map((group) => group.worldId));
  });

  it("ids de constelação, de mundo e de estrela não se repetem", () => {
    const stars = constellations.flatMap((group) => group.stars.map((star) => star.id));
    expect(new Set(stars).size).toBe(stars.length);
    expect(new Set(constellations.map((group) => group.id)).size).toBe(constellations.length);
    expect(new Set(worlds.map((world) => world.id)).size).toBe(worlds.length);
  });

  it("os alvos de 48 dp das estrelas dos quatro astros novos ficam a 8 dp um do outro num palco de 240 dp", () => {
    const needed = ((TARGET + TARGET_GAP) / NARROW_STAGE) * 100;
    for (const group of constellations.filter((item) => ["cassiopeia", "taurus", "sagittarius", "carina"].includes(item.id))) {
      group.stars.forEach((a, i) =>
        group.stars.slice(i + 1).forEach((b) => {
          const apart = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
          expect({ pair: `${a.id} ${b.id}`, ok: apart >= needed }).toEqual({ pair: `${a.id} ${b.id}`, ok: true });
        }),
      );
    }
  });

  it("o preço sobe dentro de cada constelação e de uma constelação para a seguinte", () => {
    let previousFirst = 0;
    for (const group of constellations) {
      const costs = group.stars.map((star) => star.cost);
      expect([...costs].sort((a, b) => a - b)).toEqual(costs);
      expect(costs[0]).toBeGreaterThan(previousFirst);
      previousFirst = costs[0];
    }
  });

  it("as arestas ligam estrelas que existem e o mapa cabe no quadro, longe da nave de ajuda", () => {
    for (const group of constellations) {
      group.edges.forEach(([from, to]) => {
        expect(group.stars[from]).toBeDefined();
        expect(group.stars[to]).toBeDefined();
      });
      for (const star of group.stars) {
        expect(star.x).toBeGreaterThanOrEqual(8);
        expect(star.x).toBeLessThanOrEqual(92);
        expect(star.y).toBeGreaterThanOrEqual(8);
        expect(star.y).toBeLessThanOrEqual(92);
        // A nave de ajuda pousa no canto inferior esquerdo do mapa de 240 dp (comentário em cygnus).
        if (star.y >= 70) expect(star.x).toBeGreaterThanOrEqual(37);
      }
    }
  });

  it("todo mundo tem os quatro estágios de formação e um tipo que o modelo 3D conhece", () => {
    const archetypes = ["rocky", "crystal", "garden", "gas", "ocean", "solarSystem", "neutronStar", "blackHole", "hypernova"];
    for (const world of worlds) {
      expect(world.formationStages).toHaveLength(4);
      expect(archetypes).toContain(world.archetype);
    }
  });

  it("depois de completar uma constelação, a próxima é a seguinte da lista, até a última (Carina)", () => {
    const litThrough = (count: number) =>
      constellations.slice(0, count).flatMap((group) => group.stars.map((star) => star.id));

    expect(currentConstellationProgress(litThrough(4)).name).toBe("Cassiopeia");
    expect(currentConstellationProgress(litThrough(7)).worldName).toBe("Hipernova de Carina");
    expect(currentConstellationProgress(litThrough(8)).name).toBe("Carina");
  });
});
