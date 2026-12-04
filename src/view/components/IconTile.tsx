import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { CATEGORY_TINT_OPACITY, categoryColors, cosmicBorders, cosmicColors, themes, type CategoryHue } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";

const theme = themes.cosmic;
const POP_EASING = Easing.bezier(...theme.motion.popEasing);
const STANDARD = Easing.bezier(...theme.motion.easingStandard);

export type IconTileSize = "xl" | "lg" | "md" | "sm";

export type IconTileProps = {
  icon: MaterialSymbolName;
  /**
   * Tom da categoria (ODS 1.4): pinta o ícone e o fundo dele a 12%. Sem tom, o quadro fica no estilo
   * neutro (ícone lavanda sobre `action-subtle`).
   */
  hue?: CategoryHue;
  /**
   * `xl` (96 dp, confirmação "Tarefa criada!"), `lg` (88 dp, topo dos formulários), `md` (60 dp, cards de
   * rotina e categoria) ou `sm` (40 dp, listas compactas como "Para hoje").
   */
  size?: IconTileSize;
  /** Muda quando o ícone é trocado pelo estudante: o ícone entra com `motion.form.pop`. */
  popKey?: string;
};

const ICON_SIZE: Record<IconTileSize, number> = {
  xl: theme.size.dialogIcon / 2,
  lg: theme.size.formTileIcon,
  md: theme.size.iconLg,
  sm: theme.navbar.iconSize,
};

/**
 * Quando `popKey` muda (não na primeira montagem): o ícone pula (`motion.form.pop`) e o tom do fundo entra
 * em `motion.selection.card`. Parado com movimento reduzido.
 */
const usePop = (popKey: string | undefined) => {
  const reduceMotion = useReduceMotion();
  const [progress] = useState(() => new Animated.Value(1));
  const [tint] = useState(() => new Animated.Value(1));
  const last = useRef(popKey);
  useEffect(() => {
    if (last.current === popKey) return undefined;
    last.current = popKey;
    if (reduceMotion) return undefined;
    progress.setValue(0);
    tint.setValue(0);
    const animation = Animated.parallel([
      Animated.timing(progress, { toValue: 1, duration: theme.motion.formPop, easing: POP_EASING, useNativeDriver: true }),
      Animated.timing(tint, { toValue: 1, duration: theme.motion.selectionCard, easing: STANDARD, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [popKey, progress, reduceMotion, tint]);
  return { progress, tint };
};

/** Quadro decorativo com o ícone de um item (ex.: o ícone escolhido para uma rotina ou categoria). */
export const IconTile = ({ icon, hue, size = "md", popKey }: IconTileProps) => {
  const color = hue ? categoryColors[hue] : cosmicColors.focus;
  const large = size === "lg" || size === "xl";
  const { progress: pop, tint } = usePop(popKey);
  const iconStyle = {
    opacity: pop,
    transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [theme.motion.formPopFrom, 1] }) }],
  };
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, styles[size], hue && styles.tinted, hue && large && styles.tintedLarge]}
    >
      {hue ? (
        <Animated.View
          style={[
            styles.tint,
            { backgroundColor: categoryColors[hue], opacity: tint.interpolate({ inputRange: [0, 1], outputRange: [0, CATEGORY_TINT_OPACITY] }) },
          ]}
        />
      ) : null}
      <Animated.View style={iconStyle}>
        <MaterialSymbol name={icon} filled color={color} size={ICON_SIZE[size]} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  tile: {
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.color["action-subtle"],
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  xl: { width: theme.size.dialogIcon, height: theme.size.dialogIcon, borderRadius: theme.sheet.radius },
  lg: { width: theme.size.formTile, height: theme.size.formTile, borderRadius: theme.sheet.radius },
  md: { width: theme.achievement.size, height: theme.achievement.size, borderRadius: theme.achievement.radius },
  sm: {
    width: theme.space.lg + theme.space.md,
    height: theme.space.lg + theme.space.md,
    borderRadius: theme.radius.md,
  },
  // Com tom, o fundo é o card e o próprio tom a 12% por cima (category.tint-opacity).
  tinted: { backgroundColor: theme.color["surface-variant"], borderColor: theme.color["border-subtle"] },
  // Os quadros grandes dos formulários usam o contorno dos cards (quadro-icone.md, 1.4).
  tintedLarge: { borderColor: cosmicBorders.card },
  tint: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
});
