import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { cosmicBorders, cosmicGradients, themes } from "../theme/tokens";
import { GradientSurface } from "./GradientSurface";

const theme = themes.cosmic;

export type FormCardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Card dos formulários (ODS 1.4): `cosmicGradients.card`, contorno `cosmicBorders.card`, `radius.lg` e padding `space.md`. */
export const FormCard = ({ children, style }: FormCardProps) => (
  <View style={[styles.card, style]}>
    <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
    {children}
  </View>
);

const styles = StyleSheet.create({
  card: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    overflow: "hidden",
  },
});
