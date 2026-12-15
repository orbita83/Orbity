import { Animated, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const DAY_SIZE = theme.space.lg + theme.space.sm;

/**
 * Estado de um dia na faixa da semana (ODS 1.4, `visualizacao-sequencia.md`), compartilhado pela Tela Inicial e
 * pelo Detalhe da Rotina (#567). Cada estado tem mais de um indicador além da cor:
 * - `done`: preenchido em dourado com ✓;
 * - `pendingToday`: contorno dourado contínuo de 2 dp, com o rótulo "Hoje" em negrito;
 * - `upcoming`: dia da rotina ainda por vir, contorno dourado fino, depois de "Hoje" na faixa;
 * - `open`: dia sem registro, contorno neutro fino, nunca como falta;
 * - `off`: fora dos dias da rotina, sem círculo e com um traço no lugar.
 */
export type WeekDayDotState = "done" | "pendingToday" | "upcoming" | "open" | "off";

export type WeekDayDotProps = {
  state: WeekDayDotState;
  /** Estilo extra do círculo, como o pulo animado do dia estudado na Tela Inicial. */
  style?: StyleProp<Animated.WithAnimatedValue<ViewStyle>>;
};

/** Círculo de um dia da semana, decorativo: o estado vai no rótulo acessível do dia ou do card. */
export const WeekDayDot = ({ state, style }: WeekDayDotProps) => (
  <Animated.View
    style={[
      styles.dot,
      state === "done" && styles.dotDone,
      state === "pendingToday" && styles.dotPendingToday,
      state === "upcoming" && styles.dotUpcoming,
      state === "off" && styles.dotOff,
      style,
    ]}
  >
    {state === "done" ? <MaterialSymbol name="check" color={theme.color.surface} size={theme.space.md} /> : null}
    {state === "off" ? <MaterialSymbol name="remove" color={cosmicColors.inactive} size={theme.space.md} /> : null}
  </Animated.View>
);

/** Rótulo de um dia da semana: hoje fica "Hoje" em negrito, sem caixa em volta (#552). */
export const WeekDayLabel = ({ label, isToday }: { label: string; isToday: boolean }) => (
  <Text allowFontScaling style={[styles.label, isToday && styles.labelToday]}>
    {label}
  </Text>
);

/** Coluna de um dia (rótulo em cima, círculo embaixo). */
export const weekDayColumnStyle: ViewStyle = {
  flex: 1,
  alignItems: "center",
  gap: theme.primitive["space-4"],
  paddingVertical: theme.primitive["space-4"],
};

/** Linha da semana, de segunda a domingo. */
export const weekRowStyle: ViewStyle = {
  flexDirection: "row",
  justifyContent: "space-between",
  gap: theme.primitive["space-4"],
};

const styles = StyleSheet.create({
  label: { ...theme.font.caption, fontWeight: theme.font.label.fontWeight, color: cosmicColors.inactive },
  labelToday: { color: theme.color["on-surface"], fontWeight: theme.font.title.fontWeight },
  dot: {
    width: DAY_SIZE,
    height: DAY_SIZE,
    borderRadius: DAY_SIZE / 2,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    // Explícito: sem valor, o Android pode manter um contorno tracejado anterior (#462).
    borderStyle: "solid",
    alignItems: "center",
    justifyContent: "center",
  },
  dotDone: { backgroundColor: cosmicColors.streakFlame, borderColor: cosmicColors.streakFlame },
  dotPendingToday: { borderWidth: theme.focus.ringWidth, borderColor: cosmicColors.streakFlame },
  dotUpcoming: { borderColor: cosmicColors.streakFlame },
  dotOff: { borderColor: "transparent" },
});
