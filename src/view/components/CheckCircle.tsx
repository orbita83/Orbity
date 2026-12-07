import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet } from "react-native";
import { themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const POP_EASING = Easing.bezier(...theme.motion.popEasing);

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
  const visuallyDisabled = disabled || inactive;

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
        visuallyDisabled && styles.disabled,
        pressed && styles.pressed,
        pressed && !reduceMotion && styles.pressedScale,
      ]}
    >
      <Animated.View style={[styles.circle, checked && styles.checked, popStyle]}>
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
    alignItems: "center",
    justifyContent: "center",
  },
  checked: { backgroundColor: theme.color.action },
});
