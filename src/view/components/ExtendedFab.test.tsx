import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { ExtendedFab } from "@/view/components/ExtendedFab";
import { themes } from "@/view/theme/tokens";

const theme = themes.cosmic;

describe("ExtendedFab (#408)", () => {
  it("anuncia o mesmo texto visível, aciona onPress e tem alvo de toque mínimo", async () => {
    const onPress = jest.fn();
    await render(<ExtendedFab label="Nova tarefa" onPress={onPress} theme={theme} />);

    const button = screen.getByRole("button", { name: "Nova tarefa" });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
    const style = StyleSheet.flatten(button.props.style);
    expect(style.minHeight).toBeGreaterThanOrEqual(theme.target.minSize);
    expect(style.boxShadow).toBe(theme.shadow.dock);
  });

  it("fica no canto inferior direito, a space.md das bordas", async () => {
    await render(<ExtendedFab label="Nova tarefa" onPress={jest.fn()} theme={theme} testID="fab" />);

    const anchor = StyleSheet.flatten(screen.getByTestId("fab").props.style);
    expect(anchor).toMatchObject({ position: "absolute", right: theme.space.md, bottom: theme.space.md });
  });
});
