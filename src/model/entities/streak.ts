import type { LocalDate } from "@/model/entities/localDate";
import { weekdayOf } from "@/model/entities/routine";

export type StreakSnapshot = {
  currentDays: number;
  lastActiveDate: LocalDate | null;
  asOf: LocalDate;
};

/**
 * Sequência derivada dos dias com atividade (RF-0014, RF-0015).
 * - Dias repetidos contam uma vez; datas depois de `today` são ignoradas (D17).
 * - Se o dia mais recente for hoje ou ontem, conta os dias consecutivos que terminam nele.
 * - Se for anteontem ou antes, a sequência é 0 (RF-0015 CA-05).
 */
export function calculateStreak(days: readonly LocalDate[], today: LocalDate): StreakSnapshot {
  const unique = new Map<string, LocalDate>();
  for (const day of days) {
    if (day.compare(today) <= 0) {
      unique.set(day.toString(), day);
    }
  }
  const sorted = [...unique.values()].sort((a, b) => b.compare(a));
  const lastActiveDate = sorted[0] ?? null;

  if (lastActiveDate === null || lastActiveDate.compare(today.addDays(-1)) < 0) {
    return { currentDays: 0, lastActiveDate, asOf: today };
  }

  let currentDays = 1;
  for (let index = 1; index < sorted.length; index += 1) {
    if (!sorted[index].equals(sorted[index - 1].addDays(-1))) {
      break;
    }
    currentDays += 1;
  }
  return { currentDays, lastActiveDate, asOf: today };
}

/** Um dia da semana da sequência na Tela Inicial (ODS 1.4). */
export type StreakWeekDay = {
  readonly date: LocalDate;
  /** Houve atividade de estudo neste dia. */
  readonly active: boolean;
  readonly isToday: boolean;
  /** Ainda não chegou: aparece vazio, nunca como falta. */
  readonly isFuture: boolean;
};

/**
 * Semana de segunda a domingo que contém `today`, com os dias de estudo marcados. Dias sem estudo não
 * viram falha: só ficam sem a marca (01-principios.md).
 */
export function buildStreakWeek(days: readonly LocalDate[], today: LocalDate): StreakWeekDay[] {
  const active = new Set(days.map((day) => day.toString()));
  // weekdayOf: 0 = domingo; a semana começa na segunda.
  const monday = today.addDays(-((weekdayOf(today) + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const date = monday.addDays(index);
    return Object.freeze({
      date,
      active: active.has(date.toString()) && date.compare(today) <= 0,
      isToday: date.equals(today),
      isFuture: date.compare(today) > 0,
    });
  });
}
