import { useEffect, useMemo, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
} from "react-native";
import type { AchievementDefinition } from "@/model/entities/achievement";
import type { UnlockedWorldEvent } from "@/model/entities/cosmos";
import { ACHIEVEMENTS_COPY, ACHIEVEMENT_ICON_SYMBOLS, formatAchievementsCopy } from "../achievementsCopy";
import { formatStardust } from "../stardustCopy";
import { planetImages } from "../planetImages";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { AchievementBadge } from "./AchievementBadge";
import { CoinIcon } from "./CoinIcon";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const [x1, y1, x2, y2] = theme.motion.easingStandard;
const EASING = Easing.bezier(x1, y1, x2, y2);
/** Distância de entrada: o aviso desce de fora da tela, a partir do topo. */
const ENTER_OFFSET = -theme.size.achievementMedal;
/** Arrasto mínimo para cima que dispensa o aviso: metade do alvo mínimo de toque (#539). */
export const DISMISS_DRAG = theme.target.minSize / 2;
/** Arrasto que ainda conta como toque, antes de o gesto assumir. */
const DRAG_SLOP = theme.primitive["space-4"];

/** O gesto só assume um arrasto vertical para cima, para não roubar o toque nem a rolagem lateral. */
export const isUpwardDrag = (dx: number, dy: number): boolean => dy < -DRAG_SLOP && Math.abs(dy) > Math.abs(dx);
/** Ao soltar, dispensa se o aviso subiu pelo menos `DISMISS_DRAG`. */
export const shouldDismissOnRelease = (dy: number): boolean => dy <= -DISMISS_DRAG;

/**
 * Distância do arrasto desde o toque. O `PanResponder` zera `dy` quando assume o gesto, então o trecho que
 * fez o gesto assumir é guardado e somado ao resto do arrasto; `reset` limpa para o próximo gesto (#539).
 */
export const createUpwardDrag = () => {
  let captured = 0;
  return {
    capture: (dy: number) => {
      captured = dy;
    },
    distance: (dy: number) => captured + dy,
    reset: () => {
      captured = 0;
    },
  };
};

export type AchievementToastProps = {
  achievement?: AchievementDefinition;
  planet?: UnlockedWorldEvent;
  /** Avisos que esperam depois deste. */
  queued: number;
  leaving: boolean;
  reduceMotion: boolean;
  onPress: () => void;
  /**
   * Dispensa sem abrir nada: o botão de fechar, arrastar para cima ou a ação "Dispensar aviso". O aviso
   * fica no topo e pode cobrir o cabeçalho da tela, então o estudante precisa tirá-lo da frente (#539).
   */
  onDismiss?: () => void;
};

/**
 * Toast global de conquista ou planeta desbloqueado (toast-conquista.md): cartão escuro que desliza
 * do topo, com a medalha ou imagem circular do planeta, título, nome e recompensa em poeira estelar. Com
 * movimento reduzido, só aparece e some (opacidade). É anunciado de forma educada pelo leitor de tela.
 * O botão de fechar e o arrasto para cima dispensam o aviso, que assim não prende o cabeçalho da tela (#539).
 */
export const AchievementToast = ({
  achievement,
  planet,
  queued,
  leaving,
  reduceMotion,
  onPress,
  onDismiss,
}: AchievementToastProps) => {
  const [progress] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.Value(0));
  const [upward] = useState(createUpwardDrag);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, gesture) => {
          if (!onDismiss || !isUpwardDrag(gesture.dx, gesture.dy)) return false;
          upward.capture(gesture.dy);
          return true;
        },
        onPanResponderGrant: () => drag.setValue(Math.min(0, upward.distance(0))),
        onPanResponderMove: (_, gesture) => drag.setValue(Math.min(0, upward.distance(gesture.dy))),
        onPanResponderRelease: (_, gesture) => {
          const distance = upward.distance(gesture.dy);
          upward.reset();
          if (shouldDismissOnRelease(distance)) {
            onDismiss?.();
            return;
          }
          drag.setValue(0);
        },
        onPanResponderTerminate: () => {
          upward.reset();
          drag.setValue(0);
        },
      }),
    [drag, onDismiss, upward],
  );
  const itemKey = planet ? planet.world.id : achievement?.id ?? "";

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: leaving ? 0 : 1,
      duration: theme.motion.durationMedium,
      easing: EASING,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [leaving, progress, itemKey]);

  if (!planet && !achievement) return null;

  const heading = planet
    ? "Planeta desbloqueado!"
    : achievement!.hidden
      ? ACHIEVEMENTS_COPY["toast.secretTitle"]
      : ACHIEVEMENTS_COPY["toast.title"];
  const title = planet ? planet.world.name : achievement!.title;
  const rewardText = planet
    ? `+${formatStardust(planet.bonus)} de bônus`
    : formatAchievementsCopy("toast.reward", { amount: formatStardust(achievement!.reward) });
  const accessibilityLabel = planet
    ? `${heading} ${title}. ${rewardText}. Toque para fechar.`
    : formatAchievementsCopy("toast.label", {
        heading,
        title,
        reward: rewardText,
      });
  const enter = reduceMotion
    ? 0
    : progress.interpolate({ inputRange: [0, 1], outputRange: [ENTER_OFFSET, 0] });
  // O aviso acompanha o dedo: é movimento comandado pelo estudante, então vale também com movimento reduzido.
  const translateY = Animated.add(enter, drag);
  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === "dismiss") onDismiss?.();
  };

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[styles.motion, { opacity: progress, transform: [{ translateY }] }]}
    >
      <View style={[styles.toast, !onDismiss && styles.toastEnd]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
          accessibilityLabel={accessibilityLabel}
          accessibilityActions={onDismiss ? [{ name: "dismiss", label: ACHIEVEMENTS_COPY["toast.dismiss"] }] : undefined}
          onAccessibilityAction={onAccessibilityAction}
          onPress={onPress}
          style={({ pressed }) => [
            styles.main,
            pressed && styles.pressed,
            pressed && !reduceMotion && styles.pressedScale,
          ]}
        >
          {planet ? (
            <Image
              accessible={false}
              source={planetImages[planet.world.id]}
              resizeMode="contain"
              style={styles.planetImage}
            />
          ) : (
            <AchievementBadge
              icon={ACHIEVEMENT_ICON_SYMBOLS[achievement!.icon]}
              unlocked
              size={theme.target.minSize}
            />
          )}
          <View style={styles.text}>
            <Text allowFontScaling style={styles.heading}>
              {heading}
            </Text>
            <Text allowFontScaling style={styles.title}>
              {title}
            </Text>
            <View style={styles.reward}>
              <CoinIcon size="badge" />
              <Text allowFontScaling style={styles.rewardLabel}>
                {rewardText}
              </Text>
            </View>
          </View>
          {queued > 0 ? (
            <Text allowFontScaling style={styles.queue}>
              {formatAchievementsCopy("toast.queue", { count: queued })}
            </Text>
          ) : null}
        </Pressable>
        {onDismiss ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ACHIEVEMENTS_COPY["toast.dismiss"]}
            onPress={onDismiss}
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}
          >
            <MaterialSymbol name="close" color={theme.color["on-surface-variant"]} size={theme.space.md} />
          </Pressable>
        ) : null}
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
    // Separa o botão principal do de fechar: alvos vizinhos ficam a pelo menos 8 dp (#539).
    gap: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.color["surface-variant"],
    boxShadow: theme.shadow.modal,
  },
  /** Sem o botão de fechar, o conteúdo ganha o respiro à direita. */
  toastEnd: { paddingRight: theme.space.md },
  main: {
    flex: 1,
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
    paddingVertical: theme.space.sm,
    paddingLeft: theme.space.sm,
  },
  close: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
  planetImage: {
    width: theme.target.minSize,
    height: theme.target.minSize,
  },
  text: { flex: 1, minWidth: 0 },
  heading: { ...theme.font.label, color: theme.color.focus },
  title: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  reward: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  rewardLabel: { ...theme.font.caption, color: theme.color["on-surface-variant"], flexShrink: 1 },
  queue: { ...theme.font.caption, color: cosmicColors.inactive, alignSelf: "flex-start" },
});
