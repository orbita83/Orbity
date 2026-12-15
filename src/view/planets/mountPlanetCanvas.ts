import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { FocusWorld } from "@/model/entities/cosmos";
import { buildPlanetRig, type PlanetRig } from "./planetBuilder";

export type PlanetScenePayload = {
  world: FocusWorld;
  progress: number;
  running: boolean;
};

export type PlanetCanvasHandle = {
  update: (next: PlanetScenePayload) => void;
  dispose: () => void;
};

type PlanetCanvasCallbacks = {
  onReady?: () => void;
  onError?: (reason: string) => void;
};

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
  crystal: 2.02,
  garden: 2.02,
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

/** Monta e controla a cena WebGL2 de um planeta procedural dentro de um container HTML. */
export function mountPlanetCanvas(
  element: HTMLElement,
  initial: PlanetScenePayload,
  callbacks: PlanetCanvasCallbacks = {},
): PlanetCanvasHandle {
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

  const readyOnce = () => {
    if (disposed || readyReported) return;
    readyReported = true;
    callbacks.onReady?.();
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

  try {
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

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);

    environment = addStageLighting(activeRenderer, scene);

    const state: PlanetScenePayload = { ...initial };
    let activeRig = buildPlanetRig(
      state.world,
      activeRenderer.capabilities.getMaxAnisotropy(),
      true,
    );
    rig = activeRig;
    scene.add(activeRig.group);

    let lastRenderedWidth = 0;
    let lastRenderedHeight = 0;
    const applySize = () => {
      const rect = element.getBoundingClientRect();
      const width = rect.width || element.clientWidth || window.innerWidth;
      const height = rect.height || element.clientHeight || window.innerHeight;
      if (width <= 0 || height <= 0) return false;
      if (width !== lastRenderedWidth || height !== lastRenderedHeight) {
        lastRenderedWidth = width;
        lastRenderedHeight = height;
        framePlanet(camera, state.world, width / height);
        activeRenderer.setSize(width, height, false);
      }
      return true;
    };

    let sized = applySize();
    onWindowResize = () => {
      applySize();
    };
    window.addEventListener("resize", onWindowResize);
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        applySize();
      });
      resizeObserver.observe(element);
    }

    onContextLost = (event: Event) => {
      event.preventDefault();
      cleanup();
      callbacks.onError?.("webglcontextlost");
    };
    activeRenderer.domElement.addEventListener("webglcontextlost", onContextLost);

    if (sized) {
      activeRig.update(state.progress, 0, 0, state.running);
      activeRenderer.render(scene, camera);
      readyOnce();
    }

    let last = performance.now();
    let elapsed = 0;
    activeRenderer.setAnimationLoop((now: number) => {
      if (disposed) return;
      try {
        if (!sized) {
          sized = applySize();
          if (!sized) return;
        }
        const delta = Math.min(0.1, Math.max(0, (now - last) / 1000));
        last = now;
        elapsed += delta;
        activeRig.update(state.progress, delta, elapsed, state.running);
        activeRenderer.render(scene, camera);
        readyOnce();
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        cleanup();
        callbacks.onError?.(message);
      }
    });

    return {
      update: (next) => {
        if (disposed) return;
        state.progress = next.progress;
        state.running = next.running;
        if (next.world.id === state.world.id) return;
        try {
          scene.remove(activeRig.group);
          activeRig.dispose();
          activeRig = buildPlanetRig(
            next.world,
            activeRenderer.capabilities.getMaxAnisotropy(),
            true,
          );
          rig = activeRig;
          scene.add(activeRig.group);
          state.world = next.world;
          if (sized) framePlanet(camera, state.world, camera.aspect);
          if (sized) {
            activeRig.update(state.progress, 0, 0, state.running);
            activeRenderer.render(scene, camera);
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          cleanup();
          callbacks.onError?.(message);
        }
      },
      dispose: cleanup,
    };
  } catch (error) {
    cleanup();
    callbacks.onError?.(error instanceof Error ? error.message : String(error));
    return NOOP_HANDLE;
  }
}
