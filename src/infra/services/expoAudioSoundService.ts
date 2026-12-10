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
    case "achievement":
      // Gerado por scripts/generate-achievement-sound.mjs.
      return require("@/assets/sounds/achievement.wav") as number;
  }
};

/**
 * Único ponto do app que usa o `expo-audio`. Respeita o modo silencioso do aparelho e nunca lança:
 * o som é um feedback a mais (a tela já mostra o resultado em texto).
 */
export class ExpoAudioSoundService implements ISoundService {
  private readonly players = new Map<SoundEffect, AudioPlayer>();
  /** Configuração do modo de áudio em andamento ou concluída, compartilhada entre os toques. */
  private configuring: Promise<void> | null = null;

  constructor(private readonly loadModule: () => ExpoAudioModule = loadAudioModule) {}

  async play(effect: SoundEffect): Promise<void> {
    try {
      const audio = this.loadModule();
      // Sem o modo configurado (silencioso e mistura, ADR-0006), não toca; o próximo som tenta de novo.
      this.configuring ??= audio
        .setAudioModeAsync({ playsInSilentMode: false, interruptionMode: "mixWithOthers" })
        .catch((error: unknown) => {
          this.configuring = null;
          throw error;
        });
      await this.configuring;
      let player = this.players.get(effect);
      if (!player) {
        player = audio.createAudioPlayer(loadEffectSource(effect));
        this.players.set(effect, player);
      }
      await player.seekTo(0);
      player.play();
    } catch {
      // Sem som não há erro para o estudante: o que aconteceu já está na tela.
    }
  }
}
