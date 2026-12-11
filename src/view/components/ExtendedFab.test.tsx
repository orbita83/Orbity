import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ExtendedFab } from "@/view/components/ExtendedFab";
import { themes } from "@/view/theme/tokens";

const theme = themes.cosmic;
const metricsWith = (right: number) => ({
  frame: { x: 0, y: 0, width: 844, height: 390 },
  insets: { top: 0, bottom: 0, left: 0, right },
});

describe("ExtendedFab (#408)", () => {
  it("anuncia o mesmo texto visível, aciona onPress e tem alvo de toque mínimo", async () => {
    const onPress = jest.fn();
    await render(
      <SafeAreaProvider initialMetrics={metricsWith(0)}>
        <ExtendedFab label="Nova tarefa" onPress={onPress} theme={theme} />
      </SafeAreaProvider>,
    );

    const button = screen.getByRole("button", { name: "Nova tarefa" });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
    const style = StyleSheet.flatten(button.props.style);
    expect(style.minHeight).toBeGreaterThanOrEqual(theme.target.minSize);
    expect(style.boxShadow).toBe(theme.shadow.dock);
  });

  it("fica no canto inferior direito, a space.md das bordas, somando a área segura à direita", async () => {
    await render(
      <SafeAreaProvider initialMetrics={metricsWith(24)}>
        <ExtendedFab label="Nova tarefa" onPress={jest.fn()} theme={theme} testID="fab" />
      </SafeAreaProvider>,
    );

    const anchor = StyleSheet.flatten(screen.getByTestId("fab").props.style);
    expect(anchor).toMatchObject({ position: "absolute", right: theme.space.md + 24, bottom: theme.space.md });
  });
});
