import { forwardRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { AchievementProgress } from "@/model/entities/achievement";
import {
  ACHIEVEMENTS_COPY,
  ACHIEVEMENT_ICON_SYMBOLS,
  formatAchievementProgress,
  formatAchievementsCopy,
} from "../achievementsCopy";
import { cosmicBorders, cosmicColors, cosmicGradients, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { AchievementBadge } from "./AchievementBadge";
import { GradientSurface } from "./GradientSurface";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;

export type AchievementListItemProps = {
  item: AchievementProgress;
  /** Data de desbloqueio já formatada (dd/mm/aaaa) pela ViewModel. */
  unlockedOn: string | null;
  /** Destaque ao chegar pelo toque no toast (#216). */
  highlighted?: boolean;
  /** Abre o detalhe da conquista (#333). */
  onPress: () => void;
};

/**
 * Item da lista de Conquistas (05-padroes.md, F3; protótipo "Conquistas"). Tocar abre o detalhe (#333). Desbloqueada: ícone de
 * check e "Desbloqueada em …". Ainda não alcançada: "x de y" em texto e em barra. O estado tem sempre
 * mais de um sinal além da cor (06-acessibilidade.md).
 */
export const AchievementListItem = forwardRef<View, AchievementListItemProps>(function AchievementListItem(
  { item, unlockedOn, highlighted = false, onPress },
  ref,
) {
  const reduceMotion = useReduceMotion();
  const { definition, current, unlocked } = item;
  const progress = formatAchievementProgress(definition.metric, current, definition.target);
  const label = unlocked
    ? formatAchievementsCopy("badge.unlocked", { title: definition.title, date: unlockedOn ?? "" })
    : formatAchievementsCopy("badge.locked", { title: definition.title, progress, criterion: definition.criterion });
  const ratio = definition.target > 0 ? Math.min(current / definition.target, 1) : 0;

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={ACHIEVEMENTS_COPY["item.hint"]}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        highlighted && styles.highlighted,
        pressed && styles.pressed,
        pressed && !reduceMotion && styles.pressedScale,
      ]}
    >
      <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
      <AchievementBadge
        icon={ACHIEVEMENT_ICON_SYMBOLS[definition.icon]}
        unlocked={unlocked}
        size={theme.achievement.listSize}
      />
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <Text allowFontScaling style={styles.title}>
            {definition.title}
          </Text>
          {definition.hidden ? (
            <View style={styles.tag}>
              <Text allowFontScaling style={styles.tagLabel}>
                {ACHIEVEMENTS_COPY.secret}
              </Text>
            </View>
          ) : null}
        </View>
        <Text allowFontScaling style={styles.criterion}>
          {definition.criterion}
        </Text>
        {unlocked ? (
          <View style={styles.status}>
            <MaterialSymbol name="check_circle" filled color={cosmicColors.focus} size={theme.space.md} />
            <Text allowFontScaling style={styles.unlockedLabel}>
              {formatAchievementsCopy("unlockedOn", { date: unlockedOn ?? "" })}
            </Text>
          </View>
        ) : (
          <View style={styles.progressGroup}>
            <Text allowFontScaling style={styles.progressLabel}>
              {progress}
            </Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.round(ratio * 100)}%` }]} />
            </View>
          </View>
        )}
      </View>
      <MaterialSymbol name="chevron_right" color={cosmicColors.inactive} size={theme.navbar.iconSize} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: cosmicColors.card,
    overflow: "hidden",
  },
  highlighted: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.focus },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
  text: { flex: 1, minWidth: 0, gap: theme.primitive["space-4"] },
  titleRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: theme.space.sm },
  title: { ...theme.font["card-title"], color: theme.color["on-surface"], flexShrink: 1 },
  tag: {
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.achievement.unlockedBg,
  },
  tagLabel: { ...theme.font.caption, color: cosmicColors.focus },
  criterion: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  status: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  unlockedLabel: { ...theme.font.label, color: cosmicColors.focus },
  progressGroup: { gap: theme.primitive["space-4"] },
  progressLabel: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  track: {
    height: theme.achievement.progressHeight,
    borderRadius: theme.achievement.progressHeight / 2,
    backgroundColor: theme.progress.track,
    overflow: "hidden",
  },
  fill: {
    height: theme.achievement.progressHeight,
    borderRadius: theme.achievement.progressHeight / 2,
    backgroundColor: theme.progress.fill,
  },
});
