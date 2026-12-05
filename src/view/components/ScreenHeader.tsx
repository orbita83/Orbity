import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;

export type ScreenHeaderProps = {
  title: string;
  onBack: () => void;
  /** "back" para telas empilhadas (seta) e "close" para formulários que podem ser descartados (✕). */
  variant?: "back" | "close";
  /** Nome do botão no leitor de tela (ex.: "Voltar para Rotinas", "Fechar sem criar"). */
  backLabel: string;
  /** Respiro horizontal para recortes de tela em paisagem. */
  insetLeft?: number;
  insetRight?: number;
  /** Conteúdo à direita do título (ex.: o saldo de estrelas nas Conquistas). */
  trailing?: ReactNode;
  /** Título discreto (`font.card-title`, `color.on-surface-variant`) dos formulários da 1.4, que destacam o próprio campo. */
  subtle?: boolean;
};

/** Cabeçalho das telas que abrem por cima de uma aba: botão de 48 dp e título da tela. */
export const ScreenHeader = ({
  title,
  onBack,
  variant = "back",
  backLabel,
  insetLeft = 0,
  insetRight = 0,
  trailing,
  subtle = false,
}: ScreenHeaderProps) => {
  const reduceMotion = useReduceMotion();
  return (
    <View
      style={[
        styles.header,
        {
          paddingLeft: theme.primitive["space-4"] + insetLeft,
          paddingRight: theme.space.md + insetRight,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        onPress={onBack}
        style={({ pressed }) => [styles.back, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
      >
        <MaterialSymbol
          name={variant === "close" ? "close" : "arrow_back"}
          color={theme.color["on-surface"]}
          size={theme.navbar.iconSize}
        />
      </Pressable>
      <Text accessibilityRole="header" allowFontScaling style={[styles.title, subtle && styles.titleSubtle]}>
        {title}
      </Text>
      {trailing}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingTop: theme.space.lg,
    paddingBottom: theme.space.sm,
    paddingLeft: theme.primitive["space-4"],
    paddingRight: theme.space.md,
  },
  back: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
  title: { ...theme.font.title, color: theme.color["on-surface"], flex: 1 },
  titleSubtle: { ...theme.font["card-title"], color: theme.color["on-surface-variant"] },
});
