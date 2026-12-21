import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatMinutes, PICKER_FIRST_HOUR, QUARTERS } from "../viewmodel/useNewTaskViewModel";
import type { NewRoutineActions, NewRoutineState } from "../viewmodel/useNewRoutineViewModel";
import { ROUTINE_ICONS } from "../viewmodel/useRoutinesViewModel";
import { getRoutineIconHue } from "./categoryCopy";
import { CategoryChooser, type CategoryChoice } from "./components/CategoryChooser";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { EnterTransition } from "./components/EnterTransition";
import { FormCard } from "./components/FormCard";
import { HeroTitleField } from "./components/HeroTitleField";
import { IconTile } from "./components/IconTile";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PrimaryButton } from "./components/PrimaryButton";
import { SafeInputArea } from "./components/SafeInputArea";
import { ScreenHeader } from "./components/ScreenHeader";
import { SkeletonCards } from "./components/SkeletonCards";
import { SuccessDialog } from "./components/SuccessDialog";
import { TextButton } from "./components/TextButton";
import { TimeGridDialog, type TimeGridOption } from "./components/TimeGridDialog";
import {
  DAY_PRESETS,
  ROUTINES_COPY,
  ROUTINE_STEP_SUGGESTIONS,
  formatFormDays,
  formatRoutinesCopy,
  getRoutineIconLabel,
  getRoutineIconSymbol,
  stepCountLabel,
  weekdayLetter,
  weekdayLong,
} from "./routinesCopy";
import { cosmicColors, themes } from "./theme/tokens";
import { useReduceMotion } from "./theme/useReduceMotion";

const theme = themes.cosmic;
/** Semana de segunda a domingo (0 = domingo), como no protótipo. */
const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;
/** Ícones de 20 dp (erro, ✕ da tarefa) e chips compactos de 32 dp, com área de toque de 48 dp. */
const SMALL_ICON = theme.space.md + theme.primitive["space-4"];
const CHIP_HEIGHT = theme.space.lg + theme.space.sm;
const STEP_MARK = SMALL_ICON;
const ADD_BUTTON = theme.space.lg;
/** Última hora da grade de horário, a mesma de Tarefas (#501). */
const LAST_HOUR = 23;

export type NewRoutineScreenContentProps = NewRoutineState &
  Omit<NewRoutineActions, "handleLeave" | "handleFinish"> & {
    /** Sai do formulário, sem salvar ou pelo ✕ do aviso de sucesso: volta para a tela de origem. */
    onBack: () => void;
    /** Botão do aviso de sucesso: "Ver minhas rotinas" ou "Ver rotina" (05-padroes.md, F7, passo 4). */
    onFinish: () => void;
  };

const sameDays = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();

/**
 * Formulário de Nova rotina (ODS 1.4, "Nova rotina", RF-0007 e RF-0012). Também é a edição (RF-0009,
 * UC-0007, #137): mesmos campos preenchidos, "Salvar" e "Descartar alterações?" ao sair com alterações.
 */
export const NewRoutineScreenContent = ({
  name,
  icon,
  description,
  days,
  startTime,
  timePicker,
  reminder,
  reminderPermissionNotice,
  tasks,
  draft,
  nameError,
  daysError,
  rejectedSubmits,
  formError,
  submitting,
  created,
  editing,
  loading,
  discardVisible,
  categories,
  descriptionOpen,
  setName,
  setIcon,
  setDescription,
  toggleDay,
  setDays,
  openTimePicker,
  pickHour,
  pickQuarter,
  backToHours,
  closeTimePicker,
  clearTime,
  toggleReminder,
  setDraft,
  addTask,
  addSuggestedTask,
  renameTask,
  removeTask,
  submit,
  requestLeave,
  cancelLeave,
  openDescription,
  onBack,
  onFinish,
}: NewRoutineScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const [descriptionFocused, setDescriptionFocused] = useState(false);
  const [focusDescription, setFocusDescription] = useState(false);
  const [editingStepIndex, setEditingStepIndex] = useState<number | null>(null);
  const [editingStepText, setEditingStepText] = useState("");
  const scrollRef = useRef<ScrollViewInstance>(null);
  const daysY = useRef(0);
  const handledRejection = useRef(rejectedSubmits);

  // O botão fica fixo no rodapé: sem rolar, o erro no topo passa despercebido. Só um envio recusado rola a
  // tela; corrigir um campo enquanto digita não mexe nela.
  useEffect(() => {
    if (handledRejection.current === rejectedSubmits) return;
    handledRejection.current = rejectedSubmits;
    if (nameError) scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
    else if (daysError) scrollRef.current?.scrollTo({ y: daysY.current, animated: !reduceMotion });
  }, [daysError, nameError, reduceMotion, rejectedSubmits]);

  // Grade de horário igual à de Tarefas: a hora e depois os quartos de hora (#501).
  const pickerHour = timePicker?.hour ?? null;
  const [selectedHour, selectedMinute] = startTime ? startTime.split(":").map(Number) : [null, null];
  const timeGridOptions: TimeGridOption[] =
    pickerHour === null
      ? Array.from({ length: LAST_HOUR - PICKER_FIRST_HOUR + 1 }, (_, index) => {
          const hour = PICKER_FIRST_HOUR + index;
          return {
            value: hour,
            label: String(hour),
            accessibilityLabel: formatRoutinesCopy("timeGrid.hour", { h: hour }),
            selected: selectedHour === hour,
          };
        })
      : QUARTERS.map((minute) => ({
          value: minute,
          label: formatMinutes(pickerHour * 60 + minute),
          selected: selectedHour === pickerHour && selectedMinute === minute,
        }));

  const startEditingStep = (index: number, currentTitle: string) => {
    setEditingStepIndex(index);
    setEditingStepText(currentTitle);
  };

  const commitEditingStep = () => {
    if (editingStepIndex === null) return;
    const trimmed = editingStepText.trim();
    if (trimmed !== "") {
      renameTask(editingStepIndex, trimmed);
    }
    setEditingStepIndex(null);
    setEditingStepText("");
  };

  const handleRemoveStep = (index: number) => {
    if (editingStepIndex === index) {
      setEditingStepIndex(null);
      setEditingStepText("");
    } else if (editingStepIndex !== null && index < editingStepIndex) {
      setEditingStepIndex(editingStepIndex - 1);
    }
    removeTask(index);
  };

  const handleSubmit = () => {
    if (editingStepIndex !== null) {
      const pending = { index: editingStepIndex, title: editingStepText };
      const trimmed = editingStepText.trim();
      if (trimmed !== "") {
        renameTask(editingStepIndex, trimmed);
      }
      setEditingStepIndex(null);
      setEditingStepText("");
      submit(pending);
      return;
    }
    submit();
  };

  const iconOptions: readonly string[] =
    categories && categories.length > 0 ? ["general", ...categories.map((category) => category.id)] : ROUTINE_ICONS;
  const iconChoices: readonly CategoryChoice[] = iconOptions.map((option) => ({
    id: option,
    label: getRoutineIconLabel(option, categories),
    symbol: getRoutineIconSymbol(option, categories),
    hue: getRoutineIconHue(option, categories),
  }));
  const currentIcon = iconChoices.find((choice) => choice.id === icon) ?? iconChoices[0];
  const suggestions = (ROUTINE_STEP_SUGGESTIONS[icon] ?? []).filter((title) => !tasks.includes(title));
  const successName = name.trim() || ROUTINES_COPY["created.fallbackName"];

  const leave = () => {
    if (requestLeave()) onBack();
  };
  const pressedStyles = (pressed: boolean) => [pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScreenHeader
        title={editing ? ROUTINES_COPY["form.editTitle"] : ROUTINES_COPY["form.title"]}
        variant="back"
        backLabel={editing ? ROUTINES_COPY["form.editBack"] : ROUTINES_COPY["form.back"]}
        onBack={leave}
        insetLeft={insets.left}
        insetRight={insets.right}
      />
      <SafeInputArea>
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[
            styles.form,
            { paddingLeft: theme.space.md + insets.left, paddingRight: theme.space.md + insets.right },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* F8, Carregando: esqueleto enquanto a rotina a editar chega. */}
          {loading ? (
            <SkeletonCards accessibilityLabel={ROUTINES_COPY["details.loading"]} />
          ) : (
            <>
              <View style={styles.hero}>
                <IconTile icon={currentIcon.symbol} hue={currentIcon.hue} size="lg" popKey={icon} />
                <HeroTitleField
                  label={ROUTINES_COPY["form.name.label"]}
                  accessibilityLabel={ROUTINES_COPY["form.name"]}
                  value={name}
                  onChangeText={setName}
                  placeholder={ROUTINES_COPY["form.name.placeholder"]}
                  error={nameError ? ROUTINES_COPY["form.name.error"] : null}
                />
                <CategoryChooser
                  accessibilityLabel={ROUTINES_COPY["form.icon"]}
                  options={iconChoices}
                  selectedId={icon}
                  onSelect={setIcon}
                  showLabel={false}
                />
              </View>

              <View onLayout={(event) => { daysY.current = event.nativeEvent.layout.y; }}>
                <FormCard style={styles.cardTight}>
                  <View style={styles.cardHeader}>
                    <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
                      {ROUTINES_COPY["form.when"]}
                    </Text>
                    {daysError ? (
                      <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.daysError}>
                        <MaterialSymbol name="error" filled color={theme.color.error} size={SMALL_ICON} />
                        <Text allowFontScaling style={styles.daysErrorText}>
                          {ROUTINES_COPY["form.days.error"]}
                        </Text>
                      </View>
                    ) : (
                      <Text
                        accessibilityLiveRegion="polite"
                        allowFontScaling
                        style={[styles.summary, days.length > 0 && styles.summaryActive]}
                      >
                        {formatFormDays(days)}
                      </Text>
                    )}
                  </View>
                  <View style={styles.week}>
                    {WEEK.map((day) => {
                      const on = days.includes(day);
                      return (
                        <Pressable
                          key={day}
                          accessibilityRole="checkbox"
                          accessibilityLabel={weekdayLong(day)}
                          accessibilityState={{ checked: on }}
                          onPress={() => toggleDay(day)}
                          style={({ pressed }) => [styles.dayCell, ...pressedStyles(pressed)]}
                        >
                          <View style={[styles.dayCircle, on && styles.dayCircleOn]}>
                            <Text allowFontScaling style={[styles.dayLetter, on && styles.dayLetterOn]}>
                              {weekdayLetter(day)}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.chips}>
                    {DAY_PRESETS.map((preset) => {
                      const on = sameDays(days, preset.days);
                      return (
                        <Pressable
                          key={preset.key}
                          accessibilityRole="button"
                          accessibilityLabel={preset.label}
                          accessibilityState={{ selected: on }}
                          onPress={() => setDays(preset.days)}
                          style={({ pressed }) => [styles.chipTarget, ...pressedStyles(pressed)]}
                        >
                          <View style={[styles.chip, on && styles.chipOn]}>
                            <Text allowFontScaling style={styles.chipLabel}>
                              {preset.label}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.timeRow}>
                    <Text allowFontScaling style={styles.summary}>
                      {ROUTINES_COPY["form.time"]}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        startTime
                          ? formatRoutinesCopy("form.time.changeLabel", { time: startTime })
                          : ROUTINES_COPY["form.time.addLabel"]
                      }
                      onPress={openTimePicker}
                      style={({ pressed }) => [styles.chipTarget, ...pressedStyles(pressed)]}
                    >
                      <View style={[styles.chip, startTime !== null && styles.chipOn]}>
                        <MaterialSymbol name="schedule" color={cosmicColors.focus} size={SMALL_ICON} />
                        <Text allowFontScaling style={styles.chipLabel}>
                          {startTime ?? ROUTINES_COPY["form.time.add"]}
                        </Text>
                      </View>
                    </Pressable>
                    {startTime ? (
                      <TextButton
                        label={ROUTINES_COPY["form.time.clear"]}
                        accessibilityLabel={ROUTINES_COPY["form.time.clearLabel"]}
                        onPress={clearTime}
                      />
                    ) : null}
                  </View>
                  {startTime ? (
                    // Lembrete opcional (#501): o estado aparece no texto e no contorno, além da cor (ACE-6).
                    <Pressable
                      accessibilityRole="switch"
                      accessibilityLabel={formatRoutinesCopy("form.reminder.label", { time: startTime })}
                      accessibilityState={{ checked: reminder }}
                      onPress={toggleReminder}
                      style={({ pressed }) => [styles.chipTarget, styles.reminderChip, ...pressedStyles(pressed)]}
                    >
                      <View style={[styles.chip, reminder && styles.chipOn]}>
                        <MaterialSymbol name="notifications" filled={reminder} color={cosmicColors.focus} size={SMALL_ICON} />
                        <Text allowFontScaling style={styles.chipLabel}>
                          {reminder ? ROUTINES_COPY["form.reminder.on"] : ROUTINES_COPY["form.reminder.off"]}
                        </Text>
                      </View>
                    </Pressable>
                  ) : null}
                </FormCard>
              </View>

              <FormCard style={styles.stepsCard}>
                <View style={[styles.cardHeader, styles.stepsHeader]}>
                  <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
                    {ROUTINES_COPY["form.steps"]}
                  </Text>
                  {tasks.length > 0 ? (
                    <Text allowFontScaling style={styles.stepCount}>
                      {stepCountLabel(tasks.length)}
                    </Text>
                  ) : null}
                </View>
                {tasks.map((title, index) => (
                  <EnterTransition key={index} style={styles.step}>
                    <View style={styles.stepMark} />
                    {editingStepIndex === index ? (
                      <View style={styles.stepEditField}>
                        <Text allowFontScaling style={styles.stepEditLabel}>
                          {ROUTINES_COPY["form.steps.editInput"]}
                        </Text>
                        <TextInput
                          accessibilityLabel={ROUTINES_COPY["form.steps.editInput"]}
                          allowFontScaling
                          autoFocus
                          value={editingStepText}
                          onChangeText={setEditingStepText}
                          onSubmitEditing={commitEditingStep}
                          onBlur={commitEditingStep}
                          returnKeyType="done"
                          selectionColor={cosmicColors.focus}
                          cursorColor={cosmicColors.focus}
                          style={styles.stepEditInput}
                        />
                      </View>
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={formatRoutinesCopy("form.steps.edit", { name: title })}
                        onPress={() => startEditingStep(index, title)}
                        style={({ pressed }) => [styles.stepEditButton, ...pressedStyles(pressed)]}
                      >
                        <Text allowFontScaling style={styles.stepTitle}>
                          {title}
                        </Text>
                        <MaterialSymbol name="edit" color={cosmicColors.inactive} size={theme.space.md} />
                      </Pressable>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={formatRoutinesCopy("task.remove", { name: title })}
                      onPress={() => handleRemoveStep(index)}
                      style={({ pressed }) => [styles.stepRemove, ...pressedStyles(pressed)]}
                    >
                      <View style={styles.stepRemoveBox}>
                        <MaterialSymbol name="close" color={theme.color["on-surface"]} size={SMALL_ICON} />
                      </View>
                    </Pressable>
                  </EnterTransition>
                ))}
                <View style={styles.step}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={ROUTINES_COPY["form.steps.add"]}
                    onPress={addTask}
                    style={({ pressed }) => [styles.addTarget, ...pressedStyles(pressed)]}
                  >
                    <View style={styles.addButton}>
                      <MaterialSymbol name="add" color={theme.color["on-action"]} size={theme.space.md + theme.primitive["space-4"] / 2} />
                    </View>
                  </Pressable>
                  <TextInput
                    accessibilityLabel={ROUTINES_COPY["form.steps.draftLabel"]}
                    allowFontScaling
                    value={draft}
                    onChangeText={setDraft}
                    onSubmitEditing={addTask}
                    submitBehavior="submit"
                    placeholder={ROUTINES_COPY["form.steps.add"]}
                    placeholderTextColor={cosmicColors.inactive}
                    selectionColor={cosmicColors.focus}
                    cursorColor={cosmicColors.focus}
                    returnKeyType="done"
                    style={styles.addInput}
                  />
                </View>
                {suggestions.length > 0 ? (
                  <View style={[styles.chips, styles.suggestions]}>
                    {suggestions.map((title) => (
                      <Pressable
                        key={title}
                        accessibilityRole="button"
                        accessibilityLabel={formatRoutinesCopy("form.steps.suggest", { name: title })}
                        onPress={() => addSuggestedTask(title)}
                        style={({ pressed }) => [styles.chipTarget, ...pressedStyles(pressed)]}
                      >
                        <View style={[styles.chip, styles.suggestion]}>
                          <MaterialSymbol name="add" color={cosmicColors.focus} size={theme.space.md} />
                          <Text allowFontScaling style={styles.chipLabel}>
                            {title}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </FormCard>

              {descriptionOpen ? (
                <EnterTransition>
                  <View style={styles.descriptionGroup}>
                    <Text allowFontScaling style={styles.descriptionLabel}>
                      {ROUTINES_COPY["form.description"]}
                    </Text>
                    <TextInput
                      accessibilityLabel={ROUTINES_COPY["form.description"]}
                      value={description}
                      onChangeText={setDescription}
                      placeholder={ROUTINES_COPY["form.description.placeholder"]}
                      placeholderTextColor={cosmicColors.inactive}
                      selectionColor={cosmicColors.focus}
                      cursorColor={cosmicColors.focus}
                      autoFocus={focusDescription}
                      onFocus={() => setDescriptionFocused(true)}
                      onBlur={() => setDescriptionFocused(false)}
                      multiline
                      textAlignVertical="top"
                      allowFontScaling
                      style={[styles.description, descriptionFocused && styles.descriptionFocused]}
                    />
                  </View>
                </EnterTransition>
              ) : (
                <TextButton
                  label={ROUTINES_COPY["form.description.add"]}
                  icon="add"
                  onPress={() => {
                    setFocusDescription(true);
                    openDescription();
                  }}
                  style={styles.addDescription}
                />
              )}
            </>
          )}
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
          {/* Falha ao salvar: texto e ícone, e o formulário continua preenchido (05-padroes.md, F7). */}
          {formError ? (
            <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.formError}>
              <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
              <Text allowFontScaling style={styles.formErrorText}>
                {formError}
              </Text>
            </View>
          ) : null}
          <PrimaryButton
            theme={theme}
            label={editing ? ROUTINES_COPY["form.editSubmit"] : ROUTINES_COPY["form.submit"]}
            onPress={handleSubmit}
            disabled={submitting || loading}
            shineCalm
          />
        </View>
      </SafeInputArea>
      <TimeGridDialog
        visible={timePicker !== null}
        title={
          pickerHour === null
            ? ROUTINES_COPY["timeGrid.title"]
            : formatRoutinesCopy("timeGrid.minutes", { hour: String(pickerHour).padStart(2, "0") })
        }
        mode={pickerHour === null ? "hour" : "minute"}
        options={timeGridOptions}
        onPick={pickerHour === null ? pickHour : pickQuarter}
        backLabel={ROUTINES_COPY["timeGrid.back"]}
        onBack={backToHours}
        closeLabel={ROUTINES_COPY["timeGrid.close"]}
        onClose={closeTimePicker}
      />
      <SuccessDialog
        visible={created}
        title={editing ? ROUTINES_COPY["updated.title"] : ROUTINES_COPY["created.title"]}
        message={
          reminderPermissionNotice ??
          (editing ? ROUTINES_COPY["updated.message"] : formatRoutinesCopy("created.message", { name: successName }))
        }
        actionLabel={editing ? ROUTINES_COPY["updated.action"] : ROUTINES_COPY["created.action"]}
        illustration={
          <EnterTransition variant="pop">
            <IconTile icon={currentIcon.symbol} hue={currentIcon.hue} size="xl" />
          </EnterTransition>
        }
        onClose={onBack}
        onAction={onFinish}
      />
      {/* Variante Descarte do Modal (1.4): sem ícone e sem ✕; "Continuar editando" e o voltar fecham. */}
      <ConfirmDialog
        visible={discardVisible}
        dismissible={false}
        title={ROUTINES_COPY["discard.title"]}
        message={ROUTINES_COPY["discard.message"]}
        cancelLabel={ROUTINES_COPY["discard.cancel"]}
        confirmLabel={ROUTINES_COPY["discard.confirm"]}
        onCancel={cancelLeave}
        onConfirm={() => {
          cancelLeave();
          onBack();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  scroll: { flex: 1 },
  form: { gap: theme.space.lg, paddingTop: theme.space.sm, paddingBottom: theme.space.lg },
  hero: { alignItems: "center", gap: theme.space.md, paddingTop: theme.space.sm },
  cardTight: { gap: theme.space.sm + theme.primitive["space-4"] },
  cardHeader: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: theme.space.sm },
  cardTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  summary: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  summaryActive: { color: cosmicColors.focus },
  daysError: { flexDirection: "row", alignItems: "center", gap: theme.space.sm, flexShrink: 1 },
  daysErrorText: { ...theme.font.label, color: theme.color["on-surface"], flexShrink: 1 },
  week: { flexDirection: "row", justifyContent: "space-between", gap: theme.primitive["space-4"] / 2 },
  dayCell: { flex: 1, minWidth: 0, minHeight: theme.target.minSize, alignItems: "center", justifyContent: "center" },
  dayCircle: {
    width: "100%",
    maxWidth: theme.target.minSize,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.target.minSize / 2,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.navbar.bg,
  },
  dayCircleOn: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.action, backgroundColor: theme.color.action },
  dayLetter: { ...theme.font.label, color: theme.color["on-surface"] },
  dayLetterOn: { fontWeight: theme.font.title.fontWeight },
  chips: { flexDirection: "row", flexWrap: "wrap", columnGap: theme.space.sm },
  timeRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: theme.space.sm },
  // Chip compacto de 32 dp com área de toque de 48 dp (06-acessibilidade.md, "Expansão de toque").
  chipTarget: { minHeight: theme.target.minSize, justifyContent: "center" },
  reminderChip: { alignSelf: "flex-start" },
  chip: {
    minHeight: CHIP_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingVertical: theme.primitive["space-4"],
    paddingHorizontal: theme.space.sm + theme.primitive["space-4"],
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
  },
  chipOn: { borderColor: theme.color.action, backgroundColor: theme.color["action-subtle"] },
  chipLabel: { ...theme.font.label, color: theme.color["on-surface"] },
  suggestions: { marginTop: -theme.space.sm },
  suggestion: { paddingLeft: theme.space.sm, borderStyle: "dashed", borderColor: theme.color["border-control"] },
  stepsCard: { gap: theme.primitive["space-4"], paddingBottom: theme.space.sm },
  stepsHeader: { paddingBottom: theme.primitive["space-4"] },
  stepCount: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  step: { flexDirection: "row", alignItems: "center", gap: theme.space.sm + theme.primitive["space-4"], minHeight: theme.target.minSize },
  stepMark: {
    width: STEP_MARK,
    height: STEP_MARK,
    borderRadius: STEP_MARK / 2,
    borderWidth: theme.focus.ringWidth,
    borderColor: theme.color["border-control"],
  },
  stepEditButton: {
    flex: 1,
    minWidth: 0,
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    borderRadius: theme.radius.md,
  },
  stepEditField: { flex: 1, minWidth: 0, gap: theme.primitive["space-4"] },
  stepEditLabel: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  stepEditInput: {
    ...theme.font.body,
    minWidth: 0,
    minHeight: theme.target.minSize,
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicColors.focus,
    backgroundColor: theme.color["surface-variant"],
    color: theme.color["on-surface"],
  },
  stepTitle: { ...theme.font.body, color: theme.color["on-surface"], flex: 1, minWidth: 0 },
  // Alvo de 48 dp com um quadrado de 32 dp e o contorno de controle (#284), como o ✕ das tarefas no detalhe (#584).
  // A margem negativa mantém o quadrado alinhado à borda do card, sem perder a área de toque.
  stepRemove: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    marginRight: -theme.space.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  stepRemoveBox: {
    width: theme.primitive["space-32"],
    height: theme.primitive["space-32"],
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.color["action-subtle"],
  },
  // "+" de 24 dp com área de 48 dp: a margem negativa mantém o círculo no lugar do desenho.
  addTarget: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    marginHorizontal: -(theme.target.minSize - ADD_BUTTON) / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  addButton: {
    width: ADD_BUTTON,
    height: ADD_BUTTON,
    borderRadius: ADD_BUTTON / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.color.action,
  },
  addInput: { ...theme.font.body, flex: 1, minWidth: 0, minHeight: theme.target.minSize, padding: 0, color: theme.color["on-surface"] },
  addDescription: { alignSelf: "flex-start", marginLeft: -theme.space.sm },
  descriptionGroup: { gap: theme.space.sm },
  descriptionLabel: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  description: {
    ...theme.font.body,
    minHeight: theme.size.dialogIcon,
    paddingVertical: theme.space.sm + theme.primitive["space-4"],
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.color["surface-variant"],
    color: theme.color["on-surface"],
  },
  descriptionFocused: { borderColor: cosmicColors.focus },
  formError: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  formErrorText: { ...theme.font.label, color: theme.color["on-surface"], flex: 1 },
  footer: {
    gap: theme.space.sm,
    paddingTop: theme.space.md,
    paddingHorizontal: theme.space.md,
    backgroundColor: theme.navbar.bg,
    borderTopWidth: theme.border.widthThin,
    borderTopColor: theme.color["border-subtle"],
    boxShadow: theme.shadow.bar,
  },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
});
