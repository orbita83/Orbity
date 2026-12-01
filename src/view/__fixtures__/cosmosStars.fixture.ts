import { LocalDate } from "@/model/entities/localDate";
import { createStreakStar, type Star } from "@/model/entities/star";

const run = (start: string, days: number): Star[] => {
  const first = LocalDate.parse(start);
  return Array.from({ length: days }, (_, index) => {
    const date = first.addDays(index);
    return createStreakStar(date, `${date.toString()}T10:00:00-03:00`);
  });
};

const achievement = (id: string, date: string): Star => ({
  id: `star-achievement-${id}`,
  sourceType: "achievement",
  eventKey: `achievement:${id}`,
  earnedDate: LocalDate.parse(date),
  createdAt: `${date}T20:00:00-03:00`,
});

/** Exemplo do protótipo: sequências de 9 e 12 dias e 3 conquistas (24 estrelas). */
export const cosmosStarsExample: readonly Star[] = [
  ...run("2026-10-12", 3),
  achievement("three-days", "2026-10-14"),
  ...run("2026-10-15", 6),
  achievement("seven-days-ish", "2026-10-20"),
  ...run("2026-11-06", 12),
  achievement("ten-days", "2026-11-15"),
];

export const cosmosStarsFew: readonly Star[] = run("2026-11-10", 3);
