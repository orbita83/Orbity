import { useEffect, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ONBOARDING_COPY } from "../onboardingCopy";
import { cosmicColors, themes } from "../theme/tokens";
import { CosmicSky } from "./CosmicSky";
import { PlanetIllustration } from "./PlanetIllustration";

const theme = themes.cosmic;
const DOT_COUNT = 3;
const PLANET_FRAME_SIZE = 200;
const PULSE_MIN_OPACITY = 0.35;
const PULSE_MIN_SCALE = 0.85;
const PULSE_MAX_SCALE = 1.15;

export type OnboardingSplashProps = {
  /** Quando verdadeiro, mantém os três pontos estáticos (WCAG 2.3.3). */
  reduceMotion?: boolean;
  /** Permite avançar imediatamente para o primeiro passo por toque. */
  onContinue?: () => void;
};

/**
 * Tela 0 · Splash exibida no tema cósmico antes dos quatro passos do onboarding (F0, issue #329).
 * Mostra o planeta estático, o nome Orbity, o slogan e três pontos decorativos pulsando (estáticos com movimento
 * reduzido), fora da árvore de acessibilidade.
 */
export const OnboardingSplash = ({ reduceMotion = false, onContinue }: OnboardingSplashProps) => {
  const insets = useSafeAreaInsets();
  const [pulses] = useState(() => Array.from({ length: DOT_COUNT }, () => new Animated.Value(0)));

  useEffect(() => {
    if (reduceMotion) {
      for (const value of pulses) {
        value.setValue(1);
      }
      return;
    }

    const halfBeat = theme.motion.durationMedium;
    const rest = theme.motion.durationMedium * 2;
    const stepDelay = theme.motion.durationShort * 2;

    const animations = pulses.map((value, index) => {
      value.setValue(0);
      return Animated.loop(
        Animated.sequence([
          Animated.delay(index * stepDelay),
          Animated.timing(value, {
            toValue: 1,
            duration: halfBeat,
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: halfBeat,
            useNativeDriver: true,
          }),
          Animated.delay(rest - index * stepDelay),
        ]),
      );
    });

    for (const animation of animations) {
      animation.start();
    }

    return () => {
      for (const animation of animations) {
        animation.stop();
      }
    };
  }, [pulses, reduceMotion]);

  return (
    <View
      testID="onboarding-splash"
      style={[
        styles.screen,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <CosmicSky reduceMotion={reduceMotion} />
      <Pressable
        testID="onboarding-splash-surface"
        accessible={false}
        onPress={onContinue}
        style={styles.stage}
      >
        <ScrollView
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.content}>
            <View
              pointerEvents="none"
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              style={styles.planet}
            >
              <PlanetIllustration bare />
            </View>

            <View style={styles.copy}>
              <Text accessibilityRole="header" allowFontScaling style={styles.brand}>
                {ONBOARDING_COPY.splash.brand}
              </Text>
              <Text allowFontScaling style={styles.slogan}>
                {ONBOARDING_COPY.splash.slogan}
              </Text>
            </View>

            {/* Decorativos: nada é carregado aqui, então o leitor de tela não anuncia progresso. */}
            <View
              testID="splash-dots"
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              style={styles.dots}
            >
              {pulses.map((value, index) => {
                const animatedStyle = reduceMotion
                  ? styles.dotStatic
                  : {
                      opacity: value.interpolate({
                        inputRange: [0, 1],
                        outputRange: [PULSE_MIN_OPACITY, 1],
                      }),
                      transform: [
                        {
                          scale: value.interpolate({
                            inputRange: [0, 1],
                            outputRange: [PULSE_MIN_SCALE, PULSE_MAX_SCALE],
                          }),
                        },
                      ],
                    };
                return <Animated.View key={index} testID={`splash-dot-${index}`} style={[styles.dot, animatedStyle]} />;
              })}
            </View>
          </View>
        </ScrollView>
      </Pressable>
      {onContinue ? (
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ONBOARDING_COPY.splash.continueLabel}
            accessibilityHint={ONBOARDING_COPY.splash.continueHint}
            accessibilityState={{ disabled: false }}
            onPress={onContinue}
            style={({ pressed }) => [styles.continueButton, pressed && styles.continuePressed]}
          >
            <Text allowFontScaling style={styles.continueLabel}>
              {ONBOARDING_COPY.splash.continueText}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.color.surface,
  },
  stage: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.lg,
  },
  content: {
    alignItems: "center",
    gap: theme.space.lg,
  },
  planet: {
    width: PLANET_FRAME_SIZE,
    height: PLANET_FRAME_SIZE,
  },
  copy: {
    alignItems: "center",
    gap: theme.space.sm,
  },
  brand: {
    ...theme.font.brand,
    color: theme.color["on-surface"],
    textAlign: "center",
  },
  slogan: {
    ...theme.font.body,
    color: theme.color["on-surface-variant"],
    textAlign: "center",
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
    paddingTop: theme.space.sm,
  },
  dot: {
    width: theme.space.sm,
    height: theme.space.sm,
    borderRadius: theme.space.sm / 2,
    backgroundColor: cosmicColors.focus,
  },
  dotStatic: {
    opacity: 1,
  },
  footer: {
    paddingHorizontal: theme.space.md,
    paddingBottom: theme.space.lg,
    alignItems: "center",
  },
  continueButton: {
    minHeight: theme.target.minSize,
    minWidth: theme.target.minSize,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  continuePressed: {
    opacity: theme.feedback.pressedOpacity,
  },
  continueLabel: {
    ...theme.font.label,
    color: cosmicColors.focus,
  },
});
