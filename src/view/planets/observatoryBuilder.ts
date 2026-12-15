import * as THREE from 'three';

/** Elevação do telescópio: nunca aponta para dentro do planeta nem por cima da fenda estreita do topo. */
export const SCOPE_MIN_ELEVATION = 0.25;
export const SCOPE_MAX_ELEVATION = 1.05;

/** Taxa de suavização (1/s) e velocidade máxima (rad/s) do giro da cúpula e do telescópio. */
const AIM_LAMBDA = 8;
const AIM_MAX_RATE = 2.5;

/** Abertura da fenda da cúpula e período do sinalizador (token `motion.planet.pulse`, 4 s). */
const SLIT_ANGLE = 0.8;
const BEACON_PERIOD = 4;

/** Local do observatório na superfície, em coordenadas do corpo do planeta (normalizado depois). */
const SITE_DIRECTION: [number, number, number] = [0.3, 0.93, 0.2];
/** Afunda a base ~1,5% no solo para o plinto ficar rente à curvatura. */
const SINK = 0.985;

/**
 * A estrela que o telescópio persegue: fixa no céu, a 50° do eixo do planeta. A lua nunca serve de alvo:
 * o observatório fica perto do polo e a lua orbita perto do plano do equador, então ela fica sempre
 * abaixo do horizonte local (e, em qualquer outro ponto, passa por menos de 1,5 s por volta).
 */
const STAR_COLATITUDE = 0.87;
const STAR_AZIMUTH = 2.16;

const WINDOW_COUNT = 6;
const TUBE_LENGTH = 0.3;

const _up = new THREE.Vector3(0, 1, 0);
const _site = new THREE.Vector3();
const _aim = new THREE.Vector3();
const _inverse = new THREE.Matrix4();

/** Direção (no espaço do mundo) da estrela perseguida, para um planeta com o eixo inclinado em `axialTilt`. */
export function starDirection(axialTilt: number, out = new THREE.Vector3()): THREE.Vector3 {
  const axis = new THREE.Vector3(-Math.sin(axialTilt), Math.cos(axialTilt), 0);
  const sideways = new THREE.Vector3(Math.cos(axialTilt), Math.sin(axialTilt), 0);
  const around = sideways
    .multiplyScalar(Math.cos(STAR_AZIMUTH))
    .addScaledVector(new THREE.Vector3(0, 0, 1), Math.sin(STAR_AZIMUTH));
  return out
    .copy(axis)
    .multiplyScalar(Math.cos(STAR_COLATITUDE))
    .addScaledVector(around, Math.sin(STAR_COLATITUDE))
    .normalize();
}

/**
 * Cores do observatório. Vêm de quem monta o planeta (`planetBuilder.ts`), o arquivo em que a
 * exceção de 02-tokens.md permite valores literais; este módulo só aplica a paleta recebida.
 */
export interface ObservatoryPalette {
  /** Latão do plinto, do aro e da cúpula. */
  brass: string;
  /** Brilho quente do latão. */
  brassGlow: string;
  /** Tambor, no mesmo índigo do terreno do planeta. */
  body: string;
  /** Vidro apagado das janelas. */
  glass: string;
  /** Luz das janelas e do sinalizador. */
  light: string;
}

export interface Observatory {
  group: THREE.Group;
  /** Chamar depois de o planeta girar no quadro: o telescópio lê a orientação atual do prédio. */
  update: (progress: number, delta: number, elapsed: number) => void;
}

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Aproxima um ângulo do alvo pelo arco mais curto, com suavização e limite de velocidade. */
function approachAngle(current: number, target: number, delta: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  const step = diff * (1 - Math.exp(-AIM_LAMBDA * delta));
  const cap = AIM_MAX_RATE * delta;
  return current + THREE.MathUtils.clamp(step, -cap, cap);
}

/**
 * Observatório de latão e índigo: plinto, tambor com janelas, cúpula com fenda, telescópio que
 * acompanha a lua e antena com sinalizador. A origem fica na base e o eixo Y aponta para fora do solo.
 */
export function createObservatory(
  track: <T extends { dispose: () => void }>(resource: T) => T,
  planetRadius: number,
  axialTilt: number,
  palette: ObservatoryPalette,
): Observatory {
  const star = starDirection(axialTilt);
  const group = new THREE.Group();
  group.name = 'observatory';
  _site.set(...SITE_DIRECTION).normalize();
  group.position.copy(_site).multiplyScalar(planetRadius * SINK);
  group.quaternion.setFromUnitVectors(_up, _site);
  group.scale.setScalar(0.001);
  group.visible = false;

  const brass = track(
    new THREE.MeshStandardMaterial({
      color: palette.brass,
      emissive: palette.brassGlow,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.25,
    }),
  );
  // Mesmo índigo do terreno do planeta, para o prédio parecer parte dele.
  const body = track(
    new THREE.MeshStandardMaterial({ color: palette.body, roughness: 0.6, metalness: 0.25 }),
  );
  const windowMat = track(
    new THREE.MeshStandardMaterial({
      color: palette.glass,
      emissive: palette.light,
      emissiveIntensity: 0,
      roughness: 0.4,
    }),
  );
  const beaconMat = track(
    new THREE.MeshStandardMaterial({ color: palette.light, emissive: palette.light, emissiveIntensity: 0 }),
  );

  // Plinto largo e tambor: o plinto desce abaixo do solo para acompanhar a curvatura do planeta.
  const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.27, 0.3, 0.13, 28)), brass);
  plinth.position.y = -0.015;
  const plinthTrim = new THREE.Mesh(track(new THREE.TorusGeometry(0.27, 0.012, 8, 40)), brass);
  plinthTrim.rotation.x = Math.PI / 2;
  plinthTrim.position.y = 0.05;
  const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.22, 0.15, 28)), body);
  drum.position.y = 0.125;
  group.add(plinth, plinthTrim, drum);

  // Janelas: geometria e material compartilhados, viradas para fora.
  const windowGeo = track(new THREE.BoxGeometry(0.045, 0.06, 0.012));
  for (let i = 0; i < WINDOW_COUNT; i++) {
    const angle = (i / WINDOW_COUNT) * Math.PI * 2 + 0.3;
    const pane = new THREE.Mesh(windowGeo, windowMat);
    pane.position.set(Math.cos(angle) * 0.213, 0.125, Math.sin(angle) * 0.213);
    pane.name = 'observatory-window';
    pane.rotation.y = Math.PI / 2 - angle;
    group.add(pane);
  }

  // Cúpula com fenda voltada para +X; o grupo gira em Y para a fenda encarar o alvo.
  const domeYaw = new THREE.Group();
  domeYaw.position.y = 0.2;
  const domeGeo = track(
    new THREE.SphereGeometry(0.2, 28, 14, Math.PI + SLIT_ANGLE / 2, Math.PI * 2 - SLIT_ANGLE, 0, Math.PI / 2),
  );
  const domeMat = track(
    new THREE.MeshStandardMaterial({
      color: palette.brass,
      emissive: palette.brassGlow,
      emissiveIntensity: 0.3,
      metalness: 0.8,
      roughness: 0.28,
      side: THREE.DoubleSide,
    }),
  );
  const dome = new THREE.Mesh(domeGeo, domeMat);
  const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.2, 0.012, 8, 40)), brass);
  rim.rotation.x = Math.PI / 2;
  domeYaw.add(dome, rim);

  // Telescópio: o pivô de elevação fica no centro da cúpula e o tubo cresce a partir dele.
  const scopePivot = new THREE.Group();
  scopePivot.name = 'observatory-scope';
  scopePivot.position.y = 0.03;
  const tubeGeo = track(new THREE.CylinderGeometry(0.024, 0.033, TUBE_LENGTH, 12));
  tubeGeo.translate(0, TUBE_LENGTH / 2, 0);
  const tube = new THREE.Mesh(tubeGeo, brass);
  tube.scale.y = 0.001;
  scopePivot.add(tube);
  const mount = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.045, 0.03, 12)), brass);
  mount.position.y = 0.015;
  domeYaw.add(mount, scopePivot);
  group.add(domeYaw);

  // Antena com prato e sinalizador, no plinto, do lado oposto à fenda inicial.
  const antenna = new THREE.Group();
  antenna.position.set(Math.cos(2.6) * 0.245, 0.05, Math.sin(2.6) * 0.245);
  const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.007, 0.01, 0.24, 8)), brass);
  mast.position.y = 0.12;
  const dish = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.05, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    domeMat,
  );
  dish.position.y = 0.2;
  dish.rotation.set(0.5, 0, -0.45);
  const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 10, 8)), beaconMat);
  beacon.name = 'observatory-beacon';
  beacon.position.y = 0.255;
  antenna.add(mast, dish, beacon);
  group.add(antenna);

  let yaw = 0;
  let elevation = 0.7;
  let aimed = false;

  const update = (progress: number, delta: number, elapsed: number) => {
    const build = smoothstep(0.74, 0.88, progress);
    group.visible = build > 0.01;
    if (!group.visible) return;
    group.scale.setScalar(Math.max(0.001, build));

    windowMat.emissiveIntensity = smoothstep(0.86, 1, progress) * 1.5;
    const extend = smoothstep(0.88, 1, progress);
    tube.scale.y = Math.max(0.001, extend);
    // Pulso lento e suave (sem piscar), só com o prédio completo.
    const beat = 0.5 - 0.5 * Math.cos((elapsed * Math.PI * 2) / BEACON_PERIOD);
    beaconMat.emissiveIntensity = smoothstep(0.9, 1, progress) * (0.2 + beat * 1.4);

    // As matrizes de mundo só são recalculadas no render; aqui precisam refletir o giro deste quadro.
    group.updateWorldMatrix(true, false);
    _aim.copy(star).transformDirection(_inverse.copy(group.matrixWorld).invert());
    const targetYaw = Math.atan2(-_aim.z, _aim.x);
    const targetElevation = THREE.MathUtils.clamp(
      Math.asin(THREE.MathUtils.clamp(_aim.y, -1, 1)),
      SCOPE_MIN_ELEVATION,
      SCOPE_MAX_ELEVATION,
    );

    if (!aimed || delta <= 0) {
      // Primeiro quadro (ou quadro parado, como o do pôster): aponta direto, sem varrer a partir de zero.
      yaw = targetYaw;
      elevation = targetElevation;
      aimed = true;
    } else {
      yaw = approachAngle(yaw, targetYaw, delta);
      elevation = approachAngle(elevation, targetElevation, delta);
    }
    domeYaw.rotation.y = yaw;
    scopePivot.rotation.z = -(Math.PI / 2 - elevation);
  };

  return { group, update };
}
