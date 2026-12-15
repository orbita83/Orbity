import { motionTokens } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { ProceduralPlanetCanvas } from "./ProceduralPlanetCanvas";
import { useScreenFocused } from "./ScreenFocus";

export type ProceduralPlanetProps = {
  size: number;
  showRing?: boolean;
  /** Força o planeta parado (stories e comparação); por padrão segue o movimento reduzido do sistema. */
  still?: boolean;
};

/**
 * Planeta procedural em shader (#221, prova de conceito). Decorativo: o contador da
 * sequência continua sendo texto real desenhado por cima, por quem usa o componente.
 */
export const ProceduralPlanet = ({ size, showRing = true, still = false }: ProceduralPlanetProps) => {
  const reduceMotion = useReduceMotion();
  // Fora de foco, o planeta para e não gera quadros novos (#397).
  const focused = useScreenFocused();
  return (
    <ProceduralPlanetCanvas
      size={size}
      rotationSeconds={motionTokens.planetRotation / 1000}
      animate={!still && !reduceMotion && focused}
      showRing={showRing}
    />
  );
};
