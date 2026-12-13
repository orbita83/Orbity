import { type ComponentRef, forwardRef } from "react";
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import type { AchievementProgress } from "@/model/entities/achievement";
import {
  ACHIEVEMENTS_COPY,
  ACHIEVEMENT_ICON_SYMBOLS,
  formatAchievementProgress,
  formatAchievementsCopy,
} from "../achievementsCopy";
import { formatStardust } from "../stardustCopy";
import { cosmicBorders, cosmicColors, cosmicGradients, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { AchievementBadge } from "./AchievementBadge";
import { CoinIcon } from "./CoinIcon";
import { CollectStarsButton } from "./CollectStarsButton";
import { GradientSurface } from "./GradientSurface";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;

export type AchievementListItemProps = {
  item: AchievementProgress;
  /** Data de desbloqueio já formatada (dd/mm/aaaa) pela ViewModel. */
  unlockedOn: string | null;
  /** Destaque ao chegar pelo toque no toast (#216). */
  highlighted?: boolean;
  /** Estrelas que faltam coletar (ODS 1.4). */
  pending?: number;
  /** Coleta desta conquista em andamento. */
  collecting?: boolean;
  /** Alguma coleta em andamento: o botão Coletar fica desabilitado. */
  collectDisabled?: boolean;
  /** Atraso do reflexo do botão Coletar, para não brilharem todos juntos (ms). */
  shineDelay?: number;
  /** Abre o detalhe da conquista (#333). */
  onPress: () => void;
  /** Coleta as estrelas desta conquista. */
  onCollect?: (event?: GestureResponderEvent) => void;
};

/**
 * Item da lista de Conquistas (05-padroes.md, F3). Tocar na linha abre o detalhe (#333). Desbloqueada:
 * check e "Desbloqueada em …"; ainda não alcançada: "x de y" em texto e em barra. O selo com a moeda diz
 * quanto a conquista vale. Com estrelas a coletar, o card ganha contorno âmbar e o botão Coletar
 * embaixo (ODS 1.4). O estado tem sempre mais de um sinal além da cor (06-acessibilidade.md).
 */
export const AchievementListItem = forwardRef<ComponentRef<typeof View>, AchievementListItemProps>(function AchievementListItem(
  { item, unlockedOn, highlighted = false, pending = 0, collecting = false, collectDisabled = false, shineDelay = 0, onPress, onCollect },
  ref,
) {
  const reduceMotion = useReduceMotion();
  const { definition, current, unlocked, collected } = item;
  const progress = formatAchievementProgress(definition.metric, current, definition.target);
  const reward = formatAchievementsCopy("reward.a11y", { amount: formatStardust(definition.reward) });
  const label = `${
    unlocked
      ? formatAchievementsCopy("badge.unlocked", { title: definition.title, date: unlockedOn ?? "" })
      : formatAchievementsCopy("badge.locked", { title: definition.title, progress, criterion: definition.criterion })
  }. ${reward}`;
  const ratio = definition.target > 0 ? Math.min(current / definition.target, 1) : 0;
  const showCollect = unlocked && onCollect !== undefined && (pending > 0 || collected > 0);

  return (
    <View style={[styles.card, pending > 0 && styles.pendingCard, highlighted && styles.highlighted]}>
      <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
      <Pressable
        ref={ref}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={ACHIEVEMENTS_COPY["item.hint"]}
        onPress={onPress}
        style={({ pressed }) => [
          styles.row,
          pressed && styles.pressed,
          pressed && !reduceMotion && styles.pressedScale,
        ]}
      >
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
            <View style={styles.reward}>
              <CoinIcon size="badge" collected={unlocked && pending === 0 && collected > 0} />
              <Text allowFontScaling style={styles.rewardLabel}>
                {definition.reward}
              </Text>
            </View>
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
      {showCollect ? (
        <View style={styles.collect}>
          <CollectStarsButton
            pending={pending}
            collected={collected}
            title={definition.title}
            busy={collecting}
            disabled={collectDisabled}
            shineDelay={shineDelay}
            onCollect={(event) => onCollect?.(event)}
          />
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: cosmicColors.card,
    overflow: "hidden",
  },
  // Contorno âmbar (moeda) com estrelas a coletar; o botão Coletar é o outro sinal além da cor.
  pendingCard: { borderColor: cosmicColors.streakFlame },
  highlighted: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.focus },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
    padding: theme.space.md,
  },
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
  reward: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color["action-subtle"],
  },
  rewardLabel: { ...theme.font.caption, fontWeight: theme.font.title.fontWeight, color: theme.color["on-surface"] },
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
  collect: { paddingHorizontal: theme.space.md, paddingBottom: theme.space.md },
});
