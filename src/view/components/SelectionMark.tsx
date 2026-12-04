import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const POP_EASING = Easing.bezier(...theme.motion.selectionPopEasing);

export type SelectionMarkProps = {
  selected: boolean;
  /** Muda a cada mudança na seleção; a marca preenchida pula (`motion.selection.pop`) quando ele muda. */
  popKey: string;
};

/** Marca de seleção de 28 dp num alvo de 48 dp (circulo-concluir.md, "Marca de seleção (1.4)"). */
export const SelectionMark = ({ selected, popKey }: SelectionMarkProps) => {
  const reduceMotion = useReduceMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const lastKey = useRef(popKey);

  useEffect(() => {
    if (lastKey.current === popKey) return;
    lastKey.current = popKey;
    if (!selected || reduceMotion) return;
    scale.setValue(theme.motion.selectionPopFrom);
    const animation = Animated.timing(scale, {
      toValue: 1,
      duration: theme.motion.selectionPop,
      easing: POP_EASING,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [popKey, reduceMotion, scale, selected]);

  return (
    <View style={styles.target}>
      <Animated.View style={[styles.mark, selected && styles.markOn, { transform: [{ scale }] }]}>
        {selected ? <MaterialSymbol name="check" color={theme.color["on-action"]} size={theme.size.selectionCheck} /> : null}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  target: { width: theme.target.minSize, height: theme.target.minSize, alignItems: "center", justifyContent: "center" },
  mark: {
    width: theme.size.selectionMark,
    height: theme.size.selectionMark,
    borderRadius: theme.size.selectionMark / 2,
    borderWidth: theme.focus.ringWidth,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.navbar.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  markOn: { backgroundColor: theme.color.action, borderColor: theme.color.action },
});
