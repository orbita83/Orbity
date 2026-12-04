import { render, screen } from "@testing-library/react-native";
import { PlanetStreakView } from "@/view/components/PlanetStreakView";
import { HOME_COPY } from "@/view/homeCopy";

describe("PlanetStreakView (issue #297 e RN-0006)", () => {
  it("com still, desenha o planeta parado do protótipo no lugar do procedural (onboarding 0.3)", async () => {
    await render(<PlanetStreakView days={3} size={216} still />);

    expect(screen.getByTestId("planet-illustration-layer")).toBeTruthy();
    expect(screen.queryByTestId("planet-procedural-layer")).toBeNull();
    expect(screen.getByText("3")).toBeTruthy();
    expect(screen.getByLabelText("3 dias de sequência")).toBeTruthy();
  });

  it("renderiza o planeta procedural fora de sessão sem ativar a sobreposição de foco (RN-0006 CA-03)", async () => {
    await render(<PlanetStreakView days={12} size={280} focusActive={false} focusStage={0} reduceMotion />);

    expect(screen.getByTestId("planet-procedural-layer")).toBeTruthy();
    expect(screen.queryByTestId("planet-focus-aura")).toBeNull();
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByLabelText("12 dias de sequência")).toBeTruthy();
  });

  it("mantém o planeta procedural da Tela Inicial durante o Modo Foco e sobrepõe a evolução RN-0006", async () => {
    await render(<PlanetStreakView days={5} size={280} focusActive focusStage={3} reduceMotion />);

    expect(screen.getByTestId("planet-procedural-layer")).toBeTruthy();
    expect(screen.getByTestId("planet-focus-aura")).toBeTruthy();
    expect(screen.getByTestId("planet-focus-stage-3")).toBeTruthy();
    expect(screen.getByLabelText("5 dias de sequência Modo Foco ativo (evolução 3 de 4).")).toBeTruthy();
  });

  it("permite exibir o planeta procedural limpo sem contador textual no Modo Foco preservando a acessibilidade", async () => {
    await render(
      <PlanetStreakView
        days={9}
        size={280}
        focusActive
        focusStage={3}
        showStreakText={false}
        reduceMotion
      />,
    );

    expect(screen.getByTestId("planet-procedural-layer")).toBeTruthy();
    expect(screen.getByTestId("planet-focus-aura")).toBeTruthy();
    expect(screen.getByTestId("planet-focus-stage-3")).toBeTruthy();
    expect(screen.queryByText("9")).toBeNull();
    expect(screen.getByLabelText("9 dias de sequência Modo Foco ativo (evolução 3 de 4).")).toBeTruthy();
  });

  it("inclui o convite inicial no rótulo acessível quando a sequência é 0", async () => {
    await render(<PlanetStreakView days={0} size={240} reduceMotion />);

    expect(screen.getByTestId("planet-procedural-layer")).toBeTruthy();
    expect(screen.getByLabelText(`0 dias de sequência. ${HOME_COPY["streak.empty"]}`)).toBeTruthy();
  });
});
