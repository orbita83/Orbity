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
});
