import * as THREE from 'three';
import type { FocusWorld } from '@/model/entities/cosmos';
import {
  NOISE_GLSL,
  createGlowMaterial,
  createPointCloud,
  createProgressSmoother,
  createTracker,
  smoothstep,
  type PlanetRig,
} from './rigKit';

const SUN_RADIUS = 0.34;
const DISK_COUNT = 1500;
const BELT_COUNT = 160;
const TAIL_COUNT = 40;
/** Velocidade angular de Kepler simplificada: ω = ORBIT_RATE / r^1,5, então as órbitas internas são mais rápidas. */
const ORBIT_RATE = 0.9;
const SYSTEM_TILT = 0.35;

interface PlanetSpec {
  radius: number;
  size: number;
  color: string;
  banded?: boolean;
  ring?: boolean;
  moon?: boolean;
}

const PLANETS: PlanetSpec[] = [
  { radius: 0.6, size: 0.05, color: '#a8a29e' },
  { radius: 0.86, size: 0.075, color: '#38bdf8', moon: true },
  { radius: 1.12, size: 0.06, color: '#ef4444' },
  { radius: 1.68, size: 0.15, color: '#d6a86b', banded: true },
  { radius: 1.98, size: 0.1, color: '#fde68a', ring: true },
];

/** Sol com granulação: sem iluminação, vermelho e apagado no começo, amarelo-branco depois de aceso. */
function createSunMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uHeat: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vObject;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vObject = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      varying vec3 vObject;
      varying vec3 vNormal;
      varying vec3 vView;
      ${NOISE_GLSL}
      void main() {
        float n = fbm3(normalize(vObject) * 5.0 + vec3(uTime * 0.08, 0.0, uTime * 0.05), 4);
        vec3 dim = mix(vec3(0.3, 0.04, 0.02), vec3(0.7, 0.16, 0.04), n);
        vec3 lit = mix(vec3(1.0, 0.55, 0.12), vec3(1.0, 0.92, 0.55), smoothstep(0.35, 0.8, n));
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        vec3 color = mix(dim, lit, uHeat) * (0.75 + 0.35 * pow(facing, 0.5));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Faixas de latitude por cor de vértice, no lugar de uma textura de canvas. */
function bandedGeometry(radius: number): THREE.SphereGeometry {
  const geometry = new THREE.SphereGeometry(radius, 32, 24);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const palette = [new THREE.Color('#e7c590'), new THREE.Color('#b9854a'), new THREE.Color('#f1dcb5'), new THREE.Color('#a56a3a')];
  for (let i = 0; i < position.count; i++) {
    const band = THREE.MathUtils.clamp(Math.floor(((position.getY(i) / radius) * 0.5 + 0.5) * 9), 0, 8);
    const color = palette[band % palette.length];
    colors.set([color.r, color.g, color.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function orbitLine(radius: number): THREE.LineLoop {
  const points: THREE.Vector3[] = [];
  for (let k = 0; k < 96; k++) {
    const a = (k / 96) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points));
}

/**
 * Mini sistema solar em quatro estágios: disco de poeira, ignição do Sol, planetas condensando em órbita
 * e, no fim, o cinturão de asteroides com um cometa.
 */
export function buildSolarSystemRig(world: FocusWorld, isSoftwareGl: boolean): PlanetRig {
  const { track, dispose } = createTracker();
  const smooth = createProgressSmoother();
  const group = new THREE.Group();

  const tilt = new THREE.Group();
  tilt.rotation.z = world.axialTilt;
  group.add(tilt);
  const system = new THREE.Group();
  system.rotation.x = SYSTEM_TILT;
  tilt.add(system);

  const sunMaterial = track(createSunMaterial());
  const sun = new THREE.Mesh(track(new THREE.SphereGeometry(SUN_RADIUS, isSoftwareGl ? 32 : 64, isSoftwareGl ? 32 : 64)), sunMaterial);
  sun.name = 'solar-system-sun';
  system.add(sun);

  const corona = track(createGlowMaterial('#fdba74', { power: 3.2 }));
  const coronaMesh = new THREE.Mesh(track(new THREE.SphereGeometry(SUN_RADIUS * 1.7, 32, 32)), corona);
  coronaMesh.visible = false;
  system.add(coronaMesh);

  // O Sol é a fonte de luz dos planetas, do lado certo (a luz-chave da cena vem de cima, à esquerda).
  const sunlight = new THREE.PointLight(0xfff1d0, 0, 0, 1);
  system.add(sunlight);

  // Disco protoplanetário: poeira que gira e some quando os planetas se formam.
  const diskAngle = new Float32Array(DISK_COUNT);
  const diskRadius = new Float32Array(DISK_COUNT);
  const diskHeight = new Float32Array(DISK_COUNT);
  const disk = createPointCloud(DISK_COUNT, 0.03, (i, position, color) => {
    // Sequência R2: espalha os pontos sem formar anéis ou grades visíveis.
    diskAngle[i] = ((i * 0.7548776662) % 1) * Math.PI * 2;
    diskRadius[i] = 0.5 + Math.sqrt((i * 0.5698402910) % 1) * 1.45;
    diskHeight[i] = ((((i * 29) % 100) / 100) - 0.5) * 0.1;
    position.set(diskRadius[i], diskHeight[i], 0);
    color.set(i % 3 === 0 ? '#fdba74' : i % 3 === 1 ? '#d6a86b' : '#a8a29e');
  });
  track(disk.points.geometry);
  track(disk.material);
  system.add(disk.points);
  let diskSwirl = 0;

  // Planetas: cada um num pivô que gira, com a linha da órbita ao lado.
  const orbitMaterial = track(new THREE.LineBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0, depthWrite: false }));
  const planets = PLANETS.map((spec) => {
    const pivot = new THREE.Group();
    const geometry = track(spec.banded ? bandedGeometry(spec.size) : new THREE.SphereGeometry(spec.size, 24, 18));
    const material = track(
      new THREE.MeshStandardMaterial(
        spec.banded
          ? { vertexColors: true, roughness: 0.7, metalness: 0 }
          : { color: spec.color, roughness: 0.75, metalness: 0.05 },
      ),
    );
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.x = spec.radius;
    mesh.name = 'solar-system-planet';
    mesh.visible = false;
    pivot.add(mesh);

    let moonPivot: THREE.Group | null = null;
    if (spec.moon) {
      moonPivot = new THREE.Group();
      const moon = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.02, 12, 10)),
        track(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.9 })),
      );
      moon.position.x = 0.13;
      moonPivot.add(moon);
      mesh.add(moonPivot);
    }
    if (spec.ring) {
      const ring = new THREE.Mesh(
        track(new THREE.RingGeometry(spec.size * 1.4, spec.size * 2.2, 48)),
        track(new THREE.MeshBasicMaterial({ color: '#f5deb3', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })),
      );
      ring.rotation.x = Math.PI / 2 - 0.4;
      mesh.add(ring);
    }
    const line = orbitLine(spec.radius);
    line.geometry = track(line.geometry);
    line.material = orbitMaterial;
    line.visible = false;
    system.add(pivot, line);
    return { spec, pivot, mesh, moonPivot, line, angle: (spec.radius * 7.3) % (Math.PI * 2) };
  });

  // Cinturão de asteroides entre o planeta vermelho e o gigante.
  const beltGroup = new THREE.Group();
  const belt = new THREE.InstancedMesh(
    track(new THREE.DodecahedronGeometry(0.018, 0)),
    track(new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.9 })),
    BELT_COUNT,
  );
  const rock = new THREE.Object3D();
  for (let i = 0; i < BELT_COUNT; i++) {
    const a = i * 2.399963;
    const r = 1.32 + (((i * 37) % 100) / 100) * 0.18;
    rock.position.set(Math.cos(a) * r, ((((i * 13) % 100) / 100) - 0.5) * 0.05, Math.sin(a) * r);
    rock.rotation.set(i, i * 0.7, 0);
    rock.scale.setScalar(0.6 + (((i * 23) % 100) / 100) * 0.9);
    rock.updateMatrix();
    belt.setMatrixAt(i, rock.matrix);
  }
  belt.frustumCulled = false;
  // O InstancedMesh também guarda a própria textura de matrizes: precisa de dispose.
  track(belt);
  beltGroup.add(belt);
  beltGroup.name = 'solar-system-belt';
  beltGroup.visible = false;
  system.add(beltGroup);

  // Cometa em órbita elíptica, com a cauda sempre apontando para longe do Sol.
  const cometGroup = new THREE.Group();
  cometGroup.rotation.z = 0.5;
  const cometHead = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.035, 12, 10)),
    track(new THREE.MeshBasicMaterial({ color: '#e0f2fe' })),
  );
  const tail = createPointCloud(TAIL_COUNT, 0.03, (_, position, color) => {
    position.set(0, 0, 0);
    color.set('#bae6fd');
  });
  track(tail.points.geometry);
  track(tail.material);
  cometHead.name = 'solar-system-comet';
  cometHead.visible = false;
  tail.points.visible = false;
  cometGroup.add(cometHead, tail.points);
  system.add(cometGroup);
  const COMET_A = 1.25;
  const COMET_E = 0.5;
  let cometAngle = 0.8;

  const update = (targetProgress: number, delta: number, elapsed: number, running: boolean) => {
    const p = smooth(targetProgress, delta);
    const speed = running ? 1.25 : 1;

    // Estágio 2: o Sol acende e passa a iluminar o sistema.
    sun.scale.setScalar(THREE.MathUtils.lerp(0.4, 1, smoothstep(0.02, 0.3, p)));
    sunMaterial.uniforms.uTime.value = elapsed;
    sunMaterial.uniforms.uHeat.value = smoothstep(0.12, 0.42, p);
    const coronaReveal = smoothstep(0.3, 0.55, p);
    coronaMesh.visible = coronaReveal > 0.01;
    corona.uniforms.strength.value = coronaReveal * (0.7 + 0.08 * Math.sin((elapsed * Math.PI * 2) / 4));
    sunlight.intensity = smoothstep(0.2, 0.5, p) * 3;

    // Estágio 1: o disco de poeira gira e some quando os planetas se formam.
    const diskPresence = 1 - smoothstep(0.3, 0.7, p);
    disk.points.visible = diskPresence > 0.01;
    disk.material.uniforms.uOpacity.value = diskPresence * 0.85;
    diskSwirl += delta * 0.5 * speed;
    if (disk.points.visible) {
      for (let i = 0; i < DISK_COUNT; i++) {
        const angle = diskAngle[i] + (diskSwirl * ORBIT_RATE) / Math.pow(diskRadius[i], 1.5);
        disk.positions[i * 3] = Math.cos(angle) * diskRadius[i];
        disk.positions[i * 3 + 1] = diskHeight[i];
        disk.positions[i * 3 + 2] = Math.sin(angle) * diskRadius[i];
      }
      (disk.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Estágio 3: planetas condensam de dentro para fora; os internos giram mais depressa.
    let orbitReveal = 0;
    planets.forEach((planet, index) => {
      const start = 0.46 + index * 0.05;
      const reveal = smoothstep(start, start + 0.1, p);
      orbitReveal = Math.max(orbitReveal, reveal);
      planet.mesh.visible = reveal > 0.01;
      planet.mesh.scale.setScalar(Math.max(0.001, reveal));
      planet.line.visible = reveal > 0.01;
      planet.angle += delta * speed * (ORBIT_RATE / Math.pow(planet.spec.radius, 1.5)) * 0.55;
      planet.pivot.rotation.y = -planet.angle;
      if (planet.moonPivot) planet.moonPivot.rotation.y += delta * 2.4;
    });
    orbitMaterial.opacity = 0.28 * orbitReveal;

    // Estágio 4: cinturão de asteroides e cometa.
    const beltReveal = smoothstep(0.72, 0.9, p);
    beltGroup.visible = beltReveal > 0.01;
    beltGroup.scale.setScalar(Math.max(0.001, beltReveal));
    beltGroup.rotation.y -= delta * 0.05 * speed;

    const cometReveal = smoothstep(0.8, 0.96, p);
    cometHead.visible = cometReveal > 0.01;
    tail.points.visible = cometHead.visible;
    if (cometHead.visible) {
      // Kepler simplificado: o cometa corre perto do Sol e se arrasta longe dele.
      cometAngle += delta * speed * 0.3 * (1 + COMET_E * Math.cos(cometAngle)) ** 2;
      const r = (COMET_A * (1 - COMET_E * COMET_E)) / (1 + COMET_E * Math.cos(cometAngle));
      const hx = Math.cos(cometAngle) * r;
      const hz = Math.sin(cometAngle) * r;
      cometHead.position.set(hx, 0, hz);
      cometHead.scale.setScalar(Math.max(0.001, cometReveal));
      const tailLength = 0.5 * THREE.MathUtils.clamp(1.2 / r, 0.2, 1);
      for (let i = 0; i < TAIL_COUNT; i++) {
        const along = (i / TAIL_COUNT) * tailLength;
        const jitter = (((i * 53) % 100) / 100 - 0.5) * 0.03 * (i / TAIL_COUNT);
        tail.positions[i * 3] = hx + (hx / r) * along + jitter;
        tail.positions[i * 3 + 1] = jitter;
        tail.positions[i * 3 + 2] = hz + (hz / r) * along - jitter;
      }
      (tail.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      tail.material.uniforms.uOpacity.value = cometReveal * 0.8;
    }
  };

  return { group, update, dispose };
}
