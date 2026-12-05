import { useEffect, useId, useRef, useState } from "react";
import { Animated, Easing, type LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";
import { cosmicGradients, cosmicGradientStops, effectTokens, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";

const theme = themes.cosmic;
const liquid = effectTokens.liquid;
const bar = effectTokens.liquidBar;
const HEIGHT = theme.progress.height;
const STANDARD = Easing.bezier(...theme.motion.easingStandard);
const LIQUID_EASING = Easing.bezier(0.45, 0, 0.55, 1);
const [FILL_START, FILL_MIDDLE, FILL_END] = cosmicGradients.progressRing;

export type ProgressBarProps = {
  /** Concluídas. */
  now: number;
  /** Total; com 0, a barra fica vazia e sem porcentagem. */
  max: number;
  /** Nome falado (ex.: "Tarefas concluídas hoje"). */
  accessibilityLabel: string;
  /** Valor falado (ex.: "1 de 3 concluídas, 33%"). */
  valueText: string;
  /** Texto no meio da barra (ex.: "33%"). */
  centerLabel?: string;
};

/** Ida e volta contínua de 0 a 1 (`effect.liquid.period`); parada sem `enabled`. */
const useLiquidLoop = (period: number, lead: number, enabled: boolean): Animated.Value => {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!enabled) {
      value.setValue(0);
      return undefined;
    }
    // O adiantamento do segundo brilho entra como ponto de partida da primeira ida.
    value.setValue(Math.min(lead / period, 1));
    // Só move o brilho com translateX: roda no driver nativo, fora da thread de JS.
    const there = Animated.timing(value, { toValue: 1, duration: period - lead, easing: LIQUID_EASING, useNativeDriver: true });
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(value, { toValue: 0, duration: period, easing: LIQUID_EASING, useNativeDriver: true }),
        Animated.timing(value, { toValue: 1, duration: period, easing: LIQUID_EASING, useNativeDriver: true }),
      ]),
    );
    const all = Animated.sequence([there, loop]);
    all.start();
    return () => all.stop();
  }, [enabled, lead, period, value]);
  return value;
};

/** Brilho borrado: elipse com gradiente radial que some na borda, no lugar do `filter: blur`. */
const LiquidSpot = ({ id, width, opacity }: { id: string; width: number; opacity: number }) => {
  const height = HEIGHT + bar.bleed * 2;
  return (
    <Svg width={width + bar.blur * 2} height={height}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset={0} stopColor={liquid.light} stopOpacity={opacity} />
          <Stop offset={0.6} stopColor={liquid.light} stopOpacity={opacity} />
          <Stop offset={1} stopColor={liquid.light} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={(width + bar.blur * 2) / 2} cy={height / 2} rx={width / 2 + bar.blur} ry={height / 2} fill={`url(#${id})`} />
    </Svg>
  );
};

/**
 * Barra de progresso com luz líquida (barra-progresso.md, 1.4). O gradiente do anel fica fixo na trilha inteira e o
 * preenchimento só o revela, para a porcentagem no meio manter 4,5:1. A largura anda em `motion.progress.fill`; os
 * brilhos (`effect.liquid.bar`) só correm com algo concluído e sem movimento reduzido.
 */
export const ProgressBar = ({ now, max, accessibilityLabel, valueText, centerLabel }: ProgressBarProps) => {
  const reduceMotion = useReduceMotion();
  const id = useId().replace(/:/g, "");
  const ratio = max > 0 ? Math.min(Math.max(now / max, 0), 1) : 0;
  // Medida da trilha: o gradiente ocupa a trilha inteira (e cresce com a fonte ampliada).
  const [track, setTrack] = useState<{ width: number; height: number } | null>(null);
  const [shown] = useState(() => new Animated.Value(ratio));
  const first = useRef(true);

  useEffect(() => {
    if (first.current || reduceMotion) {
      first.current = false;
      shown.setValue(ratio);
      return undefined;
    }
    const animation = Animated.timing(shown, { toValue: ratio, duration: theme.motion.progressFill, easing: STANDARD, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [ratio, reduceMotion, shown]);

  const animate = !reduceMotion && ratio > 0;
  const a = useLiquidLoop(liquid.periodA, 0, animate);
  const b = useLiquidLoop(liquid.periodB, bar.leadB, animate);

  const handleLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    const width = Math.round(nativeEvent.layout.width);
    const height = Math.round(nativeEvent.layout.height);
    setTrack((current) => (current && current.width === width && current.height === height ? current : { width, height }));
  };

  const width = shown.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });
  // Primeiro brilho vai de 0% a 70% do trecho cheio; o segundo, de 75% a 5% (como no protótipo). O trecho
  // cheio é medido pela trilha e pelo valor final, para o deslocamento ficar em dp no driver nativo.
  const filled = (track?.width ?? 0) * ratio;
  const shiftA = a.interpolate({ inputRange: [0, 1], outputRange: [0, filled * 0.7] });
  const shiftB = b.interpolate({ inputRange: [0, 1], outputRange: [filled * 0.75, filled * 0.05] });

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max, now, text: valueText }}
      onLayout={handleLayout}
      style={styles.track}
    >
      {ratio > 0 ? (
        <Animated.View testID="progress-bar-fill" style={[styles.fill, { width }]}>
          {track ? (
            <Svg width={track.width} height={track.height} style={styles.gradient}>
              <Defs>
                <LinearGradient id={`${id}-fill`} x1="0" y1="0" x2="1" y2="0">
                  <Stop offset={0} stopColor={FILL_START} />
                  <Stop offset={cosmicGradientStops.progressRingMiddle} stopColor={FILL_MIDDLE} />
                  <Stop offset={1} stopColor={FILL_END} />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width={track.width} height={track.height} fill={`url(#${id}-fill)`} />
            </Svg>
          ) : null}
          {animate && track ? (
            <>
              <Animated.View pointerEvents="none" style={[styles.spot, { transform: [{ translateX: shiftA }] }]}>
                <LiquidSpot id={`${id}-a`} width={bar.spotA} opacity={bar.lightOpacity} />
              </Animated.View>
              <Animated.View pointerEvents="none" style={[styles.spot, { transform: [{ translateX: shiftB }] }]}>
                <LiquidSpot id={`${id}-b`} width={bar.spotB} opacity={bar.softOpacity} />
              </Animated.View>
            </>
          ) : null}
        </Animated.View>
      ) : null}
      {centerLabel ? (
        <View pointerEvents="none" style={styles.center}>
          <Text allowFontScaling style={styles.label}>
            {centerLabel}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    minHeight: HEIGHT,
    borderRadius: HEIGHT / 2,
    backgroundColor: theme.progress.track,
    overflow: "hidden",
    justifyContent: "center",
  },
  fill: { position: "absolute", top: 0, bottom: 0, left: 0, borderRadius: HEIGHT / 2, overflow: "hidden" },
  gradient: { position: "absolute", top: 0, left: 0, bottom: 0 },
  spot: { position: "absolute", left: 0, top: -bar.bleed, bottom: -bar.bleed, justifyContent: "center" },
  center: { alignItems: "center", justifyContent: "center", paddingHorizontal: theme.space.sm },
  label: {
    ...theme.font.label,
    color: theme.color["on-surface"],
    textShadowColor: effectTokens.progressLabel.halo,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: effectTokens.progressLabel.haloRadius,
  },
});
