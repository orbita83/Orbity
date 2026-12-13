import React from "react";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { EDIT_LABEL, EMPTY_NAME_PROMPT, ProfileHeaderCard } from "./ProfileHeaderCard";
import { themes } from "../theme/tokens";

let mockLargeText = false;
jest.mock("../theme/useLargeText", () => ({ useLargeText: () => mockLargeText }));

describe("ProfileHeaderCard", () => {
  afterEach(() => {
    mockLargeText = false;
  });

  it("deve renderizar o nome do estudante e sua inicial no avatar", async () => {
    // Act
    await render(<ProfileHeaderCard name="Alex Silva" />);

    // Assert
    expect(screen.getByText("Alex Silva")).toBeTruthy();
    expect(screen.getByText("A", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText("Estudante")).toBeNull();
  });

  it("mostra o planeta explorado abaixo do nome e o inclui no rótulo (#379)", async () => {
    await render(<ProfileHeaderCard name="Ana" subtitle="Explorando Cristais de Lyra" />);

    expect(screen.getByText("Explorando Cristais de Lyra")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ana. Explorando Cristais de Lyra. Editar nome" })).toBeTruthy();
  });

  it("não corta o nome longo com o texto ampliado (#418)", async () => {
    const longName = "Maria Clara de Oliveira Albuquerque Nogueira";
    await render(<ProfileHeaderCard name={longName} />);

    const name = screen.getByText(longName);
    expect(name.props.allowFontScaling).toBe(true);
    expect(name.props.numberOfLines).toBeUndefined();
  });

  it("deve convidar o estudante a informar o nome quando ele ainda estiver vazio", async () => {
    // Act
    await render(<ProfileHeaderCard name="   " />);

    // Assert
    expect(screen.getByText(EMPTY_NAME_PROMPT)).toBeTruthy();
    expect(screen.queryByText("?", { includeHiddenElements: true })).toBeNull();
    expect(screen.getByRole("button", { name: `${EMPTY_NAME_PROMPT}. Editar nome` })).toBeTruthy();
  });

  it("deve renderizar o estado de esqueleto quando loading for true", async () => {
    // Act
    await render(<ProfileHeaderCard loading={true} />);

    // Assert
    const skeleton = screen.getByLabelText("Carregando identificação do estudante");
    expect(skeleton).toBeTruthy();
    expect(skeleton.props.accessibilityState.busy).toBe(true);
    expect(screen.queryByText("Alex Silva")).toBeNull();
  });

  it("deve disparar onEditPress ao pressionar o cartão inteiro, que mostra \"Editar\" visível", async () => {
    // Arrange
    const onEditMock = jest.fn();
    await render(
      <ProfileHeaderCard name="Mariana Costa" onEditPress={onEditMock} />,
    );

    // Act
    const card = screen.getByRole("button", { name: "Mariana Costa. Editar nome" });
    expect(card.props.accessibilityHint).toBe("Abre a edição do nome");
    expect(screen.getByText(EDIT_LABEL, { includeHiddenElements: true })).toBeTruthy();
    fireEvent.press(card);

    // Assert
    expect(onEditMock).toHaveBeenCalledTimes(1);
  });

  it("com a fonte grande, leva \"Editar\" para baixo do subtítulo e deixa a largura para o nome (#418)", async () => {
    mockLargeText = true;
    await render(<ProfileHeaderCard name="Alex Silva" subtitle="Explorando Observatório de Índigo" />);

    const subtitle = screen.getByText("Explorando Observatório de Índigo");
    const edit = screen.getByText(EDIT_LABEL, { includeHiddenElements: true });
    // O "Editar" passa a ficar na mesma coluna do nome e do subtítulo.
    expect(edit.parent?.parent).toBe(subtitle.parent);
  });

  it("com a fonte normal, mantém \"Editar\" à direita, fora da coluna do texto", async () => {
    await render(<ProfileHeaderCard name="Alex Silva" subtitle="Explorando Observatório de Índigo" />);

    const subtitle = screen.getByText("Explorando Observatório de Índigo");
    const edit = screen.getByText(EDIT_LABEL, { includeHiddenElements: true });
    expect(edit.parent?.parent).not.toBe(subtitle.parent);
  });

  it("#423: com reduce motion ativo, pressionar o cartão mantém opacidade sem escala", async () => {
    const spy = jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    try {
      await render(<ProfileHeaderCard name="Alex Silva" onEditPress={jest.fn()} />);
      const editButton = screen.getByRole("button", { name: /Editar nome/ });
      await fireEvent(editButton, "responderGrant", {
        persist: jest.fn(),
        currentTarget: 1,
        nativeEvent: { pageX: 0, pageY: 0, locationX: 0, locationY: 0, timestamp: 0, touches: [] },
      });
      const style = StyleSheet.flatten(editButton.props.style);
      expect(style.opacity).toBe(themes.cosmic.motion.opacityPressed);
      expect(style.transform).toBeUndefined();
    } finally {
      spy.mockRestore();
    }
  });
});
