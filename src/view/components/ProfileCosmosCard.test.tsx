import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { ProfileCosmosCard } from "./ProfileCosmosCard";
import { cosmicColors, themes } from "../theme/tokens";

let mockLargeText = false;
jest.mock("../theme/useLargeText", () => ({ useLargeText: () => mockLargeText }));
jest.mock("./RingedPlanetIcon", () => ({
  RingedPlanetIcon: () => {
    const { View } = jest.requireActual<typeof import("react-native")>("react-native");
    return <View testID="ringed-planet" />;
  },
}));

const theme = themes.cosmic;
const cosmos = { worldName: "Observatório de Índigo", constellationName: "Lyra", constellationLit: 3, constellationTotal: 5 };
const LABEL = "Seu cosmos: Observatório de Índigo. Constelação Lyra, 3 de 5 estrelas";

const createTouchEvent = () => ({
  persist: jest.fn(),
  currentTarget: 1,
  nativeEvent: { pageX: 0, pageY: 0, locationX: 0, locationY: 0, timestamp: 0, touches: [] },
});

describe("ProfileCosmosCard", () => {
  afterEach(() => {
    mockLargeText = false;
  });

  it("com a fonte grande, tira o planeta decorativo para o nome caber (#418)", async () => {
    mockLargeText = true;
    await render(<ProfileCosmosCard cosmos={cosmos} onPress={() => {}} />);
    expect(screen.queryByTestId("ringed-planet", { includeHiddenElements: true })).toBeNull();
    expect(screen.getByText("Observatório de Índigo")).toBeTruthy();
  });

  it("com a fonte normal, mostra o planeta", async () => {
    await render(<ProfileCosmosCard cosmos={cosmos} onPress={() => {}} />);
    expect(screen.getByTestId("ringed-planet", { includeHiddenElements: true })).toBeTruthy();
  });

  it("é um link para o Cosmos com o planeta e a constelação no rótulo", async () => {
    const onPress = jest.fn();
    await render(<ProfileCosmosCard cosmos={cosmos} onPress={onPress} />);
    const link = screen.getByRole("link", { name: LABEL });

    expect(link.props.accessibilityHint).toBe("Abre o Cosmos");
    expect(link).toHaveStyle({ minHeight: theme.target.minSize });
    await fireEvent.press(link);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("mostra a contagem em texto e um ponto por estrela, dourado só nas acesas", async () => {
    await render(<ProfileCosmosCard cosmos={cosmos} onPress={() => {}} />);

    expect(screen.getByText("Lyra 3/5")).toBeTruthy();
    const world = screen.getByText("Observatório de Índigo");
    expect(world.props.allowFontScaling).toBe(true);
    expect(world.props.numberOfLines).toBeUndefined();
    const lit = screen.getAllByTestId("cosmos-star-lit", { includeHiddenElements: true });
    expect(lit).toHaveLength(3);
    expect(screen.getAllByTestId("cosmos-star", { includeHiddenElements: true })).toHaveLength(2);
    expect(lit[0]).toHaveStyle({ backgroundColor: cosmicColors.streakFlame });
  });

  it("mostra o contorno de foco e o pressionado do ODS", async () => {
    jest.useFakeTimers();
    try {
      const view = await render(<ProfileCosmosCard cosmos={cosmos} onPress={() => {}} />);
      const link = screen.getByRole("link", { name: LABEL });

      await fireEvent(link, "focus");
      expect(view.root).toHaveStyle({ borderColor: theme.color.focus });
      await fireEvent(link, "blur");
      expect(view.root).toHaveStyle({ borderColor: theme.color.surface });

      await fireEvent(link, "responderGrant", createTouchEvent());
      expect(link.children[0]).toHaveStyle({ opacity: theme.motion.opacityPressed });
      await fireEvent(link, "responderTerminate", createTouchEvent());
      await act(async () => {
        jest.runOnlyPendingTimers();
      });
    } finally {
      jest.useRealTimers();
    }
  });
});
