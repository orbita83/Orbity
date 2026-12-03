/** Durações pré-definidas do Modo Foco (RF-0019), sem valor livre. */
export type FocusDuration = 5 | 10 | 15 | 20 | 25 | 30 | 45;

export const FOCUS_DURATIONS: readonly FocusDuration[] = [5, 10, 15, 20, 25, 30, 45];

/** Duração selecionada por padrão (D12). */
export const DEFAULT_FOCUS_DURATION: FocusDuration = 15;

export function isFocusDuration(value: number): value is FocusDuration {
  return (FOCUS_DURATIONS as readonly number[]).includes(value);
}

/**
 * Estrelas creditadas na carteira do Cosmos por bloco integral de foco (RF-0017): uma por dez minutos
 * da duração, arredondando para cima. A carteira SQLite aplica a mesma conta: `(minutos + 9) / 10`.
 */
export function focusStarsPerBlock(minutes: FocusDuration): number {
  return Math.ceil(minutes / 10);
}
