import { Canvas, Fill, Shader, Skia, useClock, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { useDerivedValue } from "react-native-reanimated";
import { PROCEDURAL_PLANET_SKSL, proceduralPlanetPalette } from "../proceduralPlanetShader";
import { motionTokens } from "../theme/tokens";

export type ProceduralPlanetCanvasProps = {
  /** Lado do quadro, em dp. O planeta ocupa 62% do raio do quadro; o anel, o resto. */
  size: number;
  /** Duração de uma volta completa, em segundos (`motion.planet.rotation`). */
  rotationSeconds: number;
  /**
   * Com movimento reduzido ou fora de foco, o planeta fica parado num instante fixo e o canvas desenha um
   * quadro só, sem relógio (#397).
   */
  animate: boolean;
  showRing?: boolean;
};

// Compilado uma vez: no Android pelo Skia nativo, na web pelo CanvasKit já carregado.
const effect = Skia.RuntimeEffect.Make(PROCEDURAL_PLANET_SKSL);

/** Instante usado quando a animação está desligada (fase com boa leitura do contador). */
const STILL_SECONDS = 6;

type PlanetUniforms = Record<string, number | number[]>;

/** Só esta parte usa o relógio do Skia: parada, ela nem é montada. */
const AnimatedPlanetShader = ({ source, base }: { source: SkRuntimeEffect; base: PlanetUniforms }) => {
  const clock = useClock();
  const uniforms = useDerivedValue(() => ({ ...base, t: clock.value / 1000 }), [base]);
  return <Shader source={source} uniforms={uniforms} />;
};

export const ProceduralPlanetCanvas = ({ size, rotationSeconds, animate, showRing = true }: ProceduralPlanetCanvasProps) => {
  const base = useMemo<PlanetUniforms>(
    () => ({
      size: [size, size],
      rotationSeconds,
      ringOrbitSeconds: motionTokens.planetRingOrbit / 1000,
      showRing: showRing ? 1 : 0,
      ...proceduralPlanetPalette,
    }),
    [size, rotationSeconds, showRing],
  );
  const still = useMemo(() => ({ ...base, t: STILL_SECONDS }), [base]);

  if (!effect) return null;
  return (
    <Canvas style={{ width: size, height: size }} accessible={false}>
      <Fill>{animate ? <AnimatedPlanetShader source={effect} base={base} /> : <Shader source={effect} uniforms={still} />}</Fill>
    </Canvas>
  );
};
