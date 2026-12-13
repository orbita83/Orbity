import { ExpoAudioSoundService } from "@/infra/services/expoAudioSoundService";

const createModule = () => {
  const player = { seekTo: jest.fn().mockResolvedValue(undefined), play: jest.fn() };
  const audio = {
    setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
    createAudioPlayer: jest.fn().mockReturnValue(player),
  };
  return { audio, player, load: () => audio as never };
};

describe("ExpoAudioSoundService", () => {
  it("toca a moeda do início, respeitando o modo silencioso do aparelho", async () => {
    const { audio, player, load } = createModule();
    const service = new ExpoAudioSoundService(load);

    await service.play("coin");

    expect(audio.setAudioModeAsync).toHaveBeenCalledWith({ playsInSilentMode: false, interruptionMode: "mixWithOthers" });
    expect(player.seekTo).toHaveBeenCalledWith(0);
    expect(player.play).toHaveBeenCalledTimes(1);
  });

  it("reaproveita o mesmo player e configura o áudio uma vez só", async () => {
    const { audio, player, load } = createModule();
    const service = new ExpoAudioSoundService(load);

    await service.play("coin");
    await service.play("coin");

    expect(audio.setAudioModeAsync).toHaveBeenCalledTimes(1);
    expect(audio.createAudioPlayer).toHaveBeenCalledTimes(1);
    expect(player.play).toHaveBeenCalledTimes(2);
  });

  it("cada efeito tem o próprio player, com a configuração de áudio compartilhada", async () => {
    const { audio, player, load } = createModule();
    const service = new ExpoAudioSoundService(load);

    await service.play("coin");
    await service.play("achievement");
    await service.play("achievement");

    expect(audio.createAudioPlayer).toHaveBeenCalledTimes(2);
    expect(audio.setAudioModeAsync).toHaveBeenCalledTimes(1);
    expect(player.play).toHaveBeenCalledTimes(3);
  });

  it("se a configuração do áudio falha, não toca e tenta configurar de novo na próxima vez", async () => {
    const { audio, player, load } = createModule();
    audio.setAudioModeAsync.mockRejectedValueOnce(new Error("falha nativa"));
    const service = new ExpoAudioSoundService(load);

    await expect(service.play("coin")).resolves.toBeUndefined();
    expect(player.play).not.toHaveBeenCalled();

    await service.play("coin");
    expect(audio.setAudioModeAsync).toHaveBeenCalledTimes(2);
    expect(player.play).toHaveBeenCalledTimes(1);
  });

  it("toques ao mesmo tempo configuram o áudio uma vez só", async () => {
    const { audio, player, load } = createModule();
    const service = new ExpoAudioSoundService(load);

    await Promise.all([service.play("coin"), service.play("coin")]);

    expect(audio.setAudioModeAsync).toHaveBeenCalledTimes(1);
    expect(player.play).toHaveBeenCalledTimes(2);
  });

  it("não lança quando o áudio falha: a coleta continua valendo", async () => {
    const service = new ExpoAudioSoundService(() => {
      throw new Error("sem módulo nativo");
    });

    await expect(service.play("coin")).resolves.toBeUndefined();
  });
});
