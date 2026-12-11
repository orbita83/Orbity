import { Pressable, type StyleProp, StyleSheet, Text, type ViewStyle } from "react-native";
import { cosmicColors, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";

const theme = themes.cosmic;

export type TextButtonProps = {
  label: string;
  /** Ícone de 20 dp antes do rótulo (ex.: "add" em "+ Adicionar descrição"). */
  icon?: MaterialSymbolName;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  /** Nome falado quando o texto visível é curto demais (deve começar pelo texto visível, WCAG 2.5.3). */
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

/** Botão de texto dos formulários (ODS 1.4): rótulo em `color.focus`, sem fundo, 48 dp de altura. */
export const TextButton = ({ label, icon, onPress, style, accessibilityLabel, accessibilityHint }: TextButtonProps) => {
  const reduceMotion = useReduceMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.button, style, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
    >
      {icon ? <MaterialSymbol name={icon} color={cosmicColors.focus} size={theme.space.md + theme.primitive["space-4"]} /> : null}
      <Text allowFontScaling style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.radius.md,
  },
  label: { ...theme.font.label, color: cosmicColors.focus },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
});
