import { act, renderHook } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { useReduceMotion } from "@/view/theme/useReduceMotion";

describe("useReduceMotion", () => {
  let resolveQuery: (enabled: boolean) => void;

  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(
      () => new Promise<boolean>((resolve) => (resolveQuery = resolve)),
    );
  });

  afterEach(() => jest.restoreAllMocks());

  it("sem parâmetro, começa sem movimento reduzido enquanto a consulta não responde", async () => {
    const { result } = await renderHook(() => useReduceMotion());

    expect(result.current).toBe(false);
  });

  it("com untilKnown, fica com movimento reduzido até o sistema responder", async () => {
    const { result } = await renderHook(() => useReduceMotion(true));

    expect(result.current).toBe(true);

    await act(async () => resolveQuery(false));

    expect(result.current).toBe(false);
  });
});
