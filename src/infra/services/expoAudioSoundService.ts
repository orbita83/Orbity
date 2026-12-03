import type * as ExpoAudio from "expo-audio";
import type { ISoundService, SoundEffect } from "@/model/services/iSoundService";

type ExpoAudioModule = typeof ExpoAudio;
type AudioPlayer = ReturnType<ExpoAudioModule["createAudioPlayer"]>;

const loadAudioModule = (): ExpoAudioModule => {
  // Sob demanda: importar o container não carrega o módulo nativo (testes e Storybook não tocam som).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("expo-audio") as ExpoAudioModule;
};

const loadEffectSource = (effect: SoundEffect): number => {
  switch (effect) {
    case "coin":
      // Gerado por scripts/generate-coin-sound.mjs.
      return require("@/assets/sounds/coin.wav") as number;
  }
};

/**
 * Único ponto do app que usa o `expo-audio`. Respeita o modo silencioso do aparelho e nunca lança:
 * o som é um feedback a mais (a tela já mostra o resultado em texto).
 */
export class ExpoAudioSoundService implements ISoundService {
  private readonly players = new Map<SoundEffect, AudioPlayer>();
  private configured = false;

  constructor(private readonly loadModule: () => ExpoAudioModule = loadAudioModule) {}

  async play(effect: SoundEffect): Promise<void> {
    try {
      const audio = this.loadModule();
      if (!this.configured) {
        this.configured = true;
        await audio.setAudioModeAsync({ playsInSilentMode: false, interruptionMode: "mixWithOthers" });
      }
      let player = this.players.get(effect);
      if (!player) {
        player = audio.createAudioPlayer(loadEffectSource(effect));
        this.players.set(effect, player);
      }
      await player.seekTo(0);
      player.play();
    } catch {
      // Sem som não há erro para o estudante: a coleta já aconteceu e está na tela.
    }
  }
}
