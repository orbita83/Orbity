import { useEffect, useRef } from "react";
import type { FocusWorld } from "@/model/entities/cosmos";
import {
  mountPlanetCanvas,
  type PlanetCanvasHandle,
} from "./mountPlanetCanvas";

export type PlanetSceneProps = {
  world: FocusWorld;
  size: number;
  progress: number;
  running: boolean;
  paused?: boolean;
  onReady: () => void;
  onUnavailable: (reason?: string) => void;
};

/** Variante Web/Storybook da cena 3D que monta o canvas Three.js diretamente no DOM. */
const PlanetScene = ({
  world,
  progress,
  running,
  paused = false,
  onReady,
  onUnavailable,
}: PlanetSceneProps) => {
  const host = useRef<HTMLDivElement>(null);
  const handleRef = useRef<PlanetCanvasHandle | null>(null);
  const latestPayloadRef = useRef({ world, progress, running, paused });
  const callbacksRef = useRef({ onReady, onUnavailable });

  useEffect(() => {
    callbacksRef.current = { onReady, onUnavailable };
  }, [onReady, onUnavailable]);

  useEffect(() => {
    latestPayloadRef.current = { world, progress, running, paused };
    handleRef.current?.update(latestPayloadRef.current);
  }, [world, progress, running, paused]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const handle = mountPlanetCanvas(element, latestPayloadRef.current, {
      onReady: () => callbacksRef.current.onReady(),
      onError: (reason) => callbacksRef.current.onUnavailable(reason),
    });
    handleRef.current = handle;
    return () => {
      handleRef.current = null;
      handle.dispose();
    };
  }, []);

  return (
    <div
      ref={host}
      style={{ position: "absolute", inset: 0, overflow: "hidden" }}
    />
  );
};

export default PlanetScene;
