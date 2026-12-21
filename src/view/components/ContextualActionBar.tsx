import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cosmicBorders, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";

const theme = themes.cosmic;
const motion = theme.motion;
const STANDARD = Easing.bezier(...motion.easingStandard);
const DOCK_EASING = Easing.bezier(...motion.sheetItemEasing);
const POP_EASING = Easing.bezier(...motion.selectionPopEasing);
/** Selo do Excluir: 24 dp de altura (`space.lg`). */
const BADGE = theme.space.lg;
/** Altura visível do botão Selecionar todas/Limpar (40 dp), dentro do alvo de 48 dp (#601). */
const TOGGLE_ALL_HEIGHT = theme.primitive["space-32"] + theme.space.sm;

/** Entrada de um elemento da seleção: vai de 0 a 1 uma vez, ao montar (sem animação com movimento reduzido). */
const useEntrance = (duration: number, easing: (value: number) => number) => {
  const reduceMotion = useReduceMotion();
  const [progress] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, { toValue: 1, duration, easing, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [duration, easing, progress, reduceMotion]);
  return progress;
};

export type ContextualHeaderProps = {
  /** Número de selecionadas, mostrado grande (`font.count`). */
  count: number;
  /** "selecionada" ou "selecionadas", já concordando com o número. */
  countWord: string;
  /** "Selecionar todas" ou "Limpar". */
  toggleAllLabel: string;
  /** Todas já selecionadas: o botão vira "Limpar", com o ícone `deselect` (#601). */
  allSelected?: boolean;
  onToggleAll: () => void;
  onCancel: () => void;
  /** Muda a cada mudança na seleção; o número pula (`motion.selection.pop`) quando ele muda. */
  popKey: string;
};

/**
 * Cabeçalho da seleção (barra-acoes-contextuais.md, 1.4): ✕ "Sair da seleção", número e palavra em
 * região ao vivo e Selecionar todas/Limpar. Desce 16 dp ao entrar.
 */
export const ContextualHeader = ({
  count,
  countWord,
  toggleAllLabel,
  allSelected = false,
  onToggleAll,
  onCancel,
  popKey,
}: ContextualHeaderProps) => {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const entrance = useEntrance(motion.selectionHeader, STANDARD);
  const [pop] = useState(() => new Animated.Value(1));
  const lastKey = useRef(popKey);

  useEffect(() => {
    if (lastKey.current === popKey) return;
    lastKey.current = popKey;
    if (reduceMotion) return;
    pop.setValue(motion.selectionPopFrom);
    const animation = Animated.timing(pop, { toValue: 1, duration: motion.selectionPop, easing: POP_EASING, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [pop, popKey, reduceMotion]);

  return (
    <Animated.View
      style={[
        styles.header,
        {
          paddingTop: insets.top + theme.space.lg,
          paddingLeft: theme.primitive["space-4"] + insets.left,
          paddingRight: theme.space.sm + insets.right,
          opacity: entrance,
          transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [-motion.selectionHeaderDrop, 0] }) }],
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sair da seleção"
        onPress={onCancel}
        style={({ pressed }) => [styles.iconButton, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
      >
        <MaterialSymbol name="close" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
      </Pressable>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${count} ${countWord}`} style={styles.countRow}>
        <Animated.Text allowFontScaling style={[styles.count, { transform: [{ scale: pop }] }]}>
          {count}
        </Animated.Text>
        <Text allowFontScaling style={styles.countWord}>
          {countWord}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={toggleAllLabel}
        onPress={onToggleAll}
        style={({ pressed }) => [styles.toggleAllTarget, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
      >
        {/* Botão tonal, como o "Fixar" do dock (#601): fundo e ícone dizem que é tocável; o ícone muda com o estado. */}
        <View style={styles.toggleAll}>
          <MaterialSymbol name={allSelected ? "deselect" : "select_all"} color={theme.color.focus} size={theme.navbar.iconSize} />
          <Text allowFontScaling style={styles.toggleAllLabel}>
            {toggleAllLabel}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
};

export type ContextualAction = {
  id: string;
  label: string;
  /** Nome acessível com a quantidade (ex.: "Excluir 2 tarefas"); começa pelo rótulo visível. */
  accessibilityLabel?: string;
  icon: MaterialSymbolName;
  onPress: () => void;
  /** `tonal`: fundo `action-subtle` e ícone em `color.focus` (Fixar). `destructive`: ícone em `color.error` e selo. */
  variant?: "tonal" | "destructive";
  /** Número do selo vermelho (só na variante `destructive`). */
  badge?: number;
  disabled?: boolean;
};

export type ContextualActionBarProps = {
  actions: readonly ContextualAction[];
  /** Nome do grupo de ações (ex.: "Ações das tarefas selecionadas"). */
  accessibilityLabel: string;
};

/** Dock flutuante da seleção (barra-acoes-contextuais.md, 1.4): sobe 32 dp ao entrar, sobre a lista. */
export const ContextualActionBar = ({ actions, accessibilityLabel }: ContextualActionBarProps) => {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const entrance = useEntrance(motion.selectionDock, DOCK_EASING);
  return (
    <Animated.View
      accessibilityRole="toolbar"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.dock,
        {
          left: theme.space.md + insets.left,
          right: theme.space.md + insets.right,
          bottom: theme.space.lg + insets.bottom,
          opacity: entrance.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: "clamp" }),
          transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [motion.selectionDockRise, 0] }) }],
        },
      ]}
    >
      {actions.map((action) => {
        const destructive = action.variant === "destructive";
        return (
          <Pressable
            key={action.id}
            accessibilityRole="button"
            accessibilityLabel={action.accessibilityLabel ?? action.label}
            accessibilityState={{ disabled: Boolean(action.disabled) }}
            disabled={action.disabled}
            onPress={action.onPress}
            style={({ pressed }) => [
              styles.action,
              action.variant === "tonal" && styles.actionTonal,
              action.disabled && styles.disabled,
              pressed && styles.pressed,
              pressed && !reduceMotion && styles.pressedScale,
            ]}
          >
            <MaterialSymbol
              name={action.icon}
              color={destructive ? theme.color.error : theme.color.focus}
              size={theme.navbar.iconSize}
            />
            <Text allowFontScaling style={styles.actionLabel}>
              {action.label}
            </Text>
            {destructive && action.badge ? (
              <View style={styles.badge}>
                <Text allowFontScaling style={styles.badgeLabel}>
                  {action.badge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingBottom: theme.space.sm,
  },
  iconButton: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  countRow: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "baseline", gap: theme.space.sm },
  count: { ...theme.font.count, color: theme.color["on-surface"] },
  countWord: { ...theme.font.body, color: theme.color["on-surface-variant"], flexShrink: 1 },
  // Alvo de 48 dp com a pílula visível de 40 dp dentro (06-acessibilidade.md, "Expansão de toque").
  toggleAllTarget: {
    minHeight: theme.target.minSize,
    justifyContent: "center",
  },
  toggleAll: {
    minHeight: TOGGLE_ALL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"] + theme.primitive["space-4"] / 2,
    paddingHorizontal: theme.space.sm + theme.primitive["space-4"],
    borderRadius: theme.radius.md,
    backgroundColor: theme.color["action-subtle"],
  },
  toggleAllLabel: { ...theme.font.label, color: theme.color.focus },
  dock: {
    position: "absolute",
    flexDirection: "row",
    gap: theme.space.sm,
    padding: theme.space.sm,
    borderRadius: theme.sheet.radius,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.color["surface-variant"],
    boxShadow: theme.shadow.dock,
  },
  action: {
    flex: 1,
    minWidth: 0,
    minHeight: theme.size.dockAction,
    flexDirection: "row",
    // Com quebra de linha, o Yoga gruda as linhas no topo (alignContent padrão `flex-start`): sem o
    // `alignContent`, ícone, rótulo e selo ficam altos dentro dos 56 dp do botão.
    flexWrap: "wrap",
    alignContent: "center",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
  },
  actionTonal: { backgroundColor: theme.color["action-subtle"] },
  actionLabel: { ...theme.font.label, color: theme.color["on-surface"], textAlign: "center" },
  badge: {
    minWidth: BADGE,
    minHeight: BADGE,
    paddingHorizontal: theme.primitive["space-4"] + theme.primitive["space-4"] / 2,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.error,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeLabel: { ...theme.font.caption, fontWeight: theme.font.title.fontWeight, lineHeight: BADGE, color: theme.button.labelDestructive },
  disabled: { opacity: theme.button.opacityDisabled },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
});
