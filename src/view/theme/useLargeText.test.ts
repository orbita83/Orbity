import { renderHook } from "@testing-library/react-native";
import { accessibilityTokens } from "./tokens";
import { useLargeText } from "./useLargeText";

let mockFontScale = 1;
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: () => ({ width: 412, height: 915, scale: 2, fontScale: mockFontScale }),
}));

describe("useLargeText", () => {
  it.each([
    [1, false],
    [1.3, false],
    [accessibilityTokens.text.largeScale, true],
    [2, true],
  ])("com a fonte em %sx devolve %s", async (fontScale, expected) => {
    mockFontScale = fontScale;
    const { result } = await renderHook(() => useLargeText());
    expect(result.current).toBe(expected);
  });
});
