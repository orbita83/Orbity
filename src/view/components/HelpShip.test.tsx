import { fireEvent, render, screen } from "@testing-library/react-native";
import { Animated } from "react-native";
import { themes } from "../theme/tokens";
import { HelpShip } from "./HelpShip";

describe("HelpShip", () => {
  afterEach(() => jest.restoreAllMocks());

  it("é um botão com rótulo que abre o tutorial e desce devagar", async () => {
    const timing = jest.spyOn(Animated, "timing");
    const onPress = jest.fn();
    await render(<HelpShip label="Abrir tutorial: como revelar planetas" reduceMotion={false} onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "Abrir tutorial: como revelar planetas" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(timing).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ duration: themes.cosmic.motion.shipFlight }),
    );
  });

  it("aparece estacionada, sem descida nem giro, com movimento reduzido", async () => {
    const timing = jest.spyOn(Animated, "timing");
    await render(<HelpShip label="Abrir tutorial" reduceMotion onPress={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Abrir tutorial" })).toBeTruthy();
    expect(timing).not.toHaveBeenCalled();
  });
});
