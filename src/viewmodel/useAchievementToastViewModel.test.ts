import { act, renderHook } from "@testing-library/react-native";
import { ACHIEVEMENT_CATALOG, type AchievementDefinition } from "@/model/entities/achievement";
import { worlds, type UnlockedWorldEvent } from "@/model/entities/cosmos";
import type { AchievementUnlockedListener } from "@/model/services/iAchievementEvents";
import type { WorldUnlockedListener } from "@/model/services/iCosmosEvents";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";
import { useAchievementToastViewModel } from "@/viewmodel/useAchievementToastViewModel";

const mockNavigate = jest.fn();
jest.mock("expo-router", () => ({
  router: { navigate: (...args: unknown[]) => mockNavigate(...args) },
}));

const TIMING = { visibleMs: 4000, exitMs: 300 };
const [first, second] = ACHIEVEMENT_CATALOG;
const lyraEvent: UnlockedWorldEvent = {
  world: worlds[1],
  constellationName: "Lyra",
  bonus: 4,
};

const setup = () => {
  let achievementListener: AchievementUnlockedListener = () => undefined;
  let worldListener: WorldUnlockedListener = () => undefined;
  const unsubscribeAchievements = jest.fn();
  const unsubscribeCosmos = jest.fn();
  const useCases: IAchievementUseCases = {
    listAchievements: jest.fn(),
    checkAfterAction: jest.fn(),
    syncSilently: jest.fn().mockResolvedValue(undefined),
    getUnlockedCount: jest.fn(),
    collectStars: jest.fn(),
    collectAllStars: jest.fn(),
    subscribeUnlocked: jest.fn((next: AchievementUnlockedListener) => {
      achievementListener = next;
      return unsubscribeAchievements;
    }),
  };
  const cosmosUseCases: ICosmosUseCases = {
    load: jest.fn(),
    redeemCode: jest.fn(),
    getPreviewUntil: jest.fn(async () => null),
    purchase: jest.fn(),
    equip: jest.fn(),
    subscribeWorldUnlocked: jest.fn((next: WorldUnlockedListener) => {
      worldListener = next;
      return unsubscribeCosmos;
    }),
  };
  const publish = (unlocked: AchievementDefinition[]) =>
    act(() => achievementListener(unlocked));
  const publishWorld = (event: UnlockedWorldEvent) =>
    act(() => worldListener(event));
  return {
    useCases,
    cosmosUseCases,
    publish,
    publishWorld,
    unsubscribe: unsubscribeAchievements,
    unsubscribeCosmos,
  };
};

describe("useAchievementToastViewModel", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockNavigate.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("D4: na montagem libera o progresso antigo em silêncio e cancela as assinaturas ao sair", async () => {
    const { useCases, cosmosUseCases, unsubscribe, unsubscribeCosmos } = setup();
    const view = await renderHook(() =>
      useAchievementToastViewModel(TIMING, useCases, cosmosUseCases),
    );

    expect(useCases.syncSilently).toHaveBeenCalledTimes(1);
    expect(view.result.current[0].current).toBeNull();
    expect(view.result.current[0].currentItem).toBeNull();
    await view.unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(unsubscribeCosmos).toHaveBeenCalledTimes(1);
  });

  it("D5: mostra um aviso por vez, em fila, e cada um sai sozinho", async () => {
    const { useCases, cosmosUseCases, publish } = setup();
    const { result } = await renderHook(() =>
      useAchievementToastViewModel(TIMING, useCases, cosmosUseCases),
    );

    await publish([first, second]);
    expect(result.current[0]).toMatchObject({ current: first, queued: 1, leaving: false });

    await act(async () => jest.advanceTimersByTime(TIMING.visibleMs));
    expect(result.current[0].leaving).toBe(true);

    await act(async () => jest.advanceTimersByTime(TIMING.exitMs));
    expect(result.current[0]).toMatchObject({ current: second, queued: 0, leaving: false });

    await act(async () => jest.advanceTimersByTime(TIMING.visibleMs + TIMING.exitMs));
    expect(result.current[0].current).toBeNull();
  });

  it("o toque abre Conquistas com a conquista em destaque e dispensa o aviso", async () => {
    const { useCases, cosmosUseCases, publish } = setup();
    const { result } = await renderHook(() =>
      useAchievementToastViewModel(TIMING, useCases, cosmosUseCases),
    );
    await publish([first]);

    await act(async () => result.current[1].handlePress());

    expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/achievements", params: { highlight: first.id } });
    expect(result.current[0].leaving).toBe(true);
  });

  it("#539: dispensar tira o aviso sem abrir Conquistas, e o próximo da fila entra depois da saída", async () => {
    const { useCases, cosmosUseCases, publish } = setup();
    const { result } = await renderHook(() =>
      useAchievementToastViewModel(TIMING, useCases, cosmosUseCases),
    );
    await publish([first, second]);

    await act(async () => result.current[1].dismiss());
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(result.current[0].leaving).toBe(true);

    await act(async () => jest.advanceTimersByTime(TIMING.exitMs));
    expect(result.current[0]).toMatchObject({ current: second, queued: 0, leaving: false });
  });

  it("enfileira conquista e planeta desbloqueado em FIFO e toque no planeta apenas dispensa", async () => {
    const { useCases, cosmosUseCases, publish, publishWorld } = setup();
    const { result } = await renderHook(() =>
      useAchievementToastViewModel(TIMING, useCases, cosmosUseCases),
    );

    await publish([first]);
    await publishWorld(lyraEvent);
    expect(result.current[0]).toMatchObject({
      current: first,
      currentItem: { kind: "achievement", achievement: first },
      queued: 1,
      leaving: false,
    });

    await act(async () => jest.advanceTimersByTime(TIMING.visibleMs + TIMING.exitMs));
    expect(result.current[0]).toMatchObject({
      current: null,
      currentItem: { kind: "planet", event: lyraEvent },
      queued: 0,
      leaving: false,
    });

    await act(async () => result.current[1].handlePress());
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(result.current[0].leaving).toBe(true);

    await act(async () => jest.advanceTimersByTime(TIMING.exitMs));
    expect(result.current[0].currentItem).toBeNull();
  });
});
