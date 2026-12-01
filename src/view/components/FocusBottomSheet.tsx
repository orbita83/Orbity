import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { AchievementProgress } from "../../model/entities/achievement";
import type { FocusAvailability } from "../../model/entities/homeSummary";
import type { FocusSheetStage } from "../../viewmodel/useHomeViewModel";
import { ACHIEVEMENT_ICON_SYMBOLS } from "../achievementsCopy";
import { HOME_COPY, formatCopy } from "../homeCopy";
import { cosmicBorders, cosmicColors, cosmicGradients, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { AchievementBadge } from "./AchievementBadge";
import { GradientSurface } from "./GradientSurface";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";
import { PrimaryButton } from "./PrimaryButton";

const theme = themes.cosmic;


export type FocusBottomSheetProps = {
  stage: FocusSheetStage;
  loading?: boolean;
  /** "concluídas/total", sempre visível (RN-0007). */
  progressLabel: string;
  /** Proporção concluída; `null` quando não há atividades (barra vazia, sem porcentagem). */
  progressRatio: number | null;
  progressCompleted: number;
  progressTotal: number;
  /** Indica se o estudante conquistou a estrela de sequência hoje (RF-0017 CA-05). */
  starEarnedToday?: boolean;
  /** Medalhas da faixa de Conquistas (#216): as últimas alcançadas e as próximas metas. */
  achievements?: readonly AchievementProgress[];
  /** Abre a tela Conquistas (FL-0013, passo 1). */
  onOpenAchievements?: () => void;
  focus: FocusAvailability;
  onStartFocus?: () => void;
  onToggleStage: () => void;
  onCollapseSheet: () => void;
  dragging: boolean;
  onScrollOffsetChange: (offset: number) => void;
  onHandleTouchStart: () => void;
  /** Respiro horizontal para recortes de tela em paisagem. */
  insetLeft?: number;
  insetRight?: number;
};

const Card = ({ children }: { children: ReactNode }) => (
  <View style={styles.card}>
    <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
    {children}
  </View>
);

/** Seta do card. Sem destino (`onPress`), o botão aparece, mas fica desabilitado. */
const ChevronButton = ({ label, onPress }: { label: string; onPress?: () => void }) => {
  const reduceMotion = useReduceMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chevron,
        pressed && styles.chevronPressed,
        pressed && !reduceMotion && styles.chevronPressedScale,
      ]}
    >
      <MaterialSymbol
        name="chevron_right"
        color={onPress ? theme.color["on-surface"] : cosmicColors.inactive}
        size={theme.navbar.iconSize}
      />
    </Pressable>
  );
};

type CardHeadingProps = {
  icon?: MaterialSymbolName;
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
  alignTop?: boolean;
  trailing?: ReactNode;
};

const CardHeading = ({ icon, title, description, action, onAction, alignTop = false, trailing }: CardHeadingProps) => (
  <View style={[styles.heading, alignTop && styles.headingTop]}>
    {icon ? <MaterialSymbol name={icon} color={cosmicColors.focus} size={theme.size.iconLg} /> : null}
    <View style={styles.headingText}>
      <Text allowFontScaling accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text allowFontScaling style={styles.description}>
        {description}
      </Text>
    </View>
    {trailing}
    {action ? <ChevronButton label={action} onPress={onAction} /> : null}
  </View>
);

export const FocusBottomSheet = ({
  stage,
  loading = false,
  progressLabel,
  progressRatio,
  progressCompleted,
  progressTotal,
  starEarnedToday = false,
  achievements = [],
  onOpenAchievements,
  focus,
  onStartFocus = () => undefined,
  onToggleStage,
  onCollapseSheet,
  dragging,
  onScrollOffsetChange,
  onHandleTouchStart,
  insetLeft = 0,
  insetRight = 0,
}: FocusBottomSheetProps) => {
  const [handleFocused, setHandleFocused] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (stage !== "stage1_2") {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      onScrollOffsetChange(0);
    }
  }, [onScrollOffsetChange, stage]);

  const hasActiveSession = Boolean(focus.activeSession);
  const blocked = !hasActiveSession && !focus.canStart;
  const focusDescription = focus.activeSession
    ? formatCopy("focus.activeDescription", { title: focus.activeSession.targetTitle })
    : HOME_COPY["focus.description"];
  const lastSessionDescription = focus.lastSession
    ? focus.lastSession.focusedMinutes >= 1
      ? formatCopy("lastSession.summary", {
          minutes: focus.lastSession.focusedMinutes,
          title: focus.lastSession.targetTitle,
        })
      : formatCopy("lastSession.underOneMinute", { title: focus.lastSession.targetTitle })
    : HOME_COPY["lastSession.empty"];
  const percent = progressRatio === null ? null : Math.round(progressRatio * 100);

  return (
    <View style={styles.sheet}>
      <GradientSurface from={cosmicGradients.sheet[0]} to={cosmicGradients.sheet[1]} />
      <Pressable
        onTouchStart={onHandleTouchStart}
        onPressIn={onHandleTouchStart}
        accessibilityRole="button"
        accessibilityLabel={stage === "stage1_2" ? HOME_COPY["sheet.close"] : HOME_COPY["sheet.open"]}
        accessibilityState={{ expanded: stage !== "collapsed" }}
        onPress={onToggleStage}
        onAccessibilityEscape={onCollapseSheet}
        onFocus={() => setHandleFocused(true)}
        onBlur={() => setHandleFocused(false)}
        style={[styles.handleTarget, handleFocused && styles.focused]}
      >
        <View style={styles.handle} />
      </Pressable>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingLeft: theme.space.md + insetLeft, paddingRight: theme.space.md + insetRight },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!dragging}
        bounces={false}
        overScrollMode="never"
        scrollEventThrottle={16}
        onScroll={(event) => onScrollOffsetChange(event.nativeEvent.contentOffset.y)}
      >
        {loading ? (
          <View accessibilityLabel={HOME_COPY.loading} style={styles.skeletonGroup}>
            {[0, 1, 2].map((key) => (
              <View key={key} style={styles.skeletonCard}>
                <View style={styles.skeletonTitle} />
                <View style={styles.skeletonBody} />
              </View>
            ))}
          </View>
        ) : (
          <>
            <Card>
              <CardHeading
                icon="timer"
                title={HOME_COPY["focus.title"]}
                description={focusDescription}
                action={HOME_COPY["focus.details"]}
              />
              <PrimaryButton
                theme={theme}
                label={hasActiveSession ? HOME_COPY["focus.resume"] : HOME_COPY["focus.start"]}
                icon={<MaterialSymbol name="play_arrow" filled color={blocked ? theme.button.labelDisabled : theme.button.label} size={theme.navbar.iconSize} />}
                onPress={onStartFocus}
                disabled={blocked}
                accessibilityHint={blocked ? HOME_COPY["focus.blocked"] : undefined}
              />
              {blocked ? (
                <Text allowFontScaling style={styles.description}>
                  {HOME_COPY["focus.blocked"]}
                </Text>
              ) : null}
            </Card>

            <Card>
              <CardHeading
                alignTop
                title={HOME_COPY["progress.title"]}
                description={HOME_COPY["progress.description"]}
                trailing={
                  <View style={styles.progressCounter}>
                    <View style={styles.progressBadge}>
                      <Text allowFontScaling style={styles.badgeLabel}>
                        {progressLabel}
                      </Text>
                    </View>
                  </View>
                }
              />
              <View
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel={HOME_COPY["progress.title"]}
                accessibilityValue={{
                  min: 0,
                  max: progressTotal,
                  now: progressCompleted,
                  text:
                    percent !== null
                      ? `${formatCopy("progress.value", { completed: progressCompleted, total: progressTotal })}, ${formatCopy("progress.percent", { percent })}`
                      : formatCopy("progress.value", { completed: progressCompleted, total: progressTotal }),
                }}
                style={styles.progressTrack}
              >
                {progressRatio !== null && progressRatio > 0 ? (
                  <View testID="progress-fill" style={[styles.progressFill, { width: `${progressRatio * 100}%` }]}>
                    <GradientSurface from={cosmicGradients.progress[0]} to={cosmicGradients.progress[1]} horizontal />
                  </View>
                ) : null}
                {/* ODS 1.3: porcentagem no meio da barra (branco passa sobre a trilha e o preenchimento). RN-0007: sem atividades, sem porcentagem. */}
                {percent !== null ? (
                  <View pointerEvents="none" style={styles.progressPercent}>
                    <Text allowFontScaling style={styles.progressPercentLabel}>
                      {formatCopy("progress.percent", { percent })}
                    </Text>
                  </View>
                ) : null}
              </View>
              {starEarnedToday ? (
                <Text allowFontScaling style={styles.description}>
                  {HOME_COPY["progress.starEarnedToday"]}
                </Text>
              ) : null}
            </Card>

            <Card>
              <CardHeading
                icon="star"
                title={HOME_COPY["achievements.title"]}
                description={HOME_COPY["achievements.description"]}
                action={HOME_COPY["achievements.open"]}
                onAction={onOpenAchievements}
              />
              <View style={styles.badges}>
                {achievements.map((item, index) => (
                  <View
                    key={item.definition.id}
                    accessible
                    accessibilityLabel={formatCopy(item.unlocked ? "achievements.badgeUnlocked" : "achievements.badge", {
                      n: index + 1,
                      total: achievements.length,
                      title: item.definition.title,
                    })}
                    style={styles.badgeSlot}
                  >
                    <AchievementBadge icon={ACHIEVEMENT_ICON_SYMBOLS[item.definition.icon]} unlocked={item.unlocked} />
                  </View>
                ))}
              </View>
            </Card>

            <Card>
              <CardHeading
                icon="history"
                title={HOME_COPY["lastSession.title"]}
                description={lastSessionDescription}
                action={HOME_COPY["lastSession.details"]}
              />
            </Card>

            <Card>
              <CardHeading
                icon="help_outline"
                title={HOME_COPY["howItWorks.title"]}
                description={HOME_COPY["howItWorks.description"]}
                action={HOME_COPY["howItWorks.open"]}
              />
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    borderTopLeftRadius: theme.sheet.radius,
    borderTopRightRadius: theme.sheet.radius,
    borderTopWidth: theme.border.widthThin,
    borderLeftWidth: theme.border.widthThin,
    borderRightWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: cosmicColors.sheet,
    boxShadow: theme.sheet.shadow,
    overflow: "hidden",
  },
  handleTarget: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: theme.target.minSize,
    borderWidth: theme.focus.ringWidth,
    borderColor: "transparent",
    marginHorizontal: theme.space.lg,
    borderRadius: theme.radius.md,
  },
  handle: {
    width: theme.sheet.handleWidth,
    height: theme.sheet.handleHeight,
    borderRadius: theme.sheet.handleHeight / 2,
    backgroundColor: theme.sheet.handle,
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: theme.space.md, paddingBottom: theme.space.md, gap: theme.space.sm },
  card: {
    backgroundColor: cosmicColors.card,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    borderRadius: theme.radius.lg,
    padding: theme.space.md,
    gap: theme.space.sm,
    overflow: "hidden",
  },
  heading: { flexDirection: "row", gap: theme.space.sm, alignItems: "center" },
  headingTop: { alignItems: "flex-start" },
  headingText: { flex: 1 },
  title: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  description: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  chevron: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  chevronPressed: { opacity: theme.motion.opacityPressed },
  chevronPressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
  focused: { borderColor: theme.color.focus },
  progressBadge: {
    borderWidth: theme.border.widthThin,
    borderColor: cosmicColors.action,
    backgroundColor: cosmicColors.track,
    borderRadius: theme.radius.md,
    paddingVertical: theme.primitive["space-4"],
    paddingHorizontal: theme.space.sm,
  },
  badgeLabel: { ...theme.font.label, color: theme.color["on-surface"] },
  progressTrack: {
    minHeight: theme.progress.height,
    justifyContent: "center",
    borderRadius: theme.progress.height / 2,
    backgroundColor: theme.progress.track,
    overflow: "hidden",
  },
  progressFill: { position: "absolute", top: 0, bottom: 0, left: 0, borderRadius: theme.progress.height / 2, overflow: "hidden" },
  progressCounter: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  progressPercent: { alignItems: "center", justifyContent: "center", paddingHorizontal: theme.space.sm },
  progressPercentLabel: { ...theme.font.label, color: theme.color["on-surface"] },
  badges: { flexDirection: "row", gap: theme.space.sm },
  badgeSlot: { flex: 1, alignItems: "center", paddingVertical: theme.primitive["space-4"] },
  skeletonGroup: { gap: theme.space.md },
  skeletonCard: {
    borderRadius: theme.radius.lg,
    padding: theme.space.md,
    gap: theme.space.md,
    backgroundColor: cosmicColors.card,
  },
  skeletonTitle: { height: theme.space.md, width: "45%", borderRadius: theme.space.sm, backgroundColor: cosmicColors.track },
  skeletonBody: { height: theme.space.sm, width: "80%", borderRadius: theme.primitive["space-4"], backgroundColor: cosmicColors.track },
});
