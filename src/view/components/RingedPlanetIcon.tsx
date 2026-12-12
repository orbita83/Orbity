import { useId } from "react";
import { View } from "react-native";
import Svg, { Circle, ClipPath, Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";
import { cosmicColors as colors } from "../theme/tokens";

/** Arco de baixo da elipse do anel (rx 22, ry 7, girada −22° em torno de 24,25): passa pela frente. */
const FRONT = "M3.602 33.241 A22 7 -22 0 0 44.398 16.759";

export type RingedPlanetIconProps = {
  size: number;
};

/**
 * Planeta com anel do botão e do pop-up "Meus astros" (grafo-constelacao.md): esfera em degradê roxo
 * com brilho no alto à esquerda e anel inclinado de cor única (para emendar sem degrau) que passa por trás e pela frente. Decorativo.
 */
export const RingedPlanetIcon = ({ size }: RingedPlanetIconProps) => {
  const id = useId().replace(/:/g, "");
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <RadialGradient id={`sphere${id}`} cx="35%" cy="25%" r="80%">
            <Stop offset="0" stopColor={colors.focus} />
            <Stop offset="0.5" stopColor={colors.iconAccent} />
            <Stop offset="1" stopColor={colors.action} />
          </RadialGradient>
          <ClipPath id={`clip${id}`}>
            <Circle cx={24} cy={24} r={14.5} />
          </ClipPath>
        </Defs>
        {/* Metade de trás do anel, escondida atrás da esfera. */}
        <Ellipse cx={24} cy={25} rx={22} ry={7} transform="rotate(-22 24 25)" fill="none" stroke={colors.unlocked} strokeWidth={3.4} />
        <Circle cx={24} cy={24} r={14} fill={`url(#sphere${id})`} />
        {/* Metade da frente do anel: o mesmo arco da elipse, de ponta a ponta, para o anel ficar contínuo.
            O fio escuro que o separa da esfera só é desenhado sobre ela (recorte), sem cortar o anel. */}
        <Path d={FRONT} fill="none" stroke={colors.background} strokeWidth={6} clipPath={`url(#clip${id})`} />
        <Path d={FRONT} fill="none" stroke={colors.unlocked} strokeWidth={3.4} />
      </Svg>
    </View>
  );
};
