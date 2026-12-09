import { act, renderHook } from "@testing-library/react-native";
import { BackHandler, Platform } from "react-native";
import {
  ONBOARDING_SPLASH_DURATION_MS,
  useOnboardingViewModel,
} from "@/viewmodel/useOnboardingViewModel";

const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import("react")>("react");
    React.useEffect(() => callback(), [callback]);
  },
}));

const useCases = (complete = jest.fn().mockResolvedValue(undefined)) => ({
  shouldShow: jest.fn().mockResolvedValue(true),
  complete,
});

describe("useOnboardingViewModel", () => {
  beforeEach(() => {
    mockReplace.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("começa na splash e avança automaticamente para o passo 1 após o tempo configurado", async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useOnboardingViewModel(useCases()));

    expect(result.current[0]).toEqual({ showSplash: true, step: 1, totalSteps: 4, isLastStep: false });

    await act(async () => {
      jest.advanceTimersByTime(ONBOARDING_SPLASH_DURATION_MS);
    });

    expect(result.current[0]).toEqual({ showSplash: false, step: 1, totalSteps: 4, isLastStep: false });
  });

  it("permite encerrar a splash imediatamente sem esperar o temporizador", async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useOnboardingViewModel(useCases()));

    await act(async () => result.current[1].handleDismissSplash());

    expect(result.current[0].showSplash).toBe(false);
    expect(result.current[0].step).toBe(1);
  });

  it("começa no passo 1 e avança até o último", async () => {
    const { result } = await renderHook(() => useOnboardingViewModel(useCases()));
    await act(async () => result.current[1].handleDismissSplash());

    expect(result.current[0]).toEqual({ showSplash: false, step: 1, totalSteps: 4, isLastStep: false });
    await act(async () => result.current[1].handleNext());
    await act(async () => result.current[1].handleNext());
    await act(async () => result.current[1].handleNext());

    expect(result.current[0]).toEqual({ showSplash: false, step: 4, totalSteps: 4, isLastStep: true });
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("volta um passo e não passa do primeiro", async () => {
    const { result } = await renderHook(() => useOnboardingViewModel(useCases()));
    await act(async () => result.current[1].handleDismissSplash());
    await act(async () => result.current[1].handleNext());
    await act(async () => result.current[1].handleNext());
    expect(result.current[0].step).toBe(3);

    await act(async () => result.current[1].handleBack());
    await act(async () => result.current[1].handleBack());
    await act(async () => result.current[1].handleBack());

    expect(result.current[0].step).toBe(1);
  });

  it("ao começar no último passo registra a conclusão e abre a Início", async () => {
    const complete = jest.fn().mockResolvedValue(undefined);
    const { result } = await renderHook(() => useOnboardingViewModel(useCases(complete)));
    await act(async () => result.current[1].handleDismissSplash());
    for (let i = 0; i < 4; i += 1) await act(async () => result.current[1].handleNext());

    expect(complete).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/");
  });

  it("pular em qualquer passo registra a conclusão e abre a Início", async () => {
    const complete = jest.fn().mockResolvedValue(undefined);
    const { result } = await renderHook(() => useOnboardingViewModel(useCases(complete)));
    await act(async () => result.current[1].handleDismissSplash());

    await act(async () => result.current[1].handleSkip());

    expect(complete).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/");
  });

  it("não bloqueia o acesso à Início se o registro falhar", async () => {
    const complete = jest.fn().mockRejectedValue(new Error("falha"));
    const { result } = await renderHook(() => useOnboardingViewModel(useCases(complete)));
    await act(async () => result.current[1].handleDismissSplash());

    await act(async () => result.current[1].handleSkip());

    expect(mockReplace).toHaveBeenCalledWith("/");
  });

  it("ignora toques repetidos enquanto sai", async () => {
    const complete = jest.fn().mockResolvedValue(undefined);
    const { result } = await renderHook(() => useOnboardingViewModel(useCases(complete)));
    await act(async () => result.current[1].handleDismissSplash());

    await act(async () => {
      result.current[1].handleSkip();
      result.current[1].handleSkip();
    });

    expect(complete).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  describe("voltar do Android", () => {
    const original = Platform.OS;
    afterEach(() => {
      Platform.OS = original;
      jest.restoreAllMocks();
    });

    it("volta um passo a partir do passo 2 e não intercepta na splash nem no passo 1", async () => {
      Platform.OS = "android";
      const handlers: (() => boolean)[] = [];
      jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, handler) => {
        handlers.push(() => Boolean((handler as () => boolean | null | undefined)()));
        return { remove: jest.fn() };
      });
      const { result } = await renderHook(() => useOnboardingViewModel(useCases()));
      expect(handlers).toHaveLength(0);

      await act(async () => result.current[1].handleDismissSplash());
      expect(handlers).toHaveLength(0);

      await act(async () => result.current[1].handleNext());
      expect(handlers).toHaveLength(1);
      let handled = false;
      await act(async () => {
        handled = handlers[0]();
      });

      expect(handled).toBe(true);
      expect(result.current[0].step).toBe(1);
    });
  });
});
