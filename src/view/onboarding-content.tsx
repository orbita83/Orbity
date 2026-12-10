import { type ComponentRef, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CosmicIcon } from "./components/CosmicIcon";
import { CosmicSky } from "./components/CosmicSky";
import { OnboardingIllustration } from "./components/OnboardingIllustration";
import { PrimaryButton } from "./components/PrimaryButton";
import {
  formatStepLabel,
  ONBOARDING_COPY,
  ONBOARDING_STEPS,
} from "./onboardingCopy";
import { cosmicColors, themes } from "./theme/tokens";

const theme = themes.cosmic;

// Deslize horizontal: ativa depois de 10 dp, só quando é mais horizontal que vertical, e vale com
// 48 dp de movimento ou velocidade de 0,55 dp/ms (mesmos limiares do painel da Início).
const SWIPE_ACTIVATION = 10;
const SWIPE_DISTANCE = 48;
const SWIPE_VELOCITY = 0.55;
const SLIDE_OFFSET = 48;

export type OnboardingScreenContentProps = {
  step: number;
  totalSteps: number;
  isLastStep: boolean;
  reduceMotion?: boolean;
  onNext: () => void;
  /** Volta um passo (botão Voltar e deslize para a direita). */
  onBack: () => void;
  onSkip: () => void;
};

/** Apresentação do onboarding (F0): um passo por vez, com ✕ para pular e indicador de posição. */
export const OnboardingScreenContent = ({
  step,
  totalSteps,
  isLastStep,
  reduceMotion = false,
  onNext,
  onBack,
  onSkip,
}: OnboardingScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const copy =
    ONBOARDING_STEPS[Math.min(Math.max(step, 1), ONBOARDING_STEPS.length) - 1];
  const stepLabel = formatStepLabel(step, totalSteps);

  // Transição entre passos: o conteúdo entra deslizando do lado de onde veio o gesto. Sem movimento
  // (preferência do sistema), troca na hora. A primeira entrada não anima: a preferência de movimento
  // ainda está sendo consultada e o primeiro passo não vem de nenhum gesto.
  const [enter] = useState(() => new Animated.Value(1));
  const [shownStep, setShownStep] = useState(step);
  const [direction, setDirection] = useState(1);
  const animatedStep = useRef(step);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  if (shownStep !== step) {
    setDirection(step > shownStep ? 1 : -1);
    setShownStep(step);
  }
  useEffect(() => {
    const stepChanged = animatedStep.current !== step;
    animatedStep.current = step;
    // Cada passo começa no topo, sem herdar a rolagem do anterior.
    if (stepChanged) scrollRef.current?.scrollTo({ y: 0, animated: false });
    if (reduceMotion || !stepChanged) {
      enter.setValue(1);
      return;
    }
    enter.setValue(0);
    Animated.timing(enter, {
      toValue: 1,
      duration: theme.motion.durationMedium,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      useNativeDriver: true,
    }).start();
  }, [enter, reduceMotion, step]);

  // Mesmo padrão do cenário da Início: o PanResponder é recriado quando as ações mudam.
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dx) > SWIPE_ACTIVATION &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
        onPanResponderRelease: (_event, gesture) => {
          const intent =
            Math.abs(gesture.dx) >= SWIPE_DISTANCE ||
            Math.abs(gesture.vx) >= SWIPE_VELOCITY;
          if (!intent) return;
          // Deslizar para a esquerda avança; no último passo só o botão Começar sai da apresentação.
          if (gesture.dx < 0 && !isLastStep) onNext();
          if (gesture.dx > 0 && step > 1) onBack();
        },
      }),
    [isLastStep, onBack, onNext, step],
  );
  const slide = {
    opacity: enter,
    transform: [
      {
        translateX: enter.interpolate({
          inputRange: [0, 1],
          outputRange: [direction * SLIDE_OFFSET, 0],
        }),
      },
    ],
  };

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <CosmicSky />

      <View style={styles.header}>
        <Text
          allowFontScaling
          accessibilityLiveRegion="polite"
          style={styles.stepLabel}
        >
          {stepLabel}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={ONBOARDING_COPY.skip}
          accessibilityHint={ONBOARDING_COPY.skipHint}
          onPress={onSkip}
          style={({ pressed }) => [styles.skip, pressed && styles.skipPressed]}
        >
          <CosmicIcon
            name="close"
            color={theme.color["on-surface"]}
            size={theme.size.iconLg - theme.space.sm}
          />
        </Pressable>
      </View>

      <View style={styles.stage} {...swipe.panHandlers}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
          // Com fonte ampliada o texto rola em vez de cortar (WCAG 1.4.4).
          bounces={false}
        >
          <Animated.View style={[styles.slide, slide]}>
            <OnboardingIllustration step={step} />
            <View style={styles.copy}>
              <Text
                accessibilityRole="header"
                allowFontScaling
                style={styles.title}
              >
                {copy.title}
              </Text>
              <Text allowFontScaling style={styles.text}>
                {copy.body}
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </View>

      <View style={styles.footer}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={stepLabel}
          accessibilityValue={{ min: 1, max: totalSteps, now: step }}
          style={styles.dots}
        >
          {Array.from({ length: totalSteps }, (_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                index + 1 === step ? styles.dotActive : styles.dotIdle,
              ]}
            />
          ))}
        </View>
        {step > 1 ? (
          // Alternativa de toque simples ao deslize para a direita (WCAG 2.5.1).
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ONBOARDING_COPY.back}
            accessibilityHint={ONBOARDING_COPY.backHint}
            onPress={onBack}
            style={({ pressed }) => [
              styles.back,
              pressed && styles.skipPressed,
            ]}
          >
            <Text allowFontScaling style={styles.backLabel}>
              {ONBOARDING_COPY.back}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.back} />
        )}
        <PrimaryButton
          label={isLastStep ? ONBOARDING_COPY.start : ONBOARDING_COPY.next}
          onPress={onNext}
          theme={theme}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: theme.space.lg,
    paddingLeft: theme.space.lg,
    paddingRight: theme.space.md,
  },
  stepLabel: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  skip: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  skipPressed: { opacity: theme.feedback.pressedOpacity },
  stage: { flex: 1 },
  body: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.md,
  },
  slide: { alignItems: "center", gap: theme.space.lg + theme.space.sm },
  copy: { gap: theme.space.sm, alignItems: "center" },
  title: {
    ...theme.font.title,
    color: theme.color["on-surface"],
    textAlign: "center",
  },
  text: {
    ...theme.font.body,
    color: theme.color["on-surface-variant"],
    textAlign: "center",
  },
  footer: {
    gap: theme.space.lg,
    paddingHorizontal: theme.space.md,
    paddingBottom: theme.space.lg + theme.space.sm,
  },
  back: {
    minHeight: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  backLabel: { ...theme.font.label, color: cosmicColors.focus },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: theme.space.sm,
  },
  dot: { height: theme.space.sm, borderRadius: theme.space.sm / 2 },
  dotActive: { width: theme.space.lg, backgroundColor: cosmicColors.focus },
  dotIdle: {
    width: theme.space.sm,
    backgroundColor: cosmicColors.borderControl,
  },
});
