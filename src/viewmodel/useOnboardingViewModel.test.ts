import { act, renderHook } from "@testing-library/react-native";
import { AccessibilityInfo, BackHandler, Platform } from "react-native";
import {
  ONBOARDING_LEAVE_TIMEOUT_MS,
  ONBOARDING_SPLASH_DURATION_MS,
  useOnboardingViewModel,
} from "@/viewmodel/useOnboardingViewModel";

const mockReplace = jest.fn();
let mockParams: { from?: string } = {};
const mockFocusCleanups = new Set<() => void>();
const mockFocusCallbacks = new Set<() => void | (() => void)>();
const simulateFocus = () => {
  for (const callback of mockFocusCallbacks) {
    const cleanup = callback();
    if (typeof cleanup === "function") {
      mockFocusCleanups.add(cleanup);
    }
  }
};
const simulateBlur = () => {
  for (const cleanup of [...mockFocusCleanups]) {
    cleanup();
  }
  mockFocusCleanups.clear();
};

jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import("react")>("react");
    React.useEffect(() => {
      mockFocusCallbacks.add(callback);
      const cleanup = callback();
      if (typeof cleanup === "function") {
        mockFocusCleanups.add(cleanup);
      }
      return () => {
        mockFocusCallbacks.delete(callback);
        if (typeof cleanup === "function") {
          mockFocusCleanups.delete(cleanup);
          cleanup();
        }
      };
    }, [callback]);
  },
}));

const useCases = (complete = jest.fn().mockResolvedValue(undefined)) => ({
  shouldShow: jest.fn().mockResolvedValue(true),
  complete,
});

describe("useOnboardingViewModel", () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockFocusCleanups.clear();
    mockFocusCallbacks.clear();
    mockParams = {};
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const mockScreenReader = (enabled: boolean) => {
    const listeners: ((value: boolean) => void)[] = [];
    jest.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(enabled);
    jest.spyOn(AccessibilityInfo, "addEventListener").mockImplementation((_event, listener) => {
      listeners.push(listener as (value: boolean) => void);
      return { remove: jest.fn() } as unknown as ReturnType<typeof AccessibilityInfo.addEventListener>;
    });
    return listeners;
  };

  it("começa na splash e avança automaticamente para o passo 1 após o tempo configurado", async () => {
    jest.useFakeTimers();
    mockScreenReader(false);
    const { result } = await renderHook(() => useOnboardingViewModel(useCases()));

    expect(result.current[0]).toEqual({ showSplash: true, step: 1, totalSteps: 4, isLastStep: false });

    await act(async () => {
      jest.advanceTimersByTime(ONBOARDING_SPLASH_DURATION_MS - 1);
    });
    expect(result.current[0].showSplash).toBe(true);

    await act(async () => {
      jest.advanceTimersByTime(1);
    });

    expect(result.current[0]).toEqual({ showSplash: false, step: 1, totalSteps: 4, isLastStep: false });
  });

  it("dura cerca de 1 s sem leitor de tela", () => {
    expect(ONBOARDING_SPLASH_DURATION_MS).toBe(1000);
  });

  it("não avança sozinha com o leitor de tela ligado e espera o toque em Continuar", async () => {
    jest.useFakeTimers();
    mockScreenReader(true);
    const { result } = await renderHook(() => useOnboardingViewModel(useCases()));

    await act(async () => {
      jest.advanceTimersByTime(ONBOARDING_SPLASH_DURATION_MS * 10);
    });
    expect(result.current[0].showSplash).toBe(true);

    await act(async () => result.current[1].handleDismissSplash());
    expect(result.current[0].showSplash).toBe(false);
  });

  it("para o avanço automático se o leitor de tela for ligado durante a splash", async () => {
    jest.useFakeTimers();
    const listeners = mockScreenReader(false);
    const { result } = await renderHook(() => useOnboardingViewModel(useCases()));

    await act(async () => {
      for (const listener of listeners) listener(true);
    });
    await act(async () => {
      jest.advanceTimersByTime(ONBOARDING_SPLASH_DURATION_MS * 10);
    });

    expect(result.current[0].showSplash).toBe(true);
  });

  it("avança sozinha se a consulta ao leitor de tela falhar", async () => {
    jest.useFakeTimers();
    mockScreenReader(false);
    jest.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockRejectedValue(new Error("falha"));
    const { result } = await renderHook(() => useOnboardingViewModel(useCases()));

    await act(async () => {
      jest.advanceTimersByTime(ONBOARDING_SPLASH_DURATION_MS);
    });

    expect(result.current[0].showSplash).toBe(false);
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

  it("aberta por \"Como funciona?\" (#379), começa no passo 1 sem a splash e volta a Configurações ao concluir", async () => {
    mockParams = { from: "settings" };
    const complete = jest.fn().mockResolvedValue(undefined);
    const { result } = await renderHook(() => useOnboardingViewModel(useCases(complete)));

    expect(result.current[0].showSplash).toBe(false);
    expect(result.current[0].step).toBe(1);

    for (let i = 0; i < 4; i += 1) await act(async () => result.current[1].handleNext());

    expect(mockReplace).toHaveBeenCalledWith("/settings");
    expect(mockReplace).not.toHaveBeenCalledWith("/");
  });

  it("aberta por \"Como funciona?\", pular também volta a Configurações", async () => {
    mockParams = { from: "settings" };
    const { result } = await renderHook(() => useOnboardingViewModel(useCases()));

    await act(async () => result.current[1].handleSkip());

    expect(mockReplace).toHaveBeenCalledWith("/settings");
  });

  it("não bloqueia o acesso à Início se o registro falhar", async () => {
    const complete = jest.fn().mockRejectedValue(new Error("falha"));
    const { result } = await renderHook(() => useOnboardingViewModel(useCases(complete)));
    await act(async () => result.current[1].handleDismissSplash());

    await act(async () => result.current[1].handleSkip());

    expect(mockReplace).toHaveBeenCalledWith("/");
  });

  it("#354: se o registro não responder, segue para a Início depois do prazo e o registro continua", async () => {
    jest.useFakeTimers();
    try {
      let finish = () => undefined as void;
      const complete = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
      const { result } = await renderHook(() => useOnboardingViewModel(useCases(complete)));
      await act(async () => result.current[1].handleDismissSplash());

      await act(async () => {
        void result.current[1].handleSkip();
      });
      await act(async () => {
        jest.advanceTimersByTime(ONBOARDING_LEAVE_TIMEOUT_MS - 1);
      });
      expect(mockReplace).not.toHaveBeenCalled();

      await act(async () => {
        jest.advanceTimersByTime(1);
      });
      expect(mockReplace).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith("/");

      await act(async () => finish());
      expect(complete).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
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

  it("não sobrescreve a navegação se a tela perder o foco enquanto a conclusão está pendente", async () => {
    let resolveComplete!: () => void;
    const complete = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveComplete = resolve;
        }),
    );
    const { result } = await renderHook(() => useOnboardingViewModel(useCases(complete)));
    await act(async () => result.current[1].handleDismissSplash());

    await act(async () => {
      result.current[1].handleSkip();
    });
    await act(async () => simulateBlur());
    await act(async () => {
      resolveComplete();
    });

    expect(complete).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("uma conclusão atrasada não fecha a ajuda reaberta de Configurações (#379)", async () => {
    mockParams = { from: "settings" };
    let resolveComplete!: () => void;
    const complete = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveComplete = resolve;
        }),
    );
    const { result } = await renderHook(() => useOnboardingViewModel(useCases(complete)));

    await act(async () => {
      result.current[1].handleSkip();
    });
    await act(async () => simulateBlur());
    await act(async () => simulateFocus());
    await act(async () => {
      resolveComplete();
    });

    expect(complete).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
    expect(result.current[0].step).toBe(1);
  });

  it("não sobrescreve a navegação se a tela perder o foco e o registro falhar", async () => {
    let rejectComplete!: (reason?: unknown) => void;
    const complete = jest.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectComplete = reject;
        }),
    );
    const { result } = await renderHook(() => useOnboardingViewModel(useCases(complete)));
    await act(async () => result.current[1].handleDismissSplash());

    await act(async () => {
      result.current[1].handleSkip();
    });
    await act(async () => simulateBlur());
    await act(async () => {
      rejectComplete(new Error("falha"));
    });

    expect(complete).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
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
