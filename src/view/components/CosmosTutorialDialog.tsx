import { useRef, useState } from "react";
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";
import { COSMOS_COPY } from "../cosmosCopy";
import { planetImages } from "../planetImages";
import { cosmicBorders, cosmicColors as colors, themes } from "../theme/tokens";
import { useGuideLoop } from "../theme/useGuideLoop";
import { CoinIcon } from "./CoinIcon";
import { MaterialSymbol } from "./MaterialSymbol";
import { PrimaryButton } from "./PrimaryButton";
import { TextButton } from "./TextButton";

const theme = themes.cosmic;
const DIALOG_MAX_WIDTH = theme.size.dialogIcon * 4;
/** Palco de cada animação do tutorial, maior que a demonstração do toast guia. */
const SCENE = theme.size.dialogIcon * 1.5;
const ICON = theme.size.dialogIcon / 2;
const STEPS = COSMOS_COPY.tutorialSteps;

export type CosmosTutorialDialogProps = {
  visible: boolean;
  /** Planeta mostrado no último passo. */
  worldId: keyof typeof planetImages;
  reduceMotion: boolean;
  onClose: () => void;
};

type SceneProps = { animated: boolean; worldId: keyof typeof planetImages };

/** Dedo da demonstração: chega de baixo à direita até o alvo e toca entre 0,35 e 0,5 da volta. */
const fingerStyle = (t: Animated.Value) => ({
  opacity: t.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }),
  transform: [
    { translateX: t.interpolate({ inputRange: [0, 0.35, 1], outputRange: [ICON, 0, 0], extrapolate: "clamp" }) },
    { translateY: t.interpolate({ inputRange: [0, 0.35, 1], outputRange: [ICON, 0, 0], extrapolate: "clamp" }) },
    {
      scale: t.interpolate({
        inputRange: [0, 0.35, 0.42, 0.5, 1],
        outputRange: [1, 1, theme.motion.guideTapScale, 1, 1],
        extrapolate: "clamp",
      }),
    },
  ],
});
const fadeOut = (t: Animated.Value, at = 0.5) => ({
  opacity: t.interpolate({ inputRange: [0, at, at + 0.15, 1], outputRange: [1, 1, 0, 0], extrapolate: "clamp" }),
});
const fadeIn = (t: Animated.Value, at = 0.5) => ({
  opacity: t.interpolate({ inputRange: [0, at, at + 0.15, 1], outputRange: [0, 0, 1, 1], extrapolate: "clamp" }),
});
const pop = (t: Animated.Value, at = 0.5) => ({
  transform: [
    {
      scale: t.interpolate({
        inputRange: [0, at, at + 0.1, at + 0.2, 1],
        outputRange: [1, 1, theme.motion.unlockPulseScale, 1, 1],
        extrapolate: "clamp",
      }),
    },
  ],
});

const Finger = ({ t, style }: { t: Animated.Value; style: object }) => (
  <Animated.View style={[styles.finger, style, fingerStyle(t)]}>
    <MaterialSymbol name="touch_app" filled color={colors.text} size={ICON} />
  </Animated.View>
);

/** Passo 1: a tarefa é concluída e a moeda vai para o saldo. */
const CoinsScene = ({ animated }: SceneProps) => {
  const t = useGuideLoop(!animated, theme.motion.guideLoop);
  const coin = {
    opacity: t.interpolate({ inputRange: [0, 0.3, 0.35, 0.7, 0.75, 1], outputRange: [0, 0, 1, 1, 0, 0] }),
    transform: [
      { translateX: t.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: [0, 0, ICON * 1.2, ICON * 1.2] }) },
      { translateY: t.interpolate({ inputRange: [0, 0.35, 0.55, 0.7, 1], outputRange: [0, 0, -ICON * 0.6, 0, 0] }) },
    ],
  };
  return (
    <View style={styles.row}>
      <View style={styles.cell}>
        <Animated.View style={[styles.layer, fadeOut(t, 0.2)]}>
          <MaterialSymbol name="check_circle" color={colors.muted} size={ICON} />
        </Animated.View>
        <Animated.View style={[styles.layer, fadeIn(t, 0.2), pop(t, 0.2)]}>
          <MaterialSymbol name="check_circle" filled color={colors.focus} size={ICON} />
        </Animated.View>
        <Animated.View style={[styles.layer, coin]}>
          <CoinIcon size="button" />
        </Animated.View>
      </View>
      <Animated.View style={[styles.pill, pop(t, 0.7)]}>
        <CoinIcon size="text" />
        <View>
          <Animated.Text style={[styles.pillText, fadeOut(t, 0.7)]}>0</Animated.Text>
          <Animated.Text style={[styles.pillText, styles.pillNext, fadeIn(t, 0.7)]}>1</Animated.Text>
        </View>
      </Animated.View>
    </View>
  );
};

/** Passo 2: o toque na estrela mostra o anel de seleção e o selo de preço. */
const PriceScene = ({ animated }: SceneProps) => {
  const t = useGuideLoop(!animated, theme.motion.guideLoop);
  return (
    // Selo acima da estrela, em coluna, para nunca ficar atrás dela (como no mapa).
    <View style={styles.column}>
      <Animated.View style={[styles.priceBadge, fadeIn(t), pop(t)]}>
        <CoinIcon size="text" />
        <Text style={styles.pillText}>3</Text>
      </Animated.View>
      <View style={styles.star}>
        <Animated.View style={[styles.ring, fadeIn(t)]} />
        <MaterialSymbol name="star" color={colors.muted} size={ICON / 2} />
        <Finger t={t} style={styles.fingerOnStar} />
      </View>
    </View>
  );
};

/** Passo 3: o toque no botão Acender deixa a estrela dourada. */
const LightScene = ({ animated }: SceneProps) => {
  const t = useGuideLoop(!animated, theme.motion.guideLoop);
  return (
    <View style={styles.column}>
      <View style={styles.star}>
        <Animated.View style={[styles.layer, fadeOut(t)]}>
          <MaterialSymbol name="star" color={colors.muted} size={ICON / 2} />
        </Animated.View>
        <Animated.View style={[styles.layer, fadeIn(t), pop(t)]}>
          <MaterialSymbol name="star" filled color={colors.streakFlame} size={ICON} />
        </Animated.View>
      </View>
      <View>
        <View style={styles.fakeButton}>
          <CoinIcon size="text" />
          <Text style={styles.fakeButtonLabel}>{`${COSMOS_COPY.light} 3`}</Text>
        </View>
        <Finger t={t} style={styles.fingerOnButton} />
      </View>
    </View>
  );
};

/** Passo 4: com a constelação completa, o cadeado balança, some e o planeta acende. */
const RevealScene = ({ animated, worldId }: SceneProps) => {
  const t = useGuideLoop(!animated, theme.motion.guideLoop);
  const shake = {
    transform: [
      {
        rotate: t.interpolate({
          inputRange: [0, 0.2, 0.27, 0.34, 0.41, 0.48, 1],
          outputRange: ["0deg", "0deg", `${theme.motion.unlockShakeDegrees}deg`, `-${theme.motion.unlockShakeDegrees}deg`, `${theme.motion.unlockShakeDegrees}deg`, "0deg", "0deg"],
          extrapolate: "clamp",
        }),
      },
      { scale: t.interpolate({ inputRange: [0, 0.5, 0.65, 1], outputRange: [1, 1, theme.motion.unlockReleaseScale, theme.motion.unlockReleaseScale], extrapolate: "clamp" }) },
    ],
  };
  return (
    <View style={styles.cell}>
      <Animated.Image
        source={planetImages[worldId]}
        resizeMode="contain"
        style={[
          styles.planet,
          {
            opacity: t.interpolate({
              inputRange: [0, 0.55, 0.7, 1],
              outputRange: [theme.button.opacityDisabled, theme.button.opacityDisabled, 1, 1],
            }),
          },
          pop(t, 0.6),
        ]}
      />
      <Animated.View style={[styles.layer, fadeOut(t, 0.5)]}>
        <Animated.View style={[styles.lock, shake]}>
          <MaterialSymbol name="lock" color={colors.iconAccent} size={ICON / 2} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.sparkle, fadeIn(t, 0.65)]}>
        <MaterialSymbol name="auto_awesome" color={colors.streakFlame} size={ICON / 2} />
      </Animated.View>
    </View>
  );
};

const SCENES = [CoinsScene, PriceScene, LightScene, RevealScene];

/**
 * Tutorial do Cosmos aberto pela nave de ajuda (nave-ajuda.md): pop-up no meio da tela com um carrossel
 * de 4 passos sobre como revelar planetas. Cada passo tem uma animação grande em loop (só o passo à
 * vista anima) e uma frase curta. Deslizar troca o passo; Anterior e Próximo fazem o mesmo sem gesto
 * (WCAG 2.5.1), e Entendi, o ✕, o véu e o voltar do Android fecham.
 */
export const CosmosTutorialDialog = ({ visible, worldId, reduceMotion, onClose }: CosmosTutorialDialogProps) => {
  const [step, setStep] = useState(0);
  const [pageWidth, setPageWidth] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const last = step === STEPS.length - 1;

  const goTo = (next: number) => {
    setStep(next);
    scroll.current?.scrollTo({ x: next * pageWidth, animated: !reduceMotion });
  };
  const close = () => {
    setStep(0);
    onClose();
  };
  const onLayout = (event: LayoutChangeEvent) => setPageWidth(event.nativeEvent.layout.width);
  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pageWidth > 0) setStep(Math.round(event.nativeEvent.contentOffset.x / pageWidth));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? "none" : "fade"}
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={close}
      statusBarTranslucent
    >
      <View style={styles.scrim}>
        <Pressable
          testID="cosmos-tutorial-scrim"
          accessible={false}
          importantForAccessibility="no"
          tabIndex={-1}
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
        {/* Em paisagem ou com fonte grande o cartão não cabe: rola na vertical, e o carrossel segue na horizontal. */}
        <ScrollView
          style={styles.cardScroll}
          contentContainerStyle={styles.cardScrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
        <View accessibilityViewIsModal aria-modal style={styles.surface}>
          <View style={styles.header}>
            <Text accessibilityRole="header" allowFontScaling style={styles.title}>
              {COSMOS_COPY.tutorialTitle}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={COSMOS_COPY.tutorialClose}
              onPress={close}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}
            >
              <MaterialSymbol name="close" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
            </Pressable>
          </View>
          <ScrollView
            ref={scroll}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onLayout={onLayout}
            onMomentumScrollEnd={onScrollEnd}
          >
            {STEPS.map((item, index) => {
              const Scene = SCENES[index];
              return (
                <View
                  key={item.title}
                  testID={`cosmos-tutorial-step-${index + 1}`}
                  style={[styles.page, pageWidth > 0 && { width: pageWidth }]}
                >
                  <View
                    accessible={false}
                    importantForAccessibility="no-hide-descendants"
                    accessibilityElementsHidden
                    style={styles.scene}
                  >
                    <Scene animated={!reduceMotion && index === step} worldId={worldId} />
                  </View>
                  {index === step ? (
                    <View
                      accessible
                      accessibilityLiveRegion="polite"
                      accessibilityLabel={`${COSMOS_COPY.tutorialStep(index + 1, STEPS.length)}. ${item.title}. ${item.body}`}
                      style={styles.texts}
                    >
                      <Text allowFontScaling style={styles.stepTitle}>
                        {item.title}
                      </Text>
                      <Text allowFontScaling style={styles.body}>
                        {item.body}
                      </Text>
                    </View>
                  ) : (
                    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.texts}>
                      <Text allowFontScaling style={styles.stepTitle}>
                        {item.title}
                      </Text>
                      <Text allowFontScaling style={styles.body}>
                        {item.body}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
          {/* Passo atual: ponto maior e na cor de foco, além da cor (WCAG 1.4.1). */}
          <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.dots}>
            {STEPS.map((item, index) => (
              <View key={item.title} style={[styles.dot, index === step && styles.dotActive]} />
            ))}
          </View>
          <View style={styles.actions}>
            <View style={styles.prev}>
              {step > 0 ? <TextButton label={COSMOS_COPY.tutorialPrev} onPress={() => goTo(step - 1)} /> : null}
            </View>
            <View style={styles.next}>
              <PrimaryButton
                theme={theme}
                label={last ? COSMOS_COPY.tutorialDone : COSMOS_COPY.tutorialNext}
                onPress={() => (last ? close() : goTo(step + 1))}
              />
            </View>
          </View>
        </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: theme.space.lg,
    backgroundColor: theme.color.scrim,
  },
  cardScroll: { width: "100%", maxHeight: "100%", flexGrow: 0 },
  cardScrollContent: { flexGrow: 1, justifyContent: "center", alignItems: "center" },
  surface: {
    width: "100%",
    maxWidth: DIALOG_MAX_WIDTH,
    gap: theme.space.md,
    padding: theme.space.lg,
    paddingTop: theme.space.sm,
    borderRadius: theme.sheet.radius,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
    boxShadow: theme.shadow.modal,
  },
  header: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  title: { ...theme.font.title, color: theme.color["on-surface"], flex: 1 },
  close: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    marginRight: -theme.space.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  pressed: { opacity: theme.motion.opacityPressed },
  page: { width: DIALOG_MAX_WIDTH - theme.space.lg * 2, alignItems: "center", gap: theme.space.md },
  scene: {
    width: SCENE,
    height: SCENE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: colors.sheet,
    overflow: "hidden",
  },
  texts: { alignItems: "center", gap: theme.primitive["space-4"], paddingHorizontal: theme.space.sm },
  stepTitle: { ...theme.font["card-title"], color: theme.color["on-surface"], textAlign: "center" },
  body: { ...theme.font.body, color: theme.color["on-surface-variant"], textAlign: "center" },
  dots: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: theme.space.sm },
  dot: {
    width: theme.space.sm,
    height: theme.space.sm,
    borderRadius: theme.space.sm / 2,
    backgroundColor: colors.borderControl,
  },
  dotActive: { width: theme.space.lg, backgroundColor: colors.focus },
  actions: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  prev: { flex: 1, alignItems: "flex-start" },
  next: { flex: 1 },
  // Cenas.
  row: { flexDirection: "row", alignItems: "center", gap: theme.space.md },
  column: { alignItems: "center", gap: theme.space.md },
  cell: { width: ICON * 1.5, height: ICON * 1.5, alignItems: "center", justifyContent: "center" },
  layer: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingHorizontal: theme.space.sm,
    paddingVertical: theme.primitive["space-4"],
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: colors.card,
  },
  pillText: { ...theme.font.label, color: theme.color["on-surface"] },
  pillNext: { position: "absolute" },
  priceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.color["surface-variant"],
  },
  star: { width: ICON, height: ICON, alignItems: "center", justifyContent: "center" },
  ring: {
    position: "absolute",
    width: ICON,
    height: ICON,
    borderRadius: ICON / 2,
    borderWidth: theme.border.widthThin * 2,
    borderColor: colors.focus,
  },
  fakeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.sm,
    borderRadius: theme.button.radius,
    backgroundColor: theme.button.bg,
  },
  fakeButtonLabel: { ...theme.font.label, color: theme.button.label },
  finger: { position: "absolute" },
  fingerOnStar: { left: ICON * 0.25, top: ICON * 0.35 },
  fingerOnButton: { left: ICON * 0.6, top: theme.space.sm },
  planet: { width: ICON * 1.5, height: ICON * 1.5 },
  lock: {
    width: ICON * 0.75,
    height: ICON * 0.75,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: ICON * 0.375,
    backgroundColor: colors.card,
    borderWidth: theme.border.widthThin,
    borderColor: colors.iconAccent,
  },
  sparkle: { position: "absolute", top: 0, right: 0 },
});
