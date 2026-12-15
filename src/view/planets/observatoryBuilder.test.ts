import * as THREE from "three";
import { worlds } from "@/model/entities/cosmos";
import { buildPlanetRig, type PlanetRig } from "@/view/planets/planetBuilder";
import {
  SCOPE_MAX_ELEVATION,
  SCOPE_MIN_ELEVATION,
  starDirection,
} from "@/view/planets/observatoryBuilder";

// As texturas são pintadas num canvas do navegador, que não existe no Jest; o observatório não depende delas.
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
const world = worlds.find((candidate) => candidate.id === "default-observatory") ?? worlds[0];
const star = starDirection(world.axialTilt);

/** Cada estágio de progresso num rig novo: o progresso visual só salta no primeiro quadro. */
const rigAt = (progress: number): PlanetRig => {
  const rig = buildPlanetRig(world, 1, true);
  rig.update(progress, 0, 0, true);
  return rig;
};

const named = (rig: PlanetRig, name: string): THREE.Object3D => {
  const node = rig.group.getObjectByName(name);
  if (!node) throw new Error(`Objeto "${name}" não encontrado.`);
  return node;
};

const meshesNamed = (rig: PlanetRig, name: string): THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] => {
  const found: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  rig.group.traverse((node) => {
    if (node.name === name && node instanceof THREE.Mesh) found.push(node as never);
  });
  return found;
};

/** Eixo do tubo no mundo, e a elevação desse eixo e da estrela vistas do observatório. */
const sample = (rig: PlanetRig) => {
  rig.group.updateMatrixWorld(true);
  const observatory = named(rig, "observatory");
  const scope = named(rig, "observatory-scope");
  const axis = new THREE.Vector3(0, 1, 0).transformDirection(scope.matrixWorld);
  const inverse = observatory.matrixWorld.clone().invert();
  const starLocal = star.clone().transformDirection(inverse);
  const axisLocal = axis.clone().transformDirection(inverse);
  return {
    starElevation: Math.asin(THREE.MathUtils.clamp(starLocal.y, -1, 1)),
    scopeElevation: Math.asin(THREE.MathUtils.clamp(axisLocal.y, -1, 1)),
    error: axis.angleTo(star),
  };
};

/** Roda o rig em quadros de 60 Hz e devolve a amostra de cada quadro. */
const simulate = (rig: PlanetRig, seconds: number, running: boolean) => {
  const samples = [sample(rig)];
  for (let frame = 1; frame <= seconds * 60; frame += 1) {
    rig.update(1, FRAME, frame * FRAME, running);
    samples.push(sample(rig));
  }
  return samples;
};

describe("observatório do planeta rochoso", () => {
  it("só aparece no fim da formação, e as janelas acendem depois de o prédio estar erguido", () => {
    const early = rigAt(0.7);
    expect(named(early, "observatory").visible).toBe(false);
    early.dispose();

    const built = rigAt(0.8);
    expect(named(built, "observatory").visible).toBe(true);
    const unlit = meshesNamed(built, "observatory-window");
    expect(unlit.length).toBeGreaterThan(0);
    unlit.forEach((pane) => expect(pane.material.emissiveIntensity).toBe(0));
    built.dispose();

    const done = rigAt(1);
    expect(named(done, "observatory").scale.x).toBeCloseTo(1, 5);
    meshesNamed(done, "observatory-window").forEach((pane) =>
      expect(pane.material.emissiveIntensity).toBeGreaterThan(1),
    );
    done.dispose();
  });

  it("o telescópio acompanha a estrela enquanto o planeta gira", () => {
    const rig = rigAt(1);
    const samples = simulate(rig, 60, true);
    // Só vale onde a estrela está ao alcance da fenda; fora disso o limite de elevação segura o tubo.
    const reachable = samples.filter(
      (s) => s.starElevation > SCOPE_MIN_ELEVATION + 0.02 && s.starElevation < SCOPE_MAX_ELEVATION - 0.02,
    );

    // Sem quadros ao alcance, o teste passaria sem provar nada.
    expect(reachable.length).toBeGreaterThan(samples.length / 2);
    // Defasagem da suavização: giro do planeta (~0,35 rad/s) dividido pela taxa de 8 por segundo (medido: ~0,03).
    expect(Math.max(...reachable.map((s) => s.error))).toBeLessThan(0.06);
    rig.dispose();
  });

  it("nunca aponta para dentro do planeta nem para além da fenda", () => {
    const rig = rigAt(1);
    const samples = simulate(rig, 60, true);

    for (const s of samples) {
      expect(s.scopeElevation).toBeGreaterThanOrEqual(SCOPE_MIN_ELEVATION - 1e-3);
      expect(s.scopeElevation).toBeLessThanOrEqual(SCOPE_MAX_ELEVATION + 1e-3);
    }
    rig.dispose();
  });

  it("no primeiro quadro, e num quadro parado como o do pôster, já aponta para a estrela", () => {
    const rig = rigAt(1);
    const first = sample(rig);

    if (first.starElevation > SCOPE_MIN_ELEVATION && first.starElevation < SCOPE_MAX_ELEVATION) {
      expect(first.error).toBeLessThan(1e-3);
    } else {
      expect(first.scopeElevation).toBeCloseTo(
        THREE.MathUtils.clamp(first.starElevation, SCOPE_MIN_ELEVATION, SCOPE_MAX_ELEVATION),
        3,
      );
    }
    rig.dispose();
  });

  it("não gira a cúpula mais depressa que o limite de velocidade", () => {
    const rig = rigAt(1);
    const dome = () => named(rig, "observatory-scope").parent as THREE.Object3D;
    let previous = dome().rotation.y;
    let largest = 0;
    for (let frame = 1; frame <= 60 * 60; frame += 1) {
      rig.update(1, FRAME, frame * FRAME, true);
      const current = dome().rotation.y;
      largest = Math.max(largest, Math.abs(Math.atan2(Math.sin(current - previous), Math.cos(current - previous))));
      previous = current;
    }
    expect(largest).toBeLessThanOrEqual(2.5 * FRAME + 1e-6);
    rig.dispose();
  });

  it("o sinalizador pulsa devagar, no máximo uma vez a cada 4 s, e só com o prédio completo", () => {
    const rig = rigAt(1);
    const [beacon] = meshesNamed(rig, "observatory-beacon");
    const intensities: number[] = [];
    for (let frame = 0; frame <= 8 * 60; frame += 1) {
      rig.update(1, FRAME, frame * FRAME, true);
      intensities.push(beacon.material.emissiveIntensity);
    }
    const peaks = intensities.filter(
      (value, index) => index > 0 && index < intensities.length - 1 && value > intensities[index - 1] && value >= intensities[index + 1],
    );
    expect(peaks.length).toBeLessThanOrEqual(2);
    expect(Math.max(...intensities)).toBeGreaterThan(1);
    rig.dispose();

    const early = rigAt(0.8);
    early.update(0.8, FRAME, 2, true);
    expect(meshesNamed(early, "observatory-beacon")[0].material.emissiveIntensity).toBe(0);
    early.dispose();
  });

  it("libera as geometrias ao descartar o mundo", () => {
    const rig = rigAt(1);
    const disposed = jest.fn();
    named(rig, "observatory").traverse((node) => {
      if (node instanceof THREE.Mesh) node.geometry.addEventListener("dispose", disposed);
    });
    rig.dispose();
    expect(disposed).toHaveBeenCalled();
  });
});
