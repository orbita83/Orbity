import { useEffect, useState } from "react";
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { AchievementDefinition } from "@/model/entities/achievement";
import type { UnlockedWorldEvent } from "@/model/entities/cosmos";
import { ACHIEVEMENTS_COPY, ACHIEVEMENT_ICON_SYMBOLS, formatAchievementsCopy } from "../achievementsCopy";
import { planetImages } from "../planetImages";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { AchievementBadge } from "./AchievementBadge";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const [x1, y1, x2, y2] = theme.motion.easingStandard;
const EASING = Easing.bezier(x1, y1, x2, y2);
/** Distância de entrada: o aviso desce de fora da tela, a partir do topo. */
const ENTER_OFFSET = -theme.size.achievementMedal;

export type AchievementToastProps = {
  achievement?: AchievementDefinition;
  planet?: UnlockedWorldEvent;
  /** Avisos que esperam depois deste. */
  queued: number;
  leaving: boolean;
  reduceMotion: boolean;
  onPress: () => void;
};

/**
 * Toast global de conquista ou planeta desbloqueado (toast-conquista.md): cartão escuro que desliza
 * do topo, com a medalha ou imagem circular do planeta, título, nome e recompensa em estrelas. Com
 * movimento reduzido, só aparece e some (opacidade). É anunciado de forma educada pelo leitor de tela.
 */
export const AchievementToast = ({
  achievement,
  planet,
  queued,
  leaving,
  reduceMotion,
  onPress,
}: AchievementToastProps) => {
  const [progress] = useState(() => new Animated.Value(0));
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
    ? `+${planet.bonus} ${planet.bonus === 1 ? "estrela bônus" : "estrelas bônus"}`
    : ACHIEVEMENTS_COPY["toast.reward"];
  const accessibilityLabel = planet
    ? `${heading} ${title}. ${rewardText}. Toque para fechar.`
    : formatAchievementsCopy("toast.label", {
        heading,
        title,
        reward: rewardText,
      });
  const translateY = reduceMotion
    ? 0
    : progress.interpolate({ inputRange: [0, 1], outputRange: [ENTER_OFFSET, 0] });

  return (
    <Animated.View style={[styles.motion, { opacity: progress, transform: [{ translateY }] }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLiveRegion="polite"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          styles.toast,
          pressed && styles.pressed,
          pressed && !reduceMotion && styles.pressedScale,
        ]}
      >
        {planet ? (
          <Image
            accessible={false}
            source={planetImages[planet.world.id]}
            resizeMode="cover"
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
            <MaterialSymbol name="star" filled color={cosmicColors.focus} size={theme.space.md} />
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
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  motion: { width: "100%" },
  toast: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
    paddingVertical: theme.space.sm,
    paddingLeft: theme.space.sm,
    paddingRight: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.color["surface-variant"],
    boxShadow: theme.shadow.modal,
  },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
  planetImage: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    borderRadius: theme.target.minSize / 2,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicColors.unlocked,
  },
  text: { flex: 1, minWidth: 0 },
  heading: { ...theme.font.label, color: theme.color.focus },
  title: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  reward: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  rewardLabel: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  queue: { ...theme.font.caption, color: cosmicColors.inactive, alignSelf: "flex-start" },
});
