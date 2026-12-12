import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";

const theme = themes.cosmic;

export type SecondaryButtonProps = {
  label: string;
  onPress: () => void;
  /** Ícone decorativo de 24 dp antes do rótulo (ex.: desfazer). */
  icon?: ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

/**
 * Botão secundário tonal (botao.md, 1.4): a ação que desfaz a principal no mesmo lugar dela.
 * Fundo `action-subtle`, contorno `border-control` e altura de botão; sem reflexo.
 */
export const SecondaryButton = ({ label, onPress, icon, accessibilityLabel, accessibilityHint }: SecondaryButtonProps) => {
  const reduceMotion = useReduceMotion();
  return (
    <View style={styles.outer}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.pressed,
          pressed && !reduceMotion && styles.pressedScale,
        ]}
      >
        <View style={styles.content}>
          {icon}
          <Text allowFontScaling style={styles.label}>
            {label}
          </Text>
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  // Mesmo recuo do anel de foco do PrimaryButton: os dois trocam de lugar no rodapé sem mudar de largura.
  outer: { padding: theme.button.focusOffset + theme.button.focusWidth },
  button: {
    minHeight: theme.button.minHeight,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.sm,
    borderRadius: theme.button.radius,
    borderWidth: theme.border.widthThin,
    // Contorno de controle (#284): ≥ 3:1 contra o próprio fundo e o rodapé em `navbar.bg`.
    borderColor: theme.color["border-control"],
    backgroundColor: theme.color["action-subtle"],
  },
  // Limitado à largura do botão: com fonte ampliada, o rótulo quebra em vez de sair do botão.
  content: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
  },
  label: {
    ...theme.font.label,
    flexShrink: 1,
    color: theme.color["on-surface"],
    textAlign: "center",
  },
  pressed: { opacity: theme.button.opacityPressed },
  pressedScale: { transform: [{ scale: theme.button.scalePressed }] },
});
