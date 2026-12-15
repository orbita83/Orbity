import { type ComponentRef, forwardRef, useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { formatStardustBalance } from "../stardustCopy";
import { coinTokens, cosmicBorders, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { CoinIcon } from "./CoinIcon";

const theme = themes.cosmic;

export type CoinBalanceProps = {
  /** Saldo de poeira estelar. `null` enquanto carrega. */
  balance: number | null;
  /** Anuncia ao leitor de tela cada mudança do saldo, sem mover o foco (WCAG 4.1.3). Fora do padrão: a Tela Inicial já anuncia por outro caminho. */
  announceChanges?: boolean;
};

/**
 * Saldo de poeira estelar (ODS 1.4, `CoinBalance`): pílula com a moeda e o número. Pula de leve quando o
 * saldo muda (`motion.coin.bump`), sem pular com movimento reduzido. O `ref` aponta para a pílula,
 * para quem anima moedas até ela saber onde ela está.
 */
export const CoinBalance = forwardRef<ComponentRef<typeof View>, CoinBalanceProps>(function CoinBalance({ balance, announceChanges = false }, ref) {
  const reduceMotion = useReduceMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const previous = useRef(balance);

  useEffect(() => {
    const before = previous.current;
    previous.current = balance;
    if (reduceMotion || before === null || balance === null || before === balance) return undefined;
    const animation = Animated.sequence([
      Animated.timing(scale, {
        toValue: theme.motion.coinBumpScale,
        duration: theme.motion.coinBump * 0.45,
        easing: Easing.out(Easing.back(2)),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: theme.motion.coinBump * 0.55,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [balance, reduceMotion, scale]);

  return (
    <View
      ref={ref}
      accessible
      accessibilityRole="text"
      accessibilityLiveRegion={announceChanges ? "polite" : undefined}
      accessibilityLabel={balance === null ? "Carregando sua poeira estelar" : formatStardustBalance(balance)}
      style={styles.pill}
    >
      <CoinIcon size="balance" />
      <Animated.View style={{ transform: [{ scale }] }}>
        <Text allowFontScaling style={styles.value}>
          {balance === null ? "…" : balance}
        </Text>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    minHeight: coinTokens.balanceHeight,
    paddingLeft: theme.primitive["space-4"] + theme.border.widthThin,
    paddingRight: theme.space.md,
    borderRadius: coinTokens.balanceHeight / 2,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.color["surface-variant"],
  },
  value: { ...theme.font["card-title"], fontVariant: ["tabular-nums"], color: theme.color["on-surface"] },
});
