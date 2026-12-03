import { useId } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import { coinTokens } from "../theme/tokens";

/** Mesmo desenho do símbolo `star` preenchido (MaterialSymbol), gravado no meio da moeda. */
const STAR_PATH = "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z";

export type CoinSize = keyof typeof coinTokens.size;

export type CoinIconProps = {
  /** `badge` (selo de valor), `text` (texto e chips), `button` (botões) ou `balance` (saldo). */
  size?: CoinSize;
  /** Valor já coletado: a moeda fica esmaecida (sempre acompanhada do texto "coletada"). */
  collected?: boolean;
};

/**
 * Moeda do Orbity (ODS 1.4): a estrela que se ganha e se gasta. Decorativa: quem a usa escreve o valor
 * ao lado e cuida do rótulo acessível.
 */
export const CoinIcon = ({ size = "text", collected = false }: CoinIconProps) => {
  const gradientId = `coin${useId().replace(/:/g, "")}`;
  const side = coinTokens.size[size];
  const radius = side / 2;
  const glyph = side * coinTokens.glyphRatio;
  const offset = (side - glyph) / 2;

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.root, { width: side, height: side }, collected && styles.collected]}
    >
      <Svg width={side} height={side}>
        <Defs>
          <RadialGradient id={gradientId} cx="35%" cy="30%" r="75%">
            <Stop offset="0" stopColor={coinTokens.light} />
            <Stop offset="0.55" stopColor={coinTokens.base} />
            <Stop offset="1" stopColor={coinTokens.dark} />
          </RadialGradient>
        </Defs>
        <Circle cx={radius} cy={radius} r={radius - 0.5} fill={`url(#${gradientId})`} stroke={coinTokens.light} strokeWidth={1} />
        <Path d={STAR_PATH} fill={coinTokens.glyph} transform={`translate(${offset} ${offset}) scale(${glyph / 24})`} />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flexShrink: 0 },
  collected: { opacity: coinTokens.collectedOpacity },
});
