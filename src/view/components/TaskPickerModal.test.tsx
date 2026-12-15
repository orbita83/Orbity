import { AccessibilityInfo, StyleSheet } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { themes } from "../theme/tokens";
import { TaskPickerModal } from "./TaskPickerModal";
import { TextField } from "./TextField";

describe("TaskPickerModal e TextField com seletor", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
  });

  afterEach(() => jest.restoreAllMocks());
  it("renderiza opções em radiogroup acessível, marca a opção atual e seleciona pelo toque", async () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();

    await render(
      <TaskPickerModal
        visible
        title="Escolher categoria"
        closeLabel="Fechar seletor"
        selectedValue="programacao"
        options={[
          { id: "none", label: "Sem categoria", value: "", icon: "label" },
          { id: "programacao", label: "Programação", value: "programacao", icon: "code" },
        ]}
        onSelect={onSelect}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole("header", { name: "Escolher categoria" })).toBeTruthy();
    expect(screen.getByLabelText("Escolher categoria")).toBeTruthy();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.getByRole("radio", { name: "Programação" }).props.accessibilityState.checked).toBe(true);
    expect(StyleSheet.flatten(screen.getByRole("radio", { name: "Sem categoria" }).props.style).borderColor).toBe(
      themes.cosmic.color["border-control"],
    );

    await fireEvent.press(screen.getByRole("radio", { name: "Sem categoria" }));
    expect(onSelect).toHaveBeenCalledWith("");

    await fireEvent.press(screen.getByRole("button", { name: "Fechar seletor" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("TextField com botão trailing mantém a digitação e aciona o seletor", async () => {
    const onChangeText = jest.fn();
    const onTrailingPress = jest.fn();

    await render(
      <TextField
        label="Data"
        value="15/11/2026"
        onChangeText={onChangeText}
        trailingIcon="calendar_today"
        trailingLabel="Escolher data na lista"
        onTrailingPress={onTrailingPress}
      />,
    );

    await fireEvent.changeText(screen.getByLabelText("Data"), "16/11/2026");
    expect(onChangeText).toHaveBeenCalledWith("16/11/2026");

    await fireEvent.press(screen.getByRole("button", { name: "Escolher data na lista" }));
    expect(onTrailingPress).toHaveBeenCalledTimes(1);
  });

  it("suporta orientação retrato e paisagem no Modal", async () => {
    await render(
      <TaskPickerModal
        visible
        title="Escolher categoria"
        closeLabel="Fechar seletor"
        selectedValue=""
        options={[{ id: "none", label: "Sem categoria", value: "" }]}
        onSelect={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    const tree = screen.toJSON() as { props?: { supportedOrientations?: string[] } };
    expect(tree.props?.supportedOrientations).toEqual(["portrait", "landscape"]);
  });

  it("respeita reduceMotion no animationType do Modal (issue #327)", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);

    await render(
      <TaskPickerModal
        visible
        title="Escolher categoria"
        closeLabel="Fechar seletor"
        selectedValue=""
        options={[{ id: "none", label: "Sem categoria", value: "" }]}
        onSelect={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    await waitFor(() => {
      const tree = screen.toJSON() as { props?: { animationType?: string } };
      expect(tree.props?.animationType).toBe("none");
    });
  });
});
