import { act, renderHook } from "@testing-library/react-native";
import { ACHIEVEMENT_CATALOG, type AchievementDefinition } from "@/model/entities/achievement";
import type { AchievementUnlockedListener } from "@/model/services/iAchievementEvents";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import { useAchievementToastViewModel } from "@/viewmodel/useAchievementToastViewModel";

const mockNavigate = jest.fn();
jest.mock("expo-router", () => ({
  router: { navigate: (...args: unknown[]) => mockNavigate(...args) },
}));

const TIMING = { visibleMs: 4000, exitMs: 300 };
const [first, second] = ACHIEVEMENT_CATALOG;

const setup = () => {
  let listener: AchievementUnlockedListener = () => undefined;
  const unsubscribe = jest.fn();
  const useCases: IAchievementUseCases = {
    listAchievements: jest.fn(),
    checkAfterAction: jest.fn(),
    syncSilently: jest.fn().mockResolvedValue(undefined),
    getUnlockedCount: jest.fn(),
    subscribeUnlocked: jest.fn((next: AchievementUnlockedListener) => {
      listener = next;
      return unsubscribe;
    }),
  };
  const publish = (unlocked: AchievementDefinition[]) => act(() => listener(unlocked));
  return { useCases, publish, unsubscribe };
};

describe("useAchievementToastViewModel", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockNavigate.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("D4: na montagem libera o progresso antigo em silêncio e cancela a assinatura ao sair", async () => {
    const { useCases, unsubscribe } = setup();
    const view = await renderHook(() => useAchievementToastViewModel(TIMING, useCases));

    expect(useCases.syncSilently).toHaveBeenCalledTimes(1);
    expect(view.result.current[0].current).toBeNull();
    await view.unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it("D5: mostra um aviso por vez, em fila, e cada um sai sozinho", async () => {
    const { useCases, publish } = setup();
    const { result } = await renderHook(() => useAchievementToastViewModel(TIMING, useCases));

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
    const { useCases, publish } = setup();
    const { result } = await renderHook(() => useAchievementToastViewModel(TIMING, useCases));
    await publish([first]);

    await act(async () => result.current[1].handlePress());

    expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/achievements", params: { highlight: first.id } });
    expect(result.current[0].leaving).toBe(true);
  });
});
