import { useEffect, useState, type ReactNode } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { HomeSummary } from "../model/entities/homeSummary";
import type { HomeAchievements, HomeConstellation, HomeState, HomeTodayItem } from "../viewmodel/useHomeViewModel";
import { getCategoryHue, getCategorySymbol } from "./categoryCopy";
import { CheckCircle } from "./components/CheckCircle";
import { CoinIcon } from "./components/CoinIcon";
import { CosmicSky } from "./components/CosmicSky";
import { IconTile } from "./components/IconTile";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PrimaryButton } from "./components/PrimaryButton";
import { ProgressRing } from "./components/ProgressRing";
import { SkeletonCards } from "./components/SkeletonCards";
import { StreakWeekCard } from "./components/StreakWeekCard";
import { HOME_COPY, formatCopy, formatHomeDate, greetingFor, starsUnit } from "./homeCopy";
import { cosmicColors, themes } from "./theme/tokens";

const theme = themes.cosmic;
const MINI_BAR_HEIGHT = theme.primitive["space-4"];
const DOT_SIZE = theme.primitive["space-8"];

export type HomeScreenContentProps = {
  status: HomeState["status"];
  error: HomeState["error"];
  summary: HomeSummary | null;
  name?: string | null;
  balance?: number | null;
  constellation?: HomeConstellation | null;
  achievements?: HomeAchievements | null;
  todayItems?: readonly HomeTodayItem[];
  reduceMotion: boolean;
  onRetry: () => void;
  onStartFocus?: () => void;
  onOpenSettings?: () => void;
  onOpenAchievements?: () => void;
  onOpenCosmos?: () => void;
  onOpenTasks?: () => void;
  onToggleTodayItem?: (item: HomeTodayItem) => void;
};

/** Seção que entra em cascata (`motion.stagger`): sobe 12 dp e aparece. Com movimento reduzido, entra direto. */
const Cascade = ({ index, reduceMotion, children }: { index: number; reduceMotion: boolean; children: ReactNode }) => {
  // Só a primeira entrada anima; um recálculo depois não faz a tela piscar.
  const [progress] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return undefined;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: theme.motion.durationMedium,
      delay: index * theme.motion.stagger,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [index, progress, reduceMotion]);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [theme.motion.staggerRise, 0] });
  return <Animated.View style={{ opacity: progress, transform: [{ translateY }] }}>{children}</Animated.View>;
};

export const progressMessage = (summary: HomeSummary): string => {
  const { completed, total } = summary.progress;
  if (total === 0) return HOME_COPY["progress.empty"];
  if (completed >= total) return HOME_COPY["progress.allDone"];
  return summary.stars?.earnedToday ? HOME_COPY["progress.starEarnedToday"] : HOME_COPY["progress.starInvite"];
};

const lastSessionText = (summary: HomeSummary): string | null => {
  const last = summary.focus.lastSession;
  if (!last) return null;
  return last.focusedMinutes < 1
    ? formatCopy("lastSession.underOneMinute", { title: last.targetTitle })
    : formatCopy("lastSession.summary", { minutes: last.focusedMinutes, title: last.targetTitle });
};

const CoinTile = ({
  balance,
  constellation,
  onPress,
}: {
  balance: number | null;
  constellation: HomeConstellation | null;
  onPress?: () => void;
}) => {
  const value = balance ?? 0;
  const balanceText = `${value} ${starsUnit(value)}`;
  const label = constellation
    ? formatCopy("stars.label", {
        balance: balanceText,
        name: constellation.name,
        lit: constellation.lit,
        total: constellation.total,
        planet: constellation.planetName,
      })
    : balanceText;
  return (
    <Pressable
      testID="home-coin-tile"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={styles.tileTop}>
        <CoinIcon size="balance" />
        <Text allowFontScaling style={styles.tileValue}>
          {balance ?? "–"}
        </Text>
      </View>
      {constellation ? (
        <View style={styles.tileFoot}>
          <Text allowFontScaling numberOfLines={1} style={styles.tileCaption}>
            {formatCopy("stars.constellation", constellation)}
          </Text>
          <View style={styles.dots}>
            {Array.from({ length: constellation.total }, (_, index) => (
              <View key={index} style={[styles.dot, index < constellation.lit && styles.dotLit]} />
            ))}
          </View>
        </View>
      ) : null}
    </Pressable>
  );
};

const TrophyTile = ({ achievements, onPress }: { achievements: HomeAchievements | null; onPress?: () => void }) => {
  const next = achievements?.next ?? null;
  const nextText = next
    ? formatCopy("achievements.next", { title: next.definition.title, current: next.current, target: next.definition.target })
    : HOME_COPY["achievements.allDone"];
  const label = achievements
    ? formatCopy("achievements.label", {
        unlocked: achievements.unlocked,
        total: achievements.total,
        next: next
          ? formatCopy("achievements.labelNext", {
              title: next.definition.title,
              progress: `${next.current} de ${next.definition.target}`,
            })
          : HOME_COPY["achievements.allDone"],
      })
    : HOME_COPY["achievements.title"];
  const ratio = next ? next.current / next.definition.target : 1;
  return (
    <Pressable
      testID="home-trophy-tile"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={styles.tileTop}>
        <MaterialSymbol name="emoji_events" filled color={cosmicColors.streakFlame} size={theme.size.iconLg} />
        <Text allowFontScaling style={styles.tileValue}>
          {achievements ? `${achievements.unlocked}/${achievements.total}` : "–"}
        </Text>
      </View>
      {achievements ? (
        <View style={styles.tileFoot}>
          <Text allowFontScaling numberOfLines={2} style={styles.tileCaption}>
            {nextText}
          </Text>
          <View style={styles.miniTrack}>
            <View style={[styles.miniFill, { width: `${Math.round(ratio * 100)}%` }]} />
          </View>
        </View>
      ) : null}
    </Pressable>
  );
};

const TodayRow = ({ item, onToggle }: { item: HomeTodayItem; onToggle?: (item: HomeTodayItem) => void }) => {
  const kind = HOME_COPY[item.kind === "task" ? "today.task" : "today.routine"];
  const count =
    item.taskCount === undefined
      ? null
      : formatCopy(item.taskCount === 1 ? "today.taskCount.one" : "today.taskCount.other", { count: item.taskCount });
  const meta = item.timeRange ?? count;
  return (
    <View style={styles.todayRow}>
      <IconTile
        icon={item.categoryIcon ? getCategorySymbol(item.categoryIcon) : item.kind === "task" ? "assignment" : "autorenew"}
        hue={getCategoryHue(item.categoryIcon)}
        size="sm"
      />
      <View style={styles.todayText}>
        <Text allowFontScaling numberOfLines={2} style={[styles.todayTitle, item.done && styles.todayTitleDone]}>
          {item.title}
        </Text>
        <Text allowFontScaling style={styles.todayMeta}>
          {meta ? `${kind} · ${meta}` : kind}
        </Text>
      </View>
      <CheckCircle
        checked={item.done}
        disabled={!onToggle}
        onToggle={() => onToggle?.(item)}
        accessibilityLabel={formatCopy(item.done ? "today.reopen" : "today.complete", { title: item.title })}
      />
    </View>
  );
};

/** Tela Início só de apresentação (ODS 1.4): estado e ações chegam por props (testes e histórias). */
export const HomeScreenContent = ({
  status,
  error,
  summary,
  name = null,
  balance = null,
  constellation = null,
  achievements = null,
  todayItems = [],
  reduceMotion,
  onRetry,
  onStartFocus,
  onOpenSettings,
  onOpenAchievements,
  onOpenCosmos,
  onOpenTasks,
  onToggleTodayItem,
}: HomeScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const ready = status === "ready" && summary !== null;
  const today = summary?.week?.find((day) => day.isToday)?.date;
  const horizontal = { paddingLeft: theme.space.md + insets.left, paddingRight: theme.space.md + insets.right };
  const lastSession = summary ? lastSessionText(summary) : null;
  const focusBlocked = !onStartFocus || (!summary?.focus.canStart && !summary?.focus.activeSession);

  return (
    <View style={styles.screen}>
      <CosmicSky />
      <ScrollView
        testID="home-scroll"
        contentContainerStyle={[
          styles.content,
          horizontal,
          { paddingTop: insets.top + theme.space.md, paddingBottom: theme.space.lg },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            {today ? (
              <Text allowFontScaling style={styles.date}>
                {formatHomeDate(today)}
              </Text>
            ) : null}
            <Text accessibilityRole="header" allowFontScaling style={styles.greeting}>
              {ready ? greetingFor(summary.localNow, name) : HOME_COPY.brand}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={HOME_COPY.settings}
            accessibilityState={{ disabled: !onOpenSettings }}
            disabled={!onOpenSettings}
            onPress={onOpenSettings}
            style={({ pressed }) => [styles.settings, !onOpenSettings && styles.disabled, pressed && styles.pressed]}
          >
            <MaterialSymbol name="settings" filled color={cosmicColors.focus} size={theme.navbar.iconSize} />
          </Pressable>
        </View>

        {status === "loading" ? <SkeletonCards count={3} accessibilityLabel={HOME_COPY.loading} /> : null}

        {status === "error" && error ? (
          <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.card}>
            <View style={styles.errorHeader}>
              <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
              <Text allowFontScaling style={styles.errorText}>
                {HOME_COPY[error.messageKey]}
              </Text>
            </View>
            {error.retryable ? <PrimaryButton theme={theme} label={HOME_COPY["error.retry"]} onPress={onRetry} /> : null}
          </View>
        ) : null}

        {ready ? (
          <>
            <Cascade index={0} reduceMotion={reduceMotion}>
              <StreakWeekCard days={summary.streak.currentDays} week={summary.week ?? []} reduceMotion={reduceMotion} />
            </Cascade>

            <Cascade index={1} reduceMotion={reduceMotion}>
              <View style={styles.tiles}>
                <CoinTile balance={balance} constellation={constellation} onPress={onOpenCosmos} />
                <TrophyTile achievements={achievements} onPress={onOpenAchievements} />
              </View>
            </Cascade>

            <Cascade index={2} reduceMotion={reduceMotion}>
              <View
                accessible
                accessibilityLabel={`${HOME_COPY["progress.title"]}. ${formatCopy("progress.value", { completed: summary.progress.completed, total: summary.progress.total })}. ${progressMessage(summary)}`}
                style={[styles.card, styles.progressCard]}
              >
                <ProgressRing
                  ratio={summary.progress.ratio ?? 0}
                  label={formatCopy("progress.percent", { percent: Math.round((summary.progress.ratio ?? 0) * 100) })}
                  reduceMotion={reduceMotion}
                />
                <View style={styles.progressText}>
                  <Text allowFontScaling style={styles.cardTitle}>
                    {HOME_COPY["progress.title"]}
                  </Text>
                  <Text allowFontScaling style={styles.body}>
                    {formatCopy("progress.value", { completed: summary.progress.completed, total: summary.progress.total })}
                  </Text>
                  <Text allowFontScaling style={styles.muted}>
                    {progressMessage(summary)}
                  </Text>
                </View>
              </View>
            </Cascade>

            <Cascade index={3} reduceMotion={reduceMotion}>
              <View style={styles.card}>
                <View style={styles.focusHead}>
                  <MaterialSymbol name="filter_center_focus" color={cosmicColors.focus} size={theme.size.iconLg} />
                  <View style={styles.focusText}>
                    <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
                      {HOME_COPY["focus.title"]}
                    </Text>
                    <Text allowFontScaling style={styles.muted}>
                      {summary.focus.activeSession
                        ? formatCopy("focus.activeDescription", { title: summary.focus.activeSession.targetTitle })
                        : summary.focus.canStart
                          ? HOME_COPY["focus.description"]
                          : HOME_COPY["focus.blocked"]}
                    </Text>
                  </View>
                </View>
                <PrimaryButton
                  theme={theme}
                  shine
                  label={HOME_COPY[summary.focus.activeSession ? "focus.resume" : "focus.start"]}
                  disabled={focusBlocked}
                  accessibilityHint={focusBlocked ? HOME_COPY["focus.blocked"] : undefined}
                  onPress={() => onStartFocus?.()}
                />
                {lastSession ? (
                  <Text allowFontScaling style={styles.caption}>
                    {lastSession}
                  </Text>
                ) : null}
              </View>
            </Cascade>

            <Cascade index={4} reduceMotion={reduceMotion}>
              <View style={styles.card}>
                <View style={styles.todayHead}>
                  <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
                    {HOME_COPY["today.title"]}
                  </Text>
                  {onOpenTasks ? (
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={HOME_COPY["today.seeAllLabel"]}
                      onPress={onOpenTasks}
                      style={({ pressed }) => [styles.seeAll, pressed && styles.pressed]}
                    >
                      <Text allowFontScaling style={styles.seeAllLabel}>
                        {HOME_COPY["today.seeAll"]}
                      </Text>
                      <MaterialSymbol name="chevron_right" color={cosmicColors.focus} size={theme.navbar.iconSize} />
                    </Pressable>
                  ) : null}
                </View>
                {todayItems.length === 0 ? (
                  <Text allowFontScaling style={styles.muted}>
                    {HOME_COPY["today.empty"]}
                  </Text>
                ) : (
                  todayItems.map((item) => (
                    <TodayRow key={`${item.kind}:${item.id}`} item={item} onToggle={onToggleTodayItem} />
                  ))
                )}
              </View>
            </Cascade>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  content: { gap: theme.space.md },
  header: { flexDirection: "row", alignItems: "center", gap: theme.space.md },
  headerText: { flex: 1, gap: theme.primitive["space-4"] },
  date: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  greeting: { ...theme.font.title, color: theme.color["on-surface"] },
  settings: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: cosmicColors.sheet,
  },
  disabled: { opacity: theme.button.opacityDisabled },
  pressed: { opacity: theme.motion.opacityPressed },
  card: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
  },
  cardTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  body: { ...theme.font["body-sm"], color: theme.color["on-surface"] },
  muted: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  caption: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  errorHeader: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: theme.space.sm },
  errorText: { ...theme.font.body, color: theme.color["on-surface"], textAlign: "center", flexShrink: 1 },
  tiles: { flexDirection: "row", gap: theme.space.md },
  tile: {
    flex: 1,
    minHeight: theme.target.minSize,
    gap: theme.space.sm,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
  },
  tileTop: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  tileValue: { ...theme.font.title, color: theme.color["on-surface"] },
  tileFoot: { gap: theme.space.sm },
  tileCaption: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  dots: { flexDirection: "row", flexWrap: "wrap", gap: theme.primitive["space-4"] },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
  },
  dotLit: { backgroundColor: cosmicColors.streakFlame, borderColor: cosmicColors.streakFlame },
  miniTrack: {
    height: MINI_BAR_HEIGHT,
    borderRadius: MINI_BAR_HEIGHT / 2,
    backgroundColor: theme.color["action-subtle"],
    overflow: "hidden",
  },
  miniFill: { height: MINI_BAR_HEIGHT, borderRadius: MINI_BAR_HEIGHT / 2, backgroundColor: cosmicColors.progress },
  progressCard: { flexDirection: "row", alignItems: "center" },
  progressText: { flex: 1, gap: theme.primitive["space-4"] },
  focusHead: { flexDirection: "row", alignItems: "center", gap: theme.space.md },
  focusText: { flex: 1, gap: theme.primitive["space-4"] },
  todayHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  seeAll: { minHeight: theme.target.minSize, flexDirection: "row", alignItems: "center", paddingLeft: theme.space.sm },
  seeAllLabel: { ...theme.font.label, color: cosmicColors.focus },
  todayRow: { flexDirection: "row", alignItems: "center", gap: theme.space.md },
  todayText: { flex: 1, gap: theme.primitive["space-4"] },
  todayTitle: { ...theme.font.label, color: theme.color["on-surface"] },
  todayTitleDone: { color: theme.color["on-surface-variant"], textDecorationLine: "line-through" },
  todayMeta: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
});
