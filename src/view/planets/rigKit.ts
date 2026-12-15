import * as THREE from 'three';

/** Contrato comum dos modelos 3D: o grupo, a animação por quadro e a liberação dos recursos. */
export interface PlanetRig {
  group: THREE.Group;
  update: (targetProgress: number, delta: number, elapsed: number, running: boolean) => void;
  dispose: () => void;
}

export type Track = <T extends { dispose: () => void }>(resource: T) => T;

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Registra recursos da GPU para liberá-los todos juntos ao trocar de mundo. */
export function createTracker(): { track: Track; dispose: () => void } {
  const resources: { dispose: () => void }[] = [];
  return {
    track: (resource) => {
      resources.push(resource);
      return resource;
    },
    dispose: () => resources.forEach((resource) => resource.dispose()),
  };
}

/**
 * Progresso visual suavizado, igual ao dos planetas: o primeiro quadro já mostra o estágio pedido e só as
 * mudanças seguintes são amortecidas. `maxRate` (progresso por segundo) limita a velocidade mesmo num salto.
 */
export function createProgressSmoother(maxRate = Infinity) {
  let visual: number | null = null;
  return (target: number, delta: number): number => {
    const clamped = THREE.MathUtils.clamp(target, 0, 1);
    if (visual === null || delta <= 0) {
      visual = clamped;
      return visual;
    }
    const damped = THREE.MathUtils.damp(visual, clamped, 4.5, delta);
    const cap = maxRate * delta;
    visual += THREE.MathUtils.clamp(damped - visual, -cap, cap);
    return visual;
  };
}

/** Ruído de valor e fbm em GLSL, para superfícies que fervem sem textura de canvas. */
export const NOISE_GLSL = /* glsl */ `
  float hash31(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i), hash31(i + vec3(1, 0, 0)), f.x), mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x), mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm3(vec3 p, int octaves) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      if (i >= octaves) break;
      sum += amp * noise3(p);
      p *= 2.03;
      amp *= 0.5;
    }
    return sum;
  }
`;

/** Brilho que acende só na borda (Fresnel). `strength` e `tint` são uniformes para animar por quadro. */
export function createGlowMaterial(
  color: string,
  options: { power?: number; side?: THREE.Side; additive?: boolean; rim?: boolean } = {},
): THREE.ShaderMaterial {
  const { power = 2, side = THREE.BackSide, additive = true, rim = false } = options;
  return new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(color) }, strength: { value: 0 } },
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
      uniform vec3 tint;
      uniform float strength;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        float a = pow(${rim ? '1.0 - smoothstep(0.0, 0.85, facing)' : 'smoothstep(0.0, 0.6, facing)'}, ${power.toFixed(1)}) * strength;
        gl_FragColor = vec4(tint, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    side,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

/** Cone luminoso que nasce na ponta (y = 0) e some até `length`, para jatos e feixes que não passam da borda do quadro. */
export function createFadeConeMaterial(color: string, length: number, opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uStrength: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vAlong = position.y / ${length.toFixed(2)};
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uStrength;
      uniform vec3 uColor;
      varying float vAlong;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        float along = (1.0 - smoothstep(0.0, 1.0, vAlong)) * smoothstep(0.0, 0.1, vAlong);
        gl_FragColor = vec4(uColor, along * facing * ${opacity.toFixed(2)} * uStrength);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** Nuvem de pontos redondos e macios. A cor e o tamanho de cada ponto ficam em atributos próprios. */
export function createPointCloud(
  count: number,
  size: number,
  fill: (index: number, position: THREE.Vector3, color: THREE.Color) => void,
): { points: THREE.Points; positions: Float32Array; material: THREE.ShaderMaterial } {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const position = new THREE.Vector3();
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    fill(i, position, color);
    positions.set([position.x, position.y, position.z], i * 3);
    colors.set([color.r, color.g, color.b], i * 3);
    sizes[i] = 0.6 + ((i * 37) % 100) / 100 * 0.8;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 1 }, uSize: { value: size } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      uniform float uSize;
      varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(uSize * aSize * 620.0 / -mv.z, 1.0, 24.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d) * uOpacity;
        gl_FragColor = vec4(vColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, positions, material };
}
