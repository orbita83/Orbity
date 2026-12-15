import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { PrimaryButton } from "@/view/components/PrimaryButton";
import { themes } from "@/view/theme/tokens";

describe("PrimaryButton", () => {
  it("renderiza o rótulo do botão corretamente", async () => {
    await render(<PrimaryButton label="Entrar" onPress={() => {}} />);
    expect(screen.getByText("Entrar")).toBeTruthy();
  });

  it("dispara o evento onPress ao ser pressionado", async () => {
    const onPressMock = jest.fn();
    await render(<PrimaryButton label="Confirmar" onPress={onPressMock} />);

    fireEvent.press(screen.getByText("Confirmar"));
    expect(onPressMock).toHaveBeenCalledTimes(1);
  });

  it("renderiza no estado desabilitado quando especificado", async () => {
    await render(<PrimaryButton label="Salvar" onPress={() => {}} disabled />);
    const button = screen.getByRole("button");
    expect(button.props.accessibilityState.disabled).toBe(true);
  });

  it("usa o fundo e o texto desabilitados sólidos no tema cósmico", async () => {
    await render(<PrimaryButton label="Iniciar" onPress={() => {}} disabled theme={themes.cosmic} />);
    const label = StyleSheet.flatten(screen.getByText("Iniciar").props.style);
    expect(label.color).toBe(themes.cosmic.button.labelDisabled);
    const button = screen.getByRole("button");
    const style = StyleSheet.flatten(
      typeof button.props.style === "function" ? button.props.style({ pressed: false }) : button.props.style,
    );
    expect(style.backgroundColor).toBe(themes.cosmic.button.bgDisabled);
  });

  it("#557: o tamanho grande aumenta a altura, o canto e o rótulo, sem mudar o padrão", async () => {
    const styleOf = (name: string) => {
      const button = screen.getByRole("button", { name });
      return StyleSheet.flatten(
        typeof button.props.style === "function" ? button.props.style({ pressed: false }) : button.props.style,
      );
    };
    const theme = themes.cosmic;

    await render(<PrimaryButton label="Comum" onPress={() => {}} theme={theme} />);
    expect(styleOf("Comum").minHeight).toBe(theme.button.minHeight);

    await render(<PrimaryButton label="Grande" onPress={() => {}} theme={theme} size="large" />);
    expect(styleOf("Grande").minHeight).toBe(theme.button.minHeight + theme.space.sm);
    expect(styleOf("Grande").borderRadius).toBe(theme.radius.lg);
    expect(StyleSheet.flatten(screen.getByText("Grande").props.style).fontSize).toBe(theme.font["card-title"].fontSize);
  });
});
