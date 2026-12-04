import { act, renderHook } from "@testing-library/react-native";
import { motionTokens } from "./theme/tokens";
import { useHoldFill } from "./useHoldFill";

describe("useHoldFill", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("toque rápido não mostra o preenchimento nem o contorno", async () => {
    const { result } = await renderHook(() => useHoldFill());
    await act(async () => {
      result.current.start();
      jest.advanceTimersByTime(motionTokens.durationShort - 1);
      result.current.end();
      jest.advanceTimersByTime(motionTokens.durationHold);
    });
    expect(result.current.holding).toBe(false);
  });

  it("segurar mostra o preenchimento e soltar o desfaz", async () => {
    const { result } = await renderHook(() => useHoldFill());
    await act(async () => {
      result.current.start();
      jest.advanceTimersByTime(motionTokens.durationShort);
    });
    expect(result.current.holding).toBe(true);
    await act(async () => {
      result.current.end();
    });
    expect(result.current.holding).toBe(false);
  });

  it("ao ativar a seleção, zera sem depender do dedo soltar", async () => {
    const { result } = await renderHook(() => useHoldFill());
    await act(async () => {
      result.current.start();
      jest.advanceTimersByTime(motionTokens.durationHold);
    });
    expect(result.current.holding).toBe(true);
    // O card vira o modo de seleção e o "soltar" não chega: só o reset limpa.
    await act(async () => {
      result.current.reset();
      jest.advanceTimersByTime(motionTokens.durationHold);
    });
    expect(result.current.holding).toBe(false);
  });
});
