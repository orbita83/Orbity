import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { EnterTransition } from "./EnterTransition";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;

export type HeroTitleFieldProps = {
  /** Rótulo visível pequeno, acima do campo (ex.: "Título"). */
  label: string;
  /** Nome acessível, começando pelo rótulo visível (ex.: "Título da tarefa"). */
  accessibilityLabel: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  /** Mensagem de erro; aparece embaixo, com ícone, e a linha fica vermelha. */
  error?: string | null;
};

/**
 * Título em destaque do topo dos formulários (campos-formulario.md, "Título em destaque (1.4)"): texto
 * grande e centrado, sublinhado de 2 dp, rótulo pequeno visível e erro com ícone (WCAG 3.3.1 e 3.3.2).
 */
export const HeroTitleField = ({ label, accessibilityLabel, value, onChangeText, placeholder, error }: HeroTitleFieldProps) => {
  const [focused, setFocused] = useState(false);
  const lineColor = error ? theme.color.error : focused ? cosmicColors.focus : cosmicBorders.sheet;
  return (
    <View style={styles.root}>
      <Text allowFontScaling style={styles.label} importantForAccessibility="no">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={accessibilityLabel}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={cosmicColors.inactive}
        selectionColor={cosmicColors.focus}
        cursorColor={cosmicColors.focus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        allowFontScaling
        returnKeyType="done"
        style={[styles.input, { borderBottomColor: lineColor }]}
      />
      {error ? (
        <EnterTransition style={styles.errorRow}>
          <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorInner}>
            <MaterialSymbol name="error" filled color={theme.color.error} size={theme.space.md + theme.primitive["space-4"]} />
            <Text allowFontScaling style={styles.errorText}>
              {error}
            </Text>
          </View>
        </EnterTransition>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignSelf: "stretch", alignItems: "center", gap: theme.primitive["space-4"] },
  label: { ...theme.font.caption, color: theme.color["on-surface-variant"], textAlign: "center" },
  input: {
    ...theme.font.title,
    alignSelf: "stretch",
    minHeight: theme.target.minSize,
    paddingHorizontal: theme.space.sm,
    paddingVertical: 0,
    borderBottomWidth: theme.focus.ringWidth,
    color: theme.color["on-surface"],
    textAlign: "center",
  },
  errorRow: { marginTop: theme.space.sm },
  errorInner: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  errorText: { ...theme.font["body-sm"], color: theme.color["on-surface"], flexShrink: 1 },
});
