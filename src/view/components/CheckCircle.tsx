import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const POP_EASING = Easing.bezier(...theme.motion.popEasing);

export type CheckCircleMarkProps = {
  checked: boolean;
  inactive?: boolean;
  disabled?: boolean;
};

/** Marca visual do círculo de concluir (24 dp dentro do quadro de 48 dp), para uso em controles compostos (#493). */
export const CheckCircleMark = ({ checked, inactive = false, disabled = false }: CheckCircleMarkProps) => (
  <View
    accessible={false}
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    style={styles.target}
  >
    <View
      testID="check-circle-mark"
      style={[styles.circle, inactive && !disabled && styles.circleInactive, checked && styles.checked]}
    >
      {checked ? <MaterialSymbol name="check" color={theme.color["on-action"]} size={theme.space.md} /> : null}
    </View>
  </View>
);

export type CheckCircleProps = {
  checked: boolean;
  onToggle: () => void;
  /** Nome lido pelo leitor de tela, com a ação e o item (ex.: "Concluir tarefa Revisar SOLID"). */
  accessibilityLabel: string;
  /** Dica opcional lida pelo leitor de tela (ex.: rotina fora do dia). */
  accessibilityHint?: string;
  disabled?: boolean;
  /** Aparência suavizada sem bloquear o toque, para a ViewModel explicar por que a ação está indisponível. */
  inactive?: boolean;
  /** O ✓ pula ao marcar (`motion.pop`), como em "Para hoje" na Tela Inicial. */
  pop?: boolean;
};

/** Círculo de concluir das listas de Tarefas e Rotinas: 24 dp visíveis dentro de um alvo de 48 dp. */
export const CheckCircle = ({
  checked,
  onToggle,
  accessibilityLabel,
  accessibilityHint,
  disabled = false,
  inactive = false,
  pop = false,
}: CheckCircleProps) => {
  const reduceMotion = useReduceMotion();
  const [progress] = useState(() => new Animated.Value(1));
  const wasChecked = useRef(checked);

  useEffect(() => {
    const before = wasChecked.current;
    wasChecked.current = checked;
    if (!pop || reduceMotion || before || !checked) return undefined;
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: theme.motion.pop, easing: POP_EASING, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [checked, pop, progress, reduceMotion]);

  const popStyle =
    checked && pop
      ? { opacity: progress, transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [theme.motion.popFrom, 1] }) }] }
      : null;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      disabled={disabled}
      onPress={onToggle}
      style={({ pressed }) => [
        styles.target,
        disabled && styles.disabled,
        pressed && styles.pressed,
        pressed && !reduceMotion && styles.pressedScale,
      ]}
    >
      <Animated.View
        testID="check-circle-mark"
        style={[styles.circle, inactive && !disabled && styles.circleInactive, checked && styles.checked, popStyle]}
      >
        {checked ? <MaterialSymbol name="check" color={theme.color["on-action"]} size={theme.space.md} /> : null}
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  target: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  disabled: { opacity: theme.button.opacityDisabled },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
  circle: {
    width: theme.navbar.iconSize,
    height: theme.navbar.iconSize,
    borderRadius: theme.navbar.iconSize / 2,
    borderWidth: theme.focus.ringWidth,
    borderColor: theme.color.action,
    // Explícito: sem valor, o Android mantém o tracejado do estado anterior (#462).
    borderStyle: "solid",
    alignItems: "center",
    justifyContent: "center",
  },
  // Contorno de controle (#7A70B8, contraste 4,14:1 sobre o card, 06-acessibilidade.md) + traço tracejado:
  // distingue visualmente a rotina fora do dia sem perder o contraste mínimo de 3:1 (ACE-1 / WCAG 1.4.11).
  circleInactive: {
    borderColor: theme.color["border-control"],
    borderStyle: "dashed",
  },
  checked: { backgroundColor: theme.color.action },
});
