import { Pressable, StyleSheet, Text, View } from "react-native";
import { categoryColors, cosmicBorders, cosmicColors, themes, type CategoryHue } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";

const theme = themes.cosmic;

export type CategoryChoice = {
  /** Identificador devolvido em `onSelect` ("" para a opção sem categoria). */
  id: string;
  label: string;
  symbol: MaterialSymbolName;
  /** Tom da categoria; sem tom, usa `color.focus`. */
  hue?: CategoryHue;
};

export type CategoryChooserProps = {
  /** Nome do grupo para o leitor de tela (ex.: "Categoria"). */
  accessibilityLabel: string;
  options: readonly CategoryChoice[];
  selectedId: string;
  onSelect: (id: string) => void;
  /** Mostra o nome da escolhida embaixo (padrão). A Nova rotina não mostra: o nome da rotina já ocupa o topo. */
  showLabel?: boolean;
};

/**
 * Escolha de categoria em círculos de 48 dp (ODS 1.4, "Nova tarefa"): grupo de opções exclusivas, com o
 * nome da escolhida embaixo. A escolhida fica preenchida no tom dela; a categoria nunca depende só da cor.
 */
export const CategoryChooser = ({ accessibilityLabel, options, selectedId, onSelect, showLabel = true }: CategoryChooserProps) => {
  const reduceMotion = useReduceMotion();
  const current = options.find((option) => option.id === selectedId) ?? options[0];
  const currentColor = current?.hue ? categoryColors[current.hue] : theme.color["on-surface-variant"];
  return (
    <View style={styles.root}>
      <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.group}>
        {options.map((option) => {
          const selected = option.id === selectedId;
          const hue = option.hue ? categoryColors[option.hue] : cosmicColors.focus;
          return (
            <Pressable
              key={option.id || "none"}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: selected, selected }}
              onPress={() => onSelect(option.id)}
              style={({ pressed }) => [
                styles.option,
                selected && { backgroundColor: hue, borderColor: hue, borderWidth: theme.focus.ringWidth },
                pressed && styles.pressed,
                pressed && !reduceMotion && styles.pressedScale,
              ]}
            >
              <MaterialSymbol name={option.symbol} filled color={selected ? theme.color.surface : hue} size={theme.navbar.iconSize} />
            </Pressable>
          );
        })}
      </View>
      {showLabel && current ? (
        <Text allowFontScaling style={[styles.label, { color: currentColor }]}>
          {current.label}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: "center", gap: theme.space.md, alignSelf: "stretch" },
  group: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: theme.primitive["space-4"] },
  option: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    borderRadius: theme.target.minSize / 2,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.navbar.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { ...theme.font.label, textAlign: "center" },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
});
