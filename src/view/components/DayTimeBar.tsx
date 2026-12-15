import { useEffect, useId, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { cosmicBorders, cosmicGradientStops, cosmicGradients, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";

const theme = themes.cosmic;
const STANDARD = Easing.bezier(...theme.motion.easingStandard);
const DAY_START = 6 * 60;
const DAY_END = 24 * 60;
const TICK_HOURS = [6, 12, 18, 24] as const;
const BAR = theme.size.timeBar;
const INSET = theme.size.timeBarInset;

const fraction = (minutes: number): number => (Math.max(DAY_START, Math.min(DAY_END, minutes)) - DAY_START) / (DAY_END - DAY_START);

export type DayTimeBarProps = {
  start: number;
  end: number;
  /** Ex.: "Das 08:00 às 09:00". */
  accessibilityLabel: string;
};

/**
 * Faixa do dia, das 6h à meia-noite (ODS 1.4, "Nova tarefa"): o bloco do horário desliza e muda de largura
 * em `motion.form.block`. Decorativa para o toque; o leitor de tela ouve o intervalo em texto.
 */
export const DayTimeBar = ({ start, end, accessibilityLabel }: DayTimeBarProps) => {
  const reduceMotion = useReduceMotion();
  const gradientId = `day-bar-${useId().replace(/:/g, "")}`;
  const [left] = useState(() => new Animated.Value(fraction(start)));
  const [right] = useState(() => new Animated.Value(fraction(end)));

  useEffect(() => {
    const targets = [
      [left, fraction(start)],
      [right, fraction(end)],
    ] as const;
    if (reduceMotion) {
      targets.forEach(([value, to]) => value.setValue(to));
      return undefined;
    }
    // `left` e `width` em porcentagem não rodam no driver nativo.
    const animation = Animated.parallel(
      targets.map(([value, to]) =>
        Animated.timing(value, { toValue: to, duration: theme.motion.formBlock, easing: STANDARD, useNativeDriver: false }),
      ),
    );
    animation.start();
    return () => animation.stop();
  }, [end, left, reduceMotion, right, start]);

  // Value e Subtraction têm assinaturas genéricas diferentes de interpolate no RN 0.88: basta o método.
  const toPercent = (value: Pick<Animated.AnimatedInterpolation<number>, "interpolate">) =>
    value.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={styles.root}>
      <View style={styles.track}>
        {TICK_HOURS.map((hour) => (
          <View key={hour} style={[styles.tick, { left: `${fraction(hour * 60) * 100}%` }]} />
        ))}
        <Animated.View style={[styles.block, { left: toPercent(left), width: toPercent(Animated.subtract(right, left)) }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={cosmicGradients.progressRing[0]} />
                <Stop offset={String(cosmicGradientStops.progressRingMiddle)} stopColor={cosmicGradients.progressRing[1]} />
                <Stop offset="1" stopColor={cosmicGradients.progressRing[2]} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
          </Svg>
        </Animated.View>
      </View>
      <View style={styles.labels}>
        {TICK_HOURS.map((hour, index) => {
          const text = (
            <Text allowFontScaling style={styles.label}>
              {`${hour}h`}
            </Text>
          );
          // A primeira marca fica no fluxo e dá a altura; as outras se centram no ponto da faixa.
          if (index === 0) return <View key={hour}>{text}</View>;
          if (index === TICK_HOURS.length - 1) return <View key={hour} style={styles.labelLast}>{text}</View>;
          return (
            <View key={hour} style={[styles.labelAnchor, { left: `${fraction(hour * 60) * 100}%` }]}>
              {text}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { gap: theme.primitive["space-4"] },
  track: {
    height: BAR,
    borderRadius: BAR / 2,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: theme.navbar.bg,
    overflow: "hidden",
  },
  tick: {
    position: "absolute",
    top: BAR / 4,
    bottom: BAR / 4,
    width: theme.border.widthThin,
    backgroundColor: cosmicBorders.card,
  },
  block: {
    position: "absolute",
    top: INSET - theme.border.widthThin,
    bottom: INSET - theme.border.widthThin,
    minWidth: theme.space.sm,
    borderRadius: BAR / 2 - INSET,
    overflow: "hidden",
  },
  labels: { flexDirection: "row" },
  label: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  labelAnchor: { position: "absolute", top: 0, width: theme.target.minSize, marginLeft: -theme.target.minSize / 2, alignItems: "center" },
  labelLast: { position: "absolute", top: 0, right: 0 },
});
