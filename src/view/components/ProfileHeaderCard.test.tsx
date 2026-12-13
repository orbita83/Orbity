import React from "react";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { EMPTY_NAME_PROMPT, ProfileHeaderCard } from "./ProfileHeaderCard";
import { themes } from "../theme/tokens";

describe("ProfileHeaderCard", () => {
  it("deve renderizar o nome do estudante e sua inicial no avatar", async () => {
    // Act
    await render(<ProfileHeaderCard name="Alex Silva" />);

    // Assert
    expect(screen.getByText("Alex Silva")).toBeTruthy();
    expect(screen.getByText("A", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("Estudante")).toBeTruthy();
  });

  it("deve convidar o estudante a informar o nome quando ele ainda estiver vazio", async () => {
    // Act
    await render(<ProfileHeaderCard name="   " />);

    // Assert
    expect(screen.getByText(EMPTY_NAME_PROMPT)).toBeTruthy();
    expect(screen.queryByText("?", { includeHiddenElements: true })).toBeNull();
    expect(screen.getByText("Estudante")).toBeTruthy();
    expect(screen.getByLabelText("Editar nome do perfil")).toBeTruthy();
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

  it("deve disparar onEditPress ao pressionar o botão de edição", async () => {
    // Arrange
    const onEditMock = jest.fn();
    await render(
      <ProfileHeaderCard name="Mariana Costa" onEditPress={onEditMock} />,
    );

    // Act
    const editButton = screen.getByLabelText("Editar nome do perfil");
    expect(editButton.props.accessibilityRole).toBe("button");
    fireEvent.press(editButton);

    // Assert
    expect(onEditMock).toHaveBeenCalledTimes(1);
  });

  it("#423: com reduce motion ativo, pressionar editar mantém opacidade sem escala", async () => {
    const spy = jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    try {
      await render(<ProfileHeaderCard name="Alex Silva" onEditPress={jest.fn()} />);
      const editButton = screen.getByLabelText("Editar nome do perfil");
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
