import { useEffect, useId, useState } from "react";
import { Animated, Easing, type LayoutChangeEvent, StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { effectTokens, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";

const theme = themes.cosmic;
const shine = effectTokens.shine;

export type ShineSweepProps = {
  /** Atraso antes da primeira passada, para botões vizinhos não brilharem juntos (ms). */
  delay?: number;
  /** Ritmo de formulário (`effect.shine.period-form`, 6 s): passagem mais espaçada nos botões de criar e salvar. */
  calm?: boolean;
};

/**
 * Reflexo laminado (ODS 1.4, `effect.shine.*`): uma faixa clara inclinada atravessa o botão a cada
 * `period`. Só no botão principal da tela e nos botões de coletar. Decorativo, fica atrás do rótulo e
 * some com movimento reduzido.
 */
export const ShineSweep = ({ delay = 0, calm = false }: ShineSweepProps) => {
  const period = calm ? shine.periodForm : shine.period;
  const reduceMotion = useReduceMotion();
  const gradientId = `shine${useId().replace(/:/g, "")}`;
  const [width, setWidth] = useState(0);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion || width === 0) return undefined;
    progress.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: shine.sweep,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
          useNativeDriver: true,
        }),
        Animated.delay(period - shine.sweep),
        Animated.timing(progress, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    const timer = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [delay, period, progress, reduceMotion, width]);

  if (reduceMotion) return null;

  const band = width * shine.widthRatio;
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [-band * 1.4, width + band * 0.4] });

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={styles.clip}
    >
      {width > 0 ? (
        <Animated.View style={[styles.band, { width: band, transform: [{ translateX }, { skewX: `-${shine.skewDeg}deg` }] }]}>
          <Svg width={band} height="100%">
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={theme.color["on-surface"]} stopOpacity={0} />
                <Stop offset="0.5" stopColor={theme.color["on-surface"]} stopOpacity={shine.peakOpacity} />
                <Stop offset="1" stopColor={theme.color["on-surface"]} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width={band} height="100%" fill={`url(#${gradientId})`} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  clip: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, overflow: "hidden", borderRadius: theme.radius.md },
  band: { position: "absolute", top: 0, bottom: 0, left: 0 },
});
