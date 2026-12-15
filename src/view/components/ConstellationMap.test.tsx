import { Animated, processColor } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { constellations } from "@/model/entities/cosmos";
import { ConstellationMap } from "@/view/components/ConstellationMap";
import { cosmicColors } from "@/view/theme/tokens";

const lyra = constellations[0];
const brush = (hex: string) => ({ type: 0, payload: processColor(hex) });

// O mapa fica oculto para o leitor de tela (os chips são o caminho acessível); os testes o consultam mesmo assim.
const HIDDEN = { includeHiddenElements: true };
const starLabel = (star: { name: string }, isLit: boolean) => `${star.name}, ${isLit ? "acesa" : "apagada"}`;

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
        starLabel={starLabel}
      />,
    );

    // As estrelas são botões acessíveis por cima do desenho, que segue oculto para o leitor de tela.
    await fireEvent.press(screen.getByRole("button", { name: `${lyra.stars[1].name}, apagada` }));
    expect(onSelectStar).toHaveBeenCalledWith("lyra-2");
    expect(screen.getByRole("button", { name: `${lyra.stars[0].name}, acesa` })).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(lyra.stars.length);
  });

  it("mostra o preço sobre a estrela apagada escolhida, e só nela", async () => {
    const props = { constellation: lyra, lit: ["lyra-1"], ignitingStarId: null, reduceMotion: true, active: true, onSelectStar: jest.fn(), starLabel };
    const view = await render(<ConstellationMap {...props} selectedId={null} />);
    expect(screen.queryByTestId("constellation-cost-lyra-2", HIDDEN)).toBeNull();

    await view.rerender(<ConstellationMap {...props} selectedId="lyra-2" />);
    expect(screen.getByTestId("constellation-cost-lyra-2", HIDDEN)).toBeTruthy();
    expect(screen.getByRole("button", { name: `${lyra.stars[1].name}, apagada` }).props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByText(String(lyra.stars[1].cost), HIDDEN)).toBeTruthy();

    await view.rerender(<ConstellationMap {...props} selectedId="lyra-1" />);
    expect(screen.queryByTestId("constellation-cost-lyra-1", HIDDEN)).toBeNull();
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
        starLabel={starLabel}
      />,
    );

    const litEdge = screen.getByTestId("constellation-edge-0-1", HIDDEN);
    expect(litEdge.props.stroke).toEqual(brush(cosmicColors.streakFlame));
    expect(litEdge.props.strokeDasharray).toBeUndefined();

    const dimEdge = screen.getByTestId("constellation-edge-1-2", HIDDEN);
    expect(dimEdge.props.stroke).toEqual(brush(cosmicColors.borderControl));
    expect(dimEdge.props.strokeDasharray).toEqual(["1.8", "1.8"]);

    const litStar = screen.getByTestId("constellation-star-core-lyra-1", HIDDEN);
    expect(litStar.props.fill).toEqual(brush(cosmicColors.streakFlame));
    expect(litStar.props.stroke).toEqual(brush(cosmicColors.streakFlameCore));
    expect(screen.getByTestId("constellation-star-halo-lyra-1", HIDDEN)).toBeTruthy();

    const unlitStar = screen.getByTestId("constellation-star-core-lyra-3", HIDDEN);
    expect(unlitStar.props.fill).toEqual(brush(cosmicColors.card));
    expect(unlitStar.props.stroke).toEqual(brush(cosmicColors.borderControl));
    expect(screen.queryByTestId("constellation-star-halo-lyra-3", HIDDEN)).toBeNull();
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
        starLabel={starLabel}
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
        starLabel={starLabel}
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
        starLabel={starLabel}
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
