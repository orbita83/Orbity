import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { cosmicColors, cosmicGradients, effectTokens, planetColors, themes } from "../theme/tokens";
import { GradientSurface } from "./GradientSurface";

const theme = themes.cosmic;
const charge = effectTokens.charge;
const TRACK_HEIGHT = theme.space.sm;
const STRIPE_STEP = charge.stripeWidth + charge.stripeGap;

export type ChargeBarProps = {
  /** De 0 a 1. */
  progress: number;
  /** A energia só corre com o ciclo em andamento; pausado, a barra fica parada. */
  running: boolean;
  reduceMotion: boolean;
};

/** Três faixas de velocidade: a animação só reinicia quando muda de faixa, nunca a cada segundo. */
export function chargeSpeedFor(progress: number): number {
  if (progress < 0.5) return charge.speedSlow;
  if (progress < 0.85) return charge.speedMid;
  return charge.speedFast;
}

const alphaHex = (opacity: number): string =>
  Math.round(Math.max(0, Math.min(1, opacity)) * 255)
    .toString(16)
    .padStart(2, "0");

/**
 * Barra do ciclo do Modo Foco com a carga (ODS 1.4, `effect.charge.*`): listras de energia correm dentro do
 * trecho cheio, a aura cresce com o progresso e um núcleo pulsa na ponta. Tudo fica por cima ou por trás da
 * trilha, sem mudar a altura da barra (nada salta). Decorativa: o papel `progressbar` fica no pai. Com
 * movimento reduzido ou pausada, nada corre.
 */
export const ChargeBar = ({ progress, running, reduceMotion }: ChargeBarProps) => {
  const ratio = Math.max(0, Math.min(1, progress));
  const percent = `${ratio * 100}%` as const;
  const animate = running && !reduceMotion && ratio > 0;
  const speed = chargeSpeedFor(ratio);
  const [width, setWidth] = useState(0);
  const [shift] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!animate) {
      shift.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(shift, { toValue: 1, duration: speed, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, shift, speed]);

  useEffect(() => {
    if (!animate) {
      pulse.setValue(0);
      return undefined;
    }
    const half = charge.corePulse / 2;
    const easing = Easing.inOut(Easing.ease);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: half, easing, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: half, easing, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, pulse]);

  const stripeCount = width > 0 ? Math.ceil(width / STRIPE_STEP) + 2 : 0;
  const translateX = shift.interpolate({ inputRange: [0, 1], outputRange: [-STRIPE_STEP, 0] });
  const coreSize = charge.coreMin + (charge.coreMax - charge.coreMin) * ratio;
  const auraOpacity = charge.auraMinOpacity + (charge.auraMaxOpacity - charge.auraMinOpacity) * ratio;
  const auraRadius = charge.auraMinRadius + (charge.auraMaxRadius - charge.auraMinRadius) * ratio;
  const coreOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, theme.motion.opacityPressed] });

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={styles.frame}
    >
      {ratio > 0 ? (
        <View
          testID="charge-aura"
          style={[
            styles.aura,
            { width: percent, boxShadow: `0 0 ${auraRadius}px ${cosmicColors.unlocked}${alphaHex(auraOpacity)}` },
          ]}
        />
      ) : null}
      <View style={styles.track}>
        {ratio > 0 ? (
          <View style={[styles.fill, { width: percent }]}>
            <GradientSurface from={cosmicGradients.progress[0]} to={cosmicGradients.progress[1]} horizontal />
            {stripeCount > 0 && !reduceMotion ? (
              <Animated.View testID="charge-stripes" style={[styles.stripes, { transform: [{ translateX }] }]}>
                {Array.from({ length: stripeCount }, (_, index) => (
                  <View key={index} style={styles.stripe} />
                ))}
              </Animated.View>
            ) : null}
          </View>
        ) : null}
      </View>
      {ratio > 0 ? (
        <Animated.View
          testID="charge-core"
          style={[
            styles.core,
            {
              left: percent,
              width: coreSize,
              height: coreSize,
              borderRadius: coreSize / 2,
              marginLeft: -coreSize / 2,
              marginTop: -coreSize / 2,
              opacity: coreOpacity,
            },
          ]}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  // A moldura reserva a altura do núcleo maior: o núcleo cresce por cima, sem empurrar o resto.
  frame: { width: "100%", height: charge.coreMax, justifyContent: "center" },
  aura: {
    position: "absolute",
    // Centrada na moldura, atrás da trilha.
    top: (charge.coreMax - TRACK_HEIGHT) / 2,
    left: 0,
    height: TRACK_HEIGHT,
    borderRadius: theme.radius.md,
  },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: theme.radius.md,
    backgroundColor: theme.progress.track,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: theme.radius.md, overflow: "hidden" },
  stripes: { position: "absolute", top: 0, bottom: 0, left: 0, flexDirection: "row" },
  stripe: {
    width: charge.stripeWidth,
    height: "100%",
    marginRight: charge.stripeGap,
    backgroundColor: theme.color["on-surface"],
    opacity: charge.stripeOpacity,
    transform: [{ skewX: `-${effectTokens.shine.skewDeg}deg` }],
  },
  core: { position: "absolute", top: "50%", backgroundColor: planetColors.highlight },
});
