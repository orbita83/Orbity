import { Animated, processColor } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { constellations } from "@/model/entities/cosmos";
import { ConstellationMap } from "@/view/components/ConstellationMap";
import { cosmicColors } from "@/view/theme/tokens";

const lyra = constellations[0];
const brush = (hex: string) => ({ type: 0, payload: processColor(hex) });

describe("ConstellationMap", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("chama onSelectStar ao tocar no alvo transparente da estrela", async () => {
    const onSelectStar = jest.fn();
    await render(
      <ConstellationMap
        constellation={lyra}
        lit={["lyra-1"]}
        selectedId={null}
        ignitingStarId={null}
        reduceMotion
        active
        onSelectStar={onSelectStar}
      />,
    );

    await fireEvent.press(screen.getByTestId("constellation-star-hit-lyra-2"));
    expect(onSelectStar).toHaveBeenCalledWith("lyra-2");
  });

  it("diferencia estrelas e arestas acesas com tokens dourados e contorno/tracejado para apagadas", async () => {
    await render(
      <ConstellationMap
        constellation={lyra}
        lit={["lyra-1", "lyra-2"]}
        selectedId="lyra-3"
        ignitingStarId={null}
        reduceMotion
        active
        onSelectStar={jest.fn()}
      />,
    );

    const litEdge = screen.getByTestId("constellation-edge-0-1");
    expect(litEdge.props.stroke).toEqual(brush(cosmicColors.streakFlame));
    expect(litEdge.props.strokeDasharray).toBeUndefined();

    const dimEdge = screen.getByTestId("constellation-edge-1-2");
    expect(dimEdge.props.stroke).toEqual(brush(cosmicColors.borderControl));
    expect(dimEdge.props.strokeDasharray).toEqual(["1.8", "1.8"]);

    const litStar = screen.getByTestId("constellation-star-core-lyra-1");
    expect(litStar.props.fill).toEqual(brush(cosmicColors.streakFlame));
    expect(litStar.props.stroke).toEqual(brush(cosmicColors.streakFlameCore));
    expect(screen.getByTestId("constellation-star-halo-lyra-1")).toBeTruthy();

    const unlitStar = screen.getByTestId("constellation-star-core-lyra-3");
    expect(unlitStar.props.fill).toEqual(brush(cosmicColors.card));
    expect(unlitStar.props.stroke).toEqual(brush(cosmicColors.borderControl));
    expect(screen.queryByTestId("constellation-star-halo-lyra-3")).toBeNull();
  });

  it("renderiza onda de ignição apenas quando active && !reduceMotion e interrompe animações ao trocar ou desmontar", async () => {
    const stops: jest.Mock[] = [];
    const fakeComposite = (): Animated.CompositeAnimation => {
      const stop = jest.fn();
      return {
        start: jest.fn(() => {
          stops.push(stop);
        }),
        stop,
        reset: jest.fn(),
      };
    };
    jest.spyOn(Animated, "loop").mockImplementation(fakeComposite);
    jest.spyOn(Animated, "timing").mockImplementation(fakeComposite);

    const view = await render(
      <ConstellationMap
        constellation={lyra}
        lit={["lyra-1", "lyra-2"]}
        selectedId="lyra-2"
        ignitingStarId="lyra-2"
        reduceMotion={false}
        active
        onSelectStar={jest.fn()}
      />,
    );

    expect(
      screen.getByTestId("constellation-ignition-lyra-2", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    expect(
      screen.getByTestId("constellation-twinkle-lyra-1", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    expect(stops).toHaveLength(3);

    await view.rerender(
      <ConstellationMap
        constellation={lyra}
        lit={["lyra-1", "lyra-2"]}
        selectedId="lyra-2"
        ignitingStarId="lyra-2"
        reduceMotion
        active
        onSelectStar={jest.fn()}
      />,
    );
    expect(stops.every((stop) => stop.mock.calls.length >= 1)).toBe(true);
    expect(
      screen.queryByTestId("constellation-ignition-lyra-2", {
        includeHiddenElements: true,
      }),
    ).toBeNull();
    expect(
      screen.queryByTestId("constellation-twinkle-lyra-1", {
        includeHiddenElements: true,
      }),
    ).toBeNull();

    await view.rerender(
      <ConstellationMap
        constellation={constellations[1]}
        lit={[]}
        selectedId={null}
        ignitingStarId="lyra-2"
        reduceMotion={false}
        active
        onSelectStar={jest.fn()}
      />,
    );
    expect(
      screen.queryByTestId("constellation-ignition-lyra-2", {
        includeHiddenElements: true,
      }),
    ).toBeNull();

    const activeStops = stops.slice(3);
    await view.unmount();
    expect(activeStops.length).toBeGreaterThan(0);
    expect(activeStops.every((stop) => stop.mock.calls.length >= 1)).toBe(true);
  });
});
