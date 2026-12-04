import { StyleSheet, Text, View } from "react-native";
import { CATEGORY_TINT_OPACITY, categoryColors, cosmicBorders, themes, type CategoryHue, type OrbityTheme } from "../theme/tokens";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";

export type CategoryTagProps = {
  /** Rótulo visível da categoria (ex.: "Programação"). */
  label: string;
  /** Ícone do Material Symbols que acompanha o rótulo; a tag nunca depende só da cor. */
  symbol: MaterialSymbolName;
  theme?: OrbityTheme;
  /** Variante com tom (1.4): fundo com o tom a 12%, contorno de card e ícone no tom. */
  hue?: CategoryHue;
};

/**
 * Tag informativa de categoria de estudo (tag-categoria.md). Não é interativa: não recebe toque
 * nem foco, e o leitor de tela anuncia "Categoria: <rótulo>".
 */
export const CategoryTag = ({ label, symbol, theme = themes.cosmic, hue }: CategoryTagProps) => {
  const styles = createStyles(theme);

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={`Categoria: ${label}`} style={[styles.tag, hue && styles.tinted]}>
      {hue ? <View style={[StyleSheet.absoluteFill, styles.tint, { backgroundColor: categoryColors[hue] }]} /> : null}
      <MaterialSymbol name={symbol} filled color={hue ? categoryColors[hue] : theme.color["on-surface"]} size={theme.space.md} />
      <Text allowFontScaling style={styles.label}>
        {label}
      </Text>
    </View>
  );
};

const createStyles = (theme: OrbityTheme) =>
  StyleSheet.create({
    tag: {
      alignItems: "center",
      alignSelf: "flex-start",
      backgroundColor: theme.color["action-subtle"],
      borderRadius: theme.radius.md,
      flexDirection: "row",
      flexShrink: 1,
      gap: theme.primitive["space-4"],
      paddingHorizontal: theme.space.sm,
      paddingVertical: theme.primitive["space-4"],
    },
    tinted: {
      backgroundColor: theme.color["surface-variant"],
      borderColor: cosmicBorders.card,
      borderWidth: theme.border.widthThin,
      gap: theme.space.sm,
      overflow: "hidden",
      paddingLeft: theme.space.sm,
      paddingRight: theme.space.md,
    },
    tint: { opacity: CATEGORY_TINT_OPACITY },
    label: {
      ...theme.font.label,
      color: theme.color["on-surface"],
      flexShrink: 1,
    },
  });
