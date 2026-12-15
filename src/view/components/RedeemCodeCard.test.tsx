import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { themes } from "../theme/tokens";
import { RedeemCodeCard } from "./RedeemCodeCard";

jest.mock("./MaterialSymbol", () => ({ MaterialSymbol: () => null }));

const setup = async (props: Partial<React.ComponentProps<typeof RedeemCodeCard>> = {}) => {
  const onChangeCode = jest.fn();
  const onSubmit = jest.fn();
  const view = await render(<RedeemCodeCard code="" onChangeCode={onChangeCode} onSubmit={onSubmit} {...props} />);
  return { onChangeCode, onSubmit, ...view };
};

describe("RedeemCodeCard", () => {
  it("mantém o botão desabilitado com o campo vazio e explica o campo", async () => {
    const { onSubmit } = await setup();
    const button = screen.getByRole("button", { name: "Aplicar código" });
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(button);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Código").props.accessibilityHint).toContain("Tem um código?");
  });

  it("pede maiúsculas, sem autocorreção, e repassa o que foi digitado", async () => {
    const { onChangeCode } = await setup();
    const field = screen.getByLabelText("Código");
    expect(field.props.autoCapitalize).toBe("characters");
    expect(field.props.autoCorrect).toBe(false);
    await fireEvent.changeText(field, "orbity-astros");
    expect(onChangeCode).toHaveBeenCalledWith("orbity-astros");
  });

  it("aplica pelo botão e pelo enviar do teclado quando há código", async () => {
    const { onSubmit } = await setup({ code: "ORBITY-ASTROS" });
    await fireEvent.press(screen.getByRole("button", { name: "Aplicar código" }));
    await fireEvent(screen.getByLabelText("Código"), "submitEditing");
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("anuncia o erro junto ao campo e mantém o código digitado", async () => {
    await setup({ code: "errado", error: "Código não reconhecido. Confira e tente de novo." });
    expect(screen.getByRole("alert")).toHaveTextContent(/Código não reconhecido/);
    expect(screen.getByLabelText("Código").props.value).toBe("errado");
  });

  it("usa o fundo e o texto do mesmo tema, também no claro", async () => {
    await setup({ theme: themes.light, statusText: "Todos os astros estão liberados para visualização até 15:40." });
    const card = StyleSheet.flatten(screen.getByText(/liberados para visualização/).parent?.parent?.props.style);
    expect(card.backgroundColor).toBe(themes.light.color["surface-variant"]);
    const text = StyleSheet.flatten(screen.getByText(/liberados para visualização/).props.style);
    expect(text.color).toBe(themes.light.color["on-surface"]);
  });

  it("anuncia a visualização ativa e desabilita o botão enquanto aplica", async () => {
    await setup({ code: "ORBITY-ASTROS", applying: true, statusText: "Todos os astros estão liberados para visualização até 15:40." });
    expect(screen.getByText("Todos os astros estão liberados para visualização até 15:40.")).toBeTruthy();
    const button = screen.getByRole("button", { name: "Aplicando..." });
    expect(button.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
  });
});
