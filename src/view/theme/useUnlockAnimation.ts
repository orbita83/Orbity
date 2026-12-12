import { useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";
import { themes } from "./tokens";

const theme = themes.cosmic;
const SHAKE_ANGLE = `${theme.motion.unlockShakeDegrees}deg`;

/**
 * Animação de desbloqueio de planeta (motion.unlock.*): o cadeado balança, cresce e some, e o planeta
 * acende com um pulo; com movimento reduzido, mostra só o quadro final. Enquanto `playing` é falso, devolve os estilos parados (cadeado visível).
 */
export function useUnlockAnimation(playing: boolean, reduceMotion = false) {
  const [shake] = useState(() => new Animated.Value(0));
  const [release] = useState(() => new Animated.Value(0));
  const [reveal] = useState(() => new Animated.Value(0));
  // Revelação concluída (ou pulada por movimento reduzido): mudar a preferência depois não a reinicia.
  const done = useRef(false);

  useEffect(() => {
    if (!playing) {
      done.current = false;
      return;
    }
    if (reduceMotion) {
      done.current = true;
      // Movimento reduzido (inclusive ligado durante a sequência): vai direto ao quadro final.
      shake.setValue(0);
      release.setValue(1);
      reveal.setValue(1);
      return;
    }
    if (done.current) return;
    shake.setValue(0);
    release.setValue(0);
    reveal.setValue(0);
    const step = (value: Animated.Value, toValue: number, duration: number) =>
      Animated.timing(value, { toValue, duration, useNativeDriver: true });
    const animation = Animated.sequence([
      step(shake, 1, theme.motion.durationShort),
      step(shake, -1, theme.motion.durationShort),
      step(shake, 0, theme.motion.durationShort),
      step(release, 1, theme.motion.durationMedium),
      Animated.timing(reveal, {
        toValue: 1,
        duration: theme.motion.pop,
        easing: Easing.bezier(...theme.motion.popEasing),
        useNativeDriver: true,
      }),
    ]);
    animation.start(({ finished }) => {
      if (finished) done.current = true;
    });
    return () => animation.stop();
  }, [playing, reduceMotion, shake, release, reveal]);

  const lockStyle = {
    opacity: release.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    transform: [
      { scale: release.interpolate({ inputRange: [0, 1], outputRange: [1, theme.motion.unlockReleaseScale] }) },
      { rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: [`-${SHAKE_ANGLE}`, SHAKE_ANGLE] }) },
    ],
  };
  const planetStyle = {
    opacity: reveal.interpolate({
      inputRange: [0, 1],
      outputRange: [theme.button.opacityDisabled, 1],
      extrapolate: "clamp" as const,
    }),
    transform: [
      {
        scale: reveal.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [1, theme.motion.unlockPulseScale, 1],
        }),
      },
    ],
  };
  return { lockStyle, planetStyle };
}
