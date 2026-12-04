import { useEffect, useState } from "react";
import { Animated, StyleSheet, Text } from "react-native";
import { cosmicColors, themes } from "../theme/tokens";
import { CoinIcon } from "./CoinIcon";

const theme = themes.cosmic;
/** Entra até 8% do tempo e começa a sair aos 85% (`motion.toast.visible`). */
const STEPS = [0, 0.08, 0.85, 1];

export type EarnedStarNoticeProps = {
  message: string;
  reduceMotion: boolean;
};

/**
 * Aviso da estrela do dia na Tela Inicial (ODS 1.4, 05-padroes F1/F2, passo 7): desce, fica por
 * `motion.toast.visible` e sobe ao sair. É anunciado sem mover o foco. Com movimento reduzido, aparece
 * parado. Quem usa remonta o aviso (`key`) a cada novo ganho.
 */
export const EarnedStarNotice = ({ message, reduceMotion }: EarnedStarNoticeProps) => {
  const [progress] = useState(() => new Animated.Value(0));
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const animation = Animated.timing(progress, { toValue: 1, duration: theme.motion.toastVisible, useNativeDriver: true });
    animation.start(({ finished }) => {
      if (finished) setGone(true);
    });
    return () => animation.stop();
  }, [progress, reduceMotion]);

  if (gone) return null;
  const motionStyle = reduceMotion
    ? null
    : {
        opacity: progress.interpolate({ inputRange: STEPS, outputRange: [0, 1, 1, 0] }),
        transform: [{ translateY: progress.interpolate({ inputRange: STEPS, outputRange: [-theme.space.sm, 0, 0, -theme.space.sm] }) }],
      };

  return (
    <Animated.View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" accessibilityLabel={message} style={[styles.notice, motionStyle]}>
      <CoinIcon size="text" />
      <Text allowFontScaling style={styles.message}>
        {message}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingVertical: theme.space.sm,
    paddingHorizontal: theme.space.sm + theme.primitive["space-4"],
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicColors.streakFlame,
    backgroundColor: theme.color["action-subtle"],
  },
  message: { ...theme.font.label, color: theme.color["on-surface"], flex: 1 },
});
