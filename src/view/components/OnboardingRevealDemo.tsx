import { useEffect, useState } from "react";
import { Animated, Easing, Image, type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import { ONBOARDING_COPY } from "../onboardingCopy";
import { planetImages } from "../planetImages";
import { formatStardust } from "../stardustCopy";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { CoinBalance } from "./CoinBalance";
import { CoinIcon } from "./CoinIcon";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const MAP_ASPECT = 1.15;
const STAR_SIZE = theme.target.minSize;
const PLANET_SIZE = 140;
const { constellation, planet, revealed, bonusText, lightLabel, litLabel, startBalance, bonus, stars, edges } = ONBOARDING_COPY.reveal;

export type OnboardingRevealDemoProps = { reduceMotion: boolean };

/**
 * Passo 4 do onboarding: a constelação Lyra do Cosmos, com as três primeiras estrelas acesas e duas por
 * acender. Acender uma gasta o preço dela na poeira estelar do exemplo; com as cinco acesas, o planeta
 * aparece e a constelação paga o bônus. Nada aqui grava dados.
 */
export const OnboardingRevealDemo = ({ reduceMotion }: OnboardingRevealDemoProps) => {
  const [lit, setLit] = useState<readonly boolean[]>(() => stars.map((star) => star.lit));
  const [width, setWidth] = useState(0);
  const [pop] = useState(() => new Animated.Value(0));
  const complete = lit.every(Boolean);
  const spent = stars.reduce((sum, star, index) => sum + (lit[index] && !star.lit ? star.cost : 0), 0);
  const balance = startBalance - spent + (complete ? bonus : 0);
  const height = width / MAP_ASPECT;
  const at = (index: number) => ({ x: (stars[index].x / 100) * width, y: (stars[index].y / 100) * height });

  useEffect(() => {
    if (!complete) {
      pop.setValue(0);
      return undefined;
    }
    if (reduceMotion) {
      pop.setValue(1);
      return undefined;
    }
    const animation = Animated.timing(pop, {
      toValue: 1,
      duration: theme.motion.pop,
      easing: Easing.bezier(...theme.motion.popEasing),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [complete, pop, reduceMotion]);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  const light = (index: number) => setLit((current) => current.map((value, position) => (position === index ? true : value)));

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text allowFontScaling style={styles.constellation}>
          {constellation}
        </Text>
        <CoinBalance balance={balance} />
      </View>

      <View testID="onboarding-reveal-map" onLayout={onLayout} style={[styles.map, width > 0 && { height }]}>
        {width > 0 && !complete ? (
          <>
            <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
              {edges.map(([from, to]) => (
                <Line
                  key={`${from}-${to}`}
                  x1={at(from).x}
                  y1={at(from).y}
                  x2={at(to).x}
                  y2={at(to).y}
                  stroke={lit[from] && lit[to] ? cosmicColors.focus : cosmicBorders.sheet}
                  strokeWidth={2}
                />
              ))}
            </Svg>
            {stars.map((star, index) => {
              const point = at(index);
              const spot = { left: point.x - STAR_SIZE / 2, top: point.y - STAR_SIZE / 2 };
              const icon = (
                <MaterialSymbol name="star" color={lit[index] ? cosmicColors.unlocked : cosmicColors.inactive} size={theme.size.iconLg} />
              );
              return lit[index] ? (
                <View key={star.name} accessible accessibilityRole="text" accessibilityLabel={litLabel.replace("{star}", star.name)} style={[styles.star, spot]}>
                  {icon}
                </View>
              ) : (
                <Pressable
                  key={star.name}
                  accessibilityRole="button"
                  accessibilityLabel={lightLabel.replace("{star}", star.name).replace("{cost}", String(star.cost))}
                  onPress={() => light(index)}
                  style={({ pressed }) => [styles.star, spot, pressed && styles.pressed]}
                >
                  {icon}
                  <View style={styles.price}>
                    <CoinIcon size="badge" />
                    <Text allowFontScaling style={styles.priceText}>
                      {star.cost}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </>
        ) : null}
        {complete ? (
          <Animated.View
            accessible
            accessibilityRole="image"
            accessibilityLabel={planet}
            style={[styles.revealed, { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [theme.motion.popFrom, 1] }) }] }]}
          >
            <Image source={planetImages["world-lyra"]} accessibilityIgnoresInvertColors style={styles.planet} resizeMode="contain" />
          </Animated.View>
        ) : null}
      </View>

      {complete ? (
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${revealed.replace("{planet}", planet)} ${formatStardust(bonus)}`} style={styles.caption}>
          <Text allowFontScaling style={styles.revealedText}>
            {revealed.replace("{planet}", planet)}
          </Text>
          <View style={styles.bonusRow}>
            <CoinIcon size="text" />
            <Text allowFontScaling style={styles.bonusText}>
              {bonusText.replace("{amount}", String(bonus))}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignSelf: "stretch", gap: theme.space.sm },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: theme.space.sm },
  constellation: { ...theme.font["card-title"], color: theme.color["on-surface"], flexShrink: 1 },
  map: {
    minHeight: PLANET_SIZE,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: theme.color["surface-variant"],
    overflow: "hidden",
  },
  star: { position: "absolute", width: STAR_SIZE, height: STAR_SIZE, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: theme.motion.opacityPressed },
  price: { position: "absolute", top: STAR_SIZE - theme.space.sm, flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  priceText: { ...theme.font.caption, color: theme.color["on-surface"] },
  revealed: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  planet: { width: PLANET_SIZE, height: PLANET_SIZE },
  caption: { alignItems: "center", gap: theme.primitive["space-4"] },
  revealedText: { ...theme.font["card-title"], color: theme.color["on-surface"], textAlign: "center" },
  bonusRow: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  bonusText: { ...theme.font.label, color: theme.color["on-surface-variant"] },
});
