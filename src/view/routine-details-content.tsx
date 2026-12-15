import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { RoutineDetailsActions, RoutineDetailsState } from "../viewmodel/useRoutineDetailsViewModel";
import { CheckCircleMark } from "./components/CheckCircle";
import { DeleteConfirmSheet } from "./components/DeleteConfirmSheet";
import { GradientSurface } from "./components/GradientSurface";
import { IconTile } from "./components/IconTile";
import { MaterialSymbol, type MaterialSymbolName } from "./components/MaterialSymbol";
import { EnterTransition } from "./components/EnterTransition";
import { PrimaryButton } from "./components/PrimaryButton";
import { ProgressBar } from "./components/ProgressBar";
import { SafeInputArea } from "./components/SafeInputArea";
import { ScreenHeader } from "./components/ScreenHeader";
import { SkeletonCards } from "./components/SkeletonCards";
import { Snackbar } from "./components/Snackbar";
import { StrikeText } from "./components/StrikeText";
import { TextField } from "./components/TextField";
import { WeekDayDot, WeekDayLabel, weekDayColumnStyle, weekRowStyle, type WeekDayDotState } from "./components/WeekDayDot";
import {
  getRoutineIconSymbol,
  ROUTINES_COPY,
  formatDays,
  formatInactiveRoutineNotice,
  formatRoutineReturn,
  formatRoutineWeekDayLabel,
  formatRoutinesCopy,
  taskCountLabel,
  weekdayShort,
} from "./routinesCopy";
import { getRoutineIconHue } from "./categoryCopy";
import { cosmicBorders, cosmicColors, cosmicGradients, themes } from "./theme/tokens";
import { OrbitBackground } from "./components/OrbitBackground";
import { useReduceMotion } from "./theme/useReduceMotion";

const theme = themes.cosmic;
/** Ícone de 20 dp no quadrado de 32 dp do ✕ de remover tarefa (#584). */
const REMOVE_ICON = theme.space.md + theme.primitive["space-4"];

export type RoutineDetailsScreenContentProps = Omit<
  RoutineDetailsState,
  "inactiveNotice" | "suggestCompleteRoutine" | "week" | "removedTaskNotice" | "keyboardVisible"
> &
  Partial<Pick<RoutineDetailsState, "inactiveNotice" | "suggestCompleteRoutine" | "week" | "removedTaskNotice" | "keyboardVisible">> &
  Omit<
    RoutineDetailsActions,
    "handleBack" | "handleEdit" | "handleDeleted" | "reload" | "dismissInactiveNotice" | "removeTask" | "undoRemoveTask"
  > &
  Partial<Pick<RoutineDetailsActions, "reload" | "dismissInactiveNotice" | "removeTask" | "undoRemoveTask">> & {
    onBack: () => void;
    /** Abre a edição da rotina (RF-0009, UC-0007, #137). */
    onEdit: (id: string) => void;
    /** Exclusão confirmada: volta para a lista, que exclui e oferece "Desfazer". */
    onDeleted: (id: string) => void;
  };

const InfoChip = ({ icon, label }: { icon: MaterialSymbolName; label: string }) => (
  <View style={styles.chip}>
    <MaterialSymbol name={icon} filled color={cosmicColors.focus} size={theme.space.md} />
    <Text allowFontScaling style={styles.chipLabel}>
      {label}
    </Text>
  </View>
);

/** Estado visual de um dia da faixa "Esta semana" (#498, #567). */
function routineWeekDayState(day: RoutineDetailsState["week"][number]): WeekDayDotState {
  // Os dias da rotina ficam dourados com ✓, como os dias estudados da Início; os outros, só com o contorno (#567).
  return day.scheduled || day.completed ? "done" : "unscheduled";
}

/** Detalhe da rotina e confirmação de exclusão (protótipo 3.2 e 3.3, padrão F8). */
export const RoutineDetailsScreenContent = ({
  routine,
  completedCount,
  doneToday,
  week,
  suggestCompleteRoutine = false,
  confirmDeleteVisible,
  inactiveNotice = null,
  removedTaskNotice = null,
  categories,
  keyboardVisible = false,
  loading,
  errorKey,
  toggleTask,
  moveTaskUp,
  removeTask,
  undoRemoveTask,
  completeAll,
  undoAll,
  taskDraft,
  addedTaskTitle,
  addedTaskCount,
  openTaskDraft,
  setTaskDraft,
  submitTaskDraft,
  closeTaskDraft,
  requestDelete,
  cancelDelete,
  reload,
  onBack,
  onEdit,
  onDeleted,
}: RoutineDetailsScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const viewportHeight = useRef(0);
  const sectionTop = useRef(0);
  const draftLayout = useRef<{ y: number; height: number } | null>(null);
  const draftFieldHeight = useRef<number | null>(null);
  // Depois que o teclado abriu uma vez, o rodapé volta esmaecendo em vez de surgir de repente (#583). Com movimento
  // reduzido, volta já no lugar: o EnterTransition remontado ainda não sabe a preferência do sistema.
  const [footerReturns, setFooterReturns] = useState(false);
  if (keyboardVisible && !footerReturns) setFooterReturns(true);
  // Com o teclado aberto ou uma tarefa nova na lista, o campo continua à vista (WCAG 2.4.11). Se o bloco inteiro não
  // couber (paisagem, fonte grande), o campo tem prioridade sobre a confirmação e os botões.
  const revealDraft = () => {
    const viewport = viewportHeight.current;
    if (draftLayout.current === null || draftFieldHeight.current === null || viewport === 0) return;
    const fieldTop = sectionTop.current + draftLayout.current.y;
    const blockEnd = fieldTop + draftLayout.current.height + theme.space.md - viewport;
    const fieldEnd = fieldTop + draftFieldHeight.current - viewport;
    const y = Math.min(blockEnd, Math.max(fieldTop, fieldEnd));
    if (y > 0) scrollRef.current?.scrollTo({ y, animated: !reduceMotion });
  };
  const horizontalContentInsets = {
    paddingLeft: theme.space.md + insets.left,
    paddingRight: theme.space.md + insets.right,
  };
  const horizontalMissingInsets = {
    paddingLeft: theme.space.lg + insets.left,
    paddingRight: theme.space.lg + insets.right,
  };

  // F8, Carregando: esqueleto estrutural dos cards da rotina (05-padroes.md).
  if (!routine && loading) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <OrbitBackground />
        <ScreenHeader
          title={ROUTINES_COPY["details.title"]}
          backLabel={ROUTINES_COPY["details.back"]}
          onBack={onBack}
          insetLeft={insets.left}
          insetRight={insets.right}
        />
        <View style={[styles.content, horizontalContentInsets]}>
          <SkeletonCards accessibilityLabel={ROUTINES_COPY["details.loading"]} />
        </View>
      </View>
    );
  }

  if (!routine) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <OrbitBackground />
        <ScreenHeader
          title={ROUTINES_COPY["details.title"]}
          backLabel={ROUTINES_COPY["details.back"]}
          onBack={onBack}
          insetLeft={insets.left}
          insetRight={insets.right}
        />
        {errorKey ? (
          <View style={[styles.missing, horizontalMissingInsets]}>
            <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.missingAlert}>
              <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
              <Text allowFontScaling style={[styles.cardTitle, styles.centered]}>
                {ROUTINES_COPY[errorKey]}
              </Text>
            </View>
            {/* O botão só relê a rotina: numa falha ao salvar, ele prometeria repetir a gravação (#503). */}
            {reload && errorKey === "error.load" ? (
              <View style={styles.retryAction}>
                <PrimaryButton theme={theme} label={ROUTINES_COPY["error.retry"]} onPress={() => void reload()} />
              </View>
            ) : null}
          </View>
        ) : (
          <View style={[styles.missing, horizontalMissingInsets]}>
            <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
              {ROUTINES_COPY["details.missing.title"]}
            </Text>
            <Text allowFontScaling style={[styles.muted, styles.centered]}>
              {ROUTINES_COPY["details.missing.message"]}
            </Text>
          </View>
        )}
      </View>
    );
  }

  const total = routine.tasks.length;
  const percent = total === 0 ? 0 : (completedCount / total) * 100;
  // ODS 1.3 (protótipo 3.2): contador "1/3" em chip ao lado do título e porcentagem no meio da barra.
  const percentLabel = total === 0 ? null : Math.round(percent);
  const counterLabel = formatRoutinesCopy("details.progress.counter", { done: completedCount, total });
  const progressText =
    percentLabel === null
      ? formatRoutinesCopy("details.progress", { done: completedCount, total })
      : formatRoutinesCopy("details.progress.a11y", { done: completedCount, total, percent: percentLabel });
  // Fora dos dias da rotina, concluir e marcar ficam bloqueados, com o retorno em texto (rotinas.md, R6; botao.md).
  const inactive = !routine.activeToday;
  const currentWeek = week ?? routine.week ?? [];
  const returnText =
    inactive || (doneToday && routine.nextActiveDay !== undefined)
      ? formatRoutineReturn(routine.nextActiveDay)
      : null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <OrbitBackground />
      <ScreenHeader
        title={ROUTINES_COPY["details.title"]}
        backLabel={ROUTINES_COPY["details.back"]}
        onBack={onBack}
        insetLeft={insets.left}
        insetRight={insets.right}
      />
      <SafeInputArea>
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[styles.content, horizontalContentInsets]}
          // Com o teclado aberto, o primeiro toque já adiciona, fecha o campo ou marca uma tarefa.
          keyboardShouldPersistTaps="handled"
          onLayout={(event) => {
            viewportHeight.current = event.nativeEvent.layout.height;
            revealDraft();
          }}
        >
          <View style={styles.summary}>
            <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
            <View style={styles.summaryRow}>
              <IconTile icon={getRoutineIconSymbol(routine.icon, categories)} hue={getRoutineIconHue(routine.icon, categories)} />
              <View style={styles.summaryText}>
                <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
                  {routine.title}
                </Text>
                {routine.description ? (
                  <Text allowFontScaling style={styles.muted}>
                    {routine.description}
                  </Text>
                ) : null}
              </View>
              {/* A edição reaproveita o formulário de Nova rotina (#137); vale em qualquer dia. */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={ROUTINES_COPY["details.edit"]}
                accessibilityHint={ROUTINES_COPY["details.edit.hint"]}
                onPress={() => onEdit(routine.id)}
                style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
              >
                <MaterialSymbol name="edit" color={theme.color["on-surface"]} size={theme.space.md} />
                <Text allowFontScaling style={styles.editLabel}>
                  {ROUTINES_COPY["details.edit"]}
                </Text>
              </Pressable>
            </View>
            <View style={styles.chips}>
              <InfoChip icon="calendar_today" label={formatDays(routine.days)} />
              {routine.timeLabel ? <InfoChip icon="schedule" label={routine.timeLabel} /> : null}
            </View>
            {currentWeek.length > 0 ? (
              <View style={styles.weekSection}>
                <Text accessibilityRole="header" allowFontScaling style={styles.weekTitle}>
                  {ROUTINES_COPY["details.week.title"]}
                </Text>
                <View style={styles.weekRow}>
                  {currentWeek.map((day) => (
                    // Dias fixos, sem a flutuação da Tela Inicial, com o mesmo visual dourado (#567).
                    <View
                      key={day.date.toString()}
                      accessible
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: day.completed, disabled: true }}
                      accessibilityLabel={formatRoutineWeekDayLabel(day)}
                      style={styles.weekDay}
                    >
                      <WeekDayLabel
                        label={day.isToday ? ROUTINES_COPY["details.week.today"] : weekdayShort(day.weekday)}
                        isToday={day.isToday}
                      />
                      <WeekDayDot state={routineWeekDayState(day)} />
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>

          <View
            style={styles.section}
            onLayout={(event) => {
              sectionTop.current = event.nativeEvent.layout.y;
            }}
          >
            <View style={styles.sectionHeading}>
              <Text accessibilityRole="header" allowFontScaling style={styles.sectionTitle}>
                {ROUTINES_COPY["details.tasks"]}
              </Text>
              <View style={styles.counterChip}>
                <Text allowFontScaling style={styles.counter}>
                  {counterLabel}
                </Text>
              </View>
            </View>
            <ProgressBar
              now={completedCount}
              max={total}
              accessibilityLabel={ROUTINES_COPY["details.progress.label"]}
              valueText={progressText}
              centerLabel={
                percentLabel === null ? undefined : formatRoutinesCopy("details.progress.percent", { percent: percentLabel })
              }
            />

            {routine.tasks.map((task, index) => (
              <View key={task.id} style={styles.task}>
                <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={formatRoutinesCopy(index === 0 ? "task.first" : "task.moveUp", { name: task.title })}
                  disabled={index === 0}
                  accessibilityState={{ disabled: index === 0 }}
                  onPress={() => moveTaskUp(index)}
                  style={styles.handle}
                >
                  <MaterialSymbol
                    name="arrow_upward"
                    color={index === 0 ? cosmicColors.inactive : theme.color["on-surface-variant"]}
                    size={theme.navbar.iconSize}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel={formatRoutinesCopy(task.done ? "task.uncomplete" : "task.complete", { name: task.title })}
                  accessibilityHint={inactive ? ROUTINES_COPY["inactive.hint"] : undefined}
                  accessibilityState={{ checked: task.done }}
                  aria-checked={task.done}
                  onPress={() => toggleTask(task.id)}
                  style={({ pressed }) => [styles.taskToggle, pressed && styles.pressed]}
                >
                  <CheckCircleMark checked={task.done} inactive={inactive} />
                  <View style={styles.taskTitleBox}>
                    <StrikeText text={task.title} struck={task.done} style={[styles.taskTitle, task.done && styles.taskDone]} />
                  </View>
                </Pressable>
                {/* #584: tira só esta tarefa, em qualquer dia, com "Desfazer" no aviso. */}
                {removeTask ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={formatRoutinesCopy("task.remove", { name: task.title })}
                    onPress={() => removeTask(task.id)}
                    style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
                  >
                    <View style={styles.removeBox}>
                      <MaterialSymbol name="close" color={theme.color["on-surface"]} size={REMOVE_ICON} />
                    </View>
                  </Pressable>
                ) : null}
              </View>
            ))}

            {total === 0 ? (
              <Text allowFontScaling style={styles.muted}>
                {ROUTINES_COPY["details.tasks.empty"]}
              </Text>
            ) : null}
            {errorKey ? (
              <View style={styles.errorCard}>
                <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.alert}>
                  <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
                  <Text allowFontScaling style={styles.alertText}>
                    {ROUTINES_COPY[errorKey]}
                  </Text>
                </View>
                {reload && errorKey === "error.load" ? (
                  <PrimaryButton theme={theme} label={ROUTINES_COPY["error.retry"]} onPress={() => void reload()} />
                ) : null}
              </View>
            ) : null}

            {/* #504: a tarefa nova entra aqui mesmo, sem abrir a edição; vale em qualquer dia. */}
            {taskDraft === null ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={ROUTINES_COPY["details.tasks.add"]}
                onPress={openTaskDraft}
                style={({ pressed }) => [styles.edit, styles.addTask, pressed && styles.pressed]}
              >
                <MaterialSymbol name="add" color={theme.color["on-surface"]} size={theme.space.md} />
                <Text allowFontScaling style={styles.editLabel}>
                  {ROUTINES_COPY["details.tasks.add"]}
                </Text>
              </Pressable>
            ) : (
              <View
                style={styles.draft}
                onLayout={(event) => {
                  draftLayout.current = event.nativeEvent.layout;
                  revealDraft();
                }}
              >
                <View
                  onLayout={(event) => {
                    draftFieldHeight.current = event.nativeEvent.layout.height;
                    revealDraft();
                  }}
                >
                  <TextField
                    label={ROUTINES_COPY["details.tasks.draft"]}
                    value={taskDraft}
                    onChangeText={setTaskDraft}
                    onSubmitEditing={submitTaskDraft}
                    submitBehavior="submit"
                    autoFocus
                  />
                </View>
                {addedTaskTitle !== null ? (
                  // A chave recria o aviso a cada inclusão: o leitor de tela anuncia também um nome repetido (ACE-15).
                  <Text key={addedTaskCount} accessibilityLiveRegion="polite" allowFontScaling style={styles.muted}>
                    {formatRoutinesCopy("details.tasks.draft.added", { name: addedTaskTitle })}
                  </Text>
                ) : null}
                <View style={styles.draftActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={ROUTINES_COPY["details.tasks.draft.addLabel"]}
                    disabled={taskDraft.trim() === ""}
                    accessibilityState={{ disabled: taskDraft.trim() === "" }}
                    onPress={submitTaskDraft}
                    style={({ pressed }) => [styles.edit, taskDraft.trim() === "" && styles.disabled, pressed && styles.pressed]}
                  >
                    <MaterialSymbol name="add" color={theme.color["on-surface"]} size={theme.space.md} />
                    <Text allowFontScaling style={styles.editLabel}>
                      {ROUTINES_COPY["details.tasks.draft.add"]}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={ROUTINES_COPY["details.tasks.draft.closeLabel"]}
                    onPress={() => {
                      draftLayout.current = null;
                      draftFieldHeight.current = null;
                      closeTaskDraft();
                    }}
                    style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
                  >
                    <Text allowFontScaling style={styles.editLabel}>
                      {ROUTINES_COPY["details.tasks.draft.close"]}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {doneToday ? (
              <EnterTransition variant="fade">
                <View accessible accessibilityRole="text" accessibilityLiveRegion="polite" style={styles.celebration}>
                  <MaterialSymbol name="auto_awesome" filled color={cosmicColors.focus} size={theme.navbar.iconSize} />
                  <Text allowFontScaling style={styles.celebrationText}>
                    {ROUTINES_COPY["details.allDone"]}
                  </Text>
                </View>
              </EnterTransition>
            ) : suggestCompleteRoutine ? (
              <EnterTransition variant="fade">
                <View style={styles.suggestBanner}>
                  <View style={styles.suggestHeader}>
                    <MaterialSymbol name="auto_awesome" filled color={cosmicColors.focus} size={theme.navbar.iconSize} />
                    <Text accessibilityLiveRegion="polite" allowFontScaling style={styles.celebrationText}>
                      {ROUTINES_COPY["details.suggestComplete.message"]}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={ROUTINES_COPY["details.suggestComplete.action"]}
                    onPress={completeAll}
                    style={({ pressed }) => [styles.suggestAction, pressed && styles.pressed]}
                  >
                    <MaterialSymbol name="check" color={theme.color["on-surface"]} size={theme.space.md} />
                    <Text allowFontScaling style={styles.editLabel}>
                      {ROUTINES_COPY["details.suggestComplete.action"]}
                    </Text>
                  </Pressable>
                </View>
              </EnterTransition>
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ROUTINES_COPY["details.delete"]}
            onPress={requestDelete}
            style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
          >
            <MaterialSymbol name="delete_outline" color={theme.color.error} size={theme.navbar.iconSize} />
            <Text allowFontScaling style={styles.deleteLabel}>
              {ROUTINES_COPY["details.delete"]}
            </Text>
          </Pressable>
        </ScrollView>

        {inactiveNotice || removedTaskNotice ? (
          <View
            style={[
              styles.snackbar,
              {
                paddingLeft: theme.space.md + insets.left,
                paddingRight: theme.space.md + insets.right,
              },
            ]}
          >
            {removedTaskNotice ? (
              // A chave recria o aviso a cada remoção: o leitor de tela anuncia também um nome repetido (ACE-15).
              <Snackbar
                key={removedTaskNotice.nonce}
                icon="delete_outline"
                message={formatRoutinesCopy(removedTaskNotice.emptied ? "details.tasks.removedLast" : "details.tasks.removed", {
                  name: removedTaskNotice.title,
                })}
                actionLabel={ROUTINES_COPY["details.tasks.removed.undo"]}
                onAction={undoRemoveTask}
              />
            ) : null}
            {inactiveNotice ? (
              <Snackbar
                icon="calendar_today"
                message={formatInactiveRoutineNotice(inactiveNotice.days, inactiveNotice.nextActiveDay)}
              />
            ) : null}
          </View>
        ) : null}

        {/* Com o teclado aberto, o rodapé subiria junto e ficaria sobre ele; some até o teclado fechar (#583). */}
        {keyboardVisible ? null : (
          <EnterTransition variant="fade" animate={footerReturns && !reduceMotion}>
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
              {returnText ? (
                <Text allowFontScaling style={[styles.muted, styles.centered]}>
                  {returnText}
                </Text>
              ) : null}
              {doneToday ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={ROUTINES_COPY["details.undoAll"]}
                  accessibilityHint={inactive ? ROUTINES_COPY["inactive.hint"] : undefined}
                  onPress={undoAll}
                  style={({ pressed }) => [styles.secondary, inactive && styles.secondaryInactive, pressed && styles.pressed]}
                >
                  <MaterialSymbol
                    name="undo"
                    color={inactive ? theme.color["on-surface-variant"] : theme.color["on-surface"]}
                    size={theme.navbar.iconSize}
                  />
                  <Text allowFontScaling style={[styles.secondaryLabel, inactive && styles.secondaryLabelInactive]}>
                    {ROUTINES_COPY["details.undoAll"]}
                  </Text>
                </Pressable>
              ) : (
                <PrimaryButton
                  theme={theme}
                  label={ROUTINES_COPY["details.completeAll"]}
                  accessibilityHint={inactive ? ROUTINES_COPY["inactive.hint"] : undefined}
                  icon={
                    <MaterialSymbol
                      name="check"
                      color={inactive ? theme.button.labelDisabled : theme.button.label}
                      size={theme.navbar.iconSize}
                    />
                  }
                  onPress={completeAll}
                  inactive={inactive}
                  shine
                  shineCalm
                />
              )}
            </View>
          </EnterTransition>
        )}
      </SafeInputArea>

      <DeleteConfirmSheet
        visible={confirmDeleteVisible}
        title={ROUTINES_COPY["sheet.title.one"]}
        message={
          total === 0
            ? ROUTINES_COPY["sheet.message.none"]
            : total === 1
              ? ROUTINES_COPY["sheet.message.one"]
              : formatRoutinesCopy("sheet.message.other", { n: total })
        }
        items={[
          {
            key: routine.id,
            title: routine.title,
            detail: taskCountLabel(total),
            icon: getRoutineIconSymbol(routine.icon, categories),
            hue: getRoutineIconHue(routine.icon, categories),
          },
        ]}
        itemsLabel={ROUTINES_COPY["sheet.items"]}
        cancelLabel={ROUTINES_COPY["sheet.cancel"]}
        confirmLabel={ROUTINES_COPY["sheet.confirm"]}
        onCancel={cancelDelete}
        onConfirm={() => {
          cancelDelete();
          onDeleted(routine.id);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  scroll: { flex: 1 },
  content: { gap: theme.space.lg, paddingHorizontal: theme.space.md, paddingTop: theme.space.sm, paddingBottom: theme.space.lg },
  muted: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  centered: { textAlign: "center" },
  missing: { flex: 1, alignItems: "center", justifyContent: "center", gap: theme.primitive["space-4"], padding: theme.space.lg },
  summary: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: cosmicColors.card,
    overflow: "hidden",
  },
  summaryRow: { flexDirection: "row", alignItems: "flex-start", gap: theme.space.md },
  summaryText: { flex: 1, minWidth: 0, gap: theme.primitive["space-4"] },
  cardTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  edit: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    // Contorno de controle (#284): ≥ 3:1 contra o próprio fundo, o card e o `navbar.bg`.
    borderColor: theme.color["border-control"],
    backgroundColor: theme.color["action-subtle"],
  },
  addTask: { alignSelf: "flex-start" },
  draft: { gap: theme.space.sm },
  draftActions: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
  editLabel: { ...theme.font.label, color: theme.color["on-surface"] },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingVertical: theme.primitive["space-4"],
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.navbar.bg,
  },
  chipLabel: { ...theme.font.label, color: theme.color["on-surface"] },
  weekSection: { gap: theme.space.sm },
  weekTitle: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  weekRow: weekRowStyle,
  weekDay: weekDayColumnStyle,
  section: { gap: theme.space.sm },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: theme.space.sm },
  counterChip: {
    borderWidth: theme.border.widthThin,
    borderColor: theme.color.action,
    backgroundColor: theme.progress.track,
    borderRadius: theme.radius.md,
    paddingVertical: theme.primitive["space-4"],
    paddingHorizontal: theme.space.sm,
  },
  sectionTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  counter: { ...theme.font.label, color: theme.color["on-surface"] },
  task: {
    flexDirection: "row",
    alignItems: "center",
    padding: theme.primitive["space-4"],
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: cosmicColors.card,
    overflow: "hidden",
  },
  handle: { width: theme.target.minSize, height: theme.target.minSize, alignItems: "center", justifyContent: "center", borderRadius: theme.radius.md },
  taskToggle: {
    flex: 1,
    minWidth: 0,
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: theme.radius.md,
  },
  taskTitleBox: { flex: 1, minWidth: 0, paddingRight: theme.space.sm },
  // Alvo de 48 dp, a 8 dp do toque que marca a tarefa (MOB-2); o desenho é um quadrado menor, de 32 dp (#584).
  remove: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    marginLeft: theme.space.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  // Contorno de controle (#284): ≥ 3:1 contra o card e o próprio fundo.
  removeBox: {
    width: theme.primitive["space-32"],
    height: theme.primitive["space-32"],
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.color["action-subtle"],
  },
  taskTitle: { ...theme.font.body, color: theme.color["on-surface"] },
  taskDone: { color: theme.color["on-surface-variant"] },
  celebration: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color.action,
    backgroundColor: theme.color["action-subtle"],
  },
  celebrationText: { ...theme.font.label, color: theme.color["on-surface"], flex: 1 },
  suggestBanner: {
    gap: theme.space.sm,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color.action,
    backgroundColor: theme.color["action-subtle"],
  },
  suggestHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
  },
  suggestAction: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.navbar.bg,
  },
  delete: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
  },
  deleteLabel: { ...theme.font.label, color: theme.color["on-surface"] },
  disabled: { opacity: theme.button.opacityDisabled },
  pressed: { opacity: theme.motion.opacityPressed },
  missingAlert: { alignItems: "center", gap: theme.primitive["space-4"] },
  retryAction: { alignSelf: "stretch", marginTop: theme.space.sm },
  errorCard: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
  },
  footer: {
    gap: theme.space.sm,
    paddingTop: theme.space.md,
    paddingHorizontal: theme.space.md,
    backgroundColor: theme.navbar.bg,
    borderTopWidth: theme.border.widthThin,
    borderTopColor: theme.color["border-subtle"],
    boxShadow: theme.shadow.bar,
  },
  secondary: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    // Contorno de controle (#284): ≥ 3:1 contra o próprio fundo e o rodapé em `navbar.bg`.
    borderColor: theme.color["border-control"],
    // Explícito: sem valor, o Android mantém o tracejado do estado anterior (#462).
    borderStyle: "solid",
    backgroundColor: theme.color["action-subtle"],
  },
  secondaryLabel: { ...theme.font.label, color: theme.color["on-surface"] },
  // Fora do dia o botão continua acionável: usa contorno tracejado e texto secundário sólido (7,80:1 / 3,46:1) em vez de opacidade reduzida.
  secondaryInactive: { borderStyle: "dashed" },
  secondaryLabelInactive: { color: theme.color["on-surface-variant"] },
  // Erro com ícone em color.error e texto em color.on-surface (05-padroes.md; WCAG 1.4.1).
  alert: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  alertText: { ...theme.font.label, color: theme.color["on-surface"], flex: 1 },
  snackbar: { gap: theme.space.sm, paddingHorizontal: theme.space.md, paddingBottom: theme.space.sm },
});
