import type { ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { themes, type OrbityTheme } from "../theme/tokens";
import { PrimaryButton } from "./PrimaryButton";

export type ExtendedFabProps = {
  label: string;
  onPress: () => void;
  /** Ícone decorativo antes do rótulo (ex.: `add`). */
  icon?: ReactNode;
  theme?: OrbityTheme;
  /** Altura ocupada, para a tela afastar o Snackbar e não cobrir o botão. */
  onLayout?: (event: LayoutChangeEvent) => void;
  testID?: string;
};

/**
 * Botão flutuante estendido (#408): a ação principal da lista ("+ Nova tarefa") no canto inferior
 * direito, acima da barra de abas, sempre à vista com a lista rolada. Tem o visual do
 * [PrimaryButton] com a sombra `shadow.dock`; a tela some com ele na seleção múltipla.
 */
export const ExtendedFab = ({ label, onPress, icon, theme = themes.cosmic, onLayout, testID }: ExtendedFabProps) => {
  const styles = createStyles(theme);
  // Em paisagem, a barra do sistema pode ficar à direita: o afastamento soma a área segura.
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={[styles.anchor, { right: theme.space.md + insets.right }]} onLayout={onLayout} testID={testID}>
      <PrimaryButton theme={theme} label={label} icon={icon} onPress={onPress} elevated />
    </View>
  );
};

const createStyles = (theme: OrbityTheme) =>
  StyleSheet.create({
    anchor: {
      position: "absolute",
      right: theme.space.md,
      bottom: theme.space.md,
    },
  });
