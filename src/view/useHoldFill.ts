import { useEffect, useRef, useState } from "react";
import { Animated, Easing, type LayoutChangeEvent } from "react-native";
import { motionTokens } from "./theme/tokens";
import { useReduceMotion } from "./theme/useReduceMotion";

/**
 * Preenchimento do toque longo (ODS 1.3, fill-on-hold) dos cards de Tarefas e Rotinas: cresce da
 * esquerda para a direita enquanto o dedo segura e volta em `motion.duration.short` ao soltar antes.
 * Um toque rápido não mostra nada: o preenchimento e o contorno só aparecem depois de
 * `motion.duration.short` com o dedo parado, e o resto de `motion.duration.hold` completa o
 * preenchimento junto com a ativação da seleção. Com movimento reduzido, não anima: fica só o
 * contorno em `color.action`.
 */
export const useHoldFill = () => {
  const reduceMotion = useReduceMotion();
  const [progress] = useState(() => new Animated.Value(0));
  const [holding, setHolding] = useState(false);
  const [width, setWidth] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const begun = useRef(false);

  const cancelTimer = () => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  useEffect(() => cancelTimer, []);

  const start = () => {
    cancelTimer();
    timer.current = setTimeout(() => {
      timer.current = null;
      begun.current = true;
      setHolding(true);
      if (reduceMotion) return;
      Animated.timing(progress, {
        toValue: 1,
        duration: motionTokens.durationHold - motionTokens.durationShort,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start();
    }, motionTokens.durationShort);
  };
  const end = () => {
    cancelTimer();
    if (!begun.current) return;
    begun.current = false;
    setHolding(false);
    if (reduceMotion) return;
    Animated.timing(progress, { toValue: 0, duration: motionTokens.durationShort, useNativeDriver: true }).start();
  };

  /**
   * Zera na hora, sem animar. Chamado quando o toque longo ativa a seleção: o card troca de forma e o
   * "soltar" do dedo não chega mais, então o preenchimento ficaria cheio ao sair da seleção.
   */
  const reset = () => {
    cancelTimer();
    begun.current = false;
    setHolding(false);
    progress.stopAnimation();
    progress.setValue(0);
  };

  return {
    holding,
    reset,
    /** Pronto para medir: o preenchimento só aparece depois que a largura do card é conhecida. */
    ready: width > 0,
    onLayout: (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width),
    translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }),
    start,
    end,
  };
};
