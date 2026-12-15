import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { cosmicColors, themes } from "../theme/tokens";
import { CosmicIcon } from "./CosmicIcon";
import { MaterialSymbol } from "./MaterialSymbol";
import { PlanetIllustration } from "./PlanetIllustration";

const theme = themes.cosmic;
const STAGE = 280;
const SATELLITE = theme.target.minSize;
/** Raio da órbita dos três ícones, medido do centro do quadro até o centro de cada um. */
const ORBIT_RADIUS = STAGE / 2 - SATELLITE / 2;
const ANGLES = [-90, 30, 150] as const;

const toPoint = (degrees: number) => {
  const radians = (degrees * Math.PI) / 180;
  return { left: STAGE / 2 + ORBIT_RADIUS * Math.cos(radians) - SATELLITE / 2, top: STAGE / 2 + ORBIT_RADIUS * Math.sin(radians) - SATELLITE / 2 };
};

export type OnboardingUniverseDemoProps = { reduceMotion: boolean };

/**
 * Passo 1 do onboarding: o planeta do app, parado no centro, com o que o Orbity reúne girando em volta
 * (tarefa, rotina e foco). Decorativo: o resumo falado fica no quadro de quem usa. Com movimento reduzido,
 * os três ícones ficam parados na posição inicial.
 */
export const OnboardingUniverseDemo = ({ reduceMotion }: OnboardingUniverseDemoProps) => {
  const [turn] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduceMotion) {
      turn.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(turn, { toValue: 1, duration: theme.motion.planetRingOrbit * 2, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, turn]);

  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const keepUpright = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-360deg"] });
  const satellites = [
    <MaterialSymbol key="task" name="check" color={cosmicColors.focus} size={theme.navbar.iconSize} />,
    <MaterialSymbol key="routine" name="autorenew" color={cosmicColors.focus} size={theme.navbar.iconSize} />,
    <CosmicIcon key="focus" name="timer" color={cosmicColors.focus} size={theme.navbar.iconSize} />,
  ];

  return (
    <View pointerEvents="none" style={styles.stage}>
      <View style={styles.planet}>
        <PlanetIllustration bare />
      </View>
      <Animated.View style={[styles.orbit, { transform: [{ rotate }] }]}>
        {satellites.map((icon, index) => (
          <Animated.View key={ANGLES[index]} style={[styles.satellite, toPoint(ANGLES[index]), { transform: [{ rotate: keepUpright }] }]}>
            {icon}
          </Animated.View>
        ))}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  stage: { width: STAGE, height: STAGE, alignItems: "center", justifyContent: "center" },
  planet: { width: STAGE - SATELLITE * 2, height: STAGE - SATELLITE * 2 },
  orbit: { ...StyleSheet.absoluteFill },
  satellite: {
    position: "absolute",
    width: SATELLITE,
    height: SATELLITE,
    borderRadius: SATELLITE / 2,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.color["surface-variant"],
    alignItems: "center",
    justifyContent: "center",
  },
});
