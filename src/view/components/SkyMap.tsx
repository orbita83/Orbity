import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, Line, RadialGradient, Stop } from "react-native-svg";
import type { Constellation, FocusWorld } from "@/model/entities/cosmos";
import { COSMOS_COPY, cosmosA11y } from "../cosmosCopy";
import { planetImages } from "../planetImages";
import { cosmicBorders, cosmicColors as colors, themes } from "../theme/tokens";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
/** Lado do céu no `viewBox`; cada constelação ocupa um quadrante deslocado, como num céu real. */
const SKY = 400;
const REGION = 112;
/**
 * Oito regiões em três fileiras (3, 2 e 3), levemente desencontradas como num céu real. Entre duas regiões
 * vizinhas sobram pelo menos 10 unidades (8 dp numa tela de 320 dp, o espaço mínimo entre alvos, MOB-2).
 */
const ORIGINS: readonly [number, number][] = [
  [12, 12],
  [144, 26],
  [276, 10],
  [28, 148],
  [262, 150],
  [14, 274],
  [146, 284],
  [276, 276],
];
/**
 * Lado mínimo do céu em dp. Abaixo disso as regiões (28% do lado) ficariam menores que 48 dp e as
 * folgas entre elas (2,5% do lado) menores que 8 dp (MOB-2); o céu maior que a janela se navega por arraste.
 */
const MIN_SKY_SIDE = 320;
const MIN_SCALE = 1;
const MAX_SCALE = 3;
const ZOOM_STEP = 0.5;
const BACKGROUND_STARS = 140;

export type SkyMapProps = {
  readonly constellations: readonly Constellation[];
  readonly worlds: readonly FocusWorld[];
  readonly lit: readonly string[];
  readonly reduceMotion: boolean;
  readonly onSelect: (index: number) => void;
  readonly onClose: () => void;
};

const clamp = (value: number, min: number, max: number) => {
  "worklet";
  return Math.min(max, Math.max(min, value));
};

/**
 * Mapa do céu (grafo-constelacao.md): todas as constelações num céu só, com pinça para aproximar
 * e arraste para navegar. As completas aparecem inteiras, com nome e planeta; as outras mostram
 * só as estrelas já acesas. Botões de zoom e centralizar são a alternativa por toque aos gestos.
 */
/** Quanto o céu, já ampliado, pode andar para cada lado de uma janela (0 se ele cabe inteiro nela). */
const boundFor = (content: number, viewport: number, scaleValue: number) => {
  "worklet";
  return Math.max(0, (content * scaleValue - viewport) / 2);
};

export const SkyMap = ({ constellations, worlds, lit, reduceMotion, onSelect, onClose }: SkyMapProps) => {
  const [view, setView] = useState({ width: 0, height: 0 });
  const viewW = view.width;
  const viewH = view.height;
  const side = viewW > 0 ? Math.max(Math.min(viewW, viewH), MIN_SKY_SIDE) : 0;
  const litSet = new Set(lit);
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const limitX = (s: number) => {
    "worklet";
    return boundFor(side, viewW, s);
  };
  const limitY = (s: number) => {
    "worklet";
    return boundFor(side, viewH, s);
  };

  const pinch = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = clamp(savedScale.value * event.scale, MIN_SCALE, MAX_SCALE);
      x.value = clamp(x.value, -limitX(scale.value), limitX(scale.value));
      y.value = clamp(y.value, -limitY(scale.value), limitY(scale.value));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      savedX.value = x.value;
      savedY.value = y.value;
    });
  const pan = Gesture.Pan()
    .minDistance(8)
    .onUpdate((event) => {
      x.value = clamp(savedX.value + event.translationX, -limitX(scale.value), limitX(scale.value));
      y.value = clamp(savedY.value + event.translationY, -limitY(scale.value), limitY(scale.value));
    })
    .onEnd(() => {
      savedX.value = x.value;
      savedY.value = y.value;
    });
  /** Volta à escala 1 com o céu no centro, mesmo quando ele é maior que a janela e foi arrastado. */
  const center = () => {
    "worklet";
    scale.value = reduceMotion ? 1 : withTiming(1);
    x.value = reduceMotion ? 0 : withTiming(0);
    y.value = reduceMotion ? 0 : withTiming(0);
    savedScale.value = 1;
    savedX.value = 0;
    savedY.value = 0;
  };
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      center();
    });
  const gesture = Gesture.Simultaneous(pinch, pan, doubleTap);

  const zoomTo = (next: number) => {
    const target = clamp(next, MIN_SCALE, MAX_SCALE);
    const nx = clamp(savedX.value, -limitX(target), limitX(target));
    const ny = clamp(savedY.value, -limitY(target), limitY(target));
    scale.value = reduceMotion ? target : withTiming(target);
    x.value = reduceMotion ? nx : withTiming(nx);
    y.value = reduceMotion ? ny : withTiming(ny);
    savedScale.value = target;
    savedX.value = nx;
    savedY.value = ny;
  };

  const skyStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    const nextSide = Math.max(Math.min(width, height), MIN_SKY_SIDE);
    // Ao girar ou encolher o mapa, os deslocamentos voltam para dentro do novo limite (mesma escala).
    // `set`/`get` em vez de `.value`: o React Compiler não deixa alterar valores já entregues ao useAnimatedStyle.
    const boundX = boundFor(nextSide, width, savedScale.get());
    const boundY = boundFor(nextSide, height, savedScale.get());
    x.set(clamp(x.get(), -boundX, boundX));
    y.set(clamp(y.get(), -boundY, boundY));
    savedX.set(clamp(savedX.get(), -boundX, boundX));
    savedY.set(clamp(savedY.get(), -boundY, boundY));
    setView({ width, height });
  };

  const place = (index: number, value: number, axis: 0 | 1) =>
    ORIGINS[index % ORIGINS.length][axis] + (value * REGION) / 100;
  const anyComplete = constellations.some((group) => group.stars.every((star) => litSet.has(star.id)));

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <Text accessibilityRole="header" allowFontScaling style={styles.title}>
          {COSMOS_COPY.skyTitle}
        </Text>
        <IconButton icon="close" label={COSMOS_COPY.skyClose} onPress={onClose} />
      </View>
      <View testID="sky-map-viewport" style={styles.viewport} onLayout={onLayout}>
        {viewW > 0 ? (
          <GestureDetector gesture={gesture}>
            <Animated.View testID="sky-map-canvas" style={[{ width: side, height: side }, skyStyle]}>
              <Svg width="100%" height="100%" viewBox={`0 0 ${SKY} ${SKY}`} accessible={false}>
                <Defs>
                  <RadialGradient id="sky-halo" cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor={colors.streakFlameCore} stopOpacity="0.55" />
                    <Stop offset="1" stopColor={colors.streakFlame} stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                {Array.from({ length: BACKGROUND_STARS }, (_, i) => (
                  <Circle
                    key={`bg-${i}`}
                    cx={(i * 73 + 11) % SKY}
                    cy={(i * i * 29 + 7) % SKY}
                    r={i % 7 === 0 ? 1.1 : 0.55}
                    fill={colors.muted}
                    opacity={0.6}
                  />
                ))}
                {constellations.map((group, gi) => {
                  const complete = group.stars.every((star) => litSet.has(star.id));
                  return (
                    <GroupDrawing key={group.id} group={group} complete={complete} litSet={litSet} at={(v, a) => place(gi, v, a)} />
                  );
                })}
              </Svg>
              {constellations.map((group, gi) => {
                if (!group.stars.every((star) => litSet.has(star.id))) return null;
                const world = worlds.find((item) => item.id === group.worldId);
                const [ox, oy] = ORIGINS[gi % ORIGINS.length];
                const toPercent = (value: number) => `${(value / SKY) * 100}%` as const;
                return (
                  <Pressable
                    key={group.id}
                    testID={`sky-map-${group.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={cosmosA11y.skyConstellation(group.name, world?.name)}
                    onPress={() => onSelect(gi)}
                    style={[
                      styles.region,
                      { left: toPercent(ox), top: toPercent(oy), width: toPercent(REGION), height: toPercent(REGION) },
                    ]}
                  >
                    <View style={styles.label}>
                      <Image
                        accessible={false}
                        source={planetImages[group.worldId]}
                        resizeMode="contain"
                        style={styles.planet}
                      />
                      <Text allowFontScaling style={styles.name}>
                        {group.name}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </Animated.View>
          </GestureDetector>
        ) : null}
        {!anyComplete ? (
          <Text allowFontScaling style={styles.empty}>
            {COSMOS_COPY.skyEmpty}
          </Text>
        ) : null}
      </View>
      <View style={styles.controls}>
        <IconButton icon="remove" label={COSMOS_COPY.skyZoomOut} onPress={() => zoomTo(savedScale.value - ZOOM_STEP)} />
        <IconButton icon="filter_center_focus" label={COSMOS_COPY.skyCenter} onPress={center} />
        <IconButton icon="add" label={COSMOS_COPY.skyZoomIn} onPress={() => zoomTo(savedScale.value + ZOOM_STEP)} />
      </View>
    </View>
  );
};

type GroupDrawingProps = {
  group: Constellation;
  complete: boolean;
  litSet: Set<string>;
  at: (value: number, axis: 0 | 1) => number;
};

/** Desenho de uma constelação: completa com arestas e halo; incompleta só com as estrelas acesas. */
const GroupDrawing = ({ group, complete, litSet, at }: GroupDrawingProps) => (
  <>
    {complete
      ? group.edges.map(([a, b]) => {
          const start = group.stars[a];
          const end = group.stars[b];
          if (!start || !end) return null;
          return (
            <Line
              key={`${group.id}-${a}-${b}`}
              x1={at(start.x, 0)}
              y1={at(start.y, 1)}
              x2={at(end.x, 0)}
              y2={at(end.y, 1)}
              stroke={colors.streakFlame}
              strokeWidth={1.6}
              strokeOpacity={0.85}
            />
          );
        })
      : null}
    {group.stars.map((star) =>
      litSet.has(star.id) ? (
        <Circle key={`${star.id}-halo`} cx={at(star.x, 0)} cy={at(star.y, 1)} r={complete ? 11 : 7} fill="url(#sky-halo)" />
      ) : null,
    )}
    {group.stars.map((star) =>
      litSet.has(star.id) ? (
        <Circle
          key={star.id}
          cx={at(star.x, 0)}
          cy={at(star.y, 1)}
          r={complete ? 3.6 : 2.4}
          fill={colors.streakFlameCore}
          stroke={colors.streakFlame}
          strokeWidth={1}
        />
      ) : null,
    )}
  </>
);

type IconButtonProps = {
  icon: "add" | "remove" | "filter_center_focus" | "close";
  label: string;
  onPress: () => void;
};

const IconButton = ({ icon, label, onPress }: IconButtonProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
  >
    <MaterialSymbol name={icon} color={colors.text} size={theme.navbar.iconSize} />
  </Pressable>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.sm,
  },
  title: { ...theme.font.title, color: colors.text },
  viewport: { flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  region: { position: "absolute", justifyContent: "flex-end", alignItems: "flex-start" },
  label: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"], maxWidth: "100%" },
  // Miniatura decorativa: o alvo de toque é a região inteira, então ela pode ser menor que o alvo mínimo.
  planet: { width: theme.primitive["space-32"], height: theme.primitive["space-32"] },
  name: { ...theme.font.label, color: colors.text, flexShrink: 1 },
  empty: {
    ...theme.font.body,
    position: "absolute",
    bottom: theme.space.lg,
    color: colors.muted,
    textAlign: "center",
    paddingHorizontal: theme.space.lg,
  },
  controls: {
    flexDirection: "row",
    justifyContent: "center",
    gap: theme.space.md,
    padding: theme.space.md,
  },
  iconButton: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.target.minSize / 2,
    backgroundColor: colors.card,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
  },
  pressed: { opacity: theme.motion.opacityPressed },
});
