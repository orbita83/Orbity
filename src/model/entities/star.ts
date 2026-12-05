import type { LocalDate } from "@/model/entities/localDate";

export type StarSourceType = "streak" | "achievement";

/**
 * Estrela conquistada pelo estudante na constelação (RF-0017, RN-0003).
 * Identificada de forma única e idempotente por `eventKey`.
 */
export type Star = {
  readonly id: string;
  readonly sourceType: StarSourceType;
  /** Chave única do evento gerador (ex.: "streak:2026-11-22" ou "achievement:first-streak"). */
  readonly eventKey: string;
  /** Data local em que a estrela foi conquistada. */
  readonly earnedDate: LocalDate;
  /** Instante ISO-8601 com deslocamento local em que foi registrada. */
  readonly createdAt: string;
};

export function streakStarEventKey(date: LocalDate): string {
  return `streak:${date.toString()}`;
}

/**
 * Chave de uma unidade da recompensa de uma conquista. A primeira unidade mantém a chave antiga
 * `achievement:<id>` (quem já tinha a estrela automática não a recebe de novo); as demais são
 * `achievement:<id>:<n>`.
 */
export function achievementStarEventKey(achievementId: string, unit = 1): string {
  return unit <= 1 ? `achievement:${achievementId}` : `achievement:${achievementId}:${unit}`;
}

/** Unidades já coletadas de uma conquista: quantas chaves `achievementStarEventKey(id, 1..reward)` existem. */
export function countCollectedAchievementStars(stars: readonly Star[], achievementId: string, reward: number): number {
  const keys = new Set(stars.map((star) => star.eventKey));
  let collected = 0;
  for (let unit = 1; unit <= reward; unit += 1) {
    if (keys.has(achievementStarEventKey(achievementId, unit))) collected += 1;
  }
  return collected;
}

/**
 * Estrela concedida por uma conquista ao coletá-la (RF-0017 CA-02, ODS 1.4), uma por unidade da
 * recompensa, idempotente pela chave da unidade.
 */
export function createAchievementStar(achievementId: string, date: LocalDate, createdAt: string, unit = 1): Star {
  return Object.freeze({
    id: unit <= 1 ? `star-achievement-${achievementId}` : `star-achievement-${achievementId}-${unit}`,
    sourceType: "achievement",
    eventKey: achievementStarEventKey(achievementId, unit),
    earnedDate: date,
    createdAt,
  });
}

export function createStreakStar(date: LocalDate, createdAt: string, id = `star-streak-${date.toString()}`): Star {
  return Object.freeze({
    id,
    sourceType: "streak",
    eventKey: streakStarEventKey(date),
    earnedDate: date,
    createdAt,
  });
}
