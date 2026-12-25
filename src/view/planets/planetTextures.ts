import * as THREE from 'three';
import { cachedLayers, rememberLayers } from './textureCache';

/** Deterministic PRNG (Mulberry32) so planets always look intentional and consistent */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  wrap = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

type Rgb = [number, number, number];
type Vec3 = [number, number, number];

const rgb = (hex: string): Rgb => {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const step = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function ramp(stops: [number, string][]) {
  const parsed = stops.map(([at, hex]) => [at, rgb(hex)] as const);
  return (t: number): Rgb => {
    let i = 1;
    while (i < parsed.length - 1 && t > parsed[i][0]) i++;
    const [a, from] = parsed[i - 1];
    const [b, to] = parsed[i];
    const k = clamp01((t - a) / (b - a));
    return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
  };
}

function hash(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const lerp = THREE.MathUtils.lerp;
  const plane = (k: number) =>
    lerp(
      lerp(hash(xi, yi, k), hash(xi + 1, yi, k), u),
      lerp(hash(xi, yi + 1, k), hash(xi + 1, yi + 1, k), u),
      v,
    );
  return lerp(plane(zi), plane(zi + 1), w);
}

function fbm([x, y, z]: Vec3, frequency: number, seed: number, octaves = 5) {
  let sum = 0;
  let amp = 0.5;
  let f = frequency;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x * f + seed, y * f + seed, z * f + seed);
    amp *= 0.5;
    f *= 2.07;
  }
  return sum / (1 - amp * 2);
}

/** Linha fina onde o ruído cruza o meio: veios, fissuras e correntes. */
const vein = (value: number, width: number) => 1 - step(0, width, Math.abs(value - 0.5));

/**
 * Pinta mapas equirretangulares amostrando o ruído na própria esfera, sem emenda nem
 * distorção nos polos. Cada camada devolve [r, g, b, alfa]. A `key` nomeia o mapa no cache (#610): uma
 * chave já pintada nesta página ou guardada no IndexedDB não é calculada de novo.
 */
function paintSphere(key: string, layers: number, shade: (dir: Vec3) => [Rgb, number?][]): HTMLCanvasElement[] {
  const W = 768;
  const H = 384;
  const targets = Array.from({ length: layers }, () => {
    const [canvas, ctx] = makeCanvas(W, H);
    return { canvas, ctx, image: ctx.createImageData(W, H) };
  });
  const cached = cachedLayers(key, layers, W * H * 4);
  if (cached) {
    return targets.map(({ canvas, ctx, image }, i) => {
      image.data.set(cached[i]);
      ctx.putImageData(image, 0, 0);
      return canvas;
    });
  }
  for (let y = 0; y < H; y++) {
    const theta = ((y + 0.5) / H) * Math.PI;
    for (let x = 0; x < W; x++) {
      const phi = (x / W) * Math.PI * 2;
      const colors = shade([
        -Math.cos(phi) * Math.sin(theta),
        Math.cos(theta),
        Math.sin(phi) * Math.sin(theta),
      ]);
      const offset = (y * W + x) * 4;
      for (let i = 0; i < layers; i++) {
        const [color, alpha = 1] = colors[i];
        targets[i].image.data.set([color[0], color[1], color[2], alpha * 255], offset);
      }
    }
  }
  rememberLayers(
    key,
    targets.map(({ image }) => new Uint8ClampedArray(image.data)),
  );
  return targets.map(({ canvas, ctx, image }) => {
    ctx.putImageData(image, 0, 0);
    return canvas;
  });
}

const scaled = (color: Rgb, k: number): Rgb => [color[0] * k, color[1] * k, color[2] * k];

/** 1. Rocky Classic Planet (Observatório de Índigo) */
export function createRockyTextures(maxAnisotropy: number) {
  const rand = mulberry32(101);
  const craters = Array.from({ length: 38 }, () => {
    const v = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
    return { v, r: 0.05 + rand() * rand() * 0.24 };
  });
  const stone = ramp([[0.28, '#161d3d'], [0.45, '#2b3767'], [0.58, '#4a5796'], [0.72, '#8b93c9']]);
  const [albedo, bump, magma] = paintSphere('rocky', 3, (d) => {
    const n = fbm(d, 2.1, 11, 6);
    let height = n;
    for (const { v, r } of craters) {
      const dist = Math.hypot(d[0] - v.x, d[1] - v.y, d[2] - v.z) / r;
      if (dist < 1.4) height += step(0.7, 1, dist) * (1 - step(1, 1.4, dist)) * 0.13 - (1 - step(0.55, 1, dist)) * 0.09;
    }
    const crack = vein(fbm(d, 3.2, 47), 0.018);
    const h = clamp01(height) * 255;
    return [[stone(height)], [[h, h, h]], [scaled(rgb('#ffb347'), crack)]];
  });
  return {
    albedo: finalizeTexture(albedo, true, maxAnisotropy),
    bump: finalizeTexture(bump, false, maxAnisotropy),
    magmaEmissive: finalizeTexture(magma, true, maxAnisotropy),
  };
}

/** 2. Gas Giant with Dual Rings (Farol de Orion) */
export function createGasGiantTextures(maxAnisotropy: number) {
  const bands = ramp([
    [0, '#2c2f63'], [0.14, '#5a549a'], [0.24, '#c98a4b'], [0.34, '#f6d58e'], [0.42, '#a4552f'],
    [0.5, '#fff0c7'], [0.6, '#e3a04e'], [0.68, '#7d4a52'], [0.78, '#d9b27c'], [0.88, '#6b64a6'], [1, '#2c2f63'],
  ]);
  const [albedo] = paintSphere('gas', 1, (d) => {
    const warp = fbm([d[0], d[1] * 4, d[2]], 2.2, 5) - 0.5;
    const storm = Math.hypot((d[0] - 0.25) / 0.3, (d[1] + 0.28) / 0.13, (d[2] - 0.93) / 0.3);
    const swirl = storm < 1 ? (1 - storm) * 0.9 : 0;
    const lat = d[1] * 0.5 + 0.5 + warp * 0.14 + swirl * 0.12 * Math.sin(storm * 14);
    const detail = 0.86 + fbm([d[0], d[1] * 9, d[2]], 3.4, 19) * 0.3;
    const base = scaled(bands(lat), detail);
    const eye = ramp([[0, '#fff3cf'], [0.45, '#e4733b'], [1, '#9c4a33']])(storm);
    const k = 1 - step(0.65, 1.05, storm);
    return [[[
      base[0] + (eye[0] - base[0]) * k,
      base[1] + (eye[1] - base[1]) * k,
      base[2] + (eye[2] - base[2]) * k,
    ]]];
  });

  // Radial ring texture (U = 0 inner radius -> U = 1 outer radius)
  const [ringCanvas, rCtx] = makeCanvas(512, 4);
  const tint = ramp([[0, '#8d83b8'], [0.35, '#f3d9a4'], [0.6, '#c99a63'], [0.8, '#f8e6bd'], [1, '#9a8fc4']]);
  for (let x = 0; x < 512; x++) {
    const t = x / 511;
    const gap = t > 0.58 && t < 0.65 ? 0.06 : 1;
    const alpha = step(0, 0.08, t) * (1 - step(0.92, 1, t)) * (0.4 + noise(t * 46, 0.5, 3) * 0.6) * gap;
    const [r, g, b] = tint(t);
    rCtx.fillStyle = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha.toFixed(3)})`;
    rCtx.fillRect(x, 0, 1, 4);
  }

  return {
    albedo: finalizeTexture(albedo, true, maxAnisotropy),
    ringMap: finalizeTexture(ringCanvas, true, maxAnisotropy, false),
  };
}

/**
 * Anel largo em faixas translúcidas, no estilo do Farol de Orion, com um vão marcado entre 56% e 65% da
 * largura (#612). `colors` vai de dentro para fora; U = 0 no raio interno e U = 1 no externo.
 */
function createBandedRingTexture(colors: readonly string[], seed: number, maxAnisotropy: number) {
  const [canvas, ctx] = makeCanvas(512, 4);
  const tint = ramp(colors.map((color, index) => [index / (colors.length - 1), color] as [number, string]));
  for (let x = 0; x < 512; x++) {
    const t = x / 511;
    const gap = t > 0.56 && t < 0.65 ? 0.05 : 1;
    // Faixas finas dentro de cada banda: o ruído dá os sulcos sem apagar a cor.
    const grooves = 0.45 + noise(t * 52, seed, 3) * 0.55;
    const alpha = step(0, 0.07, t) * (1 - step(0.93, 1, t)) * grooves * gap;
    const [r, g, b] = tint(t);
    ctx.fillStyle = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, 0, 1, 4);
  }
  return finalizeTexture(canvas, true, maxAnisotropy, false);
}

/** 3. Crystal World (Cristais de Lyra) */
export function createCrystalTextures(maxAnisotropy: number) {
  const sapphire = ramp([[0.3, '#0b1550'], [0.46, '#1b2f8c'], [0.58, '#3157c4'], [0.74, '#8fb4ff']]);
  const [albedo, veins] = paintSphere('crystal', 2, (d) => {
    const warp = fbm(d, 1.8, 23);
    const n = fbm([d[0] + warp, d[1] + warp * 1.6, d[2]], 2.2, 31);
    const line = vein(fbm(d, 2.6, 71), 0.012);
    return [[sapphire(n)], [scaled(rgb('#ffdf8a'), line)]];
  });
  return {
    albedo: finalizeTexture(albedo, true, maxAnisotropy),
    veinEmissive: finalizeTexture(veins, true, maxAnisotropy),
    // Anel em faixas azul e lilás, que distingue Lyra do aro dourado do Observatório (#612).
    ringMap: createBandedRingTexture(['#8b7bf0', '#a5e3ff', '#5f8dff', '#e6f4ff', '#b79cff'], 3.1, maxAnisotropy),
  };
}

/** 4. Living Garden Rocky World (Jardim Orbital de Cygnus) */
export function createGardenTextures(maxAnisotropy: number) {
  const sea = ramp([[0.3, '#0a1d42'], [0.5, '#17507a'], [0.53, '#2f8f98']]);
  const land = ramp([[0.53, '#d8c58a'], [0.56, '#3f9a62'], [0.66, '#1f6b48'], [0.74, '#7a8f62'], [0.82, '#e8efe2']]);
  const [albedo, lanterns] = paintSphere('garden', 2, (d) => {
    const n = fbm(d, 1.9, 61, 6);
    const isLand = n > 0.53;
    const light = isLand && fbm(d, 14, 83, 2) > 0.7 && n < 0.62 ? 1 : 0;
    return [[isLand ? land(n) : sea(n)], [scaled(rgb('#ffe08a'), light)]];
  });
  return {
    albedo: finalizeTexture(albedo, true, maxAnisotropy),
    lanternEmissive: finalizeTexture(lanterns, true, maxAnisotropy),
    clouds: createCloudTexture(maxAnisotropy, 444),
    // Anel em faixas verdes, com tons claros, no lugar do aro dourado (#612).
    ringMap: createBandedRingTexture(['#1f9d63', '#a7f3c8', '#46c98a', '#f3fbd8', '#3ecf8e'], 7.4, maxAnisotropy),
  };
}

/** 5. Serene Oceanic World (Mar Sereno de Vela) */
export function createOceanTextures(maxAnisotropy: number) {
  const water = ramp([[0.3, '#06263f'], [0.48, '#0b5478'], [0.6, '#1793b0'], [0.74, '#8fe3e6']]);
  const [albedo, currents] = paintSphere('ocean', 2, (d) => {
    const warp = fbm(d, 1.6, 91) * 1.8;
    const n = fbm([d[0] + warp, d[1] * 2.2 + warp * 0.4, d[2] - warp], 1.7, 97);
    const line = vein(n, 0.012) * 0.8;
    return [[water(n)], [scaled(rgb('#bdf3ff'), line)]];
  });

  // Stardust mist ring texture
  const [mistCanvas, mCtx] = makeCanvas(256, 4);
  for (let x = 0; x < 256; x++) {
    const t = x / 255;
    const alpha = Math.sin(t * Math.PI) * (0.25 + noise(t * 28, 0.5, 9) * 0.75);
    mCtx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
    mCtx.fillRect(x, 0, 1, 4);
  }

  return {
    albedo: finalizeTexture(albedo, true, maxAnisotropy),
    currentsEmissive: finalizeTexture(currents, true, maxAnisotropy),
    clouds: createCloudTexture(maxAnisotropy, 555),
    mistRing: finalizeTexture(mistCanvas, true, maxAnisotropy, false),
  };
}

export function createCloudTexture(maxAnisotropy: number, seed: number): THREE.CanvasTexture {
  const [canvas] = paintSphere(`clouds-${seed}`, 1, (d) => {
    const warp = fbm(d, 2.4, seed) * 1.2;
    const n = fbm([d[0] + warp, d[1] * 2.4, d[2] + warp], 2, seed + 7);
    return [[[244, 248, 255], step(0.52, 0.74, n)]];
  });
  return finalizeTexture(canvas, true, maxAnisotropy);
}

export function createMoonTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const rand = mulberry32(707);
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 28; i++) {
    const x = rand() * 256;
    const y = 12 + rand() * 104;
    const r = 3 + rand() * 11;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  return finalizeTexture(canvas, true, maxAnisotropy);
}
