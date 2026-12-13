import React from "react";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { themes } from "../theme/tokens";
import { EditProfileNameModal } from "./EditProfileNameModal";

const createTouchEvent = () => ({
  persist: jest.fn(),
  currentTarget: 1,
  nativeEvent: { pageX: 0, pageY: 0, locationX: 0, locationY: 0, timestamp: 0, touches: [] },
});

describe("EditProfileNameModal", () => {
  const defaultProps = {
    visible: true,
    name: "Alex Silva",
    saving: false,
    validationError: null,
    onChangeName: jest.fn(),
    onSave: jest.fn(),
    onClose: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
  });

  afterEach(() => jest.restoreAllMocks());

  it("deve renderizar o título, o campo de texto e os botões quando visible for true", async () => {
    // Act
    await render(<EditProfileNameModal {...defaultProps} />);

    // Assert
    expect(screen.getByText("Editar nome")).toBeTruthy();
    const input = screen.getByDisplayValue("Alex Silva");
    expect(input).toBeTruthy();
    expect(input.props.autoComplete).toBe("name");
    expect(screen.getByText("Salvar")).toBeTruthy();
    expect(screen.getByText("Cancelar")).toBeTruthy();
    expect(screen.getByText("10/60")).toBeTruthy();
  });

  it("deve disparar onChangeName ao digitar novo texto no campo", async () => {
    // Arrange
    const onChangeNameMock = jest.fn();
    await render(
      <EditProfileNameModal {...defaultProps} onChangeName={onChangeNameMock} />,
    );

    // Act
    const input = screen.getByDisplayValue("Alex Silva");
    fireEvent.changeText(input, "Alexandre");

    // Assert
    expect(onChangeNameMock).toHaveBeenCalledWith("Alexandre");
  });

  it("deve disparar onSave ao pressionar o botão Salvar", async () => {
    // Arrange
    const onSaveMock = jest.fn();
    await render(<EditProfileNameModal {...defaultProps} onSave={onSaveMock} />);

    // Act
    const saveButton = screen.getByRole("button", { name: "Salvar" });
    fireEvent.press(saveButton);

    // Assert
    expect(onSaveMock).toHaveBeenCalledTimes(1);
  });

  it("deve disparar onClose ao pressionar o botão Cancelar", async () => {
    // Arrange
    const onCloseMock = jest.fn();
    await render(<EditProfileNameModal {...defaultProps} onClose={onCloseMock} />);

    // Act
    const cancelButton = screen.getByLabelText("Cancelar edição do nome");
    fireEvent.press(cancelButton);

    // Assert
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  it("deve disparar onClose ao pressionar o botão Fechar no cabeçalho", async () => {
    // Arrange
    const onCloseMock = jest.fn();
    await render(<EditProfileNameModal {...defaultProps} onClose={onCloseMock} />);

    // Act
    const closeButton = screen.getByLabelText("Fechar modal de edição");
    fireEvent.press(closeButton);

    // Assert
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  it("deve exibir mensagem de validação quando validationError for fornecido", async () => {
    // Arrange
    const errorMessage = "O nome deve ter no máximo 60 caracteres.";
    await render(
      <EditProfileNameModal {...defaultProps} validationError={errorMessage} />,
    );

    // Assert
    expect(screen.getByText(errorMessage)).toBeTruthy();
    expect(screen.getByRole("alert")).toBeTruthy();
    // A mensagem de apoio dá lugar ao erro.
    expect(screen.queryByText("Como você quer ser chamado no Orbity.")).toBeNull();
  });

  it("deve desabilitar os botões e anunciar estado de carregamento quando saving for true", async () => {
    // Act
    await render(<EditProfileNameModal {...defaultProps} saving={true} />);

    // Assert
    expect(screen.getByText("Salvando...")).toBeTruthy();
    const saveButton = screen.getByRole("button", { name: "Salvando..." });
    expect(saveButton.props.accessibilityState.busy).toBe(true);
    expect(saveButton.props.accessibilityState.disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Fechar modal de edição" }).props.accessibilityState.disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Cancelar edição do nome" }).props.accessibilityState.disabled).toBe(true);

    // Ao tentar clicar em salvar durante saving, onSave não deve ser acionado
    fireEvent.press(saveButton);
    expect(defaultProps.onSave).not.toHaveBeenCalled();
  });

  it("deve suportar orientação retrato e paisagem no Modal", async () => {
    await render(<EditProfileNameModal {...defaultProps} />);
    const tree = screen.toJSON() as { props?: { supportedOrientations?: string[] } };
    expect(tree.props?.supportedOrientations).toEqual(["portrait", "landscape"]);
  });

  it("deve aplicar border-control na borda do botão secundário Cancelar (issue #326)", async () => {
    await render(<EditProfileNameModal {...defaultProps} />);
    const cancelButton = screen.getByRole("button", { name: "Cancelar edição do nome" });
    const cancelStyle = StyleSheet.flatten(cancelButton.props.style);
    expect(cancelStyle.borderColor).toBe(themes.cosmic.color["border-control"]);
    expect(cancelStyle.borderWidth).toBe(themes.cosmic.border.widthThin);
    expect(cancelStyle.opacity).toBeUndefined();
  });

  it("deve respeitar reduceMotion no animationType e na escala ao pressionar (issue #327)", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);

    await render(<EditProfileNameModal {...defaultProps} />);

    await waitFor(() => {
      const tree = screen.toJSON() as { props?: { animationType?: string } };
      expect(tree.props?.animationType).toBe("none");
    });

    const closeButton = screen.getByLabelText("Fechar modal de edição");
    await fireEvent(closeButton, "responderGrant", createTouchEvent());
    const closeStyle = StyleSheet.flatten(closeButton.props.style);
    expect(closeStyle.opacity).toBe(themes.cosmic.motion.opacityPressed);
    expect(closeStyle.transform).toBeUndefined();

    const cancelButton = screen.getByRole("button", { name: "Cancelar edição do nome" });
    await fireEvent(cancelButton, "responderGrant", createTouchEvent());
    const cancelStyle = StyleSheet.flatten(cancelButton.props.style);
    expect(cancelStyle.opacity).toBeUndefined();
    expect(cancelStyle.transform).toBeUndefined();
  });
});
