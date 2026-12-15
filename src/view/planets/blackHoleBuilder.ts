import * as THREE from 'three';
import type { FocusWorld } from '@/model/entities/cosmos';
import {
  NOISE_GLSL,
  createFadeConeMaterial,
  createPointCloud,
  createProgressSmoother,
  createTracker,
  smoothstep,
  type PlanetRig,
} from './rigKit';

/** Raio da estrela inicial e do horizonte de eventos, em unidades da cena. */
const STAR_RADIUS = 1;
const HORIZON_RADIUS = 0.5;
const DUST_COUNT = 1400;
const JET_LENGTH = 1.2;

/** Estrela que colapsa: ferve em laranja e escurece até o preto do horizonte, só com um filete de luz na borda. */
function createStarMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDark: { value: 0 }, uRim: { value: 0 } },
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
      uniform float uDark;
      uniform float uRim;
      varying vec3 vObject;
      varying vec3 vNormal;
      varying vec3 vView;
      ${NOISE_GLSL}
      void main() {
        float n = fbm3(normalize(vObject) * 3.0 + vec3(0.0, uTime * 0.12, 0.0), 4);
        vec3 hot = mix(vec3(0.62, 0.16, 0.02), vec3(1.0, 0.62, 0.16), smoothstep(0.25, 0.75, n));
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        float rim = pow(1.0 - facing, 3.0) * uRim;
        vec3 color = mix(hot, vec3(0.0), uDark) + vec3(1.0, 0.55, 0.2) * rim;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Disco de acreção: turbulência que gira mais depressa por dentro e fica mais brilhante de um lado (Doppler). */
function createDiskMaterial(inner: number, outer: number, lensed: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uInner: { value: inner },
      uOuter: { value: outer },
      uLensed: { value: lensed ? 1 : 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vPlane;
      varying vec3 vWorld;
      void main() {
        vPlane = position.xy;
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReveal;
      uniform float uInner;
      uniform float uOuter;
      uniform float uLensed;
      varying vec2 vPlane;
      varying vec3 vWorld;
      ${NOISE_GLSL}
      void main() {
        float r = length(vPlane);
        float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
        float angle = atan(vPlane.y, vPlane.x);
        float swirl = uTime * 0.77 / (0.35 + t * 1.4);
        vec3 p = vec3(cos(angle + swirl) * (1.0 + t * 2.0), sin(angle + swirl) * (1.0 + t * 2.0), t * 6.0);
        float n = fbm3(p * 1.7, 4);
        vec3 hot = mix(vec3(1.0, 0.95, 0.9), vec3(1.0, 0.55, 0.16), smoothstep(0.0, 0.45, t));
        vec3 color = mix(hot, vec3(0.5, 0.08, 0.02), smoothstep(0.45, 1.0, t));
        float doppler = 1.0 + 0.55 * clamp(vWorld.x / uOuter, -1.0, 1.0);
        float edge = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.72, 1.0, t));
        float lens = mix(1.0, 0.9, uLensed);
        float brightness = (0.55 + n * 0.9) * doppler * lens;
        gl_FragColor = vec4(color * brightness, edge * (0.35 + n * 0.65) * uReveal);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Buraco negro em quatro estágios: estrela massiva com poeira em espiral, colapso até o horizonte,
 * disco de acreção e, no fim, a lente gravitacional com os jatos nos polos.
 */
export function buildBlackHoleRig(world: FocusWorld, isSoftwareGl: boolean): PlanetRig {
  const { track, dispose } = createTracker();
  const smooth = createProgressSmoother();
  const group = new THREE.Group();

  const tilt = new THREE.Group();
  tilt.rotation.z = world.axialTilt;
  group.add(tilt);

  const starMaterial = track(createStarMaterial());
  const body = new THREE.Mesh(track(new THREE.SphereGeometry(STAR_RADIUS, isSoftwareGl ? 40 : 72, isSoftwareGl ? 40 : 72)), starMaterial);
  body.name = 'black-hole-body';
  tilt.add(body);

  // Poeira em espiral: gira ao redor do eixo e cai para o centro até o colapso terminar.
  const dustAngle = new Float32Array(DUST_COUNT);
  const dustRadius = new Float32Array(DUST_COUNT);
  const dustHeight = new Float32Array(DUST_COUNT);
  const dustSpeed = new Float32Array(DUST_COUNT);
  const dust = createPointCloud(DUST_COUNT, 0.03, (i, position, color) => {
    dustAngle[i] = ((i * 0.7548776662) % 1) * Math.PI * 2;
    dustRadius[i] = 1.15 + ((i * 0.5698402910) % 1) * 0.75;
    dustHeight[i] = ((((i * 31) % 100) / 100) - 0.5) * 0.5;
    dustSpeed[i] = 0.5 + (((i * 17) % 100) / 100) * 0.6;
    position.set(dustRadius[i], dustHeight[i], 0);
    color.set(i % 3 === 0 ? '#fde68a' : i % 3 === 1 ? '#f59e0b' : '#fb923c');
  });
  track(dust.points.geometry);
  track(dust.material);
  tilt.add(dust.points);
  let swirl = 0;

  // Disco de acreção e arco da lente: o disco fica quase deitado, o arco encara a câmera.
  const diskMaterial = track(createDiskMaterial(0.62, 1.82, false));
  const disk = new THREE.Mesh(track(new THREE.RingGeometry(0.62, 1.82, isSoftwareGl ? 64 : 128, 1)), diskMaterial);
  disk.rotation.x = Math.PI / 2 - 0.3;
  disk.name = 'black-hole-disk';
  disk.visible = false;
  tilt.add(disk);

  const lensMaterial = track(createDiskMaterial(0.55, 0.98, true));
  const lens = new THREE.Mesh(track(new THREE.RingGeometry(0.55, 0.98, isSoftwareGl ? 64 : 128, 1)), lensMaterial);
  lens.position.z = -0.05;
  lens.name = 'black-hole-lens';
  lens.visible = false;
  tilt.add(lens);

  const photonMaterial = track(
    new THREE.MeshBasicMaterial({ color: '#ffe9c2', transparent: true, opacity: 0, depthWrite: false }),
  );
  const photonRing = new THREE.Mesh(track(new THREE.TorusGeometry(HORIZON_RADIUS * 1.18, 0.012, 8, 96)), photonMaterial);
  photonRing.visible = false;
  tilt.add(photonRing);

  const jetMaterial = track(createFadeConeMaterial('#a5c8ff', JET_LENGTH, 0.5));
  // Ponta no horizonte e abertura crescente: o jato se alarga e esmaece ao se afastar.
  const jetGeometry = track(new THREE.ConeGeometry(0.28, JET_LENGTH, 24, 1, true));
  jetGeometry.rotateX(Math.PI);
  jetGeometry.translate(0, JET_LENGTH / 2, 0);
  const jets = [new THREE.Mesh(jetGeometry, jetMaterial), new THREE.Mesh(jetGeometry, jetMaterial)];
  jets[1].rotation.x = Math.PI;
  jets.forEach((jet) => {
    jet.name = 'black-hole-jet';
    jet.visible = false;
    tilt.add(jet);
  });

  // Relógio do disco e da lente: soma `delta` vezes o fator, para pausar ou retomar só mudar a velocidade,
  // sem deslocar a fase da turbulência (multiplicar `elapsed` inteiro faria a animação saltar).
  let diskClock = 0;

  const update = (targetProgress: number, delta: number, elapsed: number, running: boolean) => {
    diskClock += delta * (running ? 1.2 : 1);
    const p = smooth(targetProgress, delta);

    // Estágios 1 e 2: a estrela se forma, depois encolhe até o horizonte e escurece.
    const formation = THREE.MathUtils.lerp(0.62, 1, smoothstep(0, 0.16, p));
    const collapse = THREE.MathUtils.lerp(1, HORIZON_RADIUS / STAR_RADIUS, smoothstep(0.2, 0.5, p));
    body.scale.setScalar(formation * collapse);
    starMaterial.uniforms.uTime.value = elapsed;
    starMaterial.uniforms.uDark.value = smoothstep(0.28, 0.52, p);
    const flare = smoothstep(0.24, 0.4, p) * (1 - smoothstep(0.46, 0.64, p));
    // Depois do colapso, só um filete de luz marca o horizonte contra o fundo escuro.
    starMaterial.uniforms.uRim.value = flare * 1.1 + smoothstep(0.55, 0.8, p) * 0.14;

    // Poeira: cai para o centro conforme o colapso avança e some quando o disco assume.
    const presence = 1 - smoothstep(0.38, 0.64, p);
    dust.points.visible = presence > 0.01;
    dust.material.uniforms.uOpacity.value = presence * 0.9;
    swirl += delta * (0.6 + smoothstep(0, 0.5, p) * 1.4);
    if (dust.points.visible) {
      const pull = smoothstep(0, 0.6, p);
      for (let i = 0; i < DUST_COUNT; i++) {
        const radius = THREE.MathUtils.lerp(dustRadius[i], 0.7, pull);
        const angle = dustAngle[i] + swirl * dustSpeed[i] / Math.max(0.5, radius);
        dust.positions[i * 3] = Math.cos(angle) * radius;
        dust.positions[i * 3 + 1] = dustHeight[i] * (1 - pull * 0.7);
        dust.positions[i * 3 + 2] = Math.sin(angle) * radius;
      }
      (dust.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Estágio 3: disco de acreção.
    const diskReveal = smoothstep(0.5, 0.78, p);
    disk.visible = diskReveal > 0.01;
    diskMaterial.uniforms.uReveal.value = diskReveal;
    diskMaterial.uniforms.uTime.value = diskClock;
    disk.scale.setScalar(THREE.MathUtils.lerp(0.6, 1, diskReveal));
    const photon = smoothstep(0.55, 0.85, p);
    photonRing.visible = photon > 0.01;
    photonMaterial.opacity = photon * 0.85;

    // Estágio 4: lente gravitacional e jatos.
    const lensReveal = smoothstep(0.72, 0.94, p);
    lens.visible = lensReveal > 0.01;
    lensMaterial.uniforms.uReveal.value = lensReveal;
    lensMaterial.uniforms.uTime.value = diskClock;
    const jetReveal = smoothstep(0.8, 1, p);
    jets.forEach((jet) => {
      jet.visible = jetReveal > 0.01;
    });
    jetMaterial.uniforms.uStrength.value = jetReveal * (0.85 + 0.15 * Math.sin((elapsed * Math.PI * 2) / 4));
  };

  return { group, update, dispose };
}
