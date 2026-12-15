import * as THREE from "three";
import { worlds, type FocusWorld } from "@/model/entities/cosmos";
import { FRAME_RADIUS } from "@/view/planets/mountPlanetCanvas";
import { HYPERNOVA_MAX_RATE } from "@/view/planets/hypernovaBuilder";
import { PULSAR_PERIOD } from "@/view/planets/neutronStarBuilder";
import { buildPlanetRig, type PlanetRig } from "@/view/planets/planetBuilder";

// As texturas dos planetas são pintadas num canvas do navegador, que não existe no Jest; os astros não usam texturas.
jest.mock("@/view/planets/planetTextures", () => {
  const { Texture } = jest.requireActual<typeof import("three")>("three");
  const textures = () => new Proxy({}, { get: () => new Texture() });
  return {
    createRockyTextures: textures,
    createGasGiantTextures: textures,
    createCrystalTextures: textures,
    createGardenTextures: textures,
    createOceanTextures: textures,
    createMoonTexture: () => new Texture(),
  };
});

const FRAME = 1 / 60;
const world = (archetype: FocusWorld["archetype"]): FocusWorld => {
  const found = worlds.find((candidate) => candidate.archetype === archetype);
  if (!found) throw new Error(`Mundo ${archetype} não encontrado.`);
  return found;
};
const stellarWorlds = (["blackHole", "neutronStar", "hypernova", "solarSystem"] as const).map(world);

/** Cada estágio num rig novo: o progresso visual só salta no primeiro quadro. */
const rigAt = (target: FocusWorld, progress: number, running = true): PlanetRig => {
  const rig = buildPlanetRig(target, 1, true);
  rig.update(progress, 0, 0, running);
  return rig;
};

const run = (rig: PlanetRig, progress: number, seconds: number, from = 0, running = true) => {
  for (let frame = 1; frame <= seconds * 60; frame += 1) rig.update(progress, FRAME, from + frame * FRAME, running);
};

/** Quantas peças com esse nome estão visíveis (visibilidade herdada incluída). */
const visibleCount = (rig: PlanetRig, name: string): number => {
  let count = 0;
  rig.group.traverseVisible((node) => {
    if (node.name === name) count += 1;
  });
  return count;
};

/**
 * Maior distância da origem entre os vértices de tudo o que está visível. Num `InstancedMesh`, cada
 * instância aplica a própria matriz (`getMatrixAt`) antes da matriz do mundo.
 */
const farthestVisibleVertex = (rig: PlanetRig): number => {
  rig.group.updateMatrixWorld(true);
  const vertex = new THREE.Vector3();
  const instance = new THREE.Matrix4();
  let farthest = 0;
  rig.group.traverseVisible((node) => {
    const geometry = (node as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    const position = geometry?.attributes.position;
    if (!position) return;
    const instanced = node as THREE.InstancedMesh;
    const copies = instanced.isInstancedMesh ? instanced.count : 1;
    for (let copy = 0; copy < copies; copy += 1) {
      if (instanced.isInstancedMesh) instanced.getMatrixAt(copy, instance);
      for (let i = 0; i < position.count; i += 1) {
        vertex.fromBufferAttribute(position, i);
        if (instanced.isInstancedMesh) vertex.applyMatrix4(instance);
        vertex.applyMatrix4(node.matrixWorld);
        farthest = Math.max(farthest, vertex.length());
      }
    }
  });
  return farthest;
};

const uniform = (rig: PlanetRig, name: string, key: string): number => {
  const node = rig.group.getObjectByName(name) as THREE.Mesh | THREE.Points;
  return (node.material as THREE.ShaderMaterial).uniforms[key].value;
};

describe("astros que não são planetas", () => {
  it("o Cosmos tem os quatro astros novos, um de cada tipo", () => {
    expect(stellarWorlds.map((item) => item.id)).toEqual([
      "world-sagittarius",
      "world-taurus",
      "world-carina",
      "world-cassiopeia",
    ]);
  });

  it.each(stellarWorlds.map((item) => [item.id, item] as const))(
    "%s: no fim da formação, tudo o que aparece cabe no quadro da câmera",
    (_, target) => {
      const rig = rigAt(target, 1);
      const limit = FRAME_RADIUS[target.archetype];
      for (let second = 0; second < 12; second += 1) {
        run(rig, 1, 1, second);
        expect(farthestVisibleVertex(rig)).toBeLessThanOrEqual(limit);
      }
      rig.dispose();
    },
  );

  it.each(stellarWorlds.map((item) => [item.id, item] as const))(
    "%s: libera todas as geometrias e materiais ao descartar o mundo",
    (_, target) => {
      const rig = rigAt(target, 1);
      const pending = new Set<THREE.BufferGeometry | THREE.Material>();
      const release = (resource: THREE.BufferGeometry | THREE.Material) => {
        pending.add(resource);
        resource.addEventListener("dispose", () => pending.delete(resource));
      };
      rig.group.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (mesh.geometry) release(mesh.geometry);
        [mesh.material].flat().forEach((material) => material && release(material));
      });
      expect(pending.size).toBeGreaterThan(5);
      rig.dispose();
      // Nuvens de pontos incluídas: nada pode ficar na GPU quando o mundo troca.
      expect([...pending]).toEqual([]);
    },
  );

  it("o teste de enquadramento enxerga um asteroide do cinturão movido para fora do quadro", () => {
    const rig = rigAt(world("solarSystem"), 1);
    const belt = rig.group.getObjectByName("solar-system-belt")?.children[0] as THREE.InstancedMesh;
    const far = new THREE.Matrix4().makeTranslation(FRAME_RADIUS.solarSystem * 3, 0, 0);
    belt.setMatrixAt(0, far);
    expect(farthestVisibleVertex(rig)).toBeGreaterThan(FRAME_RADIUS.solarSystem);
    rig.dispose();
  });

  it.each([
    ["blackHole", "black-hole-disk"],
    ["blackHole", "black-hole-lens"],
    ["hypernova", "hypernova-body"],
  ] as const)("%s: pausar ou retomar o foco muda a velocidade de %s sem saltar a fase", (archetype, name) => {
    const rig = rigAt(world(archetype), 1, false);
    run(rig, 1, 3, 0, false);
    const before = uniform(rig, name, "uTime");
    rig.update(1, 0, 3, true);
    expect(uniform(rig, name, "uTime")).toBeCloseTo(before, 6);
    rig.dispose();
  });

  it("o buraco negro mostra o disco depois do colapso, a lente e os jatos só no fim", () => {
    const blackHole = world("blackHole");
    const at = (progress: number) => {
      const rig = rigAt(blackHole, progress);
      const seen = {
        disk: visibleCount(rig, "black-hole-disk"),
        lens: visibleCount(rig, "black-hole-lens"),
        jets: visibleCount(rig, "black-hole-jet"),
      };
      rig.dispose();
      return seen;
    };

    expect(at(0.3)).toEqual({ disk: 0, lens: 0, jets: 0 });
    expect(at(0.7)).toEqual({ disk: 1, lens: 0, jets: 0 });
    expect(at(1)).toEqual({ disk: 1, lens: 1, jets: 2 });
  });

  it("a estrela de nêutrons acende o campo magnético e só depois os feixes do pulsar", () => {
    const pulsar = world("neutronStar");
    const at = (progress: number) => {
      const rig = rigAt(pulsar, progress);
      const seen = { field: visibleCount(rig, "neutron-star-field"), beams: visibleCount(rig, "neutron-star-beam") };
      rig.dispose();
      return seen;
    };

    expect(at(0.4)).toEqual({ field: 0, beams: 0 });
    expect(at(0.7)).toMatchObject({ beams: 0 });
    expect(at(0.7).field).toBeGreaterThan(0);
    expect(at(1)).toMatchObject({ beams: 2 });
  });

  it("o farol do pulsar leva pelo menos 2 s por volta (WCAG 2.3.1)", () => {
    expect(PULSAR_PERIOD).toBeGreaterThanOrEqual(2);

    const rig = rigAt(world("neutronStar"), 1);
    const beam = rig.group.getObjectByName("neutron-star-beam") as THREE.Object3D;
    const spin = (beam.parent as THREE.Object3D).parent as THREE.Object3D;
    const before = spin.rotation.y;
    run(rig, 1, 1);
    expect(spin.rotation.y - before).toBeLessThanOrEqual(Math.PI + 1e-6);
    rig.dispose();
  });

  it("a hipernova mostra a onda de choque na explosão e os lobos e jatos só no fim", () => {
    const hypernova = world("hypernova");
    const at = (progress: number) => {
      const rig = rigAt(hypernova, progress);
      const seen = {
        shock: visibleCount(rig, "hypernova-shock"),
        lobes: visibleCount(rig, "hypernova-lobe"),
        jets: visibleCount(rig, "hypernova-jet"),
      };
      rig.dispose();
      return seen;
    };

    expect(at(0.4)).toEqual({ shock: 0, lobes: 0, jets: 0 });
    expect(at(0.62)).toEqual({ shock: 1, lobes: 0, jets: 0 });
    expect(at(1)).toEqual({ shock: 1, lobes: 2, jets: 2 });
  });

  describe("a hipernova nunca vira um clarão", () => {
    /** Os brilhos que sobem durante a explosão e o remanescente, todos de 0 a ~1,5. */
    const brightness = (rig: PlanetRig): number[] => [
      uniform(rig, "hypernova-body", "uGlow"),
      uniform(rig, "hypernova-body", "uHeat"),
      uniform(rig, "hypernova-shock", "strength"),
      uniform(rig, "hypernova-glow", "strength"),
      uniform(rig, "hypernova-debris", "uOpacity"),
      uniform(rig, "hypernova-lobe", "strength"),
      uniform(rig, "hypernova-jet", "uStrength"),
    ];

    /** Maior mudança de qualquer brilho entre dois quadros, por segundo. */
    const fastestChange = (rig: PlanetRig, steps: { progress: number; seconds: number }[]): number => {
      let previous = brightness(rig);
      let fastest = 0;
      let clock = 0;
      for (const { progress, seconds } of steps) {
        for (let frame = 1; frame <= seconds * 60; frame += 1) {
          clock += FRAME;
          rig.update(progress, FRAME, clock, true);
          const current = brightness(rig);
          current.forEach((value, index) => {
            fastest = Math.max(fastest, Math.abs(value - previous[index]) / FRAME);
          });
          previous = current;
        }
      }
      return fastest;
    };
    const LIMIT = 1.3;

    it("num ciclo de foco longo, o brilho sobe devagar", () => {
      const rig = rigAt(world("hypernova"), 0);
      const steps = Array.from({ length: 120 }, (_, second) => ({ progress: (second + 1) / 120, seconds: 1 }));
      expect(fastestChange(rig, steps)).toBeLessThanOrEqual(LIMIT);
      rig.dispose();
    });

    it("num salto de 0,4 para 1 (botão de prévia)", () => {
      const rig = rigAt(world("hypernova"), 0.4);
      expect(fastestChange(rig, [{ progress: 1, seconds: 12 }])).toBeLessThanOrEqual(LIMIT);
      rig.dispose();
    });

    it("quando a sessão termina e o progresso volta de 1 para 0", () => {
      const rig = rigAt(world("hypernova"), 1);
      expect(fastestChange(rig, [{ progress: 0, seconds: 12 }])).toBeLessThanOrEqual(LIMIT);
      rig.dispose();
    });

    it("um salto leva pelo menos 1 / velocidade máxima segundos para atravessar a explosão", () => {
      const rig = rigAt(world("hypernova"), 0.4);
      let seconds = 0;
      while (uniform(rig, "hypernova-shock", "strength") < 0.5 && seconds < 20) {
        seconds += FRAME;
        rig.update(1, FRAME, seconds, true);
      }
      expect(seconds).toBeGreaterThanOrEqual((0.6 - 0.4) / HYPERNOVA_MAX_RATE - 1);
      rig.dispose();
    });
  });

  it("o sistema solar acende o Sol sozinho, forma os planetas aos poucos e só no fim traz cinturão e cometa", () => {
    const system = world("solarSystem");
    const at = (progress: number) => {
      const rig = rigAt(system, progress);
      const seen = {
        planets: visibleCount(rig, "solar-system-planet"),
        belt: visibleCount(rig, "solar-system-belt"),
        comet: visibleCount(rig, "solar-system-comet"),
      };
      rig.dispose();
      return seen;
    };

    expect(at(0.3)).toEqual({ planets: 0, belt: 0, comet: 0 });
    expect(at(0.6).planets).toBeGreaterThanOrEqual(2);
    expect(at(0.6).planets).toBeLessThan(5);
    expect(at(0.6)).toMatchObject({ belt: 0, comet: 0 });
    expect(at(1)).toEqual({ planets: 5, belt: 1, comet: 1 });
  });

  it("no sistema solar, quanto mais perto do Sol, mais depressa o planeta orbita", () => {
    const rig = rigAt(world("solarSystem"), 1);
    const pivots: THREE.Object3D[] = [];
    rig.group.traverse((node) => {
      if (node.name === "solar-system-planet") pivots.push(node.parent as THREE.Object3D);
    });
    const start = pivots.map((pivot) => pivot.rotation.y);
    run(rig, 1, 2);
    const speeds = pivots.map((pivot, index) => Math.abs(pivot.rotation.y - start[index]));

    expect(pivots).toHaveLength(5);
    speeds.slice(1).forEach((speed, index) => expect(speed).toBeLessThan(speeds[index]));
    rig.dispose();
  });
});
