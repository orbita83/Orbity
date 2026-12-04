import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { EnterTransition } from "./EnterTransition";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const DIALOG_MAX_WIDTH = theme.size.dialogIcon * 5;
const HOUR_COLUMNS = 6;
const MINUTE_COLUMNS = 2;

export type TimeGridOption = {
  value: number;
  label: string;
  /** Nome acessível, quando o rótulo visível sozinho não basta (ex.: "8 horas"). */
  accessibilityLabel?: string;
  selected: boolean;
};

export type TimeGridDialogProps = {
  visible: boolean;
  /** "Que horas começa?" na grade de horas; "Começa às 08:" na de minutos. */
  title: string;
  /** `hour`: grade de 6 colunas com as horas; `minute`: grade de 2 colunas com os quartos de hora. */
  mode: "hour" | "minute";
  options: readonly TimeGridOption[];
  onPick: (value: number) => void;
  backLabel: string;
  onBack: () => void;
  closeLabel: string;
  onClose: () => void;
};

const chunk = <T,>(items: readonly T[], size: number): T[][] => {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size) rows.push(items.slice(index, index + size));
  return rows;
};

/**
 * Grade rápida de horário (ODS 1.4, "Nova tarefa"): qualquer horário em dois toques, a hora e depois os
 * minutos. Diálogo com ✕ "Fechar" e, nos minutos, a seta "Voltar para as horas".
 */
export const TimeGridDialog = ({
  visible,
  title,
  mode,
  options,
  onPick,
  backLabel,
  onBack,
  closeLabel,
  onClose,
}: TimeGridDialogProps) => {
  const reduceMotion = useReduceMotion();
  const hours = mode === "hour";
  const columns = hours ? HOUR_COLUMNS : MINUTE_COLUMNS;
  const rows = chunk(options, columns);
  const pressedStyles = (pressed: boolean) => [pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale];
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={hours ? onClose : onBack}
      statusBarTranslucent
    >
      <View style={styles.scrim}>
        <ScrollView
          style={styles.scrimScroll}
          contentContainerStyle={styles.scrimContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <View accessibilityViewIsModal aria-modal style={styles.surface}>
            <View style={styles.header}>
              {hours ? null : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={backLabel}
                  onPress={onBack}
                  style={({ pressed }) => [styles.iconButton, styles.back, ...pressedStyles(pressed)]}
                >
                  <MaterialSymbol name="arrow_back" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
                </Pressable>
              )}
              <Text accessibilityRole="header" allowFontScaling style={styles.title}>
                {title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={closeLabel}
                onPress={onClose}
                style={({ pressed }) => [styles.iconButton, ...pressedStyles(pressed)]}
              >
                <MaterialSymbol name="close" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
              </Pressable>
            </View>
            <EnterTransition key={mode} style={styles.grid}>
              <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.gridInner}>
                {rows.map((row) => (
                  <View key={row[0]?.value} style={styles.row}>
                    {row.map((option) => (
                      <Pressable
                        key={option.value}
                        accessibilityRole="radio"
                        accessibilityLabel={option.accessibilityLabel ?? option.label}
                        accessibilityState={{ checked: option.selected, selected: option.selected }}
                        onPress={() => onPick(option.value)}
                        style={({ pressed }) => [
                          hours ? styles.hour : styles.minute,
                          option.selected && styles.optionSelected,
                          ...pressedStyles(pressed),
                        ]}
                      >
                        <Text
                          allowFontScaling
                          style={[
                            hours ? styles.hourLabel : styles.minuteLabel,
                            hours && option.selected && styles.hourLabelSelected,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    ))}
                    {row.length < columns
                      ? Array.from({ length: columns - row.length }, (_, index) => <View key={`gap-${index}`} style={styles.cellGap} />)
                      : null}
                  </View>
                ))}
              </View>
            </EnterTransition>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const cell = {
  flex: 1,
  minWidth: 0,
  alignItems: "center",
  justifyContent: "center",
  borderWidth: theme.border.widthThin,
  // Contorno de controle: ≥ 3:1 sobre o fundo da opção e o do diálogo (WCAG 1.4.11).
  borderColor: theme.color["border-control"],
  backgroundColor: theme.navbar.bg,
} as const;

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: theme.color.scrim },
  scrimScroll: { flex: 1 },
  scrimContent: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: theme.space.lg },
  surface: {
    width: "100%",
    maxWidth: DIALOG_MAX_WIDTH,
    gap: theme.space.md,
    paddingTop: theme.space.sm,
    paddingRight: theme.space.md,
    paddingBottom: theme.space.lg,
    paddingLeft: theme.space.lg,
    borderRadius: theme.sheet.radius,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
    boxShadow: theme.shadow.modal,
  },
  header: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  iconButton: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  back: { marginLeft: -theme.space.md + theme.primitive["space-4"] },
  title: { ...theme.font["card-title"], color: theme.color["on-surface"], flex: 1 },
  grid: { paddingRight: theme.space.sm },
  gridInner: { gap: theme.space.sm },
  row: { flexDirection: "row", gap: theme.space.sm },
  hour: { ...cell, minHeight: theme.target.minSize, borderRadius: theme.target.minSize / 2 },
  minute: { ...cell, minHeight: theme.size.dialogIcon - theme.space.lg - theme.space.sm, borderRadius: theme.radius.lg },
  optionSelected: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.action, backgroundColor: theme.color.action },
  cellGap: { flex: 1 },
  hourLabel: { ...theme.font.body, fontWeight: theme.font.label.fontWeight, color: theme.color["on-surface"], fontVariant: ["tabular-nums"] },
  hourLabelSelected: { fontWeight: theme.font.title.fontWeight },
  minuteLabel: { ...theme.font.title, color: theme.color["on-surface"], fontVariant: ["tabular-nums"] },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
});
