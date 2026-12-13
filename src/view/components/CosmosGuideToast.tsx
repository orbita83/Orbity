import { useEffect, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { COSMOS_COPY } from "../cosmosCopy";
import { planetImages } from "../planetImages";
import { cosmicBorders, cosmicColors as colors, themes } from "../theme/tokens";
import { useGuideLoop } from "../theme/useGuideLoop";
import { CoinIcon } from "./CoinIcon";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const [x1, y1, x2, y2] = theme.motion.easingStandard;
const EASING = Easing.bezier(x1, y1, x2, y2);
/** O aviso sobe de baixo, acima da barra de abas, para não cobrir o toast de conquista do topo. */
const ENTER_OFFSET = theme.target.minSize;
/** Distância que o dedo percorre até tocar o alvo da demonstração. */
const FINGER_TRAVEL = theme.space.md;

export type CosmosGuideToastProps = {
  /** `star`: como acender a primeira estrela; `planet`: como desbloquear um planeta em "Meus astros"; `coins`: como ganhar moedas. */
  variant: "star" | "planet" | "coins";
  title: string;
  body: string;
  /** Planeta mostrado na demonstração da variante `planet`. */
  worldId?: keyof typeof planetImages;
  reduceMotion: boolean;
  onClose: () => void;
};

/**
 * Toast guia do Cosmos (toast-guia.md): cartão com uma demonstração curta em loop, como um GIF, de
 * onde tocar para acender a estrela ou desbloquear o planeta. Com movimento reduzido, mostra o quadro
 * final parado. Tem botão de fechar (WCAG 2.2.2); quem o monta o retira depois de
 * motion.toast.guideVisible.
 */
export const CosmosGuideToast = ({ variant, title, body, worldId, reduceMotion, onClose }: CosmosGuideToastProps) => {
  const [enter] = useState(() => new Animated.Value(0));
  const demo = useGuideLoop(reduceMotion, theme.motion.guideLoop);

  useEffect(() => {
    const animation = Animated.timing(enter, {
      toValue: 1,
      duration: theme.motion.durationMedium,
      easing: EASING,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [enter]);

  // Roteiro de cada volta: o dedo chega (0–0,35), toca (0,35–0,5) e o alvo acende (0,5–0,7).
  const finger = {
    opacity: demo.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }),
    transform: [
      { translateX: demo.interpolate({ inputRange: [0, 0.35, 1], outputRange: [FINGER_TRAVEL, 0, 0], extrapolate: "clamp" }) },
      { translateY: demo.interpolate({ inputRange: [0, 0.35, 1], outputRange: [FINGER_TRAVEL, 0, 0], extrapolate: "clamp" }) },
      {
        scale: demo.interpolate({
          inputRange: [0, 0.35, 0.42, 0.5, 1],
          outputRange: [1, 1, theme.motion.guideTapScale, 1, 1],
          extrapolate: "clamp",
        }),
      },
    ],
  };
  const before = { opacity: demo.interpolate({ inputRange: [0, 0.5, 0.7, 1], outputRange: [1, 1, 0, 0] }) };
  const after = {
    opacity: demo.interpolate({ inputRange: [0, 0.5, 0.7, 1], outputRange: [0, 0, 1, 1] }),
    transform: [
      {
        scale: demo.interpolate({
          inputRange: [0, 0.5, 0.6, 0.7, 1],
          outputRange: [1, 1, theme.motion.unlockPulseScale, 1, 1],
          extrapolate: "clamp",
        }),
      },
    ],
  };
  const translateY = reduceMotion ? 0 : enter.interpolate({ inputRange: [0, 1], outputRange: [ENTER_OFFSET, 0] });

  return (
    <Animated.View style={[styles.motion, { opacity: enter, transform: [{ translateY }] }]}>
      <View style={styles.toast}>
        <View
          testID={`cosmos-guide-demo-${variant}`}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={styles.demo}
        >
          {variant === "coins" ? (
            <View style={styles.target}>
              <Animated.View style={[styles.layer, before]}>
                <MaterialSymbol name="check_circle" color={colors.muted} size={theme.space.lg} />
              </Animated.View>
              <Animated.View style={[styles.layer, after]}>
                <CoinIcon size="button" />
              </Animated.View>
            </View>
          ) : variant === "star" ? (
            <View style={styles.target}>
              <Animated.View style={[styles.layer, before]}>
                <CoinIcon size="badge" />
                <MaterialSymbol name="star" color={colors.muted} size={theme.space.md} />
              </Animated.View>
              <Animated.View style={[styles.layer, after]}>
                <MaterialSymbol name="star" filled color={colors.streakFlame} size={theme.space.lg} />
              </Animated.View>
            </View>
          ) : (
            <View style={styles.target}>
              {worldId ? (
                <Animated.Image
                  source={planetImages[worldId]}
                  resizeMode="contain"
                  style={[
                    styles.planet,
                    {
                      opacity: demo.interpolate({
                        inputRange: [0, 0.5, 0.7, 1],
                        outputRange: [theme.button.opacityDisabled, theme.button.opacityDisabled, 1, 1],
                      }),
                    },
                  ]}
                />
              ) : null}
              <Animated.View style={[styles.layer, before]}>
                <View style={styles.lockBadge}>
                  <MaterialSymbol name="lock" color={colors.iconAccent} size={theme.space.md} />
                </View>
              </Animated.View>
              <Animated.View style={[styles.layer, after]}>
                <MaterialSymbol name="auto_awesome" color={colors.streakFlame} size={theme.space.md} />
              </Animated.View>
            </View>
          )}
          <Animated.View style={[styles.finger, finger]}>
            <MaterialSymbol name="touch_app" filled color={colors.text} size={theme.space.lg} />
          </Animated.View>
        </View>
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${title}. ${body}`} style={styles.text}>
          <Text allowFontScaling style={styles.heading}>
            {title}
          </Text>
          <Text allowFontScaling style={styles.body}>
            {body}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={COSMOS_COPY.guideClose}
          onPress={onClose}
          hitSlop={theme.primitive["space-4"]}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <MaterialSymbol name="close" color={colors.text} size={theme.space.md} />
        </Pressable>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  motion: { width: "100%" },
  toast: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingVertical: theme.space.sm,
    paddingLeft: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.color["surface-variant"],
    boxShadow: theme.shadow.modal,
  },
  demo: {
    width: theme.target.minSize + FINGER_TRAVEL,
    height: theme.target.minSize + FINGER_TRAVEL,
    borderRadius: theme.radius.md,
    backgroundColor: colors.card,
  },
  target: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
  },
  layer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.primitive["space-4"],
  },
  planet: { width: theme.target.minSize, height: theme.target.minSize },
  lockBadge: {
    width: theme.space.lg,
    height: theme.space.lg,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.space.lg / 2,
    backgroundColor: colors.card,
    borderWidth: theme.border.widthThin,
    borderColor: colors.iconAccent,
  },
  // O dedo começa fora do alvo, embaixo à direita, e termina sobre o centro dele.
  finger: {
    position: "absolute",
    left: (theme.target.minSize - theme.space.lg) / 2 + theme.space.sm,
    top: (theme.target.minSize - theme.space.lg) / 2 + theme.space.sm,
  },
  text: { flex: 1, minWidth: 0, gap: theme.primitive["space-4"] },
  heading: { ...theme.font.label, color: theme.color.focus },
  body: { ...theme.font.caption, color: theme.color["on-surface"] },
  close: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: theme.motion.opacityPressed },
});
