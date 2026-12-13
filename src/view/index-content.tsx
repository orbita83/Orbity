import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { HomeSummary } from "../model/entities/homeSummary";
import type { HomeAchievements, HomeConstellation, HomeState, HomeTodayItem } from "../viewmodel/useHomeViewModel";
import { getCategoryHue, getCategorySymbol } from "./categoryCopy";
import { CheckCircle } from "./components/CheckCircle";
import { CoinIcon } from "./components/CoinIcon";
import { OrbitBackground } from "./components/OrbitBackground";
import { EarnedStarNotice } from "./components/EarnedStarNotice";
import { GradientSurface } from "./components/GradientSurface";
import { IconTile } from "./components/IconTile";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PrimaryButton } from "./components/PrimaryButton";
import { ProgressRing } from "./components/ProgressRing";
import { SkeletonCards } from "./components/SkeletonCards";
import { Snackbar } from "./components/Snackbar";
import { StrikeText } from "./components/StrikeText";
import { StreakWeekCard } from "./components/StreakWeekCard";
import { HOME_COPY, formatCopy, formatHomeDate, greetingFor } from "./homeCopy";
import { STARDUST_NAME, formatStardust, formatStardustBalance } from "./stardustCopy";
import { coinTokens, cosmicBorders, cosmicColors, cosmicGradientStops, cosmicGradients, themes } from "./theme/tokens";

const theme = themes.cosmic;
const motion = theme.motion;
const STANDARD = Easing.bezier(...motion.easingStandard);
const BUMP_EASING = Easing.bezier(...motion.popEasing);
const MINI_BAR_HEIGHT = theme.primitive["space-4"];
const DOT_SIZE = theme.primitive["space-8"];
/** 12 dp entre as seções e dentro dos cards (ODS 1.4). */
const GAP = theme.space.sm + theme.primitive["space-4"];
/** Ícone do Foco (28 dp) dentro do quadro de 48 dp. */
const FOCUS_ICON = theme.size.iconLg - theme.primitive["space-4"];
/** Peso 500 nos textos pequenos dos atalhos e da semana. */
const MEDIUM = theme.font.label.fontWeight;

// Órbita decorativa do card do Foco: geometria da ilustração do protótipo (não é espaçamento de layout).
const ORBIT = { size: 140, right: -36, top: -40, inner: 40, outer: 62, planet: 3, dash: "2 5", opacity: 0.5 };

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
  /** Abre o detalhe do item de "Para hoje" (toque no ícone ou no texto da linha). */
  onOpenTodayItem?: (item: HomeTodayItem) => void;
  /** Sobe quando concluir rende a estrela de hoje: mostra o aviso e anima o saldo (passo 7). */
  starCelebration?: number;
  /** Tela fora de foco: param as animações contínuas (chama, semana, anel e brilho do botão). */
  paused?: boolean;
  /** Um toque em "Para hoje" não foi salvo: mostra o aviso com "Tentar de novo". */
  toggleFailed?: boolean;
  onRetryToggle?: () => void;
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

/** Fundo dos cards da Tela Inicial: gradiente `cosmicGradients.card` (o card cuida do contorno e do recorte). */
const CardSurface = () => <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />;

/** Anima uma vez a cada mudança de `trigger` (0 não anima); com movimento reduzido, nada se mexe. */
const useCelebration = (trigger: number, reduceMotion: boolean, duration: number, easing: (value: number) => number) => {
  const [progress] = useState(() => new Animated.Value(1));
  const last = useRef(trigger);
  useEffect(() => {
    if (last.current === trigger) return undefined;
    last.current = trigger;
    if (reduceMotion || trigger === 0) return undefined;
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration, easing, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [duration, easing, progress, reduceMotion, trigger]);
  return progress;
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
  celebration,
  reduceMotion,
  onPress,
}: {
  balance: number | null;
  constellation: HomeConstellation | null;
  celebration: number;
  reduceMotion: boolean;
  onPress?: () => void;
}) => {
  const balanceText = formatStardustBalance(balance ?? 0);
  // Enquanto o saldo carrega, a tela mostra "–" e o leitor de tela diz que está carregando, não "0".
  const label =
    balance === null
      ? HOME_COPY["stars.loading"]
      : constellation
        ? formatCopy("stars.label", {
            balance: balanceText,
            name: constellation.name,
            lit: constellation.lit,
            total: constellation.total,
            planet: constellation.planetName,
          })
        : balanceText;
  // A estrela do dia: a moeda dá uma volta (`motion.coin.flip`) e o número pula (`motion.coin.bump`).
  const flip = useCelebration(celebration, reduceMotion, motion.coinFlip, STANDARD);
  const bump = useCelebration(celebration, reduceMotion, motion.coinBump, BUMP_EASING);
  const coinStyle = {
    transform: [
      { perspective: theme.size.iconLg * 10 },
      { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) },
      { scale: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, motion.coinFlipScale, 1] }) },
    ],
  };
  const valueStyle = {
    transform: [{ scale: bump.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, motion.coinBumpScale, 1] }) }],
  };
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
      <CardSurface />
      {/* O número conta moedas: fica ao lado da moeda, com o nome "Poeira estelar" embaixo (#435). */}
      <View style={styles.coinRow}>
        <Animated.View style={coinStyle}>
          <CoinIcon size="balance" />
        </Animated.View>
        <Animated.Text allowFontScaling style={[styles.tileValue, styles.bumpOrigin, valueStyle]}>
          {balance ?? "–"}
        </Animated.Text>
      </View>
      <Text allowFontScaling style={styles.tileUnit}>
        {STARDUST_NAME}
      </Text>
      {constellation ? (
        <View style={[styles.tileFootRow, styles.tileFootEnd]}>
          <View style={styles.dots}>
            {Array.from({ length: constellation.total }, (_, index) => (
              <View key={index} style={[styles.dot, index < constellation.lit && styles.dotLit]} />
            ))}
          </View>
          <Text allowFontScaling style={styles.tileCaption}>
            {formatCopy("stars.constellation", constellation)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
};

/** Barra curta da próxima conquista: cresce até o novo valor (`motion.bar.fill`). */
const MiniBar = ({ ratio, reduceMotion }: { ratio: number; reduceMotion: boolean }) => {
  const [width] = useState(() => new Animated.Value(ratio));
  useEffect(() => {
    if (reduceMotion) {
      width.setValue(ratio);
      return undefined;
    }
    // Largura não roda no driver nativo.
    const animation = Animated.timing(width, { toValue: ratio, duration: motion.barFill, easing: STANDARD, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [ratio, reduceMotion, width]);
  return (
    <View style={styles.miniTrack}>
      <Animated.View
        style={[styles.miniFill, { width: width.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]}
      />
    </View>
  );
};

const TrophyTile = ({
  achievements,
  reduceMotion,
  onPress,
}: {
  achievements: HomeAchievements | null;
  reduceMotion: boolean;
  onPress?: () => void;
}) => {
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
              progress: formatCopy("achievements.progress", { current: next.current, target: next.definition.target }),
            })
          : HOME_COPY["achievements.allDone"],
        pending: achievements.pendingStars
          ? formatCopy("achievements.labelPending", {
              amount: formatStardust(achievements.pendingStars),
            })
          : "",
      })
    : HOME_COPY["achievements.title"];
  const pendingStars = achievements?.pendingStars ?? 0;
  const ratio = next ? Math.min(1, next.current / next.definition.target) : 1;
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
      <CardSurface />
      <View style={styles.trophyRow}>
        <MaterialSymbol name="emoji_events" filled color={cosmicColors.focus} size={theme.navbar.iconSize} />
        {pendingStars > 0 ? (
          <View testID="home-pending-stars" style={styles.pendingPill}>
            <Text allowFontScaling style={styles.pendingLabel}>
              {formatCopy("achievements.pending", { count: pendingStars })}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.tileValueRow}>
        <Text allowFontScaling style={styles.tileValue}>
          {achievements ? achievements.unlocked : "–"}
          {achievements ? <Text style={styles.tileTotal}>{`/${achievements.total}`}</Text> : null}
        </Text>
        <Text allowFontScaling style={styles.tileUnit}>
          {HOME_COPY["achievements.unit"]}
        </Text>
      </View>
      {achievements ? (
        <View style={styles.tileFoot}>
          <Text allowFontScaling numberOfLines={1} style={styles.tileCaption}>
            {nextText}
          </Text>
          <MiniBar ratio={ratio} reduceMotion={reduceMotion} />
        </View>
      ) : null}
    </Pressable>
  );
};

/** Órbita decorativa no canto do card do Foco (fora do leitor de tela). */
const FocusOrbit = () => {
  const center = ORBIT.size / 2;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={styles.orbit}>
      <Svg width={ORBIT.size} height={ORBIT.size}>
        <Circle cx={center} cy={center} r={ORBIT.inner} fill="none" stroke={theme.color["border-control"]} strokeWidth={theme.border.widthThin} strokeDasharray={ORBIT.dash} />
        <Circle cx={center} cy={center} r={ORBIT.outer} fill="none" stroke={cosmicBorders.sheet} strokeWidth={theme.border.widthThin} />
        <Circle cx={center + ORBIT.inner} cy={center} r={ORBIT.planet} fill={cosmicColors.focus} />
      </Svg>
    </View>
  );
};

type TodayRowProps = {
  item: HomeTodayItem;
  onToggle?: (item: HomeTodayItem) => void;
  onOpen?: (item: HomeTodayItem) => void;
};

/**
 * Linha de "Para hoje": o círculo conclui ou desfaz; o resto da linha (ícone e texto) abre o detalhe (#402).
 * São dois alvos separados, cada um com nome e papel próprios.
 */
const TodayRow = ({ item, onToggle, onOpen }: TodayRowProps) => {
  const kind = HOME_COPY[item.kind === "task" ? "today.task" : "today.routine"];
  const count =
    item.taskCount === undefined
      ? null
      : formatCopy(item.taskCount === 1 ? "today.taskCount.one" : "today.taskCount.other", { count: item.taskCount });
  const meta = item.timeRange ?? count;
  return (
    <View style={styles.todayRow}>
      <CheckCircle
        checked={item.done}
        disabled={!onToggle}
        pop
        onToggle={() => onToggle?.(item)}
        accessibilityLabel={formatCopy(item.done ? "today.reopen" : "today.complete", { title: item.title })}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${meta ? `${kind} · ${meta}` : kind}`}
        accessibilityHint={HOME_COPY[item.kind === "task" ? "today.openTaskHint" : "today.openRoutineHint"]}
        accessibilityState={{ disabled: !onOpen }}
        disabled={!onOpen}
        onPress={() => onOpen?.(item)}
        style={({ pressed }) => [styles.todayOpen, pressed && styles.pressed]}
      >
        <IconTile
          icon={item.categoryIcon ? getCategorySymbol(item.categoryIcon) : item.kind === "task" ? "assignment" : "autorenew"}
          hue={getCategoryHue(item.categoryIcon)}
          size="sm"
        />
        <View style={styles.todayText}>
          <StrikeText text={item.title} struck={item.done} style={[styles.todayTitle, item.done && styles.todayTitleDone]} />
          <Text allowFontScaling style={styles.todayMeta}>
            {meta ? `${kind} · ${meta}` : kind}
          </Text>
        </View>
        {onOpen ? (
          <MaterialSymbol name="chevron_right" color={theme.color["on-surface-variant"]} size={theme.navbar.iconSize - theme.primitive["space-4"]} />
        ) : null}
      </Pressable>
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
  onOpenTodayItem,
  starCelebration = 0,
  paused = false,
  toggleFailed = false,
  onRetryToggle,
}: HomeScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const ready = status === "ready" && summary !== null;
  const today = summary?.week?.find((day) => day.isToday)?.date;
  const horizontal = { paddingLeft: theme.space.md + insets.left, paddingRight: theme.space.md + insets.right };
  const lastSession = summary ? lastSessionText(summary) : null;
  const focusBlocked = !onStartFocus || (!summary?.focus.canStart && !summary?.focus.activeSession);

  return (
    <View style={styles.screen}>
      <OrbitBackground />
      <ScrollView
        testID="home-scroll"
        contentContainerStyle={[
          styles.content,
          horizontal,
          { paddingTop: insets.top + theme.space.lg, paddingBottom: theme.space.lg },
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

        {starCelebration > 0 ? (
          <EarnedStarNotice key={starCelebration} message={HOME_COPY["starEarned.notice"]} reduceMotion={reduceMotion} />
        ) : null}

        {status === "loading" ? <SkeletonCards count={3} accessibilityLabel={HOME_COPY.loading} /> : null}

        {status === "error" && error ? (
          <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.card}>
            <CardSurface />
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
              <StreakWeekCard
                days={summary.streak.currentDays}
                week={summary.week ?? []}
                reduceMotion={reduceMotion}
                paused={paused}
              />
            </Cascade>

            <Cascade index={1} reduceMotion={reduceMotion}>
              <View style={styles.tiles}>
                <CoinTile
                  balance={balance}
                  constellation={constellation}
                  celebration={starCelebration}
                  reduceMotion={reduceMotion}
                  onPress={onOpenCosmos}
                />
                <TrophyTile achievements={achievements} reduceMotion={reduceMotion} onPress={onOpenAchievements} />
              </View>
            </Cascade>

            <Cascade index={2} reduceMotion={reduceMotion}>
              <View
                accessible
                accessibilityLabel={`${HOME_COPY["progress.title"]}. ${formatCopy("progress.value", { completed: summary.progress.completed, total: summary.progress.total })}. ${progressMessage(summary)}`}
                style={[styles.card, styles.progressCard]}
              >
                <CardSurface />
                <ProgressRing
                  ratio={summary.progress.ratio ?? 0}
                  label={formatCopy("progress.percent", { percent: Math.round((summary.progress.ratio ?? 0) * 100) })}
                  reduceMotion={reduceMotion}
                  paused={paused}
                />
                <View style={styles.progressText}>
                  <Text allowFontScaling style={styles.cardTitle}>
                    {HOME_COPY["progress.title"]}
                  </Text>
                  <Text allowFontScaling style={styles.progressValue}>
                    {formatCopy("progress.value", { completed: summary.progress.completed, total: summary.progress.total })}
                  </Text>
                  <Text allowFontScaling style={styles.muted}>
                    {progressMessage(summary)}
                  </Text>
                </View>
              </View>
            </Cascade>

            <Cascade index={3} reduceMotion={reduceMotion}>
              <View style={[styles.card, styles.focusCard]}>
                <GradientSurface
                  from={cosmicGradients.focusCard[0]}
                  to={cosmicGradients.focusCard[1]}
                  diagonal
                  toOffset={cosmicGradientStops.focusCardEnd}
                />
                <FocusOrbit />
                <View style={styles.focusHead}>
                  <View style={styles.focusIcon}>
                    <MaterialSymbol name="timer" color={cosmicColors.focus} size={FOCUS_ICON} />
                  </View>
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
                  shine={!paused}
                  icon={<MaterialSymbol name="play_arrow" filled color={theme.button.label} size={theme.navbar.iconSize} />}
                  label={HOME_COPY[summary.focus.activeSession ? "focus.resume" : "focus.start"]}
                  disabled={focusBlocked}
                  accessibilityHint={focusBlocked ? HOME_COPY["focus.blocked"] : undefined}
                  onPress={() => onStartFocus?.()}
                />
                {lastSession ? (
                  <View style={styles.lastSession}>
                    <MaterialSymbol name="history" color={cosmicColors.inactive} size={theme.space.md} />
                    <Text allowFontScaling style={styles.caption}>
                      {lastSession}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Cascade>

            <Cascade index={4} reduceMotion={reduceMotion}>
              <View style={styles.todaySection}>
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
                      <MaterialSymbol name="chevron_right" color={cosmicColors.focus} size={theme.navbar.iconSize - theme.primitive["space-4"]} />
                    </Pressable>
                  ) : null}
                </View>
                {todayItems.length === 0 ? (
                  <Text allowFontScaling style={styles.muted}>
                    {HOME_COPY["today.empty"]}
                  </Text>
                ) : (
                  todayItems.map((item) => (
                    <TodayRow key={`${item.kind}:${item.id}`} item={item} onToggle={onToggleTodayItem} onOpen={onOpenTodayItem} />
                  ))
                )}
              </View>
            </Cascade>
          </>
        ) : null}
      </ScrollView>
      {/* No fluxo, abaixo da rolagem: o aviso não cobre o último item, mesmo com a fonte ampliada. */}
      {toggleFailed ? (
        <View style={[styles.snackbar, horizontal]}>
          <Snackbar message={HOME_COPY["error.toggle"]} actionLabel={HOME_COPY["error.retry"]} onAction={onRetryToggle} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  snackbar: { paddingTop: theme.space.sm, paddingBottom: theme.space.md },
  content: { gap: GAP },
  header: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  headerText: { flex: 1 },
  date: { ...theme.font.label, color: theme.color["on-surface-variant"] },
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
    overflow: "hidden",
    gap: GAP,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
  },
  cardTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  muted: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  caption: { ...theme.font.caption, color: theme.color["on-surface-variant"], flexShrink: 1 },
  errorHeader: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: theme.space.sm },
  errorText: { ...theme.font.body, color: theme.color["on-surface"], textAlign: "center", flexShrink: 1 },
  tiles: { flexDirection: "row", gap: theme.space.sm },
  tile: {
    flex: 1,
    overflow: "hidden",
    minHeight: theme.target.minSize,
    gap: theme.primitive["space-4"],
    paddingVertical: GAP,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
  },
  // Com a fonte ampliada e um saldo longo, o número desce em vez de ser cortado pelo card.
  coinRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: theme.space.sm },
  // O rodapé do saldo fica na mesma altura do rodapé do troféu.
  tileFootEnd: { marginTop: "auto" },
  tileValueRow: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: theme.space.sm },
  tileValue: { ...theme.font.title, color: theme.color["on-surface"] },
  // O número pula a partir da esquerda, sem cobrir a moeda.
  bumpOrigin: { transformOrigin: "left center" },
  tileTotal: { ...theme.font.body, fontWeight: MEDIUM, color: theme.color["on-surface-variant"] },
  tileUnit: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  trophyRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  // Moedas a resgatar: selo dourado da moeda, com o total em texto (#435).
  pendingPill: {
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.radius.md,
    backgroundColor: coinTokens.base,
  },
  pendingLabel: { ...theme.font.caption, fontWeight: theme.font.title.fontWeight, color: coinTokens.glyph },
  tileFoot: { gap: theme.primitive["space-4"] },
  tileFootRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.sm },
  tileCaption: { ...theme.font.caption, fontWeight: MEDIUM, color: theme.color["on-surface-variant"] },
  dots: { flexDirection: "row", gap: theme.primitive["space-4"] },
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
  miniFill: { height: MINI_BAR_HEIGHT, borderRadius: MINI_BAR_HEIGHT / 2, backgroundColor: cosmicColors.focus },
  progressCard: { flexDirection: "row", alignItems: "center", gap: theme.space.md },
  progressText: { flex: 1, gap: theme.primitive["space-4"] },
  progressValue: { ...theme.font.label, color: theme.color["on-surface"] },
  focusCard: { borderColor: cosmicBorders.sheet },
  orbit: { position: "absolute", right: ORBIT.right, top: ORBIT.top, opacity: ORBIT.opacity },
  focusHead: { flexDirection: "row", alignItems: "center", gap: GAP },
  focusIcon: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.color.surface,
  },
  focusText: { flex: 1 },
  lastSession: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  todaySection: { gap: theme.space.sm },
  todayHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  seeAll: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: GAP,
    paddingRight: theme.primitive["space-4"],
    borderRadius: theme.radius.md,
  },
  seeAllLabel: { ...theme.font.label, color: cosmicColors.focus },
  todayRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingVertical: theme.space.sm,
    paddingRight: theme.space.sm,
    paddingLeft: theme.primitive["space-4"],
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: theme.color["surface-variant"],
  },
  todayOpen: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    minHeight: theme.target.minSize,
    borderRadius: theme.radius.md,
  },
  todayText: { flex: 1 },
  todayTitle: { ...theme.font.body, color: theme.color["on-surface"] },
  todayTitleDone: { color: theme.color["on-surface-variant"] },
  todayMeta: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
});
