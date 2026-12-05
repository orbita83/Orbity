import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SecondaryButton } from "@/view/components/SecondaryButton";
import { themes } from "@/view/theme/tokens";

const theme = themes.cosmic;

describe("SecondaryButton", () => {
  it("anuncia o rótulo como botão e dispara a ação ao tocar", async () => {
    const onPress = jest.fn();
    await render(<SecondaryButton label="Desmarcar conclusão" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "Desmarcar conclusão" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("usa action-subtle, contorno de controle e a altura de botão", async () => {
    await render(<SecondaryButton label="Desmarcar conclusão" onPress={jest.fn()} />);

    const button = StyleSheet.flatten(screen.getByRole("button").props.style);
    expect(button.backgroundColor).toBe(theme.color["action-subtle"]);
    expect(button.borderColor).toBe(theme.color["border-control"]);
    expect(button.minHeight).toBe(theme.button.minHeight);
    expect(screen.getByText("Desmarcar conclusão").props.allowFontScaling).toBe(true);
  });
});
