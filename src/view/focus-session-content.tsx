import type { FocusWorld } from "@/viewmodel/useCosmosViewModel";
import { FocusWorldPlanet } from "./components/FocusWorldPlanet";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CYCLES_BEFORE_LONG_BREAK,
  FOCUS_DURATIONS,
  LONG_BREAK_MINUTES,
  SHORT_BREAK_MINUTES,
  type FocusSessionActions,
  type FocusSessionState,
  type FocusTarget,
} from "../viewmodel/useFocusSessionViewModel";
import { CoinIcon } from "./components/CoinIcon";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { CosmicSky } from "./components/CosmicSky";
import { FocusSessionStage } from "./components/FocusSessionStage";
import { GradientSurface } from "./components/GradientSurface";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PlanetStreakView } from "./components/PlanetStreakView";
import { PrimaryButton } from "./components/PrimaryButton";
import { ScreenHeader } from "./components/ScreenHeader";
import { SkeletonCards } from "./components/SkeletonCards";
import { TaskPickerModal } from "./components/TaskPickerModal";
import {
  FOCUS_COPY,
  formatFocusAnnouncement,
  formatFocusCopy,
} from "./focusCopy";
import { cosmicBorders, cosmicColors, cosmicGradients, themes } from "./theme/tokens";

const theme = themes.cosmic;
const PLANET_WIDTH_RATIO = 0.54;
const PLANET_MAX_SIZE = theme.size.dialogIcon * 2 + theme.space.lg;
// O pôster/3D do mundo já tem a própria margem (anel e luas), então pode usar quase a largura toda.
const WORLD_MAX_SIZE = theme.size.dialogIcon * 4;

export type FocusSessionScreenContentProps = FocusSessionState &
  Omit<FocusSessionActions, "handleBack"> & {
    readonly world?: FocusWorld;
    readonly reduceMotion: boolean;
    readonly onBack: () => void;
  };

const kindLabelOf = (target: FocusTarget): string =>
  target.kind === "routine" ? FOCUS_COPY["targets.kind.routine"] : FOCUS_COPY["targets.kind.task"];

const starsLabel = (count: number): string =>
  count === 1 ? FOCUS_COPY["reward.one"] : formatFocusCopy("reward.other", { count });

/**
 * Apresentação pura da tela do Modo Foco (Pomodoro, RF-0019, RN-0001, RN-0006, EC-0007, issue #217).
 */
export const FocusSessionScreenContent = ({
  loading,
  submitting,
  errorKey,
  validationError,
  permissionNoticeKey,
  keepAwakeNoticeVisible,
  targets,
  selectedTarget,
  selectedDuration,
  starsPerBlock,
  activeSession,
  lastEndedSession,
  lastEndedFocusedMinutes,
  world,
  streakDays,
  timerLabel,
  cycleCompleted,
  phaseProgress,
  planetFocusStage,
  currentCycleInSet,
  totalFocusedMinutes,
  confirmEndVisible,
  confirmLeaveVisible,
  announcement,
  reduceMotion,
  onBack,
  reload,
  selectTarget,
  selectDuration,
  start,
  pause,
  resume,
  advanceCycle,
  requestEnd,
  cancelEnd,
  confirmEnd,
  cancelLeave,
  confirmLeave,
  dismissPermissionNotice,
  dismissKeepAwakeNotice,
}: FocusSessionScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [pickerVisible, setPickerVisible] = useState(false);
  const durationIndex = FOCUS_DURATIONS.indexOf(selectedDuration);
  const stepDuration = (delta: number) => {
    const next = FOCUS_DURATIONS[durationIndex + delta];
    if (next !== undefined) selectDuration(next);
  };

  const width = frame.width || window.width;
  const height = frame.height || window.height;
  const planetSize = Math.min(width * PLANET_WIDTH_RATIO, height * 0.45, PLANET_MAX_SIZE);
  const worldSize = Math.min(width - theme.space.md * 2, height * 0.45, WORLD_MAX_SIZE);
  const announcementText = formatFocusAnnouncement(announcement);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width: nextWidth, height: nextHeight } = event.nativeEvent.layout;
    setFrame((current) =>
      current.width === nextWidth && current.height === nextHeight
        ? current
        : { width: nextWidth, height: nextHeight },
    );
  };

  const phaseLabel = activeSession
    ? activeSession.phase === "short-break"
      ? formatFocusCopy("phase.shortBreak", { minutes: SHORT_BREAK_MINUTES })
      : activeSession.phase === "long-break"
        ? formatFocusCopy("phase.longBreak", { minutes: LONG_BREAK_MINUTES })
        : formatFocusCopy("phase.focus", {
            cycle: currentCycleInSet,
            total: CYCLES_BEFORE_LONG_BREAK,
          })
    : "";

  const statusLabel = activeSession
    ? cycleCompleted
      ? FOCUS_COPY["status.completed"]
      : activeSession.status === "paused"
        ? FOCUS_COPY["status.paused"]
        : FOCUS_COPY["status.running"]
    : "";

  const sessionStateSummary = activeSession
    ? `${phaseLabel}, ${statusLabel}`
    : "";

  const showingActiveStage =
    !loading && errorKey !== "error.load" && activeSession !== null;
  const startDisabled = targets.length === 0 || !selectedTarget || submitting;

  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top,
          paddingBottom: showingActiveStage ? 0 : insets.bottom,
        },
      ]}
      onLayout={onLayout}
    >
      <CosmicSky glow />

      {/* Região separada para anúncios discretos em marcos de ciclo (nunca a cada segundo). */}
      <View
        testID="focus-a11y-announcer"
        accessibilityLiveRegion="polite"
        accessible={Boolean(announcementText)}
        style={styles.srOnly}
      >
        {announcementText ? <Text>{announcementText}</Text> : null}
      </View>

      <ScreenHeader
        title={FOCUS_COPY.title}
        backLabel={FOCUS_COPY.back}
        onBack={onBack}
        insetLeft={insets.left}
        insetRight={insets.right}
      />

      {showingActiveStage ? (
        <FocusSessionStage
          world={world}
          activeSession={activeSession}
          streakDays={streakDays}
          timerLabel={timerLabel}
          cycleCompleted={cycleCompleted}
          phaseProgress={phaseProgress}
          planetFocusStage={planetFocusStage}
          totalFocusedMinutes={totalFocusedMinutes}
          sessionStateSummary={sessionStateSummary}
          permissionNoticeKey={permissionNoticeKey}
          keepAwakeNoticeVisible={keepAwakeNoticeVisible}
          errorKey={errorKey}
          submitting={submitting}
          reduceMotion={reduceMotion}
          containerWidth={width}
          containerHeight={height}
          insets={insets}
          onPause={pause}
          onResume={resume}
          onAdvanceCycle={advanceCycle}
          onRequestEnd={requestEnd}
          onDismissPermissionNotice={dismissPermissionNotice}
          onDismissKeepAwakeNotice={dismissKeepAwakeNotice}
        />
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            {
              paddingLeft: theme.space.md + insets.left,
              paddingRight: theme.space.md + insets.right,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {loading ? (
            <SkeletonCards count={3} accessibilityLabel={FOCUS_COPY.loading} />
          ) : errorKey === "error.load" ? (
            <View
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={styles.card}
            >
              <GradientSurface
                from={cosmicGradients.card[0]}
                to={cosmicGradients.card[1]}
              />
              <View style={styles.inlineRow}>
                <MaterialSymbol
                  name="error"
                  color={theme.color.error}
                  size={theme.navbar.iconSize}
                />
                <Text allowFontScaling style={styles.errorText}>
                  {FOCUS_COPY["error.load"]}
                </Text>
              </View>
              <PrimaryButton
                theme={theme}
                label={FOCUS_COPY["error.retry"]}
                onPress={() => void reload()}
              />
            </View>
          ) : (
            <>
            <View style={styles.planetContainer}>
              {worldSize > 0 && world ? <FocusWorldPlanet world={world} size={worldSize} progress={1} running={false} reduceMotion={reduceMotion}/> : planetSize > 0 ? (
                <PlanetStreakView
                  days={streakDays}
                  size={planetSize}
                  focusActive={false}
                  focusStage={0}
                  reduceMotion={reduceMotion}
                />
              ) : null}
            </View>

            {lastEndedSession && lastEndedFocusedMinutes !== null ? (
              <View style={styles.lastSessionPill}>
                <MaterialSymbol
                  name="history"
                  color={cosmicColors.focus}
                  size={theme.navbar.iconSize}
                />
                <Text allowFontScaling style={styles.lastSessionText}>
                  {lastEndedFocusedMinutes >= 1
                    ? formatFocusCopy("lastSession.banner", {
                        minutes: lastEndedFocusedMinutes,
                        title: lastEndedSession.targetTitle,
                      })
                    : formatFocusCopy("lastSession.bannerUnderOne", {
                        title: lastEndedSession.targetTitle,
                      })}
                </Text>
              </View>
            ) : null}

            <View style={styles.card}>
              <GradientSurface
                from={cosmicGradients.card[0]}
                to={cosmicGradients.card[1]}
              />
              {targets.length === 0 ? (
                <View style={styles.inlineRowTop}>
                  <MaterialSymbol
                    name="info"
                    color={cosmicColors.focus}
                    size={theme.navbar.iconSize}
                  />
                  <Text allowFontScaling style={styles.emptyTargetsText}>
                    {FOCUS_COPY["targets.empty"]}
                  </Text>
                </View>
              ) : (
                <Pressable
                  testID="focus-target-row"
                  accessibilityRole="button"
                  accessibilityLabel={
                    selectedTarget
                      ? formatFocusCopy("targets.a11y", {
                          title: selectedTarget.title,
                          kind: kindLabelOf(selectedTarget),
                        })
                      : FOCUS_COPY["targets.chooseA11y"]
                  }
                  onPress={() => setPickerVisible(true)}
                  style={({ pressed }) => [styles.setupRow, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
                >
                  <MaterialSymbol
                    name={selectedTarget?.kind === "routine" ? "autorenew" : "assignment"}
                    color={cosmicColors.focus}
                    size={theme.navbar.iconSize}
                  />
                  <View style={styles.targetTexts}>
                    <Text allowFontScaling style={styles.rowCaption}>
                      {selectedTarget ? kindLabelOf(selectedTarget) : FOCUS_COPY["targets.title"]}
                    </Text>
                    <Text allowFontScaling style={styles.targetTitle}>
                      {selectedTarget?.title ?? FOCUS_COPY["targets.choose"]}
                    </Text>
                  </View>
                  <MaterialSymbol name="chevron_right" color={cosmicColors.inactive} size={theme.navbar.iconSize} />
                </Pressable>
              )}

              <View style={styles.divider} />

              <View style={[styles.setupRow, styles.durationRow]}>
                <MaterialSymbol name="timer" color={cosmicColors.focus} size={theme.navbar.iconSize} />
                <View style={[styles.targetTexts, styles.durationTexts]}>
                  <Text allowFontScaling style={styles.rowCaption}>
                    {FOCUS_COPY["duration.title"]}
                  </Text>
                  <Text allowFontScaling style={styles.breaksText}>
                    {formatFocusCopy("duration.breaks", {
                      shortBreak: SHORT_BREAK_MINUTES,
                      longBreak: LONG_BREAK_MINUTES,
                    })}
                  </Text>
                </View>
                <View
                  testID="focus-duration-stepper"
                  accessible
                  accessibilityRole="adjustable"
                  accessibilityLabel={FOCUS_COPY["duration.a11y"]}
                  accessibilityValue={{ text: formatFocusCopy("duration.valueA11y", { minutes: selectedDuration }) }}
                  accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
                  onAccessibilityAction={(event) => {
                    if (event.nativeEvent.actionName === "increment") stepDuration(1);
                    if (event.nativeEvent.actionName === "decrement") stepDuration(-1);
                  }}
                  style={styles.stepper}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={FOCUS_COPY["duration.decrease"]}
                    accessibilityState={{ disabled: durationIndex <= 0 }}
                    disabled={durationIndex <= 0}
                    onPress={() => stepDuration(-1)}
                    style={({ pressed }) => [
                      styles.stepButton,
                      durationIndex <= 0 && styles.stepDisabled,
                      pressed && styles.pressed,
                      pressed && !reduceMotion && styles.pressedScale,
                    ]}
                  >
                    <MaterialSymbol name="remove" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
                  </Pressable>
                  <Text allowFontScaling style={styles.stepValue}>
                    {formatFocusCopy("duration.value", { minutes: selectedDuration })}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={FOCUS_COPY["duration.increase"]}
                    accessibilityState={{ disabled: durationIndex >= FOCUS_DURATIONS.length - 1 }}
                    disabled={durationIndex >= FOCUS_DURATIONS.length - 1}
                    onPress={() => stepDuration(1)}
                    style={({ pressed }) => [
                      styles.stepButton,
                      durationIndex >= FOCUS_DURATIONS.length - 1 && styles.stepDisabled,
                      pressed && styles.pressed,
                      pressed && !reduceMotion && styles.pressedScale,
                    ]}
                  >
                    <MaterialSymbol name="add" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
                  </Pressable>
                </View>
              </View>

              <View
                accessible
                accessibilityLabel={formatFocusCopy("reward.a11y", {
                  stars: starsLabel(starsPerBlock),
                  minutes: selectedDuration,
                })}
                style={styles.rewardRow}
              >
                <CoinIcon size="text" />
                <Text allowFontScaling style={styles.rewardText}>
                  {formatFocusCopy("reward.perBlock", { stars: starsLabel(starsPerBlock) })}
                </Text>
              </View>
            </View>

            {validationError || errorKey === "error.action" ? (
              <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.inlineErrorBox}>
                <MaterialSymbol
                  name="error"
                  color={theme.color.error}
                  size={theme.navbar.iconSize}
                />
                <Text allowFontScaling style={styles.errorText}>
                  {validationError ?? FOCUS_COPY["error.action"]}
                </Text>
              </View>
            ) : null}

            <PrimaryButton
              theme={theme}
              shine
              label={FOCUS_COPY["start.cta"]}
              icon={
                <MaterialSymbol
                  name="play_arrow"
                  filled
                  color={
                    startDisabled
                      ? theme.button.labelDisabled
                      : theme.button.label
                  }
                  size={theme.navbar.iconSize}
                />
              }
              disabled={startDisabled}
              accessibilityHint={
                targets.length === 0 ? FOCUS_COPY["targets.empty"] : undefined
              }
              onPress={() => void start()}
            />
          </>
        )}
        </ScrollView>
      )}

      <TaskPickerModal
        visible={pickerVisible}
        title={FOCUS_COPY["targets.picker"]}
        closeLabel={FOCUS_COPY["targets.pickerClose"]}
        options={targets.map((target) => ({
          id: `${target.kind}:${target.id}`,
          value: `${target.kind}:${target.id}`,
          label: target.title,
          hint: kindLabelOf(target),
          icon: target.kind === "routine" ? "autorenew" : "assignment",
        }))}
        selectedValue={selectedTarget ? `${selectedTarget.kind}:${selectedTarget.id}` : ""}
        onSelect={(value) => {
          const target = targets.find((item) => `${item.kind}:${item.id}` === value);
          if (target) selectTarget(target);
          setPickerVisible(false);
        }}
        onClose={() => setPickerVisible(false)}
      />

      <ConfirmDialog
        visible={confirmEndVisible}
        title={FOCUS_COPY["confirmEnd.title"]}
        message={FOCUS_COPY["confirmEnd.message"]}
        icon="timer"
        cancelLabel={FOCUS_COPY["confirmEnd.cancel"]}
        confirmLabel={FOCUS_COPY["confirmEnd.confirm"]}
        onCancel={cancelEnd}
        onConfirm={() => void confirmEnd()}
      />

      <ConfirmDialog
        visible={confirmLeaveVisible}
        title={FOCUS_COPY["confirmLeave.title"]}
        message={FOCUS_COPY["confirmLeave.message"]}
        icon="timer"
        cancelLabel={FOCUS_COPY["confirmLeave.cancel"]}
        confirmLabel={FOCUS_COPY["confirmLeave.confirm"]}
        onCancel={cancelLeave}
        onConfirm={() => void confirmLeave()}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.color.surface,
  },
  srOnly: {
    position: "absolute",
    width: theme.border.widthThin,
    height: theme.border.widthThin,
    opacity: 0,
    overflow: "hidden",
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.space.md,
    paddingBottom: theme.space.lg,
    gap: theme.space.md,
  },
  planetContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: theme.space.md,
  },
  card: {
    backgroundColor: cosmicColors.card,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    borderRadius: theme.radius.lg,
    padding: theme.space.md,
    gap: theme.space.sm,
    overflow: "hidden",
  },
  lastSessionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    backgroundColor: cosmicColors.card,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    borderRadius: theme.radius.lg,
    paddingVertical: theme.space.sm,
    paddingHorizontal: theme.space.md,
  },
  lastSessionText: {
    ...theme.font["body-sm"],
    color: theme.color["on-surface"],
    flex: 1,
  },
  sectionTitle: {
    ...theme.font["card-title"],
    color: theme.color["on-surface"],
  },
  sectionSubtitle: {
    ...theme.font["body-sm"],
    color: theme.color["on-surface-variant"],
  },
  emptyTargetsText: {
    ...theme.font.body,
    color: theme.color["on-surface"],
    flex: 1,
  },
  targetList: {
    gap: theme.space.sm,
  },
  targetOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    minHeight: theme.target.minSize,
    paddingVertical: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: cosmicColors.sheet,
  },
  targetOptionSelected: {
    borderWidth: theme.focus.ringWidth,
    borderColor: theme.color.action,
    backgroundColor: cosmicColors.track,
  },
  setupRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
    minHeight: theme.target.minSize,
  },
  rowCaption: {
    ...theme.font.caption,
    color: theme.color["on-surface-variant"],
  },
  breaksText: {
    ...theme.font.caption,
    color: theme.color["on-surface-variant"],
  },
  divider: {
    height: theme.divider.width,
    backgroundColor: cosmicBorders.sheet,
  },
  // Com fonte grande, o seletor desce para uma linha própria, alinhado à direita, sem cortar nada.
  durationRow: {
    flexWrap: "wrap",
    rowGap: theme.space.sm,
  },
  durationTexts: {
    minWidth: theme.target.minSize + theme.space.lg,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    marginLeft: "auto",
  },
  stepButton: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: cosmicColors.sheet,
  },
  stepDisabled: {
    opacity: theme.button.opacityDisabled,
  },
  stepValue: {
    ...theme.font["card-title"],
    color: theme.color["on-surface"],
    minWidth: theme.target.minSize,
    textAlign: "center",
  },
  rewardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
  },
  rewardText: {
    ...theme.font["body-sm"],
    color: theme.color["on-surface-variant"],
  },
  targetTexts: {
    flex: 1,
    gap: theme.primitive["space-4"],
  },
  targetTitle: {
    ...theme.font["card-title"],
    color: theme.color["on-surface"],
  },
  targetKind: {
    ...theme.font.caption,
    color: theme.color["on-surface-variant"],
  },
  durationGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.space.sm,
  },
  durationChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.primitive["space-4"],
    minHeight: theme.target.minSize,
    minWidth: theme.target.minSize * 2,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: cosmicColors.sheet,
  },
  durationChipSelected: {
    borderWidth: theme.focus.ringWidth,
    borderColor: theme.color.action,
    backgroundColor: cosmicColors.track,
  },
  durationLabel: {
    ...theme.font.label,
    color: theme.color["on-surface"],
  },
  inlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
  },
  inlineRowTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.space.sm,
  },
  inlineErrorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    padding: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color.error,
    backgroundColor: cosmicColors.card,
  },
  errorText: {
    ...theme.font.body,
    color: theme.color["on-surface"],
    flex: 1,
  },
  pressed: {
    opacity: theme.motion.opacityPressed,
  },
  // Com movimento reduzido, só a opacidade marca o toque (03-fundamentos.md).
  pressedScale: {
    transform: [{ scale: theme.motion.scalePressed }],
  },
});
