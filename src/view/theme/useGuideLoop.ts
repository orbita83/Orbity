import { useEffect, useState } from "react";
import { Animated, Easing } from "react-native";

/**
 * Valor de 0 a 1 que repete a cada `duration` ms, para as demonstrações em loop do Cosmos (toast guia
 * e tutorial). Cada volta recomeça ao terminar, em vez de `Animated.loop`, que não repete na web.
 * Com movimento reduzido, o valor fica parado em 1 (o quadro final da demonstração).
 */
export const useGuideLoop = (reduceMotion: boolean, duration: number) => {
  const [value] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion) {
      value.setValue(1);
      return undefined;
    }
    let current: Animated.CompositeAnimation | null = null;
    let stopped = false;
    const play = () => {
      value.setValue(0);
      current = Animated.timing(value, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      });
      current.start(({ finished }) => {
        if (finished && !stopped) play();
      });
    };
    play();
    return () => {
      stopped = true;
      current?.stop();
    };
  }, [duration, reduceMotion, value]);

  return value;
};
