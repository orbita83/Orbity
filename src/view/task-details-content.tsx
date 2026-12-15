import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TaskDetailsActions, TaskDetailsState, TaskMoment } from "../viewmodel/useTaskDetailsViewModel";
import { CategoryTag } from "./components/CategoryTag";
import { OrbitBackground } from "./components/OrbitBackground";
import { GradientSurface } from "./components/GradientSurface";
import { IconTile } from "./components/IconTile";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PrimaryButton } from "./components/PrimaryButton";
import { ScreenHeader } from "./components/ScreenHeader";
import { SecondaryButton } from "./components/SecondaryButton";
import { SkeletonCards } from "./components/SkeletonCards";
import { StrikeText } from "./components/StrikeText";
import { TextButton } from "./components/TextButton";
import { NO_CATEGORY_SYMBOL, getCategoryHue, resolveCategoryDisplay } from "./categoryCopy";
import { TASKS_COPY, formatDuration, formatMomentDay, formatMomentDayLong, formatTasksCopy } from "./tasksCopy";
import { cosmicBorders, cosmicColors, cosmicGradients, themes } from "./theme/tokens";

const theme = themes.cosmic;
/** Ícone de 20 dp (selo de estado). */
const SMALL_ICON = theme.space.md + theme.primitive["space-4"];
/** Ponto e anel da linha do tempo: 12 dp. */
const TIMELINE_DOT = theme.space.sm + theme.primitive["space-4"];

export type TaskDetailsScreenContentProps = TaskDetailsState &
  Pick<TaskDetailsActions, "toggleCompleted"> &
  Partial<Pick<TaskDetailsActions, "reload">> & {
    onBack: () => void;
    onEdit: () => void;
  };

/** Detalhe da tarefa (protótipo 0.4, ODS 1.4), só de apresentação. */
export const TaskDetailsScreenContent = ({
  task,
  categories,
  loading,
  errorKey,
  toggleCompleted,
  reload,
  onBack,
  onEdit,
}: TaskDetailsScreenContentProps) => {
  const insets = useSafeAreaInsets();

  const horizontalContentInsets = {
    paddingLeft: theme.space.md + insets.left,
    paddingRight: theme.space.md + insets.right,
  };
  const horizontalMissingInsets = {
    paddingLeft: theme.space.lg + insets.left,
    paddingRight: theme.space.lg + insets.right,
  };

  if (!task) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <OrbitBackground />
        <ScreenHeader
          title={TASKS_COPY["details.title"]}
          backLabel={TASKS_COPY["details.back"]}
          onBack={onBack}
          insetLeft={insets.left}
          insetRight={insets.right}
        />
        {loading ? (
          <View style={[styles.content, horizontalContentInsets]}>
            <SkeletonCards count={2} accessibilityLabel={TASKS_COPY["details.loading"]} />
          </View>
        ) : errorKey ? (
          <View style={[styles.missing, horizontalMissingInsets]}>
            <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.missingAlert}>
              <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
              <Text allowFontScaling style={[styles.cardTitle, styles.centered]}>
                {TASKS_COPY[errorKey]}
              </Text>
            </View>
            {reload ? (
              <View style={styles.retryAction}>
                <PrimaryButton theme={theme} label={TASKS_COPY["error.retry"]} onPress={() => void reload()} />
              </View>
            ) : null}
          </View>
        ) : (
          <View accessible accessibilityRole="alert" style={[styles.missing, horizontalMissingInsets]}>
            <Text allowFontScaling style={styles.cardTitle}>
              {TASKS_COPY["details.missing.title"]}
            </Text>
            <Text allowFontScaling style={[styles.muted, styles.centered]}>
              {TASKS_COPY["details.missing.message"]}
            </Text>
          </View>
        )}
      </View>
    );
  }

  const category = task.category ? resolveCategoryDisplay(task.category, categories) : undefined;
  const hue = task.category
    ? getCategoryHue(categories.find((item) => item.id === task.category)?.icon ?? task.category)
    : undefined;
  const hasWhen = Boolean(task.start || task.end);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <OrbitBackground />
      <ScreenHeader
        title={TASKS_COPY["details.title"]}
        backLabel={TASKS_COPY["details.back"]}
        onBack={onBack}
        insetLeft={insets.left}
        insetRight={insets.right}
        trailing={<TextButton label={TASKS_COPY["details.edit"]} icon="edit" onPress={onEdit} style={styles.edit} />}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, horizontalContentInsets]}>
        <View style={[styles.summary, task.completed && styles.summaryDone]}>
          <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
          <View style={styles.summaryTop}>
            <IconTile icon={category?.symbol ?? NO_CATEGORY_SYMBOL} hue={hue} size="md" />
            <StatusPill completed={task.completed} />
          </View>
          <View style={styles.summaryText}>
            <StrikeText
              accessibilityRole="header"
              text={task.title}
              struck={task.completed}
              style={[styles.title, task.completed && styles.titleDone]}
            />
            {task.description ? (
              <Text allowFontScaling style={styles.description}>
                {task.description}
              </Text>
            ) : null}
          </View>
          {category ? (
            <CategoryTag label={category.label} symbol={category.symbol} hue={hue} theme={theme} />
          ) : (
            <Text allowFontScaling style={styles.muted}>
              {TASKS_COPY["form.category.empty"]}
            </Text>
          )}
        </View>

        <View style={styles.when}>
          <View style={styles.whenHeader}>
            <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
              {TASKS_COPY["details.when"]}
            </Text>
            {task.durationMinutes ? (
              <View style={styles.duration}>
                <MaterialSymbol name="timer" color={cosmicColors.focus} size={theme.space.md} />
                <Text allowFontScaling style={styles.durationLabel}>
                  {formatDuration(task.durationMinutes)}
                </Text>
              </View>
            ) : null}
          </View>
          {hasWhen ? (
            <View style={styles.timelineRow}>
              <View style={styles.timeline} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <View style={styles.dot} />
                {task.start && task.end ? (
                  <>
                    <View style={styles.line} />
                    <View style={styles.ring} />
                  </>
                ) : null}
              </View>
              <View style={styles.moments}>
                {task.start ? <MomentRow label={TASKS_COPY["details.start"]} moment={task.start} /> : null}
                {task.end ? <MomentRow label={TASKS_COPY["details.end"]} moment={task.end} /> : null}
              </View>
            </View>
          ) : (
            <View style={styles.noDate}>
              <MaterialSymbol
                name="calendar_today"
                color={theme.color["on-surface-variant"]}
                size={theme.navbar.iconSize}
              />
              <Text allowFontScaling style={styles.noDateText}>
                {TASKS_COPY["details.none"]}
              </Text>
              <TextButton label={TASKS_COPY["details.setDate"]} onPress={onEdit} />
            </View>
          )}
        </View>

        {errorKey ? (
          <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.alert}>
            <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
            <Text allowFontScaling style={styles.alertText}>
              {TASKS_COPY[errorKey]}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + theme.space.md,
            paddingLeft: theme.space.md + insets.left,
            paddingRight: theme.space.md + insets.right,
          },
        ]}
      >
        {task.completed ? (
          <SecondaryButton
            label={TASKS_COPY["details.reopen"]}
            icon={<MaterialSymbol name="undo" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />}
            onPress={toggleCompleted}
          />
        ) : (
          <PrimaryButton
            theme={theme}
            label={TASKS_COPY["details.complete"]}
            icon={<MaterialSymbol name="check" color={theme.button.label} size={theme.navbar.iconSize} />}
            onPress={toggleCompleted}
            shine
            shineCalm
          />
        )}
      </View>
    </View>
  );
};

/** Selo Pendente/Concluída: anunciado sem mover o foco quando muda. */
const StatusPill = ({ completed }: { completed: boolean }) => {
  const label = completed ? TASKS_COPY["details.status.done"] : TASKS_COPY["details.status.pending"];
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={[styles.pill, completed && styles.pillDone]}
    >
      {completed ? (
        <View style={[styles.pillMark, styles.pillMarkDone]}>
          <MaterialSymbol
            name="check"
            color={theme.color["on-surface"]}
            size={theme.space.md - theme.focus.ringWidth}
          />
        </View>
      ) : (
        <View style={styles.pillMark} />
      )}
      <Text allowFontScaling style={styles.pillLabel}>
        {label}
      </Text>
    </View>
  );
};

const MomentRow = ({ label, moment }: { label: string; moment: TaskMoment }) => {
  const day = formatMomentDayLong(moment);
  const spoken = moment.time
    ? formatTasksCopy("details.moment.time", { label, day, time: moment.time })
    : formatTasksCopy("details.moment", { label, day });
  return (
    <View accessible accessibilityLabel={spoken} style={styles.moment}>
      <View style={styles.momentText}>
        <Text allowFontScaling style={styles.muted}>
          {label}
        </Text>
        <Text allowFontScaling style={styles.momentDay}>
          {formatMomentDay(moment)}
        </Text>
      </View>
      {moment.time ? (
        <Text allowFontScaling style={styles.momentTime}>
          {moment.time}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  scroll: { flex: 1 },
  content: {
    gap: theme.space.md,
    paddingHorizontal: theme.space.md,
    paddingTop: theme.space.sm,
    paddingBottom: theme.space.lg,
  },
  muted: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  centered: { textAlign: "center" },
  missing: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.primitive["space-4"],
    padding: theme.space.lg,
  },
  missingAlert: {
    alignItems: "center",
    gap: theme.primitive["space-4"],
  },
  retryAction: { alignSelf: "stretch", marginTop: theme.space.sm },
  cardTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  edit: { paddingHorizontal: theme.space.md },
  summary: {
    gap: theme.space.md,
    paddingVertical: theme.space.lg,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    overflow: "hidden",
  },
  summaryDone: { borderColor: theme.color.action },
  summaryTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.space.md,
  },
  summaryText: { gap: theme.space.sm },
  title: { ...theme.font.title, color: theme.color["on-surface"] },
  titleDone: {
    color: theme.color["on-surface-variant"],
  },
  description: { ...theme.font.body, color: theme.color["on-surface-variant"] },
  pill: {
    minHeight: theme.primitive["space-32"],
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    gap: theme.space.sm,
    paddingVertical: theme.primitive["space-4"],
    paddingLeft: theme.space.sm,
    paddingRight: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.navbar.bg,
  },
  pillDone: {
    borderColor: theme.color.action,
    backgroundColor: theme.color["action-subtle"],
  },
  pillMark: {
    width: SMALL_ICON,
    height: SMALL_ICON,
    borderRadius: SMALL_ICON / 2,
    borderWidth: theme.focus.ringWidth,
    borderColor: cosmicColors.focus,
    alignItems: "center",
    justifyContent: "center",
  },
  pillMarkDone: { borderWidth: 0, backgroundColor: theme.color.action },
  pillLabel: {
    ...theme.font.label,
    color: theme.color["on-surface"],
    flexShrink: 1,
  },
  when: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: theme.color["surface-variant"],
  },
  // Com fonte ampliada ou duração longa, o selo desce para a linha de baixo em vez de sair do card.
  whenHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.space.sm,
  },
  duration: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingVertical: theme.primitive["space-4"],
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color["action-subtle"],
  },
  durationLabel: { ...theme.font.label, color: theme.color["on-surface"] },
  timelineRow: { flexDirection: "row", gap: theme.space.md },
  timeline: {
    width: TIMELINE_DOT,
    alignItems: "center",
    // Alinha o ponto e o anel com a linha do dia de cada ponta.
    paddingVertical: theme.space.sm + theme.focus.ringWidth,
  },
  dot: {
    width: TIMELINE_DOT,
    height: TIMELINE_DOT,
    borderRadius: TIMELINE_DOT / 2,
    backgroundColor: cosmicColors.focus,
  },
  line: {
    flex: 1,
    width: theme.focus.ringWidth,
    marginVertical: theme.primitive["space-4"],
    backgroundColor: cosmicBorders.sheet,
  },
  ring: {
    width: TIMELINE_DOT,
    height: TIMELINE_DOT,
    borderRadius: TIMELINE_DOT / 2,
    borderWidth: theme.focus.ringWidth,
    borderColor: cosmicColors.focus,
  },
  moments: { flex: 1, minWidth: 0, gap: theme.space.md },
  moment: { flexDirection: "row", alignItems: "baseline", gap: theme.space.sm },
  momentText: { flex: 1, minWidth: 0 },
  momentDay: { ...theme.font.body, color: theme.color["on-surface"] },
  momentTime: {
    ...theme.font.title,
    color: theme.color["on-surface"],
    fontVariant: ["tabular-nums"],
    textAlign: "right",
  },
  noDate: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: theme.space.sm,
  },
  noDateText: {
    ...theme.font.body,
    color: theme.color["on-surface-variant"],
    flex: 1,
  },
  alert: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  alertText: { ...theme.font.body, color: theme.color["on-surface"], flex: 1 },
  footer: {
    paddingTop: theme.space.md,
    paddingHorizontal: theme.space.md,
    backgroundColor: theme.navbar.bg,
    borderTopWidth: theme.border.widthThin,
    borderTopColor: theme.color["border-subtle"],
    boxShadow: theme.shadow.bar,
  },
});
