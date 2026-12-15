import type { FocusDuration } from "@/model/entities/focusDuration";
import type { FocusPhase, FocusSessionStatus } from "@/model/entities/focusSession";
import type { Progress } from "@/model/entities/progress";
import type { StreakSnapshot, StreakWeekDay } from "@/model/entities/streak";

export type ActiveFocusSummary = {
  readonly id: string;
  readonly targetTitle: string;
  readonly phase: FocusPhase;
  readonly status: Exclude<FocusSessionStatus, "ended">;
  /** O cronômetro da fase chegou a zero e a sessão espera seguir para a próxima fase (#538). */
  readonly cycleCompleted: boolean;
};

export type LastFocusSessionSummary = {
  readonly targetTitle: string;
  readonly focusedMinutes: number;
  readonly completedCycles: number;
  readonly endedAt: string;
};

export type FocusAvailability = {
  canStart: boolean;
  reason: "no-targets" | null;
  durations: readonly FocusDuration[];
  defaultDuration: FocusDuration;
  activeSession?: ActiveFocusSummary | null;
  lastSession?: LastFocusSessionSummary | null;
};

export type HomeStarsSummary = {
  /** Total acumulado de estrelas na constelação (RF-0017 CA-03, RN-0003). */
  readonly total: number;
  /** Indica se a estrela de aumento de sequência de hoje já foi conquistada. */
  readonly earnedToday: boolean;
};

export type HomeSummary = {
  streak: StreakSnapshot;
  progress: Progress;
  focus: FocusAvailability;
  stars?: HomeStarsSummary;
  /** Semana atual (segunda a domingo) com os dias de estudo, para a sequência da Tela Inicial (ODS 1.4). */
  week?: readonly StreakWeekDay[];
  /** Instante local ISO-8601 da leitura: a Tela Inicial tira dele a data e a saudação. */
  localNow?: string;
};
