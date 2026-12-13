import * as THREE from "three";
import { worlds } from "@/model/entities/cosmos";
import { buildPlanetRig, type PlanetRig } from "@/view/planets/planetBuilder";

// As texturas são pintadas num canvas do navegador, que não existe no Jest; a animação não depende delas.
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

const debrisOf = (rig: PlanetRig): THREE.InstancedMesh => {
  let found: THREE.InstancedMesh | null = null;
  rig.group.traverse((node) => {
    if (node instanceof THREE.InstancedMesh) found = node;
  });
  if (!found) throw new Error("Fragmentos não encontrados.");
  return found;
};

const anglesOf = (debris: THREE.InstancedMesh): number[] => {
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  return Array.from({ length: debris.count }, (_, index) => {
    debris.getMatrixAt(index, matrix);
    position.setFromMatrixPosition(matrix);
    return Math.atan2(position.z, position.x);
  });
};

/** Maior giro de um fragmento num quadro, em radianos, com o progresso mudando uma vez por segundo. */
const largestStep = (rig: PlanetRig, cycleSeconds: number, untilSeconds: number): number => {
  const debris = debrisOf(rig);
  rig.update(0, 0, 0, true);
  let previous = anglesOf(debris);
  let largest = 0;
  for (let frame = 1; frame <= untilSeconds * 60; frame += 1) {
    const elapsed = frame * FRAME;
    rig.update(Math.floor(elapsed) / cycleSeconds, FRAME, elapsed, true);
    const current = anglesOf(debris);
    current.forEach((angle, index) => {
      const step = Math.abs(Math.atan2(Math.sin(angle - previous[index]), Math.cos(angle - previous[index])));
      largest = Math.max(largest, step);
    });
    previous = current;
  }
  return largest;
};

describe("buildPlanetRig (#436)", () => {
  it.each([5, 25])("num foco de %i minutos, os fragmentos giram sem saltos quando o progresso muda", (minutes) => {
    const rig = buildPlanetRig(worlds[0], 1, true);
    const cycle = minutes * 60;

    // Velocidade máxima: 1,2 rad/s vezes 2,4 no fim da aproximação.
    expect(largestStep(rig, cycle, cycle * 0.5)).toBeLessThanOrEqual(1.2 * 2.4 * FRAME + 1e-4);
    rig.dispose();
  });

  it.each(worlds.map((world) => [world.id, world] as const))(
    "%s: no início do foco, só o corpo do planeta e os fragmentos aparecem",
    (_, world) => {
      const rig = buildPlanetRig(world, 1, true);
      // Dois períodos do antigo pulso do núcleo (2,5 s), que atravessava a superfície e causava o clarão.
      for (let frame = 0; frame <= 300; frame += 1) {
        rig.update(0.005, frame === 0 ? 0 : FRAME, frame * FRAME, true);
        let bodies = 0;
        rig.group.traverseVisible((node) => {
          if (node instanceof THREE.Mesh && !(node instanceof THREE.InstancedMesh)) bodies += 1;
        });
        expect(bodies).toBe(1);
      }
      rig.dispose();
    },
  );
});
