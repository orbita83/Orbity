import * as THREE from 'three';
import type { FocusWorld } from '@/model/entities/cosmos';
import {
  createGlowMaterial,
  createPointCloud,
  createProgressSmoother,
  createTracker,
  smoothstep,
  type PlanetRig,
} from './rigKit';

/** Uma volta do farol a cada 3,6 s: devagar o bastante para não parecer piscar (WCAG 2.3.1). */
export const PULSAR_PERIOD = 3.6;
const CORE_RADIUS = 0.3;
const BEAM_LENGTH = 1.5;
const NEBULA_COUNT = 2400;
const MAGNETIC_TILT = 0.62;

/** Gerador determinístico: o céu é sempre o mesmo, em todos os aparelhos. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Núcleo compacto: esfera sem iluminação, branco-azulada, com o halo na borda. */
function createCoreMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uBright: { value: 0.2 } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uBright;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        vec3 inner = mix(vec3(0.2, 0.5, 0.85), vec3(0.92, 0.97, 1.0), clamp(uBright, 0.0, 1.0));
        vec3 edge = mix(vec3(0.1, 0.35, 0.7), vec3(0.25, 0.7, 1.0), clamp(uBright, 0.0, 1.0));
        vec3 color = mix(edge, inner, pow(facing, 0.7)) * uBright;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Feixe do pulsar: cone que nasce no núcleo, suaviza as bordas e some antes do fim do quadro. */
function createBeamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uStrength: { value: 0 } },
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vAlong = position.y / ${BEAM_LENGTH.toFixed(2)};
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uStrength;
      varying float vAlong;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        float along = (1.0 - smoothstep(0.0, 1.0, vAlong)) * smoothstep(0.0, 0.1, vAlong);
        gl_FragColor = vec4(vec3(0.45, 0.88, 1.0), along * facing * 0.95 * uStrength);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** Laço de campo dipolar: r = L sen²θ, girado em `phi` ao redor do eixo magnético. */
function fieldLineCurve(l: number, phi: number): THREE.CatmullRomCurve3 {
  const points: THREE.Vector3[] = [];
  for (let k = 0; k <= 40; k++) {
    const theta = 0.22 + (k / 40) * (Math.PI - 0.44);
    const r = l * Math.sin(theta) ** 2;
    points.push(new THREE.Vector3(r * Math.sin(theta) * Math.cos(phi), r * Math.cos(theta), r * Math.sin(theta) * Math.sin(phi)));
  }
  return new THREE.CatmullRomCurve3(points);
}

/**
 * Estrela de nêutrons em quatro estágios: nebulosa remanescente, núcleo ultradenso,
 * campo magnético e, por fim, os feixes do pulsar varrendo o céu.
 */
export function buildNeutronStarRig(world: FocusWorld, isSoftwareGl: boolean): PlanetRig {
  const { track, dispose } = createTracker();
  const smooth = createProgressSmoother();
  const group = new THREE.Group();

  const tilt = new THREE.Group();
  tilt.rotation.z = world.axialTilt;
  group.add(tilt);

  const coreMaterial = track(createCoreMaterial());
  const core = new THREE.Mesh(track(new THREE.SphereGeometry(CORE_RADIUS, isSoftwareGl ? 32 : 64, isSoftwareGl ? 32 : 64)), coreMaterial);
  core.name = 'neutron-star-core';
  tilt.add(core);

  const halo = track(createGlowMaterial('#67e8f9', { power: 2 }));
  const haloMesh = new THREE.Mesh(track(new THREE.SphereGeometry(CORE_RADIUS * 1.7, 32, 32)), halo);
  haloMesh.visible = false;
  tilt.add(haloMesh);

  // Nebulosa: filamentos rosa e ciano ao redor, que recuam e esmaecem quando o núcleo condensa.
  const rand = mulberry32(2718);
  const filaments = Array.from({ length: 28 }, () => new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize());
  const nebulaColors = ['#f472b6', '#22d3ee', '#a78bfa', '#67e8f9'];
  const nebula = createPointCloud(NEBULA_COUNT, 0.034, (i, position, color) => {
    const dir = filaments[i % filaments.length]
      .clone()
      .add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.34))
      .normalize();
    position.copy(dir).multiplyScalar(0.8 + rand() * 1.1);
    color.set(nebulaColors[i % nebulaColors.length]);
  });
  track(nebula.points.geometry);
  track(nebula.material);
  tilt.add(nebula.points);

  // Campo magnético: seis laços dipolares presos ao eixo magnético, que gira com a estrela.
  const spin = new THREE.Group();
  tilt.add(spin);
  const magnetic = new THREE.Group();
  magnetic.rotation.z = MAGNETIC_TILT;
  spin.add(magnetic);

  const fieldMaterial = track(
    new THREE.MeshBasicMaterial({ color: '#67e8f9', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  const fieldLines: THREE.Mesh[] = [0.75, 0.98, 1.22, 1.45, 0.75, 0.98, 1.22, 1.45].map((l, k) => {
    const geometry = track(new THREE.TubeGeometry(fieldLineCurve(l, (k * Math.PI) / 4 + 0.4), isSoftwareGl ? 40 : 64, 0.007, 5));
    const line = new THREE.Mesh(geometry, fieldMaterial);
    line.name = 'neutron-star-field';
    line.visible = false;
    magnetic.add(line);
    return line;
  });

  // Feixes: dois cones opostos no eixo magnético, com a ponta no núcleo.
  const beamMaterial = track(createBeamMaterial());
  const beamGeometry = track(new THREE.ConeGeometry(0.34, BEAM_LENGTH, 28, 1, true));
  beamGeometry.rotateX(Math.PI);
  beamGeometry.translate(0, BEAM_LENGTH / 2, 0);
  const beams = [new THREE.Mesh(beamGeometry, beamMaterial), new THREE.Mesh(beamGeometry, beamMaterial)];
  beams[1].rotation.x = Math.PI;
  beams.forEach((beam) => {
    beam.name = 'neutron-star-beam';
    beam.visible = false;
    magnetic.add(beam);
  });

  const update = (targetProgress: number, delta: number, elapsed: number) => {
    const p = smooth(targetProgress, delta);

    // Estágio 1 e 2: o proto-núcleo condensa e fica branco-azulado.
    core.scale.setScalar(THREE.MathUtils.lerp(0.45, 1, smoothstep(0.04, 0.45, p)));
    coreMaterial.uniforms.uBright.value = THREE.MathUtils.lerp(0.22, 1.15, smoothstep(0.1, 0.5, p));
    const haloReveal = smoothstep(0.3, 0.6, p);
    haloMesh.visible = haloReveal > 0.01;
    halo.uniforms.strength.value = haloReveal * (0.7 + 0.1 * Math.sin((elapsed * Math.PI * 2) / 4));

    // A nebulosa recua e esmaece, mas deixa um anel fraco no fim.
    const recede = smoothstep(0.2, 0.62, p);
    nebula.points.scale.setScalar(THREE.MathUtils.lerp(1, 0.66, recede));
    nebula.material.uniforms.uOpacity.value = THREE.MathUtils.lerp(0.95, 0.3, recede);
    nebula.points.rotation.y += delta * 0.08;
    nebula.points.rotation.x = 0.35;

    // Estágio 3: campo magnético.
    const fieldReveal = smoothstep(0.5, 0.72, p);
    fieldMaterial.opacity = fieldReveal * (0.34 + 0.08 * Math.sin((elapsed * Math.PI * 2) / 4));
    fieldLines.forEach((line) => {
      line.visible = fieldReveal > 0.01;
    });

    // Estágio 4: feixes do pulsar. O farol dá uma volta a cada PULSAR_PERIOD, com ou sem foco ativo.
    spin.rotation.y += (delta * Math.PI * 2) / PULSAR_PERIOD;
    const beamReveal = smoothstep(0.74, 0.94, p);
    beams.forEach((beam) => {
      beam.visible = beamReveal > 0.01;
    });
    beamMaterial.uniforms.uStrength.value = beamReveal;
  };

  return { group, update, dispose };
}
