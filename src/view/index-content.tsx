import { useMemo, useState } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { AchievementProgress } from "../model/entities/achievement";
import type { HomeSummary } from "../model/entities/homeSummary";
import type { FocusSheetStage, HomeState } from "../viewmodel/useHomeViewModel";
import { CosmicSky } from "./components/CosmicSky";
import { FocusBottomSheet } from "./components/FocusBottomSheet";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PlanetStreakView } from "./components/PlanetStreakView";
import { PrimaryButton } from "./components/PrimaryButton";
import { SkeletonCards } from "./components/SkeletonCards";
import { HOME_COPY } from "./homeCopy";
import { cosmicColors, themes } from "./theme/tokens";
import { computeHomeHeroLayout } from "./focusSheetGeometry";
import { useFocusSheetMotion } from "./useFocusSheetMotion";

const theme = themes.cosmic;

/** Arraste mínimo (dp) no cenário para abrir ou reduzir o painel. */
const HERO_SWIPE_DISTANCE = theme.space.lg;

export type HomeScreenContentProps = {
  status: HomeState["status"];
  error: HomeState["error"];
  summary: HomeSummary | null;
  progressLabel: string;
  sheetStage: FocusSheetStage;
  /** Medalhas da faixa de Conquistas do painel (#216). */
  panelAchievements?: readonly AchievementProgress[];
  reduceMotion: boolean;
  onRetry: () => void;
  onCycleSheetStage: () => void;
  onCollapseSheet: () => void;
  onExpandSheet: () => void;
  onReduceSheet: () => void;
  onSetSheetStage: (stage: FocusSheetStage) => void;
  onStartFocus?: () => void;
  onOpenSettings?: () => void;
  onOpenAchievements?: () => void;
};

/** Tela Início só de apresentação: estado e ações chegam por props (testes e histórias). */
export const HomeScreenContent = ({
  status,
  error,
  summary,
  progressLabel,
  sheetStage,
  panelAchievements = [],
  reduceMotion,
  onRetry,
  onCycleSheetStage,
  onCollapseSheet,
  onExpandSheet,
  onReduceSheet,
  onSetSheetStage,
  onStartFocus,
  onOpenSettings,
  onOpenAchievements,
}: HomeScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  // Até o primeiro onLayout, usa a janela como estimativa.
  const width = frame.width || window.width;
  const sceneHeight = frame.height || window.height;
  const heroLayout = computeHomeHeroLayout({
    width,
    sceneHeight,
    insetTop: insets.top,
    spaceSm: theme.space.sm,
    spaceLg: theme.space.lg,
    targetMinSize: theme.target.minSize,
    isLandscape: window.width > window.height || width > sceneHeight,
  });

  const sheetMotion = useFocusSheetMotion({
    stage: sheetStage,
    geometry: { sceneHeight, expandedTop: heroLayout.expandedTop, collapsedHeight: 0 },
    reduceMotion,
    timing: { duration: theme.motion.durationMedium, easing: theme.motion.easingStandard },
    onStageChange: onSetSheetStage,
  });

  // Toque e arraste no cenário passam por um único responder. Com um Pressable por cima, ele
  // sobrescrevia os handlers do gesto (o arraste não chegava).
  const heroPan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy < -HERO_SWIPE_DISTANCE) onExpandSheet();
          else if (gesture.dy > HERO_SWIPE_DISTANCE) onReduceSheet();
          else if (Math.abs(gesture.dx) < theme.space.sm && Math.abs(gesture.dy) < theme.space.sm) onExpandSheet();
        },
      }),
    [onExpandSheet, onReduceSheet],
  );

  const onLayout = (event: LayoutChangeEvent) => {
    const { width: nextWidth, height: nextHeight } = event.nativeEvent.layout;
    setFrame((current) =>
      current.width === nextWidth && current.height === nextHeight ? current : { width: nextWidth, height: nextHeight },
    );
  };

  const ready = status === "ready" && summary !== null;
  const { planetSize, planetTop } = heroLayout;
  const centerInsetsStyle = {
    paddingLeft: theme.space.lg + insets.left,
    paddingRight: theme.space.lg + insets.right,
  };

  return (
    <View style={styles.screen} onLayout={onLayout}>
      <CosmicSky glow />

      {ready ? (
        <View testID="home-hero" {...heroPan.panHandlers} style={StyleSheet.absoluteFill}>
          <Animated.View
            style={[
              styles.planet,
              // O planeta fica fixo no lugar: o painel desliza por cima sem mover nem encolher o planeta.
              { top: planetTop },
            ]}
          >
            {width > 0 ? (
              <PlanetStreakView
                days={summary.streak.currentDays}
                size={planetSize}
                focusActive={Boolean(summary.focus.activeSession)}
                focusStage={summary.focus.activeSession ? 1 : 0}
                reduceMotion={reduceMotion}
              />
            ) : null}
          </Animated.View>
        </View>
      ) : null}

      <View
        style={[
          styles.header,
          {
            top: insets.top,
            paddingTop: heroLayout.headerPaddingTop,
            paddingLeft: theme.space.md + insets.left,
            paddingRight: theme.space.md + insets.right,
          },
        ]}
      >
        <Text accessibilityRole="header" allowFontScaling style={styles.brand}>
          {HOME_COPY.brand}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={HOME_COPY.settings}
          accessibilityState={{ disabled: !onOpenSettings }}
          disabled={!onOpenSettings}
          onPress={onOpenSettings}
          style={({ pressed }) => [
            styles.settings,
            !onOpenSettings && styles.settingsDisabled,
            pressed && styles.pressed,
          ]}
        >
          <MaterialSymbol name="settings" filled color={cosmicColors.focus} size={theme.navbar.iconSize} />
        </Pressable>
      </View>

      {status === "loading" ? (
        <View style={[styles.center, centerInsetsStyle]}>
          <View style={styles.loadingCard}>
            <SkeletonCards count={2} accessibilityLabel={HOME_COPY.loading} />
          </View>
        </View>
      ) : null}

      {status === "error" && error ? (
        <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.center, centerInsetsStyle]}>
          <View style={styles.errorCard}>
            <View style={styles.errorHeader}>
              <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
              <Text allowFontScaling style={styles.errorText}>
                {HOME_COPY[error.messageKey]}
              </Text>
            </View>
            {error.retryable ? <PrimaryButton theme={theme} label={HOME_COPY["error.retry"]} onPress={onRetry} /> : null}
          </View>
        </View>
      ) : null}

      {ready && sheetStage === "collapsed" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${HOME_COPY["sheet.invite"]}. ${HOME_COPY["sheet.open"]}`}
          onPress={onExpandSheet}
          style={({ pressed }) => [styles.invite, { bottom: heroLayout.inviteBottom }, pressed && styles.pressed]}
        >
          <MaterialSymbol name="expand_less" color={theme.color["on-surface-variant"]} size={theme.navbar.iconSize} />
          <Text allowFontScaling style={styles.inviteLabel}>
            {HOME_COPY["sheet.invite"]}
          </Text>
        </Pressable>
      ) : null}

      {ready ? (
        <Animated.View
          {...sheetMotion.panHandlers}
          pointerEvents={sheetStage === "collapsed" ? "none" : "auto"}
          accessibilityElementsHidden={sheetStage === "collapsed"}
          importantForAccessibility={sheetStage === "collapsed" ? "no-hide-descendants" : "auto"}
          style={[styles.sheetPosition, { top: sheetMotion.top }]}
        >
          <FocusBottomSheet
            stage={sheetStage}
            progressLabel={progressLabel}
            progressRatio={summary.progress.ratio}
            progressCompleted={summary.progress.completed}
            progressTotal={summary.progress.total}
            starEarnedToday={summary.stars?.earnedToday ?? false}
            achievements={panelAchievements}
            onOpenAchievements={onOpenAchievements}
            focus={summary.focus}
            onStartFocus={onStartFocus}
            onToggleStage={onCycleSheetStage}
            onCollapseSheet={onCollapseSheet}
            dragging={sheetMotion.dragging}
            onScrollOffsetChange={sheetMotion.onScrollOffsetChange}
            onHandleTouchStart={sheetMotion.onHandleTouchStart}
            insetLeft={insets.left}
            insetRight={insets.right}
          />
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface, overflow: "hidden" },
  planet: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  header: {
    position: "absolute",
    left: 0,
    right: 0,
    paddingTop: theme.space.lg,
    paddingHorizontal: theme.space.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: { ...theme.font.title, color: theme.color["on-surface"] },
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
  settingsDisabled: { opacity: theme.button.opacityDisabled },
  center: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", padding: theme.space.lg },
  loadingCard: { alignSelf: "stretch" },
  errorCard: {
    alignSelf: "stretch",
    gap: theme.space.md,
    padding: theme.space.lg,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
  },
  errorHeader: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: theme.space.sm },
  errorText: { ...theme.font.body, color: theme.color["on-surface"], textAlign: "center", flexShrink: 1 },
  invite: {
    position: "absolute",
    bottom: theme.space.lg,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    minHeight: theme.target.minSize,
    paddingHorizontal: theme.space.lg,
    gap: theme.primitive["space-4"],
    borderRadius: theme.radius.md,
  },
  inviteLabel: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  pressed: { opacity: theme.motion.opacityPressed },
  sheetPosition: { position: "absolute", bottom: 0, left: 0, right: 0, overflow: "hidden" },
});
