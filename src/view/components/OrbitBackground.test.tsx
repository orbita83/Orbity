import { render, screen } from "@testing-library/react-native";
import { OrbitBackground } from "@/view/components/OrbitBackground";
import { orbitBackgroundTokens } from "@/view/theme/tokens";

// Cada elemento do SVG vira uma View com as mesmas props, para o teste ler cores e opacidades.
jest.mock("react-native-svg", () => {
  const { createElement } = jest.requireActual<typeof import("react")>("react");
  const { View } = jest.requireActual<typeof import("react-native")>("react-native");
  const element = (name: string) => (props: Record<string, unknown>) => createElement(View, { ...props, testID: `svg-${name}` });
  return {
    __esModule: true,
    default: element("svg"),
    Circle: element("circle"),
    Defs: element("defs"),
    Ellipse: element("ellipse"),
    G: element("g"),
    RadialGradient: element("radial-gradient"),
    Rect: element("rect"),
    Stop: element("stop"),
  };
});

const hidden = { includeHiddenElements: true };

describe("OrbitBackground", () => {
  it("fica fora da árvore de acessibilidade e não recebe toques", async () => {
    await render(<OrbitBackground />);

    const background = screen.getByTestId("orbit-background", hidden);
    expect(background.props.pointerEvents).toBe("none");
    expect(background.props.accessible).toBe(false);
    expect(background.props.importantForAccessibility).toBe("no-hide-descendants");
    expect(background.props.accessibilityElementsHidden).toBe(true);
  });

  it("desenha as órbitas e os astros com os tokens do fundo, sem animação", async () => {
    await render(<OrbitBackground />);

    const strokes = screen.getAllByTestId("svg-ellipse", hidden).map((ellipse) => ellipse.props.stroke);
    expect(strokes).toEqual(
      expect.arrayContaining([orbitBackgroundTokens.lineOuter, orbitBackgroundTokens.lineMiddle, orbitBackgroundTokens.lineInner]),
    );
    const fills = screen.getAllByTestId("svg-circle", hidden).map((body) => body.props.fill);
    expect(fills).toEqual([orbitBackgroundTokens.planet, orbitBackgroundTokens.moon]);
    const [peak] = screen.getAllByTestId("svg-stop", hidden);
    expect(peak.props.stopColor).toBe(orbitBackgroundTokens.glow);
    expect(peak.props.stopOpacity).toBe(orbitBackgroundTokens.glowOpacity);
  });
});
