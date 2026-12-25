import { act, render, screen } from "@testing-library/react-native";
import { worlds } from "@/model/entities/cosmos";
import { FocusWorldPlanet } from "@/view/components/FocusWorldPlanet";

type MockPlanetSceneProps = {
  world: (typeof worlds)[number];
  size: number;
  progress: number;
  running: boolean;
  paused?: boolean;
  onReady: () => void;
  onUnavailable: (reason?: string) => void;
};

let latestSceneProps: MockPlanetSceneProps | null = null;
let mockSceneMounts = 0;

jest.mock("../planets/planet-scene", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  const MockPlanetScene = (props: MockPlanetSceneProps) => {
    latestSceneProps = props;
    useEffect(() => {
      mockSceneMounts += 1;
    }, []);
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
    mockSceneMounts = 0;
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

  it("#610: sair e voltar à tela só pausa a cena, sem recriá-la nem mostrar a imagem parada de novo", async () => {
    const view = await render(
      <FocusWorldPlanet world={worlds[0]} size={144} progress={1} running={false} reduceMotion={false} />,
    );
    const firstScene = latestSceneProps;
    await act(async () => {
      latestSceneProps?.onReady();
    });
    expect(latestSceneProps?.paused).toBe(false);

    await view.rerender(
      <FocusWorldPlanet world={worlds[0]} size={144} progress={1} running={false} reduceMotion={false} paused />,
    );
    expect(latestSceneProps?.paused).toBe(true);
    expect(latestSceneProps?.onReady).toBe(firstScene?.onReady);
    expect(screen.getByTestId("focus-world-planet-scene")).toBeTruthy();
    expect(screen.queryByTestId("focus-world-planet-poster")).toBeNull();

    await view.rerender(
      <FocusWorldPlanet world={worlds[0]} size={144} progress={1} running={false} reduceMotion={false} />,
    );
    expect(latestSceneProps?.paused).toBe(false);
    expect(screen.queryByTestId("focus-world-planet-poster")).toBeNull();
    expect(mockSceneMounts).toBe(1);
  });
});
