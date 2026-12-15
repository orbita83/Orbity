import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  DURATION_OPTIONS,
  LAST_MINUTE,
  PERIOD_STARTS,
  PICKER_FIRST_HOUR,
  QUARTERS,
  formatMinutes,
  type NewTaskActions,
  type NewTaskState,
  type StripDay,
} from "../viewmodel/useNewTaskViewModel";
import { CategoryChooser, type CategoryChoice } from "./components/CategoryChooser";
import { DayStrip, type DayChip } from "./components/DayStrip";
import { DayTimeBar } from "./components/DayTimeBar";
import { EnterTransition } from "./components/EnterTransition";
import { FormCard } from "./components/FormCard";
import { HeroTitleField } from "./components/HeroTitleField";
import { IconTile } from "./components/IconTile";
import { MaterialSymbol, type MaterialSymbolName } from "./components/MaterialSymbol";
import { PrimaryButton } from "./components/PrimaryButton";
import { SafeInputArea } from "./components/SafeInputArea";
import { ScreenHeader } from "./components/ScreenHeader";
import { Snackbar } from "./components/Snackbar";
import { SuccessDialog } from "./components/SuccessDialog";
import { TaskPickerModal } from "./components/TaskPickerModal";
import { TextButton } from "./components/TextButton";
import { TimeGridDialog, type TimeGridOption } from "./components/TimeGridDialog";
import { NO_CATEGORY_SYMBOL, getCategoryHue, resolveCategoryDisplay } from "./categoryCopy";
import {
  TASKS_COPY,
  formatDayChipTop,
  formatDayLong,
  formatDayName,
  formatDaySummary,
  formatDuration,
  formatTasksCopy,
} from "./tasksCopy";
import { categoryColors, cosmicColors, themes, type CategoryHue } from "./theme/tokens";
import { useReduceMotion } from "./theme/useReduceMotion";

const theme = themes.cosmic;
const STANDARD = Easing.bezier(...theme.motion.easingStandard);
/** Ícone de 20 dp (erro, seta, lembrete, "+"). */
const SMALL_ICON = theme.space.md + theme.primitive["space-4"];
const STEP_MINUTES = 15;
const LAST_HOUR = 23;

export type NewTaskScreenContentProps = NewTaskState &
  Omit<NewTaskActions, "handleClose" | "allowExactReminders"> & {
    /** Abre a permissão de alarmes exatos a partir da confirmação (#293). */
    allowExactReminders?: () => void;
    /** Fecha o formulário sem criar e volta para Tarefas. */
    onClose: () => void;
    /** Depois do sucesso: limpa o formulário e volta para a lista. */
    onFinish: () => void;
  };

/** Valor que sobe 6 dp e aparece quando muda (`motion.form.tick`); parado com movimento reduzido. */
const TickText = ({ value, style }: { value: string; style: StyleProp<TextStyle> }) => {
  const reduceMotion = useReduceMotion();
  const [progress] = useState(() => new Animated.Value(1));
  const last = useRef(value);
  useEffect(() => {
    if (last.current === value) return undefined;
    last.current = value;
    if (reduceMotion) return undefined;
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: theme.motion.formTick, easing: STANDARD, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [progress, reduceMotion, value]);
  return (
    <Animated.Text
      allowFontScaling
      style={[
        style,
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [theme.motion.formTickRise, 0] }) }],
        },
      ]}
    >
      {value}
    </Animated.Text>
  );
};

type PeriodButtonProps = {
  label: string;
  sub?: string;
  icon: MaterialSymbolName;
  color: string;
  dashed?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
};

const PeriodButton = ({ label, sub, icon, color, dashed = false, accessibilityLabel, onPress }: PeriodButtonProps) => {
  const reduceMotion = useReduceMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.period,
        dashed && styles.periodOther,
        pressed && styles.pressed,
        pressed && !reduceMotion && styles.pressedScale,
      ]}
    >
      <MaterialSymbol name={icon} filled color={color} size={theme.navbar.iconSize} />
      <View style={styles.periodTexts}>
        <Text allowFontScaling style={styles.periodLabel}>
          {label}
        </Text>
        {sub ? (
          <Text allowFontScaling style={styles.periodSub}>
            {sub}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
};

const RoundButton = ({ icon, accessibilityLabel, onPress }: { icon: MaterialSymbolName; accessibilityLabel: string; onPress: () => void }) => {
  const reduceMotion = useReduceMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.round, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
    >
      <MaterialSymbol name={icon} color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
    </Pressable>
  );
};

type TimeValueButtonProps = { caption: string; value: string; accent?: boolean; accessibilityLabel: string; onPress: () => void };

/** Início ou término tocável: abre a grade de horário. O sublinhado tracejado mostra que dá para trocar. */
const TimeValueButton = ({ caption, value, accent = false, accessibilityLabel, onPress }: TimeValueButtonProps) => {
  const reduceMotion = useReduceMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.timeValue, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
    >
      <Text allowFontScaling style={styles.timeCaption}>
        {caption}
      </Text>
      <TickText value={value} style={[styles.timeText, accent && styles.timeTextAccent]} />
    </Pressable>
  );
};

const stripChip = (day: StripDay, selected: boolean, onPress: () => void): DayChip => ({
  key: day.value,
  top: formatDayChipTop(day),
  main: String(day.day),
  accessibilityLabel: formatDayLong(day),
  selected,
  onPress,
});

const PERIODS: readonly { key: keyof typeof PERIOD_STARTS; label: string; icon: MaterialSymbolName; color: string }[] = [
  { key: "morning", label: TASKS_COPY["form.period.morning"], icon: "wb_sunny", color: cosmicColors.streakFlame },
  { key: "afternoon", label: TASKS_COPY["form.period.afternoon"], icon: "light_mode", color: categoryColors.orange },
  { key: "night", label: TASKS_COPY["form.period.night"], icon: "dark_mode", color: categoryColors.violet },
];

/** Formulário de Nova tarefa e confirmação "Tarefa criada!" (ODS 1.4, "Nova tarefa"). */
export const NewTaskScreenContent = ({
  fields,
  titleError,
  titleWarning = false,
  rejectedSubmits,
  formError,
  reminderPermissionNotice,
  exactReminderPrompt = false,
  activePicker,
  dateOptions,
  categoryOptions,
  categories,
  submitting,
  created,
  editing = false,
  dayStrip,
  selectedDay,
  startMinutes,
  endMinutes,
  durationMinutes,
  otherDayEnd = null,
  endMovedToSameDay = false,
  timePicker,
  descriptionOpen,
  setField,
  selectCategory,
  openPicker,
  closePicker,
  submit,
  selectDay,
  setStartMinutes,
  shiftStart,
  setDurationMinutes,
  clearTime,
  openTimePicker,
  pickHour,
  pickQuarter,
  backToHours,
  closeTimePicker,
  openDescription,
  allowExactReminders,
  onClose,
  onFinish,
}: NewTaskScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const [descriptionFocused, setDescriptionFocused] = useState(false);
  // A descrição só recebe o foco quando o estudante toca em "Adicionar descrição" (na edição, não).
  const [focusDescription, setFocusDescription] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const handledRejection = useRef(rejectedSubmits);

  // O botão fica fixo no rodapé: a tela rola até o erro (nome no topo; os demais no fim do formulário).
  useEffect(() => {
    if (handledRejection.current === rejectedSubmits) return;
    handledRejection.current = rejectedSubmits;
    if (titleError) scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
    else if (formError) scrollRef.current?.scrollToEnd({ animated: !reduceMotion });
  }, [formError, reduceMotion, rejectedSubmits, titleError]);

  const hueOf = (id: string): CategoryHue | undefined => getCategoryHue(categories?.find((item) => item.id === id)?.icon ?? id);
  const categoryChoices: readonly CategoryChoice[] = [
    { id: "", label: TASKS_COPY["form.category.empty"], symbol: NO_CATEGORY_SYMBOL },
    ...categoryOptions.map((id) => {
      const display = resolveCategoryDisplay(id, categories);
      return { id, label: display.label, symbol: display.symbol, hue: hueOf(id) };
    }),
  ];
  const categoryId = fields.category ?? "";
  const currentCategory = categoryChoices.find((choice) => choice.id === categoryId) ?? categoryChoices[0];

  const startText = startMinutes !== null ? formatMinutes(startMinutes) : "";
  // Término salvo em outro dia: a barra vai até o fim do dia e o horário mostrado é o salvo.
  const endValue = otherDayEnd ? LAST_MINUTE : (endMinutes ?? startMinutes ?? 0);
  const endText = otherDayEnd ? otherDayEnd.time : formatMinutes(endValue);

  const inStrip = selectedDay !== null && dayStrip.some((day) => day.value === selectedDay.value);
  const dayChips: DayChip[] = [
    {
      key: "none",
      top: TASKS_COPY["form.day.none.top"],
      main: TASKS_COPY["form.day.none.main"],
      mainIsWord: true,
      accessibilityLabel: TASKS_COPY["form.day.none"],
      selected: selectedDay === null,
      onPress: () => selectDay(""),
    },
    ...dayStrip.map((day) => stripChip(day, selectedDay?.value === day.value, () => selectDay(day.value))),
    // Data salva fora da faixa (ex.: escolhida em "Outra data"): aparece como mais um chip, selecionado.
    ...(selectedDay && !inStrip ? [stripChip(selectedDay, true, () => selectDay(selectedDay.value))] : []),
    {
      key: "other",
      top: TASKS_COPY["form.day.other.top"],
      icon: "calendar_today",
      accessibilityLabel: TASKS_COPY["form.day.other"],
      selected: false,
      radio: false,
      onPress: () => openPicker("startDate"),
    },
  ];

  const durationValues: number[] = [...DURATION_OPTIONS];
  if (durationMinutes !== null && !durationValues.includes(durationMinutes)) {
    durationValues.push(durationMinutes);
  }

  const pickerTarget = timePicker?.target ?? "start";
  const pickerHour = timePicker?.hour ?? null;
  const pickerCurrent = pickerTarget === "start" ? startMinutes : endMinutes;
  const timeGridTitle =
    pickerHour === null
      ? TASKS_COPY[pickerTarget === "start" ? "timeGrid.start.title" : "timeGrid.end.title"]
      : formatTasksCopy(pickerTarget === "start" ? "timeGrid.start.minutes" : "timeGrid.end.minutes", {
          hour: String(pickerHour).padStart(2, "0"),
        });
  const timeGridOptions: TimeGridOption[] =
    pickerHour === null
      ? Array.from({ length: LAST_HOUR - PICKER_FIRST_HOUR + 1 }, (_, index) => {
          const hour = PICKER_FIRST_HOUR + index;
          return {
            value: hour,
            label: String(hour),
            accessibilityLabel: formatTasksCopy("timeGrid.hour", { h: hour }),
            selected: pickerCurrent !== null && Math.floor(pickerCurrent / 60) === hour,
          };
        })
      : QUARTERS.map((minute) => ({
          value: minute,
          label: formatMinutes(pickerHour * 60 + minute),
          selected: pickerCurrent === pickerHour * 60 + minute,
        }));

  const successTitle = fields.title.trim() || TASKS_COPY["created.fallbackTitle"];
  const createdMessage = selectedDay
    ? startMinutes !== null
      ? formatTasksCopy("created.whenTime", { title: successTitle, day: formatDayName(selectedDay), time: startText })
      : formatTasksCopy("created.when", { title: successTitle, day: formatDayName(selectedDay) })
    : successTitle;

  const handleOpenDescription = () => {
    setFocusDescription(true);
    openDescription();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScreenHeader
        title={editing ? TASKS_COPY["form.editTitle"] : TASKS_COPY["form.title"]}
        variant="back"
        backLabel={editing ? TASKS_COPY["form.editClose"] : TASKS_COPY["form.close"]}
        onBack={onClose}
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
          <View style={styles.hero}>
            <IconTile icon={currentCategory.symbol} hue={currentCategory.hue} size="lg" popKey={categoryId || "none"} />
            <HeroTitleField
              label={TASKS_COPY["form.name.label"]}
              accessibilityLabel={TASKS_COPY["form.name"]}
              value={fields.title}
              onChangeText={(value) => setField("title", value)}
              placeholder={TASKS_COPY["form.name.placeholder"]}
              error={titleError ? TASKS_COPY["form.name.error"] : null}
            />
            <CategoryChooser
              accessibilityLabel={TASKS_COPY["form.category"]}
              options={categoryChoices}
              selectedId={categoryId}
              onSelect={(id) => selectCategory(id || undefined)}
            />
          </View>

          <FormCard style={styles.cardFlushRight}>
            <View style={styles.cardHeader}>
              <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
                {TASKS_COPY["form.when"]}
              </Text>
              <Text accessibilityLiveRegion="polite" allowFontScaling style={[styles.summary, selectedDay && styles.summaryActive]}>
                {selectedDay ? formatDaySummary(selectedDay) : TASKS_COPY["form.day.none"]}
              </Text>
            </View>
            <DayStrip accessibilityLabel={TASKS_COPY["form.day"]} chips={dayChips} />
          </FormCard>

          {selectedDay ? (
            <EnterTransition>
              <FormCard>
                <View style={[styles.cardHeader, styles.cardHeaderCenter]}>
                  <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
                    {TASKS_COPY["form.schedule"]}
                  </Text>
                  {startMinutes !== null ? (
                    <TextButton label={TASKS_COPY["form.schedule.none"]} onPress={clearTime} style={styles.clearTime} />
                  ) : null}
                </View>

                {startMinutes !== null ? (
                  <>
                    <View style={styles.stepperRow}>
                      <RoundButton icon="remove" accessibilityLabel={TASKS_COPY["form.time.earlier"]} onPress={() => shiftStart(-STEP_MINUTES)} />
                      <View accessibilityLiveRegion="polite" style={styles.timeRow}>
                        <TimeValueButton
                          caption={TASKS_COPY["form.start"]}
                          value={startText}
                          accessibilityLabel={formatTasksCopy("form.time.startButton", { time: startText })}
                          onPress={() => openTimePicker("start")}
                        />
                        <View style={styles.arrow}>
                          <MaterialSymbol name="arrow_forward" color={theme.color["border-control"]} size={SMALL_ICON} />
                        </View>
                        <TimeValueButton
                          caption={TASKS_COPY["form.end"]}
                          value={endText}
                          accent
                          accessibilityLabel={formatTasksCopy("form.time.endButton", { time: endText })}
                          onPress={() => openTimePicker("end")}
                        />
                      </View>
                      <RoundButton icon="add" accessibilityLabel={TASKS_COPY["form.time.later"]} onPress={() => shiftStart(STEP_MINUTES)} />
                    </View>

                    <DayTimeBar
                      start={startMinutes}
                      end={endValue}
                      accessibilityLabel={formatTasksCopy("form.time.range", { start: startText, end: endText })}
                    />

                    <View accessibilityRole="radiogroup" accessibilityLabel={TASKS_COPY["form.duration"]} style={styles.durations}>
                      {durationValues.map((minutes) => {
                        const selected = durationMinutes === minutes;
                        return (
                          <Pressable
                            key={minutes}
                            accessibilityRole="radio"
                            accessibilityLabel={formatDuration(minutes)}
                            accessibilityState={{ checked: selected, selected }}
                            onPress={() => setDurationMinutes(minutes)}
                            style={({ pressed }) => [
                              styles.duration,
                              selected && styles.durationSelected,
                              pressed && styles.pressed,
                              pressed && !reduceMotion && styles.pressedScale,
                            ]}
                          >
                            <Text allowFontScaling style={[styles.durationLabel, selected && styles.durationLabelSelected]}>
                              {formatDuration(minutes)}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    {otherDayEnd || endMovedToSameDay ? (
                      <View accessibilityLiveRegion="polite" style={styles.reminder}>
                        <MaterialSymbol name="info" color={cosmicColors.focus} size={SMALL_ICON} />
                        <Text allowFontScaling style={styles.reminderText}>
                          {otherDayEnd
                            ? formatTasksCopy("form.end.otherDay", { date: otherDayEnd.date, time: otherDayEnd.time })
                            : formatTasksCopy("form.end.sameDay", { time: endText })}
                        </Text>
                      </View>
                    ) : null}

                    <View style={styles.reminder}>
                      <MaterialSymbol name="notifications" color={cosmicColors.focus} size={SMALL_ICON} />
                      <Text allowFontScaling style={styles.reminderText}>
                        {formatTasksCopy("form.reminderAt", { time: startText })}
                      </Text>
                    </View>
                  </>
                ) : (
                  <View style={styles.periods}>
                    {PERIODS.map((period) => {
                      const time = formatMinutes(PERIOD_STARTS[period.key]);
                      return (
                        <PeriodButton
                          key={period.key}
                          label={period.label}
                          sub={time}
                          icon={period.icon}
                          color={period.color}
                          accessibilityLabel={formatTasksCopy("form.period.long", { label: period.label, time })}
                          onPress={() => setStartMinutes(PERIOD_STARTS[period.key])}
                        />
                      );
                    })}
                    <PeriodButton
                      label={TASKS_COPY["form.period.other"]}
                      icon="schedule"
                      color={cosmicColors.focus}
                      dashed
                      accessibilityLabel={TASKS_COPY["form.period.other"]}
                      onPress={() => openTimePicker("start")}
                    />
                  </View>
                )}
              </FormCard>
            </EnterTransition>
          ) : null}

          {descriptionOpen ? (
            <EnterTransition>
              <View style={styles.descriptionGroup}>
                <Text allowFontScaling style={styles.descriptionLabel}>
                  {TASKS_COPY["form.description"]}
                </Text>
                <TextInput
                  accessibilityLabel={TASKS_COPY["form.description"]}
                  value={fields.description}
                  onChangeText={(value) => setField("description", value)}
                  placeholder={TASKS_COPY["form.description.placeholder"]}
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
            <TextButton label={TASKS_COPY["form.description.add"]} icon="add" onPress={handleOpenDescription} style={styles.addDescription} />
          )}

          {formError ? (
            <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.notice}>
              <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
              <Text allowFontScaling style={styles.noticeText}>
                {formError}
              </Text>
            </View>
          ) : null}

          {reminderPermissionNotice ? (
            <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.notice}>
              <MaterialSymbol name="schedule" filled color={cosmicColors.focus} size={theme.navbar.iconSize} />
              <Text allowFontScaling style={styles.noticeText}>
                {reminderPermissionNotice}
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
          {titleWarning ? (
            // Ancorado no topo do rodapé: sobe junto com o teclado e fica à vista ao lado do botão.
            <View pointerEvents="none" style={[styles.warning, { left: theme.space.md + insets.left, right: theme.space.md + insets.right }]}>
              <Snackbar icon="error" message={TASKS_COPY["form.name.warning"]} />
            </View>
          ) : null}
          <PrimaryButton
            theme={theme}
            label={editing ? TASKS_COPY["form.editSubmit"] : TASKS_COPY["form.submit"]}
            onPress={submit}
            disabled={submitting}
            shineCalm
          />
        </View>
      </SafeInputArea>
      <TaskPickerModal
        visible={activePicker === "startDate"}
        title={TASKS_COPY["picker.date.title"]}
        closeLabel={TASKS_COPY["picker.close"]}
        options={dateOptions}
        selectedValue={fields.startDate}
        onSelect={selectDay}
        onClose={closePicker}
      />
      <TimeGridDialog
        visible={timePicker !== null}
        title={timeGridTitle}
        mode={pickerHour === null ? "hour" : "minute"}
        options={timeGridOptions}
        onPick={pickerHour === null ? pickHour : pickQuarter}
        backLabel={TASKS_COPY["timeGrid.back"]}
        onBack={backToHours}
        closeLabel={TASKS_COPY["timeGrid.close"]}
        onClose={closeTimePicker}
      />
      <SuccessDialog
        visible={created}
        title={editing ? TASKS_COPY["updated.title"] : TASKS_COPY["created.title"]}
        message={
          reminderPermissionNotice ??
          (exactReminderPrompt
            ? TASKS_COPY["reminder.exactNotice"]
            : editing
              ? TASKS_COPY["updated.message"]
              : createdMessage)
        }
        illustration={
          <EnterTransition variant="pop">
            <IconTile icon={currentCategory.symbol} hue={currentCategory.hue} size="xl" />
          </EnterTransition>
        }
        actionLabel={editing ? TASKS_COPY["updated.action"] : TASKS_COPY["created.action"]}
        onClose={onFinish}
        secondaryActionLabel={exactReminderPrompt ? TASKS_COPY["reminder.exactAction"] : undefined}
        onSecondaryAction={exactReminderPrompt ? allowExactReminders : undefined}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  scroll: { flex: 1 },
  form: { gap: theme.space.lg, paddingTop: theme.space.sm, paddingBottom: theme.space.lg },
  hero: { alignItems: "center", gap: theme.space.md, paddingTop: theme.space.sm },
  // "Quando": sem padding à direita, para a faixa de dias sair pela borda do card.
  cardFlushRight: { paddingRight: 0, gap: theme.space.sm + theme.primitive["space-4"] },
  cardHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: theme.space.sm,
    paddingRight: theme.space.md,
  },
  cardHeaderCenter: { alignItems: "center", paddingRight: 0 },
  cardTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  summary: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  summaryActive: { color: cosmicColors.focus },
  clearTime: { marginVertical: -(theme.space.sm + theme.primitive["space-4"]), marginRight: -theme.space.sm },
  periods: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
  period: {
    flexGrow: 1,
    minWidth: theme.size.dayChipWidth * 2,
    minHeight: theme.size.dayChipHeight,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.primitive["space-4"],
    paddingVertical: theme.space.sm,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.navbar.bg,
  },
  periodOther: { borderStyle: "dashed", borderColor: theme.color["border-control"], backgroundColor: "transparent" },
  periodTexts: { alignItems: "center" },
  periodLabel: { ...theme.font.label, color: theme.color["on-surface"], textAlign: "center" },
  periodSub: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  stepperRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: theme.space.sm },
  round: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    borderRadius: theme.target.minSize / 2,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.navbar.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  timeRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
  },
  timeValue: {
    minHeight: theme.target.minSize + theme.space.sm,
    alignItems: "center",
    paddingHorizontal: theme.space.sm + theme.primitive["space-4"],
    borderBottomWidth: theme.focus.ringWidth,
    borderStyle: "dashed",
    borderColor: theme.color["border-control"],
    borderTopLeftRadius: theme.radius.md,
    borderTopRightRadius: theme.radius.md,
  },
  timeCaption: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  timeText: { ...theme.font.title, color: theme.color["on-surface"], fontVariant: ["tabular-nums"] },
  timeTextAccent: { color: cosmicColors.focus },
  arrow: { marginTop: theme.space.md },
  durations: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
  duration: {
    flex: 1,
    minWidth: 0,
    minHeight: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: theme.primitive["space-4"],
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.target.minSize / 2,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
  },
  durationSelected: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.action, backgroundColor: theme.color["action-subtle"] },
  durationLabel: { ...theme.font.label, color: theme.color["on-surface"], textAlign: "center" },
  durationLabelSelected: { fontWeight: theme.font.title.fontWeight },
  reminder: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  reminderText: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"], flexShrink: 1 },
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
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    padding: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
  },
  noticeText: { ...theme.font.label, color: theme.color["on-surface"], flex: 1 },
  footer: {
    paddingTop: theme.space.md,
    paddingHorizontal: theme.space.md,
    backgroundColor: theme.navbar.bg,
    borderTopWidth: theme.border.widthThin,
    borderTopColor: theme.color["border-subtle"],
    boxShadow: theme.shadow.bar,
  },
  // `bottom: "100%"` encosta o aviso no topo do rodapé, qualquer que seja a altura dele.
  warning: { position: "absolute", bottom: "100%", marginBottom: theme.space.sm },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
});
