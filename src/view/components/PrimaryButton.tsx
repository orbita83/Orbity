import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { effectTokens, themes, type OrbityTheme } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { ShineSweep } from "./ShineSweep";

export type PrimaryButtonProps = {
  label: string;
  /** Rótulo falado quando o texto visível é curto demais (deve começar pelo texto visível). */
  accessibilityLabel?: string;
  onPress: () => void;
  accessibilityHint?: string;
  /** Link externo mantém o mesmo visual, com semântica de link para leitores de tela. */
  accessibilityRole?: "button" | "link";
  disabled?: boolean;
  /** Aparência suavizada sem bloquear o toque, para a ViewModel responder com um aviso explicativo. */
  inactive?: boolean;
  /** Ação em andamento (ex.: "Salvando..."): anuncia `busy` ao leitor de tela. */
  busy?: boolean;
  theme?: OrbityTheme;
  /** Ícone decorativo antes do rótulo (ex.: play no Iniciar foco). */
  icon?: ReactNode;
  /**
   * Reflexo laminado (ODS 1.4): só no botão principal da tela e nos botões de coletar estrelas.
   * Não aparece com o botão desabilitado nem com movimento reduzido.
   */
  shine?: boolean;
  /** Atraso da primeira passada do reflexo, para botões vizinhos não brilharem juntos (ms). */
  shineDelay?: number;
  /** Reflexo no ritmo de formulário (6 s, 0,4 s depois de abrir), nos botões de criar e salvar. */
  shineCalm?: boolean;
  /** Sombra flutuante (`shadow.dock`), para o botão que paira sobre a lista ([ExtendedFab]). */
  elevated?: boolean;
  /** `large`: 56 dp, `radius.lg` e `font.card-title`, no botão de iniciar o foco (protótipo FocoNova04). */
  size?: "default" | "large";
};

export const PrimaryButton = ({
  label,
  accessibilityLabel,
  onPress,
  accessibilityHint,
  accessibilityRole = "button",
  disabled = false,
  inactive = false,
  busy = false,
  theme = themes.light,
  icon,
  shine = false,
  shineDelay = 0,
  shineCalm = false,
  elevated = false,
  size = "default",
}: PrimaryButtonProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const reduceMotion = useReduceMotion();
  const visuallyDisabled = disabled || inactive;
  const styles = createStyles(theme, isFocused, visuallyDisabled, size === "large");

  return (
    <View style={styles.focusContainer}>
      <Pressable
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled, busy }}
        disabled={disabled}
        onPress={onPress}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        style={({ pressed }) => [
          styles.button,
          elevated && styles.buttonElevated,
          pressed && styles.buttonPressed,
          pressed && !reduceMotion && styles.buttonPressedScale,
        ]}
      >
        {shine && !visuallyDisabled ? <ShineSweep calm={shineCalm} delay={shineCalm ? effectTokens.shine.delayForm + shineDelay : shineDelay} /> : null}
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

const createStyles = (theme: OrbityTheme, isFocused: boolean, disabled: boolean, large: boolean) => {
  const radius = large ? theme.radius.lg : theme.button.radius;
  return StyleSheet.create({
    focusContainer: {
      borderColor: theme.button.focusColor,
      borderRadius: radius + theme.button.focusOffset + theme.button.focusWidth,
      borderWidth: isFocused ? theme.button.focusWidth : 0,
      padding: isFocused
        ? theme.button.focusOffset
        : theme.button.focusOffset + theme.button.focusWidth,
    },
    button: {
      alignItems: "center",
      backgroundColor: disabled ? theme.button.bgDisabled : theme.button.bg,
      borderRadius: radius,
      justifyContent: "center",
      minHeight: large ? theme.button.minHeight + theme.space.sm : theme.button.minHeight,
      minWidth: theme.button.minWidth,
      paddingHorizontal: theme.space.md,
      paddingVertical: theme.space.sm,
      boxShadow: theme.button.shadow,
    },
    buttonElevated: {
      boxShadow: theme.shadow.dock,
    },
    // 1.2: o pressionado usa escala e opacidade, sem cor nova.
    buttonPressed: {
      opacity: theme.button.opacityPressed,
    },
    buttonPressedScale: {
      transform: [{ scale: theme.button.scalePressed }],
    },
    content: {
      alignItems: "center",
      flexDirection: "row",
      gap: theme.space.sm,
      justifyContent: "center",
    },
    label: {
      ...(large ? theme.font["card-title"] : theme.font.label),
      color: disabled ? theme.button.labelDisabled : theme.button.label,
      textAlign: "center",
    },
  });
};
