/** Sons curtos de feedback do app (ODS 1.4): a moeda da coleta e a fanfarra da conquista desbloqueada. */
export type SoundEffect = "coin" | "achievement";

/**
 * Toca efeitos sonoros curtos. É um feedback a mais, nunca a única indicação do que aconteceu: a tela
 * sempre mostra o resultado em texto. Uma falha ao tocar não lança, para não desfazer a ação.
 */
export interface ISoundService {
  play(effect: SoundEffect): Promise<void>;
}
