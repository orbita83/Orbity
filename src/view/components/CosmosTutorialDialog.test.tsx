import { fireEvent, render, screen } from "@testing-library/react-native";
import { CosmosTutorialDialog } from "./CosmosTutorialDialog";

const renderDialog = (onClose = jest.fn()) =>
  render(<CosmosTutorialDialog visible worldId="world-lyra" reduceMotion onClose={onClose} />);

describe("CosmosTutorialDialog", () => {
  it("avança e volta pelos 4 passos com os botões, anunciando o passo atual", async () => {
    await renderDialog();
    expect(screen.getByRole("header", { name: "Como revelar planetas" })).toBeTruthy();
    expect(screen.getByLabelText(/^Passo 1 de 4\. Ganhe poeira estelar/)).toBeTruthy();
    // No primeiro passo não há Anterior.
    expect(screen.queryByRole("button", { name: "Anterior" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByLabelText(/^Passo 2 de 4\. Escolha uma estrela/)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Anterior" }));
    expect(screen.getByLabelText(/^Passo 1 de 4/)).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Próximo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Próximo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByLabelText(/^Passo 4 de 4\. Revele o planeta/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Próximo" })).toBeNull();
  });

  it("fecha pelo Entendi, pelo ✕ e pelo véu", async () => {
    const onClose = jest.fn();
    await renderDialog(onClose);
    await fireEvent.press(screen.getByRole("button", { name: "Fechar tutorial" }));
    await fireEvent.press(screen.getByTestId("cosmos-tutorial-scrim", { includeHiddenElements: true }));
    for (let i = 0; i < 3; i += 1) await fireEvent.press(screen.getByRole("button", { name: "Próximo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Entendi" }));
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
