import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { cosmicColors, effectTokens, themes } from "../theme/tokens";

const theme = themes.cosmic;
const liquid = effectTokens.liquid;
const SIZE = theme.size.progressRing;
const STROKE = theme.size.progressRingStroke;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Cada brilho ocupa até 18% do anel, sem passar do trecho preenchido. */
const GLOW_RATIO = 0.18;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export type ProgressRingProps = {
  /** De 0 a 1. */
  ratio: number;
  /** Texto do centro (ex.: "60%"). */
  label: string;
  reduceMotion: boolean;
};

const useLiquidLoop = (period: number, enabled: boolean): Animated.Value => {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!enabled) {
      value.setValue(0);
      return undefined;
    }
    const easing = Easing.bezier(0.45, 0, 0.55, 1);
    const loop = Animated.loop(
      Animated.sequence([
        // As props do SVG não rodam no driver nativo.
        Animated.timing(value, { toValue: 1, duration: period, easing, useNativeDriver: false }),
        Animated.timing(value, { toValue: 0, duration: period, easing, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [enabled, period, value]);
  return value;
};

/**
 * Anel de progresso do dia (ODS 1.4, `size.progress-ring`). O trecho preenchido tem a luz líquida
 * (`effect.liquid.*`): dois brilhos que escorrem só dentro dele, em ritmos diferentes. É decorativo;
 * o número fica em texto no centro e ao lado. Com movimento reduzido, a luz para.
 */
export const ProgressRing = ({ ratio, label, reduceMotion }: ProgressRingProps) => {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = CIRCUMFERENCE * clamped;
  const glow = Math.min(CIRCUMFERENCE * GLOW_RATIO, filled / 2);
  const animate = !reduceMotion && glow > 0;
  const a = useLiquidLoop(liquid.periodA, animate);
  const b = useLiquidLoop(liquid.periodB, animate);
  // O brilho anda de 0 até o fim do trecho preenchido (offset negativo avança no sentido do traço).
  const travel = Math.max(0, filled - glow);
  const offsetA = a.interpolate({ inputRange: [0, 1], outputRange: [0, -travel] });
  const offsetB = b.interpolate({ inputRange: [0, 1], outputRange: [-travel, 0] });
  const center = SIZE / 2;

  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.box}>
      <Svg width={SIZE} height={SIZE} style={styles.svg}>
        <Circle cx={center} cy={center} r={RADIUS} stroke={theme.color["action-subtle"]} strokeWidth={STROKE} fill="none" />
        {filled > 0 ? (
          <Circle
            cx={center}
            cy={center}
            r={RADIUS}
            stroke={cosmicColors.progress}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
            fill="none"
          />
        ) : null}
        {animate ? (
          <>
            {/* Halo largo e fraco por baixo de cada brilho faz as vezes do desfoque. */}
            <AnimatedCircle
              cx={center}
              cy={center}
              r={RADIUS}
              stroke={liquid.light}
              strokeOpacity={liquid.softOpacity}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${glow} ${CIRCUMFERENCE}`}
              strokeDashoffset={offsetA}
              fill="none"
            />
            <AnimatedCircle
              cx={center}
              cy={center}
              r={RADIUS}
              stroke={liquid.light}
              strokeOpacity={liquid.lightOpacity}
              strokeWidth={STROKE - liquid.blur * 2}
              strokeLinecap="round"
              strokeDasharray={`${glow / 2} ${CIRCUMFERENCE}`}
              strokeDashoffset={offsetA}
              fill="none"
            />
            <AnimatedCircle
              cx={center}
              cy={center}
              r={RADIUS}
              stroke={theme.color["on-surface"]}
              strokeOpacity={liquid.softOpacity}
              strokeWidth={STROKE - liquid.blur * 2}
              strokeLinecap="round"
              strokeDasharray={`${glow / 2} ${CIRCUMFERENCE}`}
              strokeDashoffset={offsetB}
              fill="none"
            />
          </>
        ) : null}
      </Svg>
      <Text allowFontScaling style={styles.label}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" },
  // Começa no topo do anel e segue no sentido horário.
  svg: { position: "absolute", top: 0, left: 0, transform: [{ rotate: "-90deg" }] },
  label: { ...theme.font["card-title"], color: theme.color["on-surface"] },
});
