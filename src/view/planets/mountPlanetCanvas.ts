import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { FocusWorld } from "@/model/entities/cosmos";
import { buildPlanetRig, type PlanetRig } from "./planetBuilder";
import { loadTextureCache, persistTextureCache } from "./textureCache";

export type PlanetScenePayload = {
  world: FocusWorld;
  progress: number;
  running: boolean;
  /** Tela fora de foco: a cena continua montada, mas não desenha quadros novos (#397, #610). */
  paused?: boolean;
};

/** Tempos da montagem, em ms desde a chamada, para medir a espera no aparelho (#610). */
export type PlanetBootTiming = {
  /** Leitura do cache de texturas. */
  cacheMs: number;
  /** Iluminação, texturas e malhas prontas. */
  buildMs: number;
  /** Primeiro quadro desenhado (o planeta aparece). */
  firstFrameMs: number;
};

export type PlanetCanvasHandle = {
  update: (next: PlanetScenePayload) => void;
  dispose: () => void;
};

type PlanetCanvasCallbacks = {
  onReady?: () => void;
  onError?: (reason: string) => void;
  onTiming?: (timing: PlanetBootTiming) => void;
};

/** Espera máxima pelo IndexedDB antes de gerar as texturas do zero. */
const TEXTURE_CACHE_WAIT_MS = 400;

const NOOP_HANDLE: PlanetCanvasHandle = {
  update: () => {},
  dispose: () => {},
};

const CAMERA_FOV = 30;
const EXPOSURE = 1.1;
const ELEVATION = 0.2;

/** Raio que precisa caber no quadro: o maior entre anel, cristais e órbita das luas. */
export const FRAME_RADIUS: Record<FocusWorld["archetype"], number> = {
  rocky: 2.02,
  // Anel largo e lua por fora dele (#612): o mesmo quadro do gigante gasoso.
  crystal: 2.3,
  garden: 2.3,
  gas: 2.3,
  ocean: 2.02,
  blackHole: 2.15,
  neutronStar: 2.05,
  hypernova: 2.2,
  solarSystem: 2.3,
};

/** Posiciona a câmera para o sistema completo ocupar o quadro, em qualquer proporção. */
export function framePlanet(
  camera: THREE.PerspectiveCamera,
  world: FocusWorld,
  aspect: number,
) {
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
  const distance =
    FRAME_RADIUS[world.archetype] / (Math.tan(halfFov) * Math.min(1, aspect));
  camera.aspect = aspect;
  camera.position.set(0, Math.sin(ELEVATION) * distance, Math.cos(ELEVATION) * distance);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
}

/** Iluminação comum à cena ao vivo e aos pôsteres, para os dois terem a mesma aparência. */
function addStageLighting(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  let environment: THREE.WebGLRenderTarget | null = null;
  // GPUs Android de entrada podem rejeitar render targets float/half-float usados pelo PMREM;
  // nesse caso mantemos as luzes direcionais e hemisférica sem abortar o modelo 3D.
  try {
    const studio = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(renderer);
    try {
      environment = generator.fromScene(studio, 0.04);
      scene.environment = environment.texture;
      scene.environmentIntensity = 0.45;
    } finally {
      studio.dispose();
      generator.dispose();
    }
  } catch {
    environment = null;
  }

  const key = new THREE.DirectionalLight(0xfff1d0, 2.7);
  key.position.set(-3.8, 3.0, 3.6);
  const rim = new THREE.DirectionalLight(0x818cf8, 2.4);
  rim.position.set(4.2, -0.8, -2.6);
  const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.55);
  scene.add(key, rim, hemi);
  return environment;
}

/** Desenha o planeta completo uma única vez e devolve o PNG transparente (usado pelo script de pôsteres). */
export function renderPlanetPoster(world: FocusWorld, size: number): string {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(size, size);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
  framePlanet(camera, world, 1);
  const environment = addStageLighting(renderer, scene);
  const rig = buildPlanetRig(world, renderer.capabilities.getMaxAnisotropy(), false);
  scene.add(rig.group);
  rig.update(1, 0, 0.2, false);
  renderer.render(scene, camera);
  const data = renderer.domElement.toDataURL("image/png");
  rig.dispose();
  environment?.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return data;
}

/**
 * Monta e controla a cena WebGL2 de um planeta procedural dentro de um container HTML.
 * Antes de gerar as texturas, lê o cache delas (#610); `update` e `dispose` valem desde já, mesmo com a
 * montagem ainda em curso. Com `paused`, o laço de animação para e volta do mesmo ponto, sem salto.
 */
export function mountPlanetCanvas(
  element: HTMLElement,
  initial: PlanetScenePayload,
  callbacks: PlanetCanvasCallbacks = {},
): PlanetCanvasHandle {
  const startedAt = performance.now();
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
  });
  if (!context) {
    callbacks.onError?.("webgl2-unavailable");
    return NOOP_HANDLE;
  }

  let disposed = false;
  let readyReported = false;
  let renderer: THREE.WebGLRenderer | null = null;
  let environment: THREE.WebGLRenderTarget | null = null;
  let rig: PlanetRig | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let onContextLost: ((event: Event) => void) | null = null;
  let onWindowResize: (() => void) | null = null;
  const state: PlanetScenePayload = { ...initial };
  // Preenchidos quando a cena termina de montar.
  let scene: Live | null = null;
  let cacheMs = 0;
  let buildMs = 0;

  type Live = {
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    rig: PlanetRig;
    sized: boolean;
    applySize: () => boolean;
    loop: ((now: number) => void) | null;
    last: number;
    elapsed: number;
  };

  const readyOnce = () => {
    if (disposed || readyReported) return;
    readyReported = true;
    callbacks.onReady?.();
    callbacks.onTiming?.({ cacheMs, buildMs, firstFrameMs: Math.round(performance.now() - startedAt) });
    persistTextureCache();
  };

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    if (renderer && onContextLost) {
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
    }
    if (onWindowResize) {
      window.removeEventListener("resize", onWindowResize);
    }
    resizeObserver?.disconnect();
    renderer?.setAnimationLoop(null);
    rig?.dispose();
    environment?.dispose();
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    }
  };

  const fail = (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    cleanup();
    callbacks.onError?.(message);
  };

  const drawStill = (live: Live) => {
    if (!live.sized) return;
    live.rig.update(state.progress, 0, live.elapsed, state.running);
    live.renderer.render(live.scene, live.camera);
    readyOnce();
  };

  /** Liga ou desliga o laço conforme `paused`; ao voltar, conta o tempo a partir de agora (sem salto). */
  const syncLoop = (live: Live) => {
    if (state.paused) {
      if (live.loop) {
        live.loop = null;
        live.renderer.setAnimationLoop(null);
      }
      return;
    }
    if (live.loop) return;
    live.last = performance.now();
    live.loop = (now: number) => {
      if (disposed) return;
      try {
        if (!live.sized) {
          live.sized = live.applySize();
          if (!live.sized) return;
        }
        const delta = Math.min(0.1, Math.max(0, (now - live.last) / 1000));
        live.last = now;
        live.elapsed += delta;
        live.rig.update(state.progress, delta, live.elapsed, state.running);
        live.renderer.render(live.scene, live.camera);
        readyOnce();
      } catch (error) {
        fail(error);
      }
    };
    live.renderer.setAnimationLoop(live.loop);
  };

  const build = () => {
    const activeRenderer = new THREE.WebGLRenderer({ canvas, context });
    renderer = activeRenderer;
    activeRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    activeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    activeRenderer.toneMappingExposure = EXPOSURE;
    activeRenderer.setClearColor(0x000000, 0);
    activeRenderer.domElement.style.display = "block";
    activeRenderer.domElement.style.width = "100%";
    activeRenderer.domElement.style.height = "100%";
    element.appendChild(activeRenderer.domElement);

    const threeScene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
    environment = addStageLighting(activeRenderer, threeScene);

    const activeRig = buildPlanetRig(state.world, activeRenderer.capabilities.getMaxAnisotropy(), true);
    rig = activeRig;
    threeScene.add(activeRig.group);
    buildMs = Math.round(performance.now() - startedAt);

    let lastRenderedWidth = 0;
    let lastRenderedHeight = 0;
    const live: Live = {
      renderer: activeRenderer,
      scene: threeScene,
      camera,
      rig: activeRig,
      sized: false,
      applySize: () => {
        const rect = element.getBoundingClientRect();
        const width = rect.width || element.clientWidth || window.innerWidth;
        const height = rect.height || element.clientHeight || window.innerHeight;
        if (width <= 0 || height <= 0) return false;
        if (width !== lastRenderedWidth || height !== lastRenderedHeight) {
          lastRenderedWidth = width;
          lastRenderedHeight = height;
          framePlanet(camera, state.world, width / height);
          activeRenderer.setSize(width, height, false);
          // Pausada, a cena não tem laço: redesenha o quadro parado no tamanho novo.
          if (state.paused && live.sized) {
            live.rig.update(state.progress, 0, live.elapsed, state.running);
            activeRenderer.render(threeScene, camera);
          }
        }
        return true;
      },
      loop: null,
      last: performance.now(),
      elapsed: 0,
    };
    scene = live;

    live.sized = live.applySize();
    onWindowResize = () => {
      live.sized = live.applySize() || live.sized;
    };
    window.addEventListener("resize", onWindowResize);
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        live.sized = live.applySize() || live.sized;
      });
      resizeObserver.observe(element);
    }

    onContextLost = (event: Event) => {
      event.preventDefault();
      cleanup();
      callbacks.onError?.("webglcontextlost");
    };
    activeRenderer.domElement.addEventListener("webglcontextlost", onContextLost);

    drawStill(live);
    syncLoop(live);
  };

  loadTextureCache(TEXTURE_CACHE_WAIT_MS).then(() => {
    if (disposed) return;
    cacheMs = Math.round(performance.now() - startedAt);
    try {
      build();
    } catch (error) {
      fail(error);
    }
  });

  return {
    update: (next) => {
      if (disposed) return;
      state.progress = next.progress;
      state.running = next.running;
      state.paused = next.paused;
      const live = scene;
      if (next.world.id === state.world.id) {
        if (live) syncLoop(live);
        return;
      }
      state.world = next.world;
      if (!live) return;
      try {
        live.scene.remove(live.rig.group);
        live.rig.dispose();
        live.rig = buildPlanetRig(next.world, live.renderer.capabilities.getMaxAnisotropy(), true);
        rig = live.rig;
        live.scene.add(live.rig.group);
        if (live.sized) framePlanet(live.camera, state.world, live.camera.aspect);
        drawStill(live);
        syncLoop(live);
        persistTextureCache();
      } catch (error) {
        fail(error);
      }
    },
    dispose: cleanup,
  };
}
