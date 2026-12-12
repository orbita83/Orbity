import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Animated, StyleSheet } from "react-native";
import { themes } from "../theme/tokens";
import { CosmosGuideToast } from "./CosmosGuideToast";

const HIDDEN = { includeHiddenElements: true };

/** Opacidade do dedo da demonstração: some no começo e no fim de cada volta. */
const fingerOpacity = (variant: "star" | "planet") => {
  const demo = screen.getByTestId(`cosmos-guide-demo-${variant}`, HIDDEN);
  const finger = demo.children[demo.children.length - 1] as unknown as { props: { style: unknown } };
  return (StyleSheet.flatten(finger.props.style as never) as { opacity?: unknown }).opacity;
};

describe("CosmosGuideToast", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("roda a demonstração em loop e anuncia título e instrução", async () => {
    const timing = jest.spyOn(Animated, "timing");
    const onClose = jest.fn();
    await render(
      <CosmosGuideToast variant="star" title="Acenda sua primeira estrela" body="Toque numa estrela." reduceMotion={false} onClose={onClose} />,
    );
    expect(screen.getByLabelText("Acenda sua primeira estrela. Toque numa estrela.")).toBeTruthy();
    // O dedo começa invisível; cada volta é uma animação nova, iniciada quando a anterior termina.
    expect(fingerOpacity("star")).toBe(0);
    const startsBefore = timing.mock.calls.length;
    await act(async () => {
      jest.advanceTimersByTime(3 * themes.cosmic.motion.guideLoop);
    });
    expect(timing.mock.calls.length).toBeGreaterThan(startsBefore);

    await fireEvent.press(screen.getByRole("button", { name: "Fechar orientação" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("mostra o quadro final parado com movimento reduzido", async () => {
    await render(
      <CosmosGuideToast
        variant="planet"
        worldId="world-cygnus"
        title="Planeta bloqueado"
        body="Acenda as estrelas de Cygnus."
        reduceMotion
        onClose={jest.fn()}
      />,
    );
    const before = fingerOpacity("planet");
    await act(async () => {
      jest.advanceTimersByTime(1200);
    });
    expect(fingerOpacity("planet")).toBe(before);
  });
});
