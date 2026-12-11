import { Canvas, Fill, Shader, Skia, useClock, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { useDerivedValue } from "react-native-reanimated";
import { COSMIC_SKY_SKSL, cosmicSkyUniforms } from "../cosmicSkyShader";

export type CosmicSkyCanvasProps = {
  width: number;
  height: number;
  /**
   * Com movimento reduzido ou fora de foco, as estrelas param, a estrela cadente não aparece e o canvas
   * desenha um quadro só, sem relógio (#397).
   */
  animate: boolean;
  /** Brilho de fundo da Tela Inicial. */
  glow: boolean;
};

const effect = Skia.RuntimeEffect.Make(COSMIC_SKY_SKSL);

/** Instante usado quando o movimento está desligado. */
const STILL_SECONDS = 2;

type SkyUniforms = typeof cosmicSkyUniforms & { size: number[]; glow: number };

/** Só esta parte usa o relógio do Skia: parada, ela nem é montada. */
const AnimatedSkyShader = ({ source, base }: { source: SkRuntimeEffect; base: SkyUniforms }) => {
  const clock = useClock();
  const uniforms = useDerivedValue(() => ({ ...base, t: clock.value / 1000, shooting: 1 }), [base]);
  return <Shader source={source} uniforms={uniforms} />;
};

export const CosmicSkyCanvas = ({ width, height, animate, glow }: CosmicSkyCanvasProps) => {
  const base = useMemo(() => ({ ...cosmicSkyUniforms, size: [width, height], glow: glow ? 1 : 0 }), [width, height, glow]);
  const still = useMemo(() => ({ ...base, t: STILL_SECONDS, shooting: 0 }), [base]);

  if (!effect) return null;
  return (
    <Canvas style={{ width, height }} accessible={false}>
      <Fill>{animate ? <AnimatedSkyShader source={effect} base={base} /> : <Shader source={effect} uniforms={still} />}</Fill>
    </Canvas>
  );
};
