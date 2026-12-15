import { act, render, screen } from "@testing-library/react-native";
import { worlds } from "@/model/entities/cosmos";
import { FocusWorldPlanet } from "@/view/components/FocusWorldPlanet";

type MockPlanetSceneProps = {
  world: (typeof worlds)[number];
  size: number;
  progress: number;
  running: boolean;
  onReady: () => void;
  onUnavailable: (reason?: string) => void;
};

let latestSceneProps: MockPlanetSceneProps | null = null;

jest.mock("../planets/planet-scene", () => {
  const MockPlanetScene = (props: MockPlanetSceneProps) => {
    latestSceneProps = props;
    return null;
  };
  return {
    __esModule: true,
    default: MockPlanetScene,
  };
});

describe("FocusWorldPlanet", () => {
  beforeEach(() => {
    latestSceneProps = null;
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("exibe apenas a imagem 2D sem montar PlanetScene quando reduceMotion está ativo", async () => {
    await render(
      <FocusWorldPlanet
        world={worlds[0]}
        size={144}
        progress={0.5}
        running={false}
        reduceMotion
      />,
    );

    expect(screen.queryByTestId("focus-world-planet-scene")).toBeNull();
    expect(screen.getByTestId("focus-world-planet-poster")).toBeTruthy();
    expect(latestSceneProps).toBeNull();
  });

  it("mantém o poster 2D durante o boot e revela apenas o 3D quando onReady dispara", async () => {
    await render(
      <FocusWorldPlanet
        world={worlds[1]}
        size={144}
        progress={0.75}
        running
        reduceMotion={false}
      />,
    );

    expect(screen.getByTestId("focus-world-planet-scene")).toBeTruthy();
    expect(screen.getByTestId("focus-world-planet-poster")).toBeTruthy();
    expect(latestSceneProps).not.toBeNull();

    await act(async () => {
      latestSceneProps?.onReady();
    });

    expect(screen.getByTestId("focus-world-planet-scene")).toBeTruthy();
    expect(screen.queryByTestId("focus-world-planet-poster")).toBeNull();
  });

  it("faz fallback definitivo para a imagem 2D quando onUnavailable dispara", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});

    await render(
      <FocusWorldPlanet
        world={worlds[2]}
        size={144}
        progress={1}
        running={false}
        reduceMotion={false}
      />,
    );

    await act(async () => {
      latestSceneProps?.onUnavailable("webgl-error");
    });

    expect(screen.queryByTestId("focus-world-planet-scene")).toBeNull();
    expect(screen.getByTestId("focus-world-planet-poster")).toBeTruthy();
    expect(warnSpy).toHaveBeenCalled();
  });

  it("mantém a cena 3D montada em boot lento e revela o 3D quando onReady chega depois de 6000 ms (#551)", async () => {
    jest.useFakeTimers();
    jest.spyOn(console, "warn").mockImplementation(() => {});

    await render(
      <FocusWorldPlanet
        world={worlds[3]}
        size={144}
        progress={0.25}
        running
        reduceMotion={false}
      />,
    );

    expect(screen.getByTestId("focus-world-planet-scene")).toBeTruthy();
    expect(screen.getByTestId("focus-world-planet-poster")).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });

    // Aparelho lento: o poster segue visível, mas a cena não é descartada.
    expect(screen.getByTestId("focus-world-planet-scene")).toBeTruthy();
    expect(screen.getByTestId("focus-world-planet-poster")).toBeTruthy();

    await act(async () => {
      latestSceneProps?.onReady();
    });

    expect(screen.getByTestId("focus-world-planet-scene")).toBeTruthy();
    expect(screen.queryByTestId("focus-world-planet-poster")).toBeNull();
  });
});
