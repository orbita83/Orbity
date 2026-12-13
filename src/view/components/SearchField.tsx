import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { cosmicColors, themes } from "../theme/tokens";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;

export type SearchFieldProps = {
  /** Texto de ajuda e nome no leitor de tela (ex.: "Buscar rotinas"). */
  label: string;
  value: string;
  onChangeText: (value: string) => void;
};

/** Busca rápida de uma lista: filtra enquanto o estudante digita (campos-formulario.md, "Busca em listas"). */
export const SearchField = ({ label, value, onChangeText }: SearchFieldProps) => {
  const [focused, setFocused] = useState(false);
  return (
    <View accessibilityRole="search" style={[styles.field, focused && styles.focused]}>
      <MaterialSymbol name="search" color={cosmicColors.inactive} size={theme.navbar.iconSize} />
      <TextInput
        accessibilityLabel={label}
        allowFontScaling
        value={value}
        onChangeText={onChangeText}
        placeholder={label}
        placeholderTextColor={cosmicColors.inactive}
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.input}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  field: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.navbar.bg,
  },
  focused: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.focus },
  input: { ...theme.font.body, flex: 1, minWidth: 0, minHeight: theme.target.minSize, color: theme.color["on-surface"] },
});
