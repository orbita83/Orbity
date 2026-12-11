import { act, renderHook, waitFor } from "@testing-library/react-native";
import { ONBOARDING_GATE_TIMEOUT_MS, useOnboardingGateViewModel } from "@/viewmodel/useOnboardingGateViewModel";

const mockReplace = jest.fn();
let mockPathname = "/";
jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
  usePathname: () => mockPathname,
}));

describe("useOnboardingGateViewModel", () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockPathname = "/";
  });

  it("leva ao onboarding na primeira abertura", async () => {
    const useCases = { shouldShow: jest.fn().mockResolvedValue(true), complete: jest.fn() };
    const { result } = await renderHook(() => useOnboardingGateViewModel(useCases));

    await waitFor(() => expect(result.current[0].checking).toBe(false));
    expect(mockReplace).toHaveBeenCalledWith("/onboarding");
  });

  it("fica verificando enquanto a consulta não termina", async () => {
    const useCases = { shouldShow: jest.fn(() => new Promise<boolean>(() => undefined)), complete: jest.fn() };
    const { result } = await renderHook(() => useOnboardingGateViewModel(useCases));

    expect(result.current[0].checking).toBe(true);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("não navega quando o onboarding já foi visto", async () => {
    const useCases = { shouldShow: jest.fn().mockResolvedValue(false), complete: jest.fn() };
    const { result } = await renderHook(() => useOnboardingGateViewModel(useCases));

    await waitFor(() => expect(result.current[0].checking).toBe(false));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("segue para a Início se a consulta falhar", async () => {
    const useCases = { shouldShow: jest.fn().mockRejectedValue(new Error("falha")), complete: jest.fn() };
    const { result } = await renderHook(() => useOnboardingGateViewModel(useCases));

    await waitFor(() => expect(result.current[0].checking).toBe(false));
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("segue para a Início se a consulta passar do prazo", async () => {
    jest.useFakeTimers();
    try {
      const useCases = { shouldShow: jest.fn(() => new Promise<boolean>(() => undefined)), complete: jest.fn() };
      const { result } = await renderHook(() => useOnboardingGateViewModel(useCases));

      await act(async () => {
        jest.advanceTimersByTime(ONBOARDING_GATE_TIMEOUT_MS - 1);
      });
      expect(result.current[0].checking).toBe(true);

      await act(async () => {
        jest.advanceTimersByTime(1);
      });
      expect(result.current[0].checking).toBe(false);
      expect(mockReplace).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it("não cobre a tela nem redireciona quando outra rota já assumiu antes da consulta e exibe ao voltar para Início", async () => {
    mockPathname = "/tasks";
    const useCases = { shouldShow: jest.fn().mockResolvedValue(true), complete: jest.fn() };

    const { result, rerender } = await renderHook(() => useOnboardingGateViewModel(useCases));

    expect(result.current[0].checking).toBe(false);
    await waitFor(() => expect(useCases.shouldShow).toHaveBeenCalled());
    expect(mockReplace).not.toHaveBeenCalled();

    mockPathname = "/";
    await rerender(undefined);
    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/onboarding");
  });

  it("libera a tela e cancela o redirecionamento se a rota mudar com a consulta pendente", async () => {
    let resolveShouldShow!: (value: boolean) => void;
    const useCases = {
      shouldShow: jest.fn(
        () =>
          new Promise<boolean>((resolve) => {
            resolveShouldShow = resolve;
          }),
      ),
      complete: jest.fn(),
    };
    const { result, rerender } = await renderHook(() => useOnboardingGateViewModel(useCases));
    expect(result.current[0].checking).toBe(true);

    mockPathname = "/tasks";
    await rerender(undefined);
    expect(result.current[0].checking).toBe(false);

    resolveShouldShow(true);
    await waitFor(() => expect(useCases.shouldShow).toHaveBeenCalled());
    expect(mockReplace).not.toHaveBeenCalled();

    mockPathname = "/";
    await rerender(undefined);
    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/onboarding");
  });

  it("não registra pendência nem reabre ao voltar para Início quando o app já abre em /onboarding", async () => {
    mockPathname = "/onboarding";
    const useCases = { shouldShow: jest.fn().mockResolvedValue(true), complete: jest.fn() };

    const { result, rerender } = await renderHook(() => useOnboardingGateViewModel(useCases));

    expect(result.current[0].checking).toBe(false);
    await waitFor(() => expect(useCases.shouldShow).toHaveBeenCalled());
    expect(mockReplace).not.toHaveBeenCalled();

    mockPathname = "/";
    await rerender(undefined);
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
