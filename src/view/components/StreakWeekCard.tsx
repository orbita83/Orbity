import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import type { StreakWeekDay } from "../../model/entities/streak";
import { HOME_COPY, WEEK_LETTERS, formatCopy, joinNames, shortWeekday, streakUnit } from "../homeCopy";
import { cosmicColors, themes } from "../theme/tokens";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const DAY_SIZE = theme.space.lg + theme.space.sm;

export type StreakWeekCardProps = {
  days: number;
  week: readonly StreakWeekDay[];
  reduceMotion: boolean;
};

/** Rótulo único do card para o leitor de tela: sequência, dias estudados e o dia de hoje. */
export function describeStreakWeek(days: number, week: readonly StreakWeekDay[]): string {
  const studied = week.filter((day) => day.active).map((day) => shortWeekday(day.date));
  const today = week.find((day) => day.isToday);
  const weekText = formatCopy("streak.week", {
    days: studied.length > 0 ? formatCopy("streak.weekStudied", { days: joinNames(studied) }) : HOME_COPY["streak.weekEmpty"],
    today: today ? shortWeekday(today.date) : "",
  });
  return `${days} ${streakUnit(days)}. ${weekText}`;
}

const WeekDay = ({ day, index, reduceMotion }: { day: StreakWeekDay; index: number; reduceMotion: boolean }) => {
  const [offset] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion) {
      offset.setValue(0);
      return undefined;
    }
    const half = theme.motion.weekFloat / 2;
    const easing = Easing.inOut(Easing.ease);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(offset, { toValue: 1, duration: half, easing, useNativeDriver: true }),
        Animated.timing(offset, { toValue: 0, duration: half, easing, useNativeDriver: true }),
      ]),
    );
    // Cada dia começa um pouco depois do anterior: a semana ondula em vez de pular junta.
    const timer = setTimeout(() => loop.start(), index * theme.motion.weekFloatStagger);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [index, offset, reduceMotion]);

  const translateY = offset.interpolate({ inputRange: [0, 1], outputRange: [0, -theme.motion.weekFloatDistance] });

  return (
    <View style={styles.day}>
      <Text allowFontScaling style={[styles.dayLetter, day.isToday && styles.dayLetterToday]}>
        {WEEK_LETTERS[index]}
      </Text>
      <Animated.View
        style={[
          styles.dayDot,
          day.active && styles.dayDotActive,
          day.isToday && styles.dayDotToday,
          day.isFuture && styles.dayDotFuture,
          { transform: [{ translateY }] },
        ]}
      >
        {day.active ? <MaterialSymbol name="check" color={theme.color["on-action"]} size={theme.space.md} /> : null}
      </Animated.View>
    </View>
  );
};

/**
 * Sequência da Tela Inicial (ODS 1.4): chama, número de dias e a semana de segunda a domingo.
 * Dia estudado tem preenchimento e ✓ (não só cor); hoje tem contorno; dia futuro fica vazio, nunca
 * como falta. A semana flutua devagar (`motion.week.float`) e para com movimento reduzido.
 */
export const StreakWeekCard = ({ days, week, reduceMotion }: StreakWeekCardProps) => (
  <View accessible accessibilityLabel={describeStreakWeek(days, week)} style={styles.card}>
    <View style={styles.top}>
      <MaterialSymbol name="local_fire_department" filled color={cosmicColors.streakFlame} size={theme.size.iconLg} />
      <Text allowFontScaling style={styles.count}>
        {days}
      </Text>
      <Text allowFontScaling style={styles.unit}>
        {streakUnit(days)}
      </Text>
    </View>
    {days === 0 ? (
      <Text allowFontScaling style={styles.empty}>
        {HOME_COPY["streak.empty"]}
      </Text>
    ) : null}
    <View style={styles.week}>
      {week.map((day, index) => (
        <WeekDay key={day.date.toString()} day={day} index={index} reduceMotion={reduceMotion} />
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
  },
  top: { flexDirection: "row", alignItems: "center", gap: theme.space.sm, flexWrap: "wrap" },
  count: { ...theme.font.title, color: theme.color["on-surface"] },
  unit: { ...theme.font.label, color: theme.color["on-surface-variant"], flexShrink: 1 },
  empty: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  week: { flexDirection: "row", justifyContent: "space-between" },
  day: { alignItems: "center", gap: theme.primitive["space-4"] },
  dayLetter: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  dayLetterToday: { color: theme.color["on-surface"], fontWeight: theme.font.title.fontWeight },
  dayDot: {
    width: DAY_SIZE,
    height: DAY_SIZE,
    borderRadius: DAY_SIZE / 2,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.color["action-subtle"],
    alignItems: "center",
    justifyContent: "center",
  },
  dayDotActive: { backgroundColor: theme.color.action, borderColor: theme.color.action },
  dayDotToday: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.focus },
  dayDotFuture: { backgroundColor: "transparent", borderColor: theme.color["border-subtle"] },
});
