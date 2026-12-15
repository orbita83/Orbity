import { useEffect, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import Svg, { Ellipse, Path } from "react-native-svg";
import { cosmicColors as colors, themes } from "../theme/tokens";
import { useGuideLoop } from "../theme/useGuideLoop";

const theme = themes.cosmic;
const [x1, y1, x2, y2] = theme.motion.easingStandard;
const EASING = Easing.bezier(x1, y1, x2, y2);
/** Largura do disco, dentro do alvo de toque de 48 dp. */
const SHIP_SIZE = theme.primitive["space-32"] + theme.primitive["space-8"];
/** Altura de onde a nave começa a descer, acima do mapa. */
const DROP = theme.size.dialogIcon * 3;
/** Luzes do aro do disco: giram em volta do eixo vertical. */
const LIGHTS = [0, 1, 2, 3];
const LIGHT = theme.primitive["space-4"] + 1;
/** Meia largura do caminho das luzes no aro. */
const RIM = SHIP_SIZE * 0.36;

export type HelpShipProps = {
  label: string;
  reduceMotion: boolean;
  onPress: () => void;
};

/**
 * Nave alienígena de ajuda do Cosmos (nave-ajuda.md): desce devagar, sem subir, até o canto inferior
 * esquerdo do mapa e fica pousada ali, com o disco girando em torno do próprio eixo. Tocar abre o
 * tutorial. Com movimento reduzido, já aparece pousada e parada.
 */
export const HelpShip = ({ label, reduceMotion, onPress }: HelpShipProps) => {
  const [descent] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const spin = useGuideLoop(reduceMotion, theme.motion.shipSpin);

  useEffect(() => {
    if (reduceMotion) {
      descent.setValue(1);
      return undefined;
    }
    const animation = Animated.timing(descent, {
      toValue: 1,
      duration: theme.motion.shipFlight,
      easing: EASING,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [descent, reduceMotion]);

  const translateY = descent.interpolate({ inputRange: [0, 1], outputRange: [-DROP, 0] });
  // Balanço lateral suave durante a descida, que zera ao pousar.
  const translateX = descent.interpolate({
    inputRange: [0, 0.33, 0.66, 1],
    outputRange: [0, theme.space.sm, -theme.primitive["space-4"], 0],
  });

  return (
    <Animated.View style={[styles.root, { transform: [{ translateX }, { translateY }] }]}>
      <Pressable
        testID="help-ship"
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [styles.hit, pressed && styles.pressed]}
      >
        <View style={styles.ship}>
          <Svg width={SHIP_SIZE} height={SHIP_SIZE} viewBox="0 0 40 40">
            {/* Cúpula */}
            <Path
              d="M12 21 C12 13 28 13 28 21 Z"
              fill={colors.focus}
              fillOpacity={0.55}
              stroke={colors.text}
              strokeWidth={1}
            />
            {/* Disco */}
            <Ellipse cx={20} cy={23} rx={17} ry={6} fill={colors.iconAccent} stroke={colors.text} strokeWidth={1.2} />
            <Ellipse cx={20} cy={21.5} rx={11} ry={2.5} fill={colors.action} />
          </Svg>
          {/* Luzes do aro: cada uma dá a volta no disco; as de trás ficam menores e apagadas. */}
          {LIGHTS.map((index) => {
            const phase = index / LIGHTS.length;
            const steps = [0, 0.25, 0.5, 0.75, 1];
            const angle = (p: number) => 2 * Math.PI * (p + phase);
            return (
              <Animated.View
                key={index}
                style={[
                  styles.light,
                  {
                    opacity: spin.interpolate({
                      inputRange: steps,
                      outputRange: steps.map((p) => 0.35 + 0.65 * ((Math.sin(angle(p)) + 1) / 2)),
                    }),
                    transform: [
                      { translateX: spin.interpolate({ inputRange: steps, outputRange: steps.map((p) => RIM * Math.cos(angle(p))) }) },
                      {
                        scale: spin.interpolate({
                          inputRange: steps,
                          outputRange: steps.map((p) => 0.6 + 0.4 * ((Math.sin(angle(p)) + 1) / 2)),
                        }),
                      },
                    ],
                  },
                ]}
              />
            );
          })}
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: { position: "absolute", bottom: theme.space.sm, left: theme.space.sm },
  hit: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
  },
  ship: { width: SHIP_SIZE, height: SHIP_SIZE },
  // Centro do aro: metade da largura e a altura do disco (y = 23 de 40).
  light: {
    position: "absolute",
    left: SHIP_SIZE / 2 - LIGHT / 2,
    top: (SHIP_SIZE * 23.5) / 40 - LIGHT / 2,
    width: LIGHT,
    height: LIGHT,
    borderRadius: LIGHT / 2,
    backgroundColor: colors.streakFlame,
  },
  pressed: { opacity: theme.motion.opacityPressed },
});
