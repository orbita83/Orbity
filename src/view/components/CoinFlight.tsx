import { useEffect, useMemo, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { coinTokens, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { CoinIcon } from "./CoinIcon";

const theme = themes.cosmic;
/** No máximo 6 moedas voam por coleta, mesmo quando entram mais estrelas. */
const MAX_COINS = 6;
const COIN_SIZE = coinTokens.size.button;

export type Point = { readonly x: number; readonly y: number };

export type CoinFlightRequest = {
  /** Muda a cada coleta, para disparar a animação de novo. */
  readonly key: number;
  /** Onde as moedas saem (o toque no botão) e para onde vão (o saldo), no sistema da tela. */
  readonly from: Point;
  readonly to: Point;
  readonly count: number;
};

type Coin = { readonly id: string; readonly progress: Animated.Value; readonly jumpX: number; readonly jumpY: number };

/**
 * Moedas que voam do botão Coletar até o saldo (ODS 1.4, `motion.coin.flight`). Decorativas, por cima
 * da tela e sem receber toques; o resultado já está em texto e é anunciado ao leitor de tela. Com
 * movimento reduzido, nada voa.
 */
export const CoinFlight = ({ request }: { request: CoinFlightRequest | null }) => {
  const reduceMotion = useReduceMotion();
  // Coleta cujas moedas já chegaram ao saldo: some da tela.
  const [landedKey, setLandedKey] = useState<number | null>(null);

  const coins = useMemo<readonly Coin[]>(() => {
    if (!request) return [];
    const count = Math.min(Math.max(request.count, 1), MAX_COINS);
    return Array.from({ length: count }, (_, index) => ({
      id: `${request.key}-${index}`,
      progress: new Animated.Value(0),
      // Espalha as moedas num leque curto antes de seguirem para o saldo.
      jumpX: (index - (count - 1) / 2) * theme.space.md,
      jumpY: -(theme.space.lg + (index % 2) * theme.space.sm),
    }));
  }, [request]);

  useEffect(() => {
    if (!request || reduceMotion || coins.length === 0) return undefined;
    const animation = Animated.stagger(
      theme.motion.coinFlightStagger,
      coins.map((coin) =>
        Animated.timing(coin.progress, {
          toValue: 1,
          duration: theme.motion.coinFlight,
          easing: Easing.bezier(0.55, 0, 0.3, 1),
          useNativeDriver: true,
        }),
      ),
    );
    animation.start(({ finished }) => {
      if (finished) setLandedKey(request.key);
    });
    return () => animation.stop();
  }, [coins, reduceMotion, request]);

  if (!request || reduceMotion || coins.length === 0 || landedKey === request.key) return null;
  const dx = request.to.x - request.from.x;
  const dy = request.to.y - request.from.y;

  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      {coins.map((coin) => {
        const translateX = coin.progress.interpolate({ inputRange: [0, 0.12, 1], outputRange: [0, coin.jumpX, dx] });
        const translateY = coin.progress.interpolate({ inputRange: [0, 0.12, 1], outputRange: [0, coin.jumpY, dy] });
        const scale = coin.progress.interpolate({ inputRange: [0, 0.12, 1], outputRange: [0.6, 1.15, 0.5] });
        const opacity = coin.progress.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 1, 1, 0] });
        return (
          <Animated.View
            key={coin.id}
            style={[
              styles.coin,
              { left: request.from.x - COIN_SIZE / 2, top: request.from.y - COIN_SIZE / 2, opacity },
              { transform: [{ translateX }, { translateY }, { scale }] },
            ]}
          >
            <CoinIcon size="button" />
          </Animated.View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  coin: { position: "absolute" },
});
