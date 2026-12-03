import { StyleSheet, View } from "react-native";
import { CATEGORY_TINT_OPACITY, categoryColors, cosmicBorders, cosmicColors, themes, type CategoryHue } from "../theme/tokens";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";

const theme = themes.cosmic;

export type IconTileProps = {
  icon: MaterialSymbolName;
  /**
   * Tom da categoria (ODS 1.4): pinta o ícone e o fundo dele a 12%. Sem tom, o quadro fica no estilo
   * neutro (ícone lavanda sobre `action-subtle`).
   */
  hue?: CategoryHue;
  /** `md` (60 dp, cards de rotina e categoria) ou `sm` (40 dp, listas compactas como "Para hoje"). */
  size?: "md" | "sm";
};

/** Quadro decorativo com o ícone de um item (ex.: o ícone escolhido para uma rotina ou categoria). */
export const IconTile = ({ icon, hue, size = "md" }: IconTileProps) => {
  const small = size === "sm";
  const color = hue ? categoryColors[hue] : cosmicColors.focus;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, small && styles.small, hue && styles.tinted]}
    >
      {hue ? <View style={[styles.tint, { backgroundColor: categoryColors[hue] }]} /> : null}
      <MaterialSymbol name={icon} filled color={color} size={small ? theme.navbar.iconSize : theme.size.iconLg} />
    </View>
  );
};

const styles = StyleSheet.create({
  tile: {
    width: theme.achievement.size,
    height: theme.achievement.size,
    borderRadius: theme.achievement.radius,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.color["action-subtle"],
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  small: {
    width: theme.space.lg + theme.space.md,
    height: theme.space.lg + theme.space.md,
    borderRadius: theme.radius.md,
  },
  // Com tom, o fundo é o card e o próprio tom a 12% por cima (category.tint-opacity).
  tinted: { backgroundColor: theme.color["surface-variant"], borderColor: theme.color["border-subtle"] },
  tint: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, opacity: CATEGORY_TINT_OPACITY },
});
