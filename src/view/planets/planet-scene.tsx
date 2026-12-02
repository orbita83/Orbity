"use dom";

import { useEffect, useRef } from "react";
import type { DOMProps } from "expo/dom";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { FocusWorld } from "../../viewmodel/useCosmosViewModel";
import { buildPlanetRig } from "./planetBuilder";

type Props = {
  world: FocusWorld;
  progress: number;
  running: boolean;
  onUnavailable: () => Promise<void>;
  dom?: DOMProps;
};

export default function PlanetScene({
  world,
  progress,
  running,
  onUnavailable,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef({ progress, running, onUnavailable });
  useEffect(() => {
    frame.current = { progress, running, onUnavailable };
  }, [progress, running, onUnavailable]);

  const currentWorld = useRef(world);
  useEffect(() => {
    currentWorld.current = world;
  }, [world]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
    });
    if (!context) {
      void frame.current.onUnavailable();
      return;
    }
    const renderer = new THREE.WebGLRenderer({ canvas, context });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.display = "block";
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0.55, 5.4);
    camera.lookAt(0, 0, 0);
    const studio = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(renderer);
    const environment = generator.fromScene(studio, 0.04);
    scene.environment = environment.texture;
    studio.dispose();
    generator.dispose();
    const key = new THREE.DirectionalLight(0xfff1d0, 2.3);
    key.position.set(4.5, 3.2, 4.2);
    const rim = new THREE.DirectionalLight(0x818cf8, 1.35);
    rim.position.set(-4.2, -1.8, -3.5);
    const rig = buildPlanetRig(
      currentWorld.current,
      renderer.capabilities.getMaxAnisotropy(),
      true,
    );
    scene.add(
      key,
      rim,
      new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85),
      rig.group,
    );
    const resize = new ResizeObserver(() => {
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    resize.observe(element);
    let last = performance.now();
    let elapsed = 0;
    renderer.setAnimationLoop((now: number) => {
      const delta = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed += delta;
      rig.update(frame.current.progress, delta, elapsed, frame.current.running);
      renderer.render(scene, camera);
    });
    const lost = () => {
      void frame.current.onUnavailable();
    };
    renderer.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      resize.disconnect();
      renderer.setAnimationLoop(null);
      rig.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [world.id]);
  return (
    <div
      ref={host}
      style={{ position: "absolute", inset: 0, overflow: "hidden" }}
    />
  );
}
