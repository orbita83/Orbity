/**
 * Código especial que libera todos os astros do Cosmos só para visualização, por um tempo.
 * Não acende estrelas, não mexe no saldo nem nas conquistas: ao acabar o tempo, o Cosmos volta ao
 * que o estudante realmente conquistou.
 */
export const COSMOS_PREVIEW_CODE = "ORBITY-ASTROS";

/** Duração da visualização liberada pelo código, em minutos. */
export const COSMOS_PREVIEW_MINUTES = 40;

/**
 * Forma comparável de um código digitado: sem espaços nem hífens e em maiúsculas, para
 * "orbity astros", "Orbity-Astros" e "ORBITYASTROS" valerem o mesmo.
 */
export const normalizeCode = (value: string): string => value.replace(/[\s-]+/g, "").toUpperCase();

export const isCosmosPreviewCode = (value: string): boolean =>
  normalizeCode(value) === normalizeCode(COSMOS_PREVIEW_CODE);

/** Resultado de aplicar o código: até quando os astros ficam liberados (ISO-8601). */
export type CosmosPreview = {
  readonly previewUntil: string;
};
