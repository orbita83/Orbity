import { type ReactNode, useEffect, useState } from "react";
import { Animated, Easing, type StyleProp, type ViewStyle } from "react-native";
import { themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";

const motion = themes.cosmic.motion;
const STANDARD = Easing.bezier(...motion.easingStandard);
const POP_EASING = Easing.bezier(...motion.popEasing);

export type EnterTransitionProps = {
  /**
   * `rise` (`motion.form.rise`): sobe 8 dp e aparece, para um bloco que surge no formulário.
   * `pop` (`motion.form.pop`): cresce de 60% com um leve passo além, para a ilustração de uma confirmação.
   * `fade` (`motion.duration.medium`): só esmaece, para um aviso que aparece no lugar (ex.: rotina concluída).
   */
  variant?: "rise" | "pop" | "fade";
  /** `false` mostra o conteúdo já no lugar, sem a entrada (ex.: na primeira montagem da tela). Padrão: `true`. */
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Entrada única ao montar (ODS 1.4, formulários). Com movimento reduzido, o conteúdo já aparece no lugar. */
export const EnterTransition = ({ variant = "rise", animate = true, style, children }: EnterTransitionProps) => {
  const appearInPlace = useReduceMotion() || !animate;
  const [progress] = useState(() => new Animated.Value(appearInPlace ? 1 : 0));
  useEffect(() => {
    if (appearInPlace) {
      progress.setValue(1);
      return undefined;
    }
    const pop = variant === "pop";
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: pop ? motion.formPop : variant === "fade" ? motion.durationMedium : motion.formRise,
      easing: pop ? POP_EASING : STANDARD,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [appearInPlace, progress, variant]);

  const transform =
    variant === "pop"
      ? [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [motion.formPopFrom, 1] }) }]
      : variant === "fade"
        ? []
        : [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [motion.formRiseDistance, 0] }) }];
  const opacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: "clamp" });

  return <Animated.View style={[style, { opacity, transform }]}>{children}</Animated.View>;
};
