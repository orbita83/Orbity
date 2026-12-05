import type { ISoundService, SoundEffect } from "@/model/services/iSoundService";

/** Serviço de som sem áudio: usado nos testes e no Storybook. Guarda o que foi pedido para conferência. */
export class SilentSoundService implements ISoundService {
  readonly played: SoundEffect[] = [];

  async play(effect: SoundEffect): Promise<void> {
    this.played.push(effect);
  }
}
