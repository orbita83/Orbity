import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { DeleteConfirmSheet } from "@/view/components/DeleteConfirmSheet";
import { themes } from "@/view/theme/tokens";

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const items = ["Cálculo", "Leitura", "Inglês", "Física", "Violão"].map((title) => ({ key: title, title }));

const sheetProps = {
  visible: true,
  title: "Excluir 5 tarefas?",
  message: "Dá para desfazer logo depois.",
  items,
  moreLabel: "+ 2 tarefas",
  itemsLabel: "Itens que serão excluídos",
  cancelLabel: "Cancelar",
  confirmLabel: "Excluir",
};

describe("DeleteConfirmSheet (ODS 1.4)", () => {
  it("lista até 3 itens e resume o resto em \"+ N\"", async () => {
    await render(<DeleteConfirmSheet {...sheetProps} onCancel={jest.fn()} onConfirm={jest.fn()} />);

    expect(screen.getByRole("header", { name: "Excluir 5 tarefas?" })).toBeTruthy();
    expect(screen.getByText("Cálculo")).toBeTruthy();
    expect(screen.getByText("Inglês")).toBeTruthy();
    expect(screen.queryByText("Física")).toBeNull();
    expect(screen.getByText("+ 2 tarefas")).toBeTruthy();
  });

  it("Cancelar cancela, e Excluir usa o botão destrutivo e confirma", async () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    await render(<DeleteConfirmSheet {...sheetProps} onCancel={onCancel} onConfirm={onConfirm} />);

    const confirm = screen.getByRole("button", { name: "Excluir" });
    expect(StyleSheet.flatten(confirm.props.style).backgroundColor).toBe(themes.cosmic.button.bgDestructive);
    expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    await fireEvent.press(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("fechada, não mostra nada", async () => {
    await render(<DeleteConfirmSheet {...sheetProps} visible={false} onCancel={jest.fn()} onConfirm={jest.fn()} />);

    expect(screen.queryByText("Excluir 5 tarefas?")).toBeNull();
  });
});
