import * as THREE from 'three';
import type { FocusWorld } from '@/model/entities/cosmos';
import {
  NOISE_GLSL,
  createFadeConeMaterial,
  createGlowMaterial,
  createPointCloud,
  createProgressSmoother,
  createTracker,
  smoothstep,
  type PlanetRig,
} from './rigKit';

/**
 * Velocidade máxima do progresso visual (por segundo). Um salto de progresso (fim da sessão, botão de
 * prévia) atravessa a janela da explosão em pelo menos ~2 s, em vez de virar um clarão.
 */
export const HYPERNOVA_MAX_RATE = 0.15;
const DEBRIS_COUNT = 1800;
const JET_LENGTH = 1.9;
const LOBE_LENGTH = 1.7;

/** Superfície que ferve: vermelha e fria no começo, laranja e depois branco-quente conforme o núcleo contrai. */
function createSurfaceMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uHeat: { value: 0 }, uGlow: { value: 1 } },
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
      uniform float uGlow;
      varying vec3 vObject;
      varying vec3 vNormal;
      varying vec3 vView;
      ${NOISE_GLSL}
      void main() {
        float n = fbm3(normalize(vObject) * 3.2 + vec3(uTime * 0.07, uTime * 0.11, 0.0), 4);
        vec3 cool = mix(vec3(0.2, 0.012, 0.008), vec3(0.62, 0.09, 0.03), smoothstep(0.3, 0.75, n));
        vec3 hot = mix(vec3(1.0, 0.7, 0.35), vec3(1.0, 0.97, 0.92), smoothstep(0.3, 0.8, n));
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        vec3 color = mix(cool, hot, uHeat) * (0.65 + 0.55 * pow(facing, 0.6)) * uGlow;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Perfil de um lobo da nebulosa bipolar (como o Homúnculo de Eta Carinae): estreito na base, largo no meio. */
function lobeGeometry(): THREE.LatheGeometry {
  const profile: THREE.Vector2[] = [];
  for (let k = 0; k <= 20; k++) {
    const t = k / 20;
    profile.push(new THREE.Vector2(0.02 + 0.46 * Math.sin(Math.PI * t) ** 0.85, t * LOBE_LENGTH));
  }
  return new THREE.LatheGeometry(profile, 36);
}

/**
 * Hipernova em quatro estágios: hipergigante inchando, contração do núcleo, explosão com onda de choque
 * e, no fim, a nebulosa bipolar com jatos de raios gama.
 */
export function buildHypernovaRig(world: FocusWorld, isSoftwareGl: boolean): PlanetRig {
  const { track, dispose } = createTracker();
  const smooth = createProgressSmoother(HYPERNOVA_MAX_RATE);
  const group = new THREE.Group();

  const tilt = new THREE.Group();
  tilt.rotation.z = world.axialTilt;
  group.add(tilt);

  const surface = track(createSurfaceMaterial());
  const body = new THREE.Mesh(track(new THREE.SphereGeometry(1, isSoftwareGl ? 40 : 72, isSoftwareGl ? 40 : 72)), surface);
  body.name = 'hypernova-body';
  tilt.add(body);

  // Onda de choque: casca que expande e brilha na borda.
  const shock = track(createGlowMaterial('#fb7185', { power: 1.6, side: THREE.FrontSide, rim: true }));
  const shockMesh = new THREE.Mesh(track(new THREE.SphereGeometry(1, 48, 48)), shock);
  shockMesh.name = 'hypernova-shock';
  shockMesh.visible = false;
  tilt.add(shockMesh);

  // Brilho do núcleo, que acompanha a explosão.
  const coreGlow = track(createGlowMaterial('#ffe4e6', { power: 1.4 }));
  const coreGlowMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.62, 32, 32)), coreGlow);
  coreGlowMesh.name = 'hypernova-glow';
  coreGlowMesh.visible = false;
  tilt.add(coreGlowMesh);

  // Detritos lançados para fora.
  const debrisDir = new Float32Array(DEBRIS_COUNT * 3);
  const debrisEnd = new Float32Array(DEBRIS_COUNT);
  const debrisColors = ['#fb7185', '#fdba74', '#f472b6', '#fde68a'];
  const debris = createPointCloud(DEBRIS_COUNT, 0.03, (i, position, color) => {
    const phi = i * 2.399963;
    const y = 1 - ((i + 0.5) / DEBRIS_COUNT) * 2;
    const radial = Math.sqrt(1 - y * y);
    debrisDir.set([Math.cos(phi) * radial, y, Math.sin(phi) * radial], i * 3);
    debrisEnd[i] = 0.8 + (((i * 41) % 100) / 100) * 1;
    position.set(0, 0, 0);
    color.set(debrisColors[i % debrisColors.length]);
  });
  debris.points.name = 'hypernova-debris';
  debris.points.visible = false;
  track(debris.points.geometry);
  track(debris.material);
  tilt.add(debris.points);

  // Remanescente: dois lobos opostos e jatos de raios gama.
  const lobeMaterial = track(createGlowMaterial('#f472b6', { power: 1.5, side: THREE.FrontSide, rim: true }));
  const lobeShape = track(lobeGeometry());
  const lobes = [new THREE.Mesh(lobeShape, lobeMaterial), new THREE.Mesh(lobeShape, lobeMaterial)];
  lobes[1].rotation.x = Math.PI;
  const jetMaterial = track(createFadeConeMaterial('#bae6fd', JET_LENGTH, 0.42));
  const jetGeometry = track(new THREE.ConeGeometry(0.24, JET_LENGTH, 20, 1, true));
  jetGeometry.rotateX(Math.PI);
  jetGeometry.translate(0, JET_LENGTH / 2, 0);
  const jets = [new THREE.Mesh(jetGeometry, jetMaterial), new THREE.Mesh(jetGeometry, jetMaterial)];
  jets[1].rotation.x = Math.PI;
  lobes.forEach((lobe) => {
    lobe.name = 'hypernova-lobe';
  });
  jets.forEach((jet) => {
    jet.name = 'hypernova-jet';
  });
  [...lobes, ...jets].forEach((part) => {
    part.visible = false;
    tilt.add(part);
  });

  // Relógio da superfície: soma `delta` vezes o fator, sem saltar a fase ao pausar ou retomar.
  let surfaceClock = 0;

  const update = (targetProgress: number, delta: number, elapsed: number, running: boolean) => {
    surfaceClock += delta * (running ? 1.3 : 1);
    const p = smooth(targetProgress, delta);
    const breathing = 1 + 0.03 * Math.sin((elapsed * Math.PI * 2) / 4);

    // Estágio 1: a hipergigante incha. Estágio 2: o núcleo contrai, esquenta e "respira".
    const swell = THREE.MathUtils.lerp(0.5, 1.15, smoothstep(0, 0.25, p));
    const contraction = THREE.MathUtils.lerp(1, 0.34, smoothstep(0.25, 0.5, p));
    // Estágio 3 e 4: sobra só o remanescente brilhante no centro.
    const remnant = THREE.MathUtils.lerp(1, 0.64, smoothstep(0.5, 0.8, p));
    body.scale.setScalar(swell * contraction * remnant * breathing);
    surface.uniforms.uTime.value = surfaceClock;
    surface.uniforms.uHeat.value = smoothstep(0.18, 0.5, p);
    surface.uniforms.uGlow.value = 1 + smoothstep(0.5, 0.62, p) * 0.5;

    // Estágio 3: explosão.
    const blast = smoothstep(0.5, 0.86, p);
    const ease = 1 - (1 - blast) * (1 - blast);
    // Janela larga: nenhum brilho sobe mais de ~1,3 por segundo, mesmo com o progresso no limite de velocidade.
    const shockIn = smoothstep(0.5, 0.7, p);
    shockMesh.visible = shockIn > 0.01;
    shockMesh.scale.setScalar(THREE.MathUtils.lerp(0.45, 1.8, ease));
    shock.uniforms.strength.value = shockIn * (1 - smoothstep(0.7, 1, p) * 0.65) * 0.9;
    coreGlowMesh.visible = shockIn > 0.01;
    coreGlow.uniforms.strength.value = shockIn * 0.9;

    debris.points.visible = shockIn > 0.01;
    debris.material.uniforms.uOpacity.value = shockIn * (1 - smoothstep(0.86, 1, p) * 0.45);
    if (debris.points.visible) {
      for (let i = 0; i < DEBRIS_COUNT; i++) {
        const radius = THREE.MathUtils.lerp(0.3, debrisEnd[i], ease);
        debris.positions[i * 3] = debrisDir[i * 3] * radius;
        debris.positions[i * 3 + 1] = debrisDir[i * 3 + 1] * radius;
        debris.positions[i * 3 + 2] = debrisDir[i * 3 + 2] * radius;
      }
      (debris.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Estágio 4: nebulosa bipolar e jatos de raios gama.
    const lobeReveal = smoothstep(0.7, 0.96, p);
    lobes.forEach((lobe) => {
      lobe.visible = lobeReveal > 0.01;
      lobe.scale.setScalar(Math.max(0.001, THREE.MathUtils.lerp(0.35, 1, lobeReveal)));
    });
    lobeMaterial.uniforms.strength.value = lobeReveal * 0.85;
    const jetReveal = smoothstep(0.82, 1, p);
    jets.forEach((jet) => {
      jet.visible = jetReveal > 0.01;
    });
    jetMaterial.uniforms.uStrength.value = jetReveal;

    tilt.rotation.y += delta * 0.04;
  };

  return { group, update, dispose };
}
