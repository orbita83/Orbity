import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet } from "react-native";
import { cosmicGradients, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { GradientSurface } from "./GradientSurface";

const theme = themes.cosmic;
const STANDARD = Easing.bezier(...theme.motion.easingStandard);

/**
 * Fundo do card na seleção (card-tarefa.md, "Seleção (1.4)"): o gradiente normal do card e, por cima,
 * o gradiente do selecionado, que aparece e some em `motion.selection.card`.
 */
export const SelectedCardSurface = ({ selected }: { selected: boolean }) => {
  const reduceMotion = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(selected ? 1 : 0));

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(selected ? 1 : 0);
      return;
    }
    const animation = Animated.timing(opacity, {
      toValue: selected ? 1 : 0,
      duration: theme.motion.selectionCard,
      easing: STANDARD,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [opacity, reduceMotion, selected]);

  return (
    <>
      <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
        <GradientSurface from={cosmicGradients.cardSelected[0]} to={cosmicGradients.cardSelected[1]} />
      </Animated.View>
    </>
  );
};
