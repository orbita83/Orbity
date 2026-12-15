import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { cosmicGradientStops, cosmicGradients, effectTokens, themes } from "../theme/tokens";

const theme = themes.cosmic;
const liquid = effectTokens.liquid;
/** Diâmetro e traço de cada tamanho: o padrão (`size.progress-ring`) e o compacto do card de sequência (#380). */
const RING_SIZES = {
  default: { size: theme.size.progressRing, stroke: theme.size.progressRingStroke },
  compact: { size: theme.size.progressRingCompact, stroke: theme.size.progressRingCompactStroke },
} as const;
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
  /** `compact`: 56 dp com rótulo em `font.label`, dentro do card de sequência da Tela Inicial (#380). */
  size?: keyof typeof RING_SIZES;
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
export const ProgressRing = ({ ratio, label, reduceMotion, paused = false, size = "default" }: ProgressRingProps) => {
  const { size: ringSize, stroke } = RING_SIZES[size];
  const radius = (ringSize - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = circumference * clamped;
  const glow = Math.min(circumference * GLOW_RATIO, filled / 2);
  const animate = !reduceMotion && !paused && glow > 0;
  const a = useLiquidLoop(liquid.periodA, animate);
  const b = useLiquidLoop(liquid.periodB, animate);
  // O brilho anda de 0 até o fim do trecho preenchido (offset negativo avança no sentido do traço).
  const travel = Math.max(0, filled - glow);
  const offsetA = a.interpolate({ inputRange: [0, 1], outputRange: [0, -travel] });
  const offsetB = b.interpolate({ inputRange: [0, 1], outputRange: [-travel, 0] });
  const center = ringSize / 2;
  const shown = useAnimatedRatio(clamped, reduceMotion);
  const fillOffset = shown.interpolate({ inputRange: [0, 1], outputRange: [circumference, 0] });
  const compact = size === "compact";

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, compact && styles.boxCompact]}
    >
      {/* Camada do tamanho da caixa: centraliza o anel sem posição em porcentagem, que o deslocava (#552). */}
      <View style={styles.layer}>
        <Svg width={ringSize} height={ringSize} style={styles.svg}>
          <Defs>
            <LinearGradient id={GRADIENT_ID} x1="0" y1="0" x2="1" y2="1">
              <Stop offset={0} stopColor={RING_START} />
              <Stop offset={cosmicGradientStops.progressRingMiddle} stopColor={RING_MIDDLE} />
              <Stop offset={1} stopColor={RING_END} />
            </LinearGradient>
          </Defs>
          <Circle cx={center} cy={center} r={radius} stroke={theme.color["action-subtle"]} strokeWidth={stroke} fill="none" />
          {filled > 0 ? (
            <AnimatedCircle
              cx={center}
              cy={center}
              r={radius}
              stroke={`url(#${GRADIENT_ID})`}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${circumference} ${circumference}`}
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
                r={radius}
                stroke={liquid.light}
                strokeOpacity={liquid.softOpacity}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={`${glow} ${circumference}`}
                strokeDashoffset={offsetA}
                fill="none"
              />
              <AnimatedCircle
                cx={center}
                cy={center}
                r={radius}
                stroke={liquid.light}
                strokeOpacity={liquid.lightOpacity}
                strokeWidth={stroke - liquid.blur * 2}
                strokeLinecap="round"
                strokeDasharray={`${glow / 2} ${circumference}`}
                strokeDashoffset={offsetA}
                fill="none"
              />
              <AnimatedCircle
                cx={center}
                cy={center}
                r={radius}
                stroke={theme.color["on-surface"]}
                strokeOpacity={liquid.softOpacity}
                strokeWidth={stroke - liquid.blur * 2}
                strokeLinecap="round"
                strokeDasharray={`${glow / 2} ${circumference}`}
                strokeDashoffset={offsetB}
                fill="none"
              />
            </>
          ) : null}
        </Svg>
      </View>
      <Text allowFontScaling style={[styles.label, compact && styles.labelCompact]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  // Mínimo do tamanho do anel: com fonte ampliada, o rótulo pode crescer sem ser cortado.
  box: { minWidth: RING_SIZES.default.size, minHeight: RING_SIZES.default.size, alignItems: "center", justifyContent: "center" },
  boxCompact: { minWidth: RING_SIZES.compact.size, minHeight: RING_SIZES.compact.size },
  layer: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  // Começa no topo do anel e segue no sentido horário.
  svg: { transform: [{ rotate: "-90deg" }] },
  label: { ...theme.font.body, fontWeight: theme.font.title.fontWeight, color: theme.color["on-surface"] },
  labelCompact: { ...theme.font.label, fontWeight: theme.font.title.fontWeight },
});
