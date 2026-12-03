import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  RadialGradient,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import type { Constellation } from "@/model/entities/cosmos";
import { cosmicColors as colors, themes } from "../theme/tokens";

const theme = themes.cosmic;
const IGNITION_DURATION_MS = 800;
const TWINKLE_HALF_DURATION_MS = 1600;
const IGNITION_RING_SIZE = 28;
const TWINKLE_HALO_SIZE = 24;

export type ConstellationMapProps = {
  readonly constellation: Constellation;
  readonly lit: readonly string[];
  readonly selectedId: string | null;
  readonly ignitingStarId: string | null;
  readonly reduceMotion: boolean;
  readonly active: boolean;
  readonly onSelectStar: (starId: string) => void;
};

/**
 * Mapa vetorial da constelação no Cosmos: exibe nós apagados/acesos com halo dourado, arestas
 * iluminadas vs. tracejadas e animação de ignição após compra confirmada.
 */
export const ConstellationMap = ({
  constellation,
  lit,
  selectedId,
  ignitingStarId,
  reduceMotion,
  active,
  onSelectStar,
}: ConstellationMapProps) => {
  const animate = active && !reduceMotion;
  const [twinkleA] = useState(() => new Animated.Value(0));
  const [twinkleB] = useState(() => new Animated.Value(0));
  const [ignition] = useState(() => new Animated.Value(0));

  const litSet = new Set(lit);
  const complete = constellation.stars.every((star) => litSet.has(star.id));
  const ignitingStar = ignitingStarId
    ? constellation.stars.find((star) => star.id === ignitingStarId)
    : undefined;

  useEffect(() => {
    if (!animate) {
      twinkleA.stopAnimation();
      twinkleB.stopAnimation();
      twinkleA.setValue(0);
      twinkleB.setValue(0);
      return undefined;
    }
    const pulse = (value: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: TWINKLE_HALF_DURATION_MS,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: TWINKLE_HALF_DURATION_MS,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
    const loopA = pulse(twinkleA, 0);
    const loopB = pulse(twinkleB, TWINKLE_HALF_DURATION_MS / 2);
    loopA.start();
    loopB.start();
    return () => {
      loopA.stop();
      loopB.stop();
      twinkleA.stopAnimation();
      twinkleB.stopAnimation();
      twinkleA.setValue(0);
      twinkleB.setValue(0);
    };
  }, [animate, twinkleA, twinkleB]);

  useEffect(() => {
    if (!animate || !ignitingStar) {
      ignition.stopAnimation();
      ignition.setValue(0);
      return undefined;
    }
    ignition.setValue(0);
    const animation = Animated.timing(ignition, {
      toValue: 1,
      duration: IGNITION_DURATION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => {
      animation.stop();
      ignition.stopAnimation();
      ignition.setValue(0);
    };
  }, [animate, constellation.id, ignition, ignitingStar]);

  const ignitionScale = ignition.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 3.2],
  });
  const ignitionOpacity = ignition.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 0],
  });

  return (
    // Mapa só visual para o leitor de tela: os chips de estrela abaixo dele são o caminho acessível da mesma seleção.
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.stage,
        complete ? styles.stageComplete : styles.stageDefault,
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100" accessible={false}>
        <Defs>
          <RadialGradient id="cosmosStarHalo" cx="50%" cy="50%" r="50%">
            <Stop
              offset="0%"
              stopColor={colors.streakFlameCore}
              stopOpacity={0.75}
            />
            <Stop
              offset="45%"
              stopColor={colors.streakFlame}
              stopOpacity={0.38}
            />
            <Stop
              offset="100%"
              stopColor={colors.streakFlame}
              stopOpacity={0}
            />
          </RadialGradient>
        </Defs>
        {constellation.edges.map(([a, b]) => {
          const start = constellation.stars[a];
          const end = constellation.stars[b];
          if (!start || !end) return null;
          const bothLit = litSet.has(start.id) && litSet.has(end.id);
          if (bothLit) {
            return (
              <Line
                key={`${a}-${b}-core`}
                testID={`constellation-edge-${a}-${b}`}
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                stroke={colors.streakFlame}
                strokeWidth={1.15}
                strokeOpacity={0.95}
                strokeLinecap="round"
              />
            );
          }
          return (
            <Line
              key={`${a}-${b}-dim`}
              testID={`constellation-edge-${a}-${b}`}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke={colors.borderControl}
              strokeWidth={0.55}
              strokeDasharray="1.8 1.8"
            />
          );
        })}
        {constellation.edges.map(([a, b]) => {
          const start = constellation.stars[a];
          const end = constellation.stars[b];
          if (!start || !end) return null;
          if (!litSet.has(start.id) || !litSet.has(end.id)) return null;
          return (
            <Line
              key={`${a}-${b}-glow`}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke={colors.streakFlame}
              strokeWidth={2.5}
              strokeOpacity={0.25}
              strokeLinecap="round"
            />
          );
        })}
        {constellation.stars.map((star) =>
          litSet.has(star.id) ? (
            <Circle
              key={`${star.id}-halo`}
              testID={`constellation-star-halo-${star.id}`}
              cx={star.x}
              cy={star.y}
              r={6.8}
              fill="url(#cosmosStarHalo)"
            />
          ) : null,
        )}
        {constellation.stars.map((star) => {
          if (star.id !== selectedId) return null;
          const isLit = litSet.has(star.id);
          return (
            <Circle
              key={`${star.id}-selection`}
              cx={star.x}
              cy={star.y}
              r={5.8}
              fill="none"
              stroke={isLit ? colors.streakFlame : colors.focus}
              strokeWidth={0.75}
              strokeOpacity={0.92}
            />
          );
        })}
        {constellation.stars.map((star) => {
          const isLit = litSet.has(star.id);
          return (
            <Circle
              key={star.id}
              testID={`constellation-star-core-${star.id}`}
              cx={star.x}
              cy={star.y}
              r={isLit ? 2.8 : 2.0}
              fill={isLit ? colors.streakFlame : colors.card}
              stroke={isLit ? colors.streakFlameCore : colors.borderControl}
              strokeWidth={0.7}
            />
          );
        })}
        {constellation.stars.map((star) => {
          const isLit = litSet.has(star.id);
          const isSelected = star.id === selectedId;
          return (
            <SvgText
              key={`${star.id}-label`}
              x={star.x}
              y={star.y + 7.8}
              textAnchor="middle"
              fill={isSelected || isLit ? colors.text : colors.muted}
              fontSize={3.2}
              fontWeight={isSelected ? "600" : "500"}
            >
              {star.name}
            </SvgText>
          );
        })}
        {constellation.stars.map((star) => (
          <Circle
            key={`${star.id}-hit`}
            testID={`constellation-star-hit-${star.id}`}
            cx={star.x}
            cy={star.y}
            r={9}
            fill="transparent"
            onPress={() => onSelectStar(star.id)}
          />
        ))}
      </Svg>
      {animate ? (
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={StyleSheet.absoluteFill}
        >
          {constellation.stars.map((star, index) => {
            if (!litSet.has(star.id)) return null;
            const driver = index % 2 === 0 ? twinkleA : twinkleB;
            const twinkleOpacity = driver.interpolate({
              inputRange: [0, 1],
              outputRange: [0.16, 0.42],
            });
            const twinkleScale = driver.interpolate({
              inputRange: [0, 1],
              outputRange: [0.88, 1.16],
            });
            return (
              <Animated.View
                key={`${star.id}-twinkle`}
                testID={`constellation-twinkle-${star.id}`}
                style={[
                  styles.twinkleHalo,
                  {
                    left: `${star.x}%`,
                    top: `${star.y}%`,
                    opacity: twinkleOpacity,
                    transform: [{ scale: twinkleScale }],
                  },
                ]}
              />
            );
          })}
          {ignitingStar ? (
            <Animated.View
              testID={`constellation-ignition-${ignitingStar.id}`}
              style={[
                styles.ignitionRing,
                {
                  left: `${ignitingStar.x}%`,
                  top: `${ignitingStar.y}%`,
                  opacity: ignitionOpacity,
                  transform: [{ scale: ignitionScale }],
                },
              ]}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stage: {
    width: "100%",
    maxWidth: theme.size.dialogIcon * 3.5,
    aspectRatio: 1,
    alignSelf: "center",
    position: "relative",
    backgroundColor: colors.sheet,
    borderRadius: theme.radius.lg,
    overflow: "hidden",
    borderWidth: theme.border.widthThin,
  },
  stageDefault: { borderColor: colors.borderControl },
  stageComplete: { borderColor: colors.streakFlame },
  twinkleHalo: {
    position: "absolute",
    width: TWINKLE_HALO_SIZE,
    height: TWINKLE_HALO_SIZE,
    marginLeft: -TWINKLE_HALO_SIZE / 2,
    marginTop: -TWINKLE_HALO_SIZE / 2,
    borderRadius: TWINKLE_HALO_SIZE / 2,
    backgroundColor: colors.streakFlame,
  },
  ignitionRing: {
    position: "absolute",
    width: IGNITION_RING_SIZE,
    height: IGNITION_RING_SIZE,
    marginLeft: -IGNITION_RING_SIZE / 2,
    marginTop: -IGNITION_RING_SIZE / 2,
    borderRadius: IGNITION_RING_SIZE / 2,
    borderWidth: theme.border.widthThin * 2,
    borderColor: colors.streakFlameCore,
    backgroundColor: "transparent",
  },
});
