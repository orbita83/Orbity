import type { FocusWorld } from "@/viewmodel/useCosmosViewModel";
import { FocusWorldPlanet } from "./FocusWorldPlanet";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { EdgeInsets } from "react-native-safe-area-context";
import {
  CYCLES_BEFORE_LONG_BREAK,
  type FocusErrorKey,
  type FocusNoticeKey,
  type FocusSession,
  type FocusSessionState,
} from "../../viewmodel/useFocusSessionViewModel";
import { FOCUS_COPY, formatFocusCopy, nextPhaseCtaLabel } from "../focusCopy";
import {
  cosmicBorders,
  cosmicColors,
  themes,
} from "../theme/tokens";
import { ChargeBar } from "./ChargeBar";
import { MaterialSymbol } from "./MaterialSymbol";
import { PlanetStreakView } from "./PlanetStreakView";
import { PrimaryButton } from "./PrimaryButton";

const theme = themes.cosmic;
const HERO_PLANET_WIDTH_RATIO = 0.72;
const HERO_PLANET_HEIGHT_RATIO = 0.36;
const HERO_PLANET_MAX_SIZE = theme.size.dialogIcon * 3;
const HERO_WORLD_HEIGHT_RATIO = 0.42;
const HERO_WORLD_MAX_SIZE = theme.size.dialogIcon * 4;
const PROGRESS_MAX_WIDTH = theme.size.dialogIcon * 3.5;

export type FocusSessionStageProps = {
  readonly activeSession: FocusSession;
  readonly streakDays: number;
  readonly timerLabel: string;
  readonly cycleCompleted: boolean;
  readonly phaseProgress: number;
  readonly planetFocusStage: FocusSessionState["planetFocusStage"];
  readonly totalFocusedMinutes: number;
  readonly sessionStateSummary: string;
  readonly permissionNoticeKey: FocusNoticeKey | null;
  readonly keepAwakeNoticeVisible: boolean;
  readonly errorKey: FocusErrorKey | null;
  readonly submitting: boolean;
  readonly world?: FocusWorld;
    readonly reduceMotion: boolean;
  /** Tela fora de foco: o planeta 3D pausa sem desmontar (#610). */
  readonly planetPaused?: boolean;
  readonly containerWidth: number;
  readonly containerHeight: number;
  readonly insets: EdgeInsets;
  readonly onPause: () => Promise<void>;
  readonly onResume: () => Promise<void>;
  readonly onAdvanceCycle: () => Promise<void>;
  readonly onRequestEnd: () => void;
  readonly onDismissPermissionNotice: () => void;
  readonly onDismissKeepAwakeNotice: () => void;
};

type StageNoticeProps = {
  readonly testID: string;
  readonly message: string;
  readonly reduceMotion: boolean;
  readonly onDismiss: () => void;
};

/**
 * Aviso discreto do palco: informa sem bloquear os controles da sessão. Aparece depois de uma
 * resposta do sistema, então é anunciado sem mover o foco (ACE-15).
 */
const StageNotice = ({ testID, message, reduceMotion, onDismiss }: StageNoticeProps) => (
  <View testID={testID} style={styles.noticeCard} accessibilityLiveRegion="polite">
    <View style={styles.inlineRowTop}>
      <MaterialSymbol
        name="info"
        color={cosmicColors.focus}
        size={theme.navbar.iconSize}
      />
      <Text allowFontScaling style={styles.noticeText}>
        {message}
      </Text>
    </View>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={FOCUS_COPY["notice.dismiss"]}
      onPress={onDismiss}
      style={({ pressed }) => [
        styles.noticeDismissButton,
        pressed && styles.pressedOpacity,
        pressed && !reduceMotion && styles.pressedScale,
      ]}
    >
      <Text allowFontScaling style={styles.noticeDismissLabel}>
        {FOCUS_COPY["notice.dismiss"]}
      </Text>
    </Pressable>
  </View>
);

/**
 * Palco imersivo da sessão ativa do Modo Foco (RF-0019, RN-0001, RN-0006, EC-0007).
 * Prioriza o planeta procedural e o cronômetro sobre o céu cósmico, mantendo os controles
 * ancorados na estação inferior (zona do polegar) com feedback isolado e tokens do ODS.
 */
export const FocusSessionStage = ({
  activeSession,
  world,
  streakDays,
  timerLabel,
  cycleCompleted,
  phaseProgress,
  planetFocusStage,
  totalFocusedMinutes,
  sessionStateSummary,
  permissionNoticeKey,
  keepAwakeNoticeVisible,
  errorKey,
  submitting,
  reduceMotion,
  planetPaused = false,
  containerWidth,
  containerHeight,
  insets,
  onPause,
  onResume,
  onAdvanceCycle,
  onRequestEnd,
  onDismissPermissionNotice,
  onDismissKeepAwakeNotice,
}: FocusSessionStageProps) => {
  const [toggleButtonFocused, setToggleButtonFocused] = useState(false);
  const [endButtonFocused, setEndButtonFocused] = useState(false);

  const heroPlanetSize = Math.min(
    containerWidth * HERO_PLANET_WIDTH_RATIO,
    containerHeight * HERO_PLANET_HEIGHT_RATIO,
    HERO_PLANET_MAX_SIZE,
  );
  const heroWorldSize = Math.min(
    containerWidth - theme.space.md * 2,
    containerHeight * HERO_WORLD_HEIGHT_RATIO,
    HERO_WORLD_MAX_SIZE,
  );
  const progressPercent = Math.round(phaseProgress * 100);
  const isRunning = activeSession.status === "running";
  const isPaused = !cycleCompleted && activeSession.status === "paused";
  const dockBottomPadding = Math.max(insets.bottom, theme.space.lg);
  const horizontalInsetStyle = {
    paddingLeft: theme.space.md + insets.left,
    paddingRight: theme.space.md + insets.right,
  };

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.stageContent, horizontalInsetStyle]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View
          testID="focus-session-status-a11y"
          accessible
          accessibilityLabel={sessionStateSummary}
          style={styles.srOnly}
        />

        {permissionNoticeKey === "notice.permission" ? (
          <StageNotice
            testID="focus-permission-notice"
            message={FOCUS_COPY["notice.permission"]}
            reduceMotion={reduceMotion}
            onDismiss={onDismissPermissionNotice}
          />
        ) : null}

        {keepAwakeNoticeVisible ? (
          <StageNotice
            testID="focus-keep-awake-notice"
            message={FOCUS_COPY["notice.keepAwake"]}
            reduceMotion={reduceMotion}
            onDismiss={onDismissKeepAwakeNotice}
          />
        ) : null}

        <View
          testID="focus-linked-target-pill"
          accessible
          accessibilityLabel={`${FOCUS_COPY["session.linkedTo"]}: ${activeSession.targetTitle}`}
          style={styles.targetPill}
        >
          <MaterialSymbol
            name={
              activeSession.targetKind === "routine"
                ? "autorenew"
                : "assignment"
            }
            filled
            color={cosmicColors.focus}
            size={theme.space.md}
          />
          <Text allowFontScaling style={styles.targetPillText}>
            {activeSession.targetTitle}
          </Text>
        </View>

        <View style={styles.planetHero}>
          {heroWorldSize > 0 && world ? <FocusWorldPlanet world={world} size={heroWorldSize} progress={activeSession.phase === "focus" ? phaseProgress : 1} running={isRunning} reduceMotion={reduceMotion} paused={planetPaused} /> : heroPlanetSize > 0 ? (
            <PlanetStreakView
              days={streakDays}
              size={heroPlanetSize}
              focusActive
              focusStage={planetFocusStage}
              showStreakText={false}
              reduceMotion={reduceMotion}
            />
          ) : null}
        </View>

        <View style={styles.timerSection}>
          <Text
            testID="focus-timer-display"
            accessibilityRole="timer"
            accessibilityLabel={`${FOCUS_COPY["session.timerA11y"]}: ${timerLabel}`}
            allowFontScaling
            style={styles.timerDisplay}
          >
            {timerLabel}
          </Text>

          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={FOCUS_COPY["session.progressLabel"]}
            accessibilityValue={{
              min: 0,
              max: 100,
              now: progressPercent,
              text: formatFocusCopy("session.progressValue", {
                percent: progressPercent,
              }),
            }}
            style={styles.progressTrack}
          >
            <ChargeBar
              progress={phaseProgress}
              running={isRunning && !cycleCompleted}
              reduceMotion={reduceMotion}
            />
          </View>

          {/* Espaço fixo para o aviso: pausar, retomar ou concluir não empurra o resto da tela. */}
          <View testID="focus-status-slot" style={styles.statusSlot}>

          {cycleCompleted ? (
            <View
              testID="focus-cycle-completed-banner"
              style={styles.completedHintRow}
            >
              <MaterialSymbol
                name="auto_awesome"
                filled
                color={cosmicColors.unlocked}
                size={theme.space.md}
              />
              <Text allowFontScaling style={styles.completedHintText}>
                {FOCUS_COPY["session.completedBanner"]}
              </Text>
            </View>
          ) : isPaused ? (
            <View testID="focus-paused-hint" style={styles.pausedHintRow}>
              <MaterialSymbol
                name="pause"
                filled
                color={cosmicColors.focus}
                size={theme.space.md}
              />
              <Text allowFontScaling style={styles.pausedHintText}>
                {FOCUS_COPY["session.pausedHint"]}
              </Text>
            </View>
          ) : null}
          </View>

          <Text allowFontScaling style={styles.focusedSummary}>
            {formatFocusCopy("session.focusedSoFar", {
              minutes: totalFocusedMinutes,
            })}
          </Text>
        </View>

        {errorKey === "error.action" ? (
          <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.inlineErrorBox}>
            <MaterialSymbol
              name="error"
              color={theme.color.error}
              size={theme.navbar.iconSize}
            />
            <Text allowFontScaling style={styles.errorText}>
              {FOCUS_COPY["error.action"]}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View
        testID="focus-controls-dock"
        style={[
          styles.controlsDock,
          horizontalInsetStyle,
          { paddingBottom: dockBottomPadding },
        ]}
      >
        <View
          style={[
            styles.controlsRow,
            !cycleCompleted && styles.controlsRowCentered,
          ]}
        >
          {cycleCompleted ? (
            <View style={styles.primaryControlSlot}>
              <PrimaryButton
                theme={theme}
                label={nextPhaseCtaLabel(
                  activeSession.phase,
                  activeSession.completedFocusCycles,
                  CYCLES_BEFORE_LONG_BREAK,
                )}
                icon={
                  <MaterialSymbol
                    name="skip_next"
                    filled
                    color={theme.button.label}
                    size={theme.navbar.iconSize}
                  />
                }
                disabled={submitting}
                onPress={() => void onAdvanceCycle()}
              />
            </View>
          ) : (
            <View
              style={[
                styles.toggleButtonFocusContainer,
                toggleButtonFocused &&
                  styles.toggleButtonFocusContainerFocused,
              ]}
            >
              <Pressable
                testID="focus-toggle-button"
                accessibilityRole="button"
                accessibilityLabel={
                  isRunning
                    ? FOCUS_COPY["controls.pause"]
                    : FOCUS_COPY["controls.resume"]
                }
                accessibilityState={{ disabled: submitting }}
                disabled={submitting}
                onPress={() => void (isRunning ? onPause() : onResume())}
                onFocus={() => setToggleButtonFocused(true)}
                onBlur={() => setToggleButtonFocused(false)}
                style={({ pressed }) => [
                  styles.primarySquareButton,
                  pressed && styles.pressedOpacity,
                  pressed && !reduceMotion && styles.pressedScale,
                ]}
              >
                <MaterialSymbol
                  name={isRunning ? "pause" : "play_arrow"}
                  filled
                  color={theme.button.label}
                  size={theme.navbar.iconSize}
                />
              </Pressable>
            </View>
          )}

          <View
            style={[
              styles.endButtonFocusContainer,
              endButtonFocused && styles.endButtonFocusContainerFocused,
            ]}
          >
            <Pressable
              testID="focus-end-button"
              accessibilityRole="button"
              accessibilityLabel={FOCUS_COPY["controls.end"]}
              accessibilityState={{ disabled: submitting }}
              disabled={submitting}
              onPress={onRequestEnd}
              onFocus={() => setEndButtonFocused(true)}
              onBlur={() => setEndButtonFocused(false)}
              style={({ pressed }) => [
                styles.endSquareButton,
                pressed && styles.pressedOpacity,
                pressed && !reduceMotion && styles.pressedScale,
              ]}
            >
              <MaterialSymbol
                name="stop"
                filled
                color={theme.color["on-surface"]}
                size={theme.navbar.iconSize}
              />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  stageContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "space-evenly",
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.md,
    gap: theme.space.md,
  },
  srOnly: {
    position: "absolute",
    width: theme.border.widthThin,
    height: theme.border.widthThin,
    opacity: 0,
    overflow: "hidden",
  },
  noticeCard: {
    width: "100%",
    backgroundColor: cosmicColors.card,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    borderRadius: theme.radius.lg,
    padding: theme.space.md,
    gap: theme.space.sm,
  },
  inlineRowTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.space.sm,
  },
  noticeText: {
    ...theme.font["body-sm"],
    color: theme.color["on-surface"],
    flex: 1,
  },
  noticeDismissButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: theme.target.minSize,
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: cosmicColors.sheet,
  },
  noticeDismissLabel: {
    ...theme.font.label,
    color: theme.color["on-surface"],
  },
  targetPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
    maxWidth: "100%",
    paddingVertical: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.xl,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: cosmicColors.sheet,
  },
  targetPillText: {
    ...theme.font["body-sm"],
    color: theme.color["on-surface"],
    flexShrink: 1,
  },
  planetHero: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: theme.space.sm,
  },
  timerSection: {
    width: "100%",
    alignItems: "center",
    gap: theme.space.sm,
  },
  timerDisplay: {
    ...theme.font.streak,
    fontVariant: ["tabular-nums"],
    color: theme.color["on-surface"],
    textAlign: "center",
  },
  progressTrack: {
    width: "100%",
    maxWidth: PROGRESS_MAX_WIDTH,
  },
  statusSlot: {
    minHeight: theme.primitive["space-32"],
    alignItems: "center",
    justifyContent: "center",
  },
  completedHintRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.primitive["space-4"],
    borderRadius: theme.radius.xl,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicColors.unlocked,
    backgroundColor: cosmicColors.card,
  },
  completedHintText: {
    ...theme.font["body-sm"],
    color: theme.color["on-surface"],
    textAlign: "center",
    flexShrink: 1,
  },
  pausedHintRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.primitive["space-4"],
  },
  pausedHintText: {
    ...theme.font["body-sm"],
    color: cosmicColors.focus,
    textAlign: "center",
    flexShrink: 1,
  },
  focusedSummary: {
    ...theme.font["body-sm"],
    color: theme.color["on-surface-variant"],
    textAlign: "center",
  },
  inlineErrorBox: {
    width: "100%",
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
  controlsDock: {
    width: "100%",
    paddingTop: theme.space.sm,
    paddingHorizontal: theme.space.md,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
  },
  controlsRowCentered: {
    justifyContent: "center",
  },
  primaryControlSlot: {
    flex: 1,
  },
  toggleButtonFocusContainer: {
    borderColor: theme.button.focusColor,
    borderRadius:
      theme.radius.md + theme.button.focusOffset + theme.button.focusWidth,
    borderWidth: 0,
    padding: theme.button.focusOffset + theme.button.focusWidth,
  },
  toggleButtonFocusContainerFocused: {
    borderWidth: theme.button.focusWidth,
    padding: theme.button.focusOffset,
  },
  primarySquareButton: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    backgroundColor: theme.button.bg,
    boxShadow: theme.button.shadow,
  },
  endButtonFocusContainer: {
    borderColor: theme.color.focus,
    borderRadius:
      theme.radius.md + theme.focus.ringOffset + theme.focus.ringWidth,
    borderWidth: 0,
    padding: theme.focus.ringOffset + theme.focus.ringWidth,
  },
  endButtonFocusContainerFocused: {
    borderWidth: theme.focus.ringWidth,
    padding: theme.focus.ringOffset,
  },
  endSquareButton: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: cosmicColors.sheet,
  },
  pressedOpacity: {
    opacity: theme.motion.opacityPressed,
  },
  pressedScale: {
    transform: [{ scale: theme.motion.scalePressed }],
  },
});
