import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  advanceCosmosLayout,
  beginCosmosDrag,
  createCosmosLayout,
  moveCosmosDrag,
  releaseCosmosDrag,
  settleCosmosLayout,
  type CosmosGraph,
  type CosmosLayout,
} from "./cosmosGraph";
import { constellationTokens } from "./theme/tokens";

export const COSMOS_ZOOM = {
  min: constellationTokens.zoomMin,
  max: constellationTokens.zoomMax,
  step: constellationTokens.zoomStep,
  initial: 1,
} as const;
/** Movimento menor que isso conta como toque, não como arrasto. */
export const COSMOS_TAP_SLOP = 4;
type Viewport = { zoom: number; panX: number; panY: number };
const INITIAL_VIEWPORT: Viewport = { zoom: COSMOS_ZOOM.initial, panX: 0, panY: 0 };

const clampZoom = (zoom: number): number => Math.max(COSMOS_ZOOM.min, Math.min(COSMOS_ZOOM.max, zoom));

export type CosmosNodeDrag = {
  begin: (index: number) => void;
  /** `dx`/`dy` em dp de tela desde o início do arrasto. */
  move: (index: number, dx: number, dy: number) => void;
  end: (index: number) => void;
};

export type CosmosGraphMotion = {
  layout: CosmosLayout;
  viewport: Viewport;
  zoomIn: () => void;
  zoomOut: () => void;
  recenter: () => void;
  /** Arrastar o fundo move o mapa: `beginPan` marca a posição de partida e `panBy` aplica o deslocamento. */
  beginPan: () => void;
  panBy: (dx: number, dy: number) => void;
  drag: CosmosNodeDrag;
};

/**
 * Física e enquadramento do grafo, no estilo do Obsidian: arrastar uma estrela puxa as vizinhas, arrastar o
 * fundo move o mapa, e os botões aproximam, afastam e centralizam. O laço de quadros só roda enquanto há
 * energia na simulação. Com movimento reduzido, nada é animado: ao soltar, a constelação assenta de uma vez.
 */
export function useCosmosGraphMotion(
  graph: CosmosGraph,
  width: number,
  height: number,
  reduceMotion: boolean,
): CosmosGraphMotion {
  const layout = useMemo(() => createCosmosLayout(graph, width, height), [graph, width, height]);
  const [, setFrame] = useState(0);
  const [viewport, setViewport] = useState<Viewport>(INITIAL_VIEWPORT);
  const viewportRef = useRef<Viewport>(INITIAL_VIEWPORT);
  const frameRequest = useRef<number | null>(null);
  const dragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const panOrigin = useRef({ x: 0, y: 0 });

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  const stop = useCallback(() => {
    if (frameRequest.current !== null) cancelAnimationFrame(frameRequest.current);
    frameRequest.current = null;
  }, []);

  useEffect(() => stop, [stop, layout]);

  const run = useCallback(() => {
    if (frameRequest.current !== null) return;
    const step = () => {
      const active = advanceCosmosLayout(layout, dragging.current);
      setFrame((frame) => frame + 1);
      frameRequest.current = active ? requestAnimationFrame(step) : null;
    };
    frameRequest.current = requestAnimationFrame(step);
  }, [layout]);

  const drag = useMemo<CosmosNodeDrag>(
    () => ({
      begin: (index) => {
        const start = beginCosmosDrag(layout, index);
        if (!start) return;
        dragging.current = true;
        dragStart.current = start;
      },
      move: (index, dx, dy) => {
        const { zoom } = viewportRef.current;
        moveCosmosDrag(layout, index, dragStart.current.x + dx / zoom, dragStart.current.y + dy / zoom, reduceMotion);
        if (reduceMotion) setFrame((frame) => frame + 1);
        else run();
      },
      end: (index) => {
        dragging.current = false;
        if (!releaseCosmosDrag(layout, index)) return;
        if (reduceMotion) {
          settleCosmosLayout(layout);
          setFrame((frame) => frame + 1);
        } else {
          run();
        }
      },
    }),
    [layout, reduceMotion, run],
  );

  const zoomIn = useCallback(() => setViewport((v) => ({ ...v, zoom: clampZoom(v.zoom * COSMOS_ZOOM.step) })), []);
  const zoomOut = useCallback(() => setViewport((v) => ({ ...v, zoom: clampZoom(v.zoom / COSMOS_ZOOM.step) })), []);
  const recenter = useCallback(() => setViewport(INITIAL_VIEWPORT), []);
  const beginPan = useCallback(() => {
    panOrigin.current = { x: viewportRef.current.panX, y: viewportRef.current.panY };
  }, []);
  const panBy = useCallback(
    (dx: number, dy: number) => setViewport((v) => ({ ...v, panX: panOrigin.current.x + dx, panY: panOrigin.current.y + dy })),
    [],
  );

  return { layout, viewport, zoomIn, zoomOut, recenter, beginPan, panBy, drag };
}
