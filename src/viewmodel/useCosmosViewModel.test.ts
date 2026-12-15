import { act, renderHook } from "@testing-library/react-native";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";
import { useCosmosViewModel } from "@/viewmodel/useCosmosViewModel";

jest.mock("expo-router", () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import("react")>("react");
    React.useEffect(() => callback(), [callback]);
  },
}));

describe("useCosmosViewModel", () => {
  it("se a releitura do vencimento falha, tenta de novo até tirar a visualização vencida da tela", async () => {
    jest.useFakeTimers({ now: Date.parse("2026-12-14T15:00:00Z") });
    try {
      const until = new Date(Date.now() + 60_000).toISOString();
      const load = jest
        .fn()
        .mockResolvedValueOnce({ balance: 0, lit: ["lyra-1"], equipped: "world-taurus", previewUntil: until })
        .mockRejectedValueOnce(new Error("sqlite"))
        .mockResolvedValue({ balance: 0, lit: [], equipped: "default-observatory" });
      const useCases: ICosmosUseCases = {
        load,
        redeemCode: jest.fn(),
        getPreviewUntil: jest.fn(async () => null),
        purchase: jest.fn(),
        equip: jest.fn(),
        subscribeWorldUnlocked: jest.fn(() => () => undefined),
      };
      const { result } = await renderHook(() => useCosmosViewModel(useCases));
      await act(async () => {});
      await act(async () => {
        jest.advanceTimersByTime(61_000);
      });
      expect(load).toHaveBeenCalledTimes(2);
      expect(result.current[0].snapshot?.equipped).toBe("world-taurus");
      expect(result.current[0].message).not.toBe("");

      await act(async () => {
        jest.advanceTimersByTime(5000);
      });
      expect(load).toHaveBeenCalledTimes(3);
      expect(result.current[0].snapshot?.equipped).toBe("default-observatory");
    } finally {
      jest.useRealTimers();
    }
  });

  it("relê o Cosmos quando a visualização liberada por código vence, sem o estudante sair da tela", async () => {
    jest.useFakeTimers({ now: Date.parse("2026-12-14T15:00:00Z") });
    try {
      const until = new Date(Date.now() + 40 * 60_000).toISOString();
      const load = jest
        .fn()
        .mockResolvedValueOnce({ balance: 0, lit: ["lyra-1"], equipped: "world-taurus", previewUntil: until })
        .mockResolvedValue({ balance: 0, lit: [], equipped: "default-observatory" });
      const useCases: ICosmosUseCases = {
        load,
        redeemCode: jest.fn(),
        getPreviewUntil: jest.fn(async () => null),
        purchase: jest.fn(),
        equip: jest.fn(),
        subscribeWorldUnlocked: jest.fn(() => () => undefined),
      };
      const { result } = await renderHook(() => useCosmosViewModel(useCases));
      await act(async () => {});
      expect(result.current[0].snapshot?.equipped).toBe("world-taurus");

      await act(async () => {
        jest.advanceTimersByTime(40 * 60_000 - 1000);
      });
      expect(load).toHaveBeenCalledTimes(1);

      await act(async () => {
        jest.advanceTimersByTime(1500);
      });
      expect(load).toHaveBeenCalledTimes(2);
      expect(result.current[0].snapshot?.equipped).toBe("default-observatory");
    } finally {
      jest.useRealTimers();
    }
  });

  it("limpa mensagem inline ao completar constelação e preserva feedback em compra intermediária", async () => {
    const load = jest.fn().mockResolvedValue({
      balance: 10,
      lit: ["lyra-1"],
      equipped: "default-observatory",
    });
    const purchase = jest
      .fn()
      .mockResolvedValueOnce({ completed: false })
      .mockResolvedValueOnce({ completed: true })
      .mockRejectedValueOnce(new Error("insufficient"));
    const useCases: ICosmosUseCases = {
      load,
      redeemCode: jest.fn(),
      getPreviewUntil: jest.fn(async () => null),
      purchase,
      equip: jest.fn(),
      subscribeWorldUnlocked: jest.fn(() => () => undefined),
    };

    const { result } = await renderHook(() => useCosmosViewModel(useCases));

    let ok = false;
    await act(async () => {
      ok = await result.current[1].purchase("lyra-1", "Vega está acesa.");
    });
    expect(ok).toBe(true);
    expect(result.current[0].message).toBe("Vega está acesa.");

    await act(async () => {
      ok = await result.current[1].purchase("lyra-5", "Sulafat está acesa.");
    });
    expect(ok).toBe(true);
    expect(result.current[0].message).toBe("");

    await act(async () => {
      ok = await result.current[1].purchase("lyra-5", "Sulafat está acesa.");
    });
    expect(ok).toBe(false);
    expect(result.current[0].message).toBe(
      "Confira o saldo e tente novamente.",
    );
  });

  it("confirma a compra gravada mesmo quando a atualização do snapshot falha", async () => {
    const snapshot = { balance: 10, lit: [], equipped: "default-observatory" };
    const load = jest
      .fn()
      .mockResolvedValueOnce(snapshot)
      .mockRejectedValueOnce(new Error("refresh"));
    const useCases: ICosmosUseCases = {
      load,
      redeemCode: jest.fn(),
      getPreviewUntil: jest.fn(async () => null),
      purchase: jest.fn().mockResolvedValue({ completed: false }),
      equip: jest.fn(),
      subscribeWorldUnlocked: jest.fn(() => () => undefined),
    };

    const { result } = await renderHook(() => useCosmosViewModel(useCases));

    let ok = false;
    await act(async () => {
      ok = await result.current[1].purchase("lyra-1", "Vega está acesa.");
    });
    expect(ok).toBe(true);
    expect(result.current[0].message).toBe(
      "Não foi possível carregar o Cosmos. Tente novamente.",
    );
    expect(result.current[0].snapshot).toEqual(snapshot);
  });
});
