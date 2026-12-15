import { act, renderHook, waitFor } from "@testing-library/react-native";
import { DataSourceError, ValidationError } from "@/model/errors";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";
import { useRedeemCodeViewModel } from "./useRedeemCodeViewModel";

jest.mock("expo-router", () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import("react")>("react");
    React.useEffect(callback, [callback]);
  },
}));

/** Fim da visualização sempre no futuro em relação ao relógio do teste (nunca uma data fixa, que vence). */
const inFortyMinutes = () => new Date(Date.now() + 40 * 60_000).toISOString();

const createUseCases = (overrides: Partial<ICosmosUseCases> = {}): ICosmosUseCases => ({
  load: jest.fn(),
  purchase: jest.fn(),
  equip: jest.fn(),
  subscribeWorldUnlocked: jest.fn(() => () => undefined),
  redeemCode: jest.fn(async () => ({ previewUntil: inFortyMinutes() })),
  getPreviewUntil: jest.fn(async () => null),
  ...overrides,
});

describe("useRedeemCodeViewModel", () => {
  it("começa sem aviso e sem erro", async () => {
    const { result } = await renderHook(() => useRedeemCodeViewModel(createUseCases()));
    const [state] = result.current;
    expect(state).toEqual({ code: "", applying: false, error: null, statusText: null });
  });

  it("mostra até quando vale se a visualização já estava ativa ao abrir a tela", async () => {
    const useCases = createUseCases({ getPreviewUntil: jest.fn(async () => inFortyMinutes()) });
    const { result } = await renderHook(() => useRedeemCodeViewModel(useCases));
    await waitFor(() => expect(result.current[0].statusText).toMatch(/^Todos os astros estão liberados para visualização até \d{2}:\d{2}\.$/));
  });

  it("aplica o código, limpa o campo e mostra o aviso", async () => {
    const useCases = createUseCases();
    const { result } = await renderHook(() => useRedeemCodeViewModel(useCases));
    await act(async () => result.current[1].setCode("orbity-astros"));
    expect(result.current[0].code).toBe("orbity-astros");

    await act(async () => {
      await result.current[1].submit();
    });
    expect(useCases.redeemCode).toHaveBeenCalledWith("orbity-astros");
    expect(result.current[0]).toMatchObject({ code: "", applying: false, error: null });
    expect(result.current[0].statusText).toContain("liberados para visualização");
  });

  it("explica o código recusado, mantém o que foi digitado e some ao digitar de novo", async () => {
    const useCases = createUseCases({
      redeemCode: jest.fn(async () => {
        throw new ValidationError("Código não reconhecido. Confira e tente de novo.");
      }),
    });
    const { result } = await renderHook(() => useRedeemCodeViewModel(useCases));
    await act(async () => result.current[1].setCode("errado"));
    await act(async () => {
      await result.current[1].submit();
    });
    expect(result.current[0]).toMatchObject({
      code: "errado",
      error: "Código não reconhecido. Confira e tente de novo.",
      statusText: null,
    });

    await act(async () => result.current[1].setCode("errado2"));
    expect(result.current[0].error).toBeNull();
  });

  it("trata uma falha técnica com uma mensagem simples", async () => {
    const useCases = createUseCases({
      redeemCode: jest.fn(async () => {
        throw new DataSourceError("sqlite");
      }),
    });
    const { result } = await renderHook(() => useRedeemCodeViewModel(useCases));
    await act(async () => result.current[1].setCode("qualquer"));
    await act(async () => {
      await result.current[1].submit();
    });
    expect(result.current[0].error).not.toBeNull();
  });

  it("o aviso some quando a visualização acaba, com a tela ainda aberta", async () => {
    jest.useFakeTimers({ now: Date.parse("2026-12-14T15:00:00Z") });
    try {
      const until = new Date(Date.now() + 40 * 60_000).toISOString();
      const useCases = createUseCases({ redeemCode: jest.fn(async () => ({ previewUntil: until })) });
      const { result } = await renderHook(() => useRedeemCodeViewModel(useCases));
      await act(async () => result.current[1].setCode("orbity-astros"));
      await act(async () => {
        await result.current[1].submit();
      });
      expect(result.current[0].statusText).not.toBeNull();

      await act(async () => {
        jest.advanceTimersByTime(40 * 60_000 - 1);
      });
      expect(result.current[0].statusText).not.toBeNull();
      await act(async () => {
        jest.advanceTimersByTime(2);
      });
      expect(result.current[0].statusText).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it("não apaga o que o estudante digitou enquanto o código anterior era aplicado", async () => {
    let finish: () => void = () => undefined;
    const useCases = createUseCases({
      redeemCode: jest.fn(
        () =>
          new Promise<{ previewUntil: string }>((resolve) => {
            finish = () => resolve({ previewUntil: inFortyMinutes() });
          }),
      ),
    });
    const { result } = await renderHook(() => useRedeemCodeViewModel(useCases));
    await act(async () => result.current[1].setCode("orbity-astros"));
    await act(async () => {
      void result.current[1].submit();
    });
    await act(async () => result.current[1].setCode("outro"));
    await act(async () => finish());
    expect(result.current[0].code).toBe("outro");
  });

  it("ignora o envio com o campo vazio e toques repetidos enquanto aplica", async () => {
    let finish: () => void = () => undefined;
    const useCases = createUseCases({
      redeemCode: jest.fn(
        () =>
          new Promise<{ previewUntil: string }>((resolve) => {
            finish = () => resolve({ previewUntil: inFortyMinutes() });
          }),
      ),
    });
    const { result } = await renderHook(() => useRedeemCodeViewModel(useCases));
    await act(async () => {
      await result.current[1].submit();
    });
    expect(useCases.redeemCode).not.toHaveBeenCalled();

    await act(async () => result.current[1].setCode("orbity-astros"));
    await act(async () => {
      void result.current[1].submit();
      void result.current[1].submit();
    });
    expect(result.current[0].applying).toBe(true);
    expect(useCases.redeemCode).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(result.current[0].applying).toBe(false);
  });
});
