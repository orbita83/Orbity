import { fireEvent, render, screen } from "@testing-library/react-native";
import { View } from "react-native";
import { ScreenFocusProvider } from "@/view/components/ScreenFocus";

// O setup do Jest troca o céu e o planeta por vazios; aqui valem os de verdade, com os canvases simulados.
jest.unmock("@/view/components/CosmicSky");
jest.unmock("@/view/components/ProceduralPlanet");
const { CosmicSky } = jest.requireActual<typeof import("@/view/components/CosmicSky")>("@/view/components/CosmicSky");
const { ProceduralPlanet } = jest.requireActual<typeof import("@/view/components/ProceduralPlanet")>(
  "@/view/components/ProceduralPlanet",
);

const mockSkyProps = jest.fn();
const mockPlanetProps = jest.fn();
jest.mock("@/view/components/CosmicSkyCanvas", () => ({
  CosmicSkyCanvas: (props: { animate: boolean }) => {
    mockSkyProps(props);
    return null;
  },
}));
jest.mock("@/view/components/ProceduralPlanetCanvas", () => ({
  ProceduralPlanetCanvas: (props: { animate: boolean }) => {
    mockPlanetProps(props);
    return null;
  },
}));
jest.mock("@/view/theme/useReduceMotion", () => ({ useReduceMotion: () => false }));

// O céu é decorativo (escondido da acessibilidade): a busca inclui os elementos escondidos.
const layOut = () =>
  fireEvent(screen.getByTestId("cosmic-sky", { includeHiddenElements: true }), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 844 } },
  });

describe("ScreenFocus (#397)", () => {
  beforeEach(() => {
    mockSkyProps.mockClear();
    mockPlanetProps.mockClear();
  });

  it("em foco (e fora do layout das rotas), o céu e o planeta animam", async () => {
    await render(
      <View testID="sky-host">
        <CosmicSky />
        <ProceduralPlanet size={120} />
      </View>,
    );
    await layOut();
    expect(mockSkyProps).toHaveBeenLastCalledWith(expect.objectContaining({ animate: true }));
    expect(mockPlanetProps).toHaveBeenLastCalledWith(expect.objectContaining({ animate: true }));
  });

  it("fora de foco, o céu e o planeta param", async () => {
    await render(
      <ScreenFocusProvider focused={false}>
        <View testID="sky-host">
          <CosmicSky />
          <ProceduralPlanet size={120} />
        </View>
      </ScreenFocusProvider>,
    );
    await layOut();
    expect(mockSkyProps).toHaveBeenLastCalledWith(expect.objectContaining({ animate: false }));
    expect(mockPlanetProps).toHaveBeenLastCalledWith(expect.objectContaining({ animate: false }));
  });
});
