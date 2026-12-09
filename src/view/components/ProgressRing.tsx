import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { cosmicGradientStops, cosmicGradients, effectTokens, themes } from "../theme/tokens";

const theme = themes.cosmic;
const liquid = effectTokens.liquid;
const SIZE = theme.size.progressRing;
const STROKE = theme.size.progressRingStroke;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Cada brilho ocupa até 18% do anel, sem passar do trecho preenchido. */
const GLOW_RATIO = 0.18;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const STANDARD = Easing.bezier(...theme.motion.easingStandard);
const GRADIENT_ID = "orbity-progress-ring";
const [RING_START, RING_MIDDLE, RING_END] = cosmicGradients.progressRing;

/** O trecho preenchido cresce ou encolhe até o novo valor (`motion.ring.fill`); com movimento reduzido, troca direto. */
const useAnimatedRatio = (ratio: number, reduceMotion: boolean): Animated.Value => {
  const [value] = useState(() => new Animated.Value(ratio));
  useEffect(() => {
    if (reduceMotion) {
      value.setValue(ratio);
      return undefined;
    }
    // As props do SVG não rodam no driver nativo.
    const animation = Animated.timing(value, { toValue: ratio, duration: theme.motion.ringFill, easing: STANDARD, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [ratio, reduceMotion, value]);
  return value;
};

export type ProgressRingProps = {
  /** De 0 a 1. */
  ratio: number;
  /** Texto do centro (ex.: "60%"). */
  label: string;
  reduceMotion: boolean;
  /** Tela fora de foco: a luz para (ela roda na thread de JS, então não pode correr escondida). */
  paused?: boolean;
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
 * Anel de progresso do dia (ODS 1.4, `size.progress-ring`), preenchido em `cosmicGradients.progress-ring`. O trecho tem a luz líquida
 * (`effect.liquid.*`): dois brilhos que escorrem só dentro dele, em ritmos diferentes. É decorativo;
 * o número fica em texto no centro e ao lado. Com movimento reduzido, a luz para.
 */
export const ProgressRing = ({ ratio, label, reduceMotion, paused = false }: ProgressRingProps) => {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = CIRCUMFERENCE * clamped;
  const glow = Math.min(CIRCUMFERENCE * GLOW_RATIO, filled / 2);
  const animate = !reduceMotion && !paused && glow > 0;
  const a = useLiquidLoop(liquid.periodA, animate);
  const b = useLiquidLoop(liquid.periodB, animate);
  // O brilho anda de 0 até o fim do trecho preenchido (offset negativo avança no sentido do traço).
  const travel = Math.max(0, filled - glow);
  const offsetA = a.interpolate({ inputRange: [0, 1], outputRange: [0, -travel] });
  const offsetB = b.interpolate({ inputRange: [0, 1], outputRange: [-travel, 0] });
  const center = SIZE / 2;
  const shown = useAnimatedRatio(clamped, reduceMotion);
  const fillOffset = shown.interpolate({ inputRange: [0, 1], outputRange: [CIRCUMFERENCE, 0] });

  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.box}>
      <Svg width={SIZE} height={SIZE} style={styles.svg}>
        <Defs>
          <LinearGradient id={GRADIENT_ID} x1="0" y1="0" x2="1" y2="1">
            <Stop offset={0} stopColor={RING_START} />
            <Stop offset={cosmicGradientStops.progressRingMiddle} stopColor={RING_MIDDLE} />
            <Stop offset={1} stopColor={RING_END} />
          </LinearGradient>
        </Defs>
        <Circle cx={center} cy={center} r={RADIUS} stroke={theme.color["action-subtle"]} strokeWidth={STROKE} fill="none" />
        {filled > 0 ? (
          <AnimatedCircle
            cx={center}
            cy={center}
            r={RADIUS}
            stroke={`url(#${GRADIENT_ID})`}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            strokeDashoffset={fillOffset}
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
  // Mínimo do tamanho do anel: com fonte ampliada, o rótulo pode crescer sem ser cortado.
  box: { minWidth: SIZE, minHeight: SIZE, alignItems: "center", justifyContent: "center" },
  // Centrado na caixa e começando no topo do anel, no sentido horário.
  svg: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -SIZE / 2,
    marginLeft: -SIZE / 2,
    transform: [{ rotate: "-90deg" }],
  },
  label: { ...theme.font.body, fontWeight: theme.font.title.fontWeight, color: theme.color["on-surface"] },
});
