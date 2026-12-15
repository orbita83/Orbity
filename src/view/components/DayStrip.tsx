import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { cosmicColors, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";

const theme = themes.cosmic;

export type DayChip = {
  key: string;
  /** Linha de cima, pequena (ex.: "Hoje", "Qui", "Sem"). */
  top: string;
  /** Linha principal (ex.: "3", "data"); com `icon`, o ícone fica no lugar dela. */
  main?: string;
  /** `true` quando `main` é palavra (ex.: "data"): fica no tamanho de rótulo. */
  mainIsWord?: boolean;
  icon?: MaterialSymbolName;
  /** Nome acessível completo (ex.: "Hoje, 3 de dezembro"). */
  accessibilityLabel: string;
  selected: boolean;
  /** `false` para um botão que abre outra escolha (ex.: "Outra data"); o padrão é uma opção do grupo. */
  radio?: boolean;
  onPress: () => void;
};

export type DayStripProps = {
  /** Nome do grupo (ex.: "Dia"). */
  accessibilityLabel: string;
  chips: readonly DayChip[];
  /** Recuo à esquerda da rolagem (o card não tem padding à direita, para a faixa sair pela borda). */
  inset?: number;
};

/** Faixa horizontal de dias em chips de 56 × 72 dp (ODS 1.4, "Nova tarefa"). */
export const DayStrip = ({ accessibilityLabel, chips, inset = 0 }: DayStripProps) => {
  const reduceMotion = useReduceMotion();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      contentContainerStyle={[styles.row, { paddingLeft: inset }]}
    >
      {chips.map((chip) => {
        const radio = chip.radio !== false;
        return (
          <Pressable
            key={chip.key}
            accessibilityRole={radio ? "radio" : "button"}
            accessibilityLabel={chip.accessibilityLabel}
            accessibilityState={radio ? { checked: chip.selected, selected: chip.selected } : undefined}
            onPress={chip.onPress}
            style={({ pressed }) => [
              styles.chip,
              chip.selected && styles.chipSelected,
              pressed && styles.pressed,
              pressed && !reduceMotion && styles.pressedScale,
            ]}
          >
            <Text allowFontScaling style={[styles.top, chip.selected && styles.topSelected]}>
              {chip.top}
            </Text>
            {chip.icon ? (
              <View style={styles.iconSlot}>
                <MaterialSymbol name={chip.icon} color={cosmicColors.focus} size={theme.space.md + theme.primitive["space-4"]} />
              </View>
            ) : (
              <Text allowFontScaling style={[styles.main, chip.mainIsWord && styles.mainWord]}>
                {chip.main}
              </Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: { gap: theme.space.sm, paddingVertical: theme.primitive["space-4"] / 2, paddingRight: theme.space.md },
  chip: {
    minWidth: theme.size.dayChipWidth,
    minHeight: theme.size.dayChipHeight,
    paddingHorizontal: theme.space.sm,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.primitive["space-4"] / 2,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.navbar.bg,
  },
  chipSelected: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.action, backgroundColor: theme.color.action },
  top: { ...theme.font.caption, fontWeight: theme.font.label.fontWeight, color: theme.color["on-surface-variant"] },
  topSelected: { color: theme.color["on-surface"] },
  main: { ...theme.font.title, lineHeight: theme.space.lg, fontSize: theme.space.md + theme.primitive["space-4"], color: theme.color["on-surface"] },
  mainWord: { fontSize: theme.font.label.fontSize },
  iconSlot: { height: theme.space.lg, justifyContent: "center" },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
});
