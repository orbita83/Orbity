import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import type { StreakWeekDay } from "../../model/entities/streak";
import { HOME_COPY, WEEK_SHORT, formatCopy, joinNames, shortWeekday, streakUnit } from "../homeCopy";
import { cosmicBorders, cosmicColors, cosmicGradients, themes } from "../theme/tokens";
import { GradientSurface } from "./GradientSurface";
import { MaterialSymbol } from "./MaterialSymbol";
import { ProgressRing } from "./ProgressRing";

const theme = themes.cosmic;
const motion = theme.motion;
const DAY_SIZE = theme.space.lg + theme.space.sm;
/** Chama de 36 dp, maior que o `size.icon-lg`. */
const FLAME_SIZE = theme.size.iconLg + theme.primitive["space-4"];
const POP_EASING = Easing.bezier(...motion.popEasing);
const FLOAT_EASING = Easing.inOut(Easing.ease);

export type StreakWeekCardProps = {
  days: number;
  week: readonly StreakWeekDay[];
  reduceMotion: boolean;
  /** Tela fora de foco: a chama e a flutuação param, sem repetir o pulo de entrada ao voltar. */
  paused?: boolean;
  /** Progresso do dia no mesmo card (#380): anel compacto, "N de M" e o convite embaixo da semana. */
  progress?: StreakWeekProgress;
};

export type StreakWeekProgress = {
  /** De 0 a 1. */
  ratio: number;
  /** Porcentagem no centro do anel (ex.: "20%"). */
  percent: string;
  /** Ex.: "1 de 5". */
  count: string;
  /** Unidade ao lado da contagem (ex.: "atividades"). */
  unit: string;
  /** Convite acolhedor do dia, abaixo da semana. */
  message: string;
  /** Frase completa para o leitor de tela (título, valor e convite). */
  accessibilityLabel: string;
};

/** Rótulo único do card para o leitor de tela: sequência, dias estudados e o dia de hoje. */
export function describeStreakWeek(days: number, week: readonly StreakWeekDay[]): string {
  const studied = week.filter((day) => day.active).map((day) => shortWeekday(day.date));
  const today = week.find((day) => day.isToday);
  const weekText = formatCopy("streak.week", {
    days: studied.length > 0 ? formatCopy("streak.weekStudied", { days: joinNames(studied) }) : HOME_COPY["streak.weekEmpty"],
    today: today ? shortWeekday(today.date) : "",
  });
  // Com 0 dias, o convite fica só no nome acessível (ODS 1.4, revisto em 04/12/2026).
  const invite = days === 0 ? ` ${HOME_COPY["streak.empty"]}` : "";
  return `${days} ${streakUnit(days)}.${invite} ${weekText}`;
}

/** Chama da sequência: tremula (`motion.flame.flicker`) com a base fixa; com 0 dias, fica apagada e parada. */
const Flame = ({ lit, reduceMotion }: { lit: boolean; reduceMotion: boolean }) => {
  const [progress] = useState(() => new Animated.Value(0));
  const animate = lit && !reduceMotion;
  useEffect(() => {
    if (!animate) {
      progress.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: 1, duration: motion.flameFlicker, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, progress]);
  const steps = [0, 0.35, 0.7, 1];
  const transform = animate
    ? [
        { rotate: progress.interpolate({ inputRange: steps, outputRange: ["0deg", "-2deg", "2deg", "0deg"] }) },
        { scaleX: progress.interpolate({ inputRange: steps, outputRange: [1, 1.05, 0.97, 1] }) },
        { scaleY: progress.interpolate({ inputRange: steps, outputRange: [1, 0.96, 1.04, 1] }) },
      ]
    : [];
  return (
    <Animated.View style={[styles.flame, { transform }]}>
      <MaterialSymbol
        name="local_fire_department"
        filled
        color={lit ? cosmicColors.streakFlame : cosmicBorders.sheet}
        size={FLAME_SIZE}
      />
    </Animated.View>
  );
};

const WeekDay = ({
  day,
  index,
  reduceMotion,
  paused,
}: {
  day: StreakWeekDay;
  index: number;
  reduceMotion: boolean;
  paused: boolean;
}) => {
  const [offset] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(day.active && !reduceMotion ? 0 : 1));

  useEffect(() => {
    if (reduceMotion || paused) {
      offset.setValue(0);
      return undefined;
    }
    const half = motion.weekFloat / 2;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(offset, { toValue: 1, duration: half, easing: FLOAT_EASING, useNativeDriver: true }),
        Animated.timing(offset, { toValue: 0, duration: half, easing: FLOAT_EASING, useNativeDriver: true }),
      ]),
    );
    // Cada dia começa um pouco depois do anterior: a semana ondula em vez de pular junta.
    const timer = setTimeout(() => loop.start(), index * motion.weekFloatStagger);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [index, offset, paused, reduceMotion]);

  // O dia estudado entra com um pulo (`motion.pop`), em cascata pela semana.
  useEffect(() => {
    if (!day.active || reduceMotion) {
      pop.setValue(1);
      return undefined;
    }
    pop.setValue(0);
    const animation = Animated.timing(pop, {
      toValue: 1,
      duration: motion.pop,
      delay: motion.popDelay + index * motion.popStep,
      easing: POP_EASING,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [day.active, index, pop, reduceMotion]);

  const translateY = offset.interpolate({ inputRange: [0, 1], outputRange: [0, -motion.weekFloatDistance] });
  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [motion.popFrom, 1] });
  const pendingToday = day.isToday && !day.active;

  return (
    <Animated.View style={[styles.day, day.isToday && styles.dayToday, { transform: [{ translateY }] }]}>
      <Text allowFontScaling style={[styles.dayLetter, day.isToday && styles.dayLetterToday]}>
        {day.isToday ? HOME_COPY["streak.today"] : WEEK_SHORT[index]}
      </Text>
      <Animated.View
        style={[
          styles.dayDot,
          day.active && styles.dayDotActive,
          pendingToday && styles.dayDotToday,
          day.active && { opacity: pop, transform: [{ scale }] },
        ]}
      >
        {day.active ? <MaterialSymbol name="check" color={theme.color.surface} size={theme.space.md} /> : null}
      </Animated.View>
    </Animated.View>
  );
};

/**
 * Sequência da Tela Inicial (ODS 1.4): chama, número de dias e a semana de segunda a domingo, com o progresso
 * do dia no mesmo card (#380). Hoje tem contorno, fundo próprio e o rótulo "Hoje", além do peso da fonte.
 * Dia estudado fica dourado com ✓ (não só cor); hoje ainda sem estudo tem contorno tracejado; dia
 * futuro fica vazio, nunca como falta. A chama tremula, os dias estudados pulam ao entrar e a semana
 * flutua devagar; tudo para com movimento reduzido.
 */
export const StreakWeekCard = ({ days, week, reduceMotion, paused = false, progress }: StreakWeekCardProps) => {
  const streakLabel = describeStreakWeek(days, week);
  return (
    <View
      accessible
      accessibilityLabel={progress ? `${streakLabel} ${progress.accessibilityLabel}` : streakLabel}
      style={styles.card}
    >
      <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
      <View style={styles.top}>
        <View style={styles.streak}>
          <Flame lit={days > 0} reduceMotion={reduceMotion || paused} />
          <Text allowFontScaling style={styles.count}>
            {days}
          </Text>
          <Text allowFontScaling style={styles.unit}>
            {streakUnit(days)}
          </Text>
        </View>
        {progress ? (
          <View style={styles.progress}>
            <ProgressRing size="compact" ratio={progress.ratio} label={progress.percent} reduceMotion={reduceMotion} paused={paused} />
            <View style={styles.progressText}>
              <Text allowFontScaling style={styles.progressCount}>
                {progress.count}
              </Text>
              <Text allowFontScaling style={styles.progressUnit}>
                {progress.unit}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
      <View style={styles.week}>
        {week.map((day, index) => (
          <WeekDay key={day.date.toString()} day={day} index={index} reduceMotion={reduceMotion} paused={paused} />
        ))}
      </View>
      {progress ? (
        <Text allowFontScaling style={styles.message}>
          {progress.message}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    gap: theme.space.sm + theme.primitive["space-4"],
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
  },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: theme.space.sm, flexWrap: "wrap" },
  streak: { flexDirection: "row", alignItems: "center", gap: theme.space.sm, flexShrink: 1 },
  progress: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  progressText: { flexShrink: 1 },
  progressCount: { ...theme.font.label, fontWeight: theme.font.title.fontWeight, color: theme.color["on-surface"] },
  progressUnit: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  message: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  // A base da chama fica parada enquanto ela tremula.
  flame: { transformOrigin: "50% 85%" },
  count: { ...theme.font.count, color: theme.color["on-surface"] },
  unit: { ...theme.font.label, color: theme.color["on-surface-variant"], flexShrink: 1 },
  week: { flexDirection: "row", justifyContent: "space-between", gap: theme.primitive["space-4"] },
  day: {
    flex: 1,
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingVertical: theme.primitive["space-4"],
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: "transparent",
  },
  // Hoje não depende só do peso da fonte: contorno em `color.focus`, fundo `color.action-subtle` e o rótulo "Hoje".
  dayToday: { borderColor: theme.color.focus, backgroundColor: theme.color["action-subtle"] },
  dayLetter: { ...theme.font.caption, fontWeight: theme.font.label.fontWeight, color: cosmicColors.inactive },
  dayLetterToday: { color: theme.color["on-surface"], fontWeight: theme.font.title.fontWeight },
  dayDot: {
    width: DAY_SIZE,
    height: DAY_SIZE,
    borderRadius: DAY_SIZE / 2,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    // Explícito: sem valor, o Android mantém o tracejado de hoje depois de estudar (#462).
    borderStyle: "solid",
    alignItems: "center",
    justifyContent: "center",
  },
  dayDotActive: { backgroundColor: cosmicColors.streakFlame, borderColor: cosmicColors.streakFlame },
  dayDotToday: { borderWidth: theme.focus.ringWidth, borderStyle: "dashed", borderColor: cosmicColors.streakFlame },
});
