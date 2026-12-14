import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { ProfileMetricsCard, type ProfileMetrics } from "./ProfileMetricsCard";
import { cosmicBorders, themes } from "../theme/tokens";

let mockLargeText = false;
jest.mock("../theme/useLargeText", () => ({ useLargeText: () => mockLargeText }));

const theme = themes.cosmic;

const metricsOf = (overrides: Partial<ProfileMetrics> = {}): ProfileMetrics => ({
  streakDays: 1,
  achievementsCount: 2,
  achievementsTotal: 17,
  studyMinutes: 180,
  litStars: 4,
  ...overrides,
});

describe("ProfileMetricsCard", () => {
  afterEach(() => {
    mockLargeText = false;
  });

  it("mostra o título Sua jornada e quatro quadros em grade 2 × 2 (#379)", async () => {
    await render(<ProfileMetricsCard metrics={metricsOf()} loading={false} />);

    expect(screen.getByRole("header", { name: "Sua jornada" })).toBeTruthy();
    const tiles = [
      screen.getByLabelText("1 dia de sequência"),
      screen.getByLabelText("2 de 17 conquistas"),
      screen.getByLabelText("3 horas de estudo"),
      screen.getByLabelText("4 estrelas acesas"),
    ];
    const grid = tiles[0].parent;
    expect(grid).toHaveStyle({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm });
    expect(grid?.children).toHaveLength(4);
    tiles.forEach((tile, index) => {
      expect(grid?.children[index]).toBe(tile);
      expect(tile).toHaveStyle({
        flexGrow: 1,
        minWidth: 0,
        borderRadius: theme.radius.lg,
        borderWidth: theme.border.widthThin,
        borderColor: cosmicBorders.card,
      });
    });
  });

  it("mostra as conquistas como \"X/N\" e lê \"X de N conquistas\"", async () => {
    await render(<ProfileMetricsCard metrics={metricsOf({ achievementsCount: 5 })} loading={false} />);

    expect(screen.getByText("/17")).toBeTruthy();
    expect(screen.getByLabelText("5 de 17 conquistas")).toBeTruthy();
  });

  it("usa singular e plural na unidade e formata números em pt-BR", async () => {
    await render(<ProfileMetricsCard metrics={metricsOf({ streakDays: 12, studyMinutes: 1234 * 60, litStars: 1 })} loading={false} />);

    expect(screen.getByLabelText("12 dias de sequência")).toBeTruthy();
    expect(screen.getByLabelText("1.234 horas de estudo")).toBeTruthy();
    expect(screen.getByLabelText("1 estrela acesa")).toBeTruthy();
    expect(screen.queryByText(/Sua jornada pode começar/)).toBeNull();
  });

  it("#540: abaixo de uma hora, mostra o tempo de estudo em minutos", async () => {
    await render(<ProfileMetricsCard metrics={metricsOf({ studyMinutes: 15 })} loading={false} />);

    expect(screen.getByLabelText("15 minutos de estudo")).toBeTruthy();
    expect(screen.getByText("minutos de estudo")).toBeTruthy();
  });

  it("#540: usa o singular do minuto e conta só as horas inteiras a partir de uma hora", async () => {
    const view = await render(<ProfileMetricsCard metrics={metricsOf({ studyMinutes: 1 })} loading={false} />);
    expect(screen.getByLabelText("1 minuto de estudo")).toBeTruthy();

    await view.rerender(<ProfileMetricsCard metrics={metricsOf({ studyMinutes: 119 })} loading={false} />);
    expect(screen.getByLabelText("1 hora de estudo")).toBeTruthy();
  });

  it("deixa número e rótulo quebrarem linha com o texto ampliado, sem encolher nem cortar (#418)", async () => {
    await render(<ProfileMetricsCard metrics={metricsOf({ streakDays: 2, studyMinutes: 123456789 * 60 })} loading={false} />);

    ["dias de sequência", "conquistas", "horas de estudo", "estrelas acesas", "123.456.789"].forEach((text) => {
      const element = screen.getByText(text);
      expect(element.props.allowFontScaling).toBe(true);
      expect(element.props.numberOfLines).toBeUndefined();
      expect(element.props.adjustsFontSizeToFit).toBeUndefined();
      expect(StyleSheet.flatten(element.props.style).height).toBeUndefined();
    });
  });

  it("acolhe somente quando todas as métricas são zero", async () => {
    await render(
      <ProfileMetricsCard metrics={metricsOf({ streakDays: 0, achievementsCount: 0, studyMinutes: 0, litStars: 0 })} loading={false} />,
    );

    expect(screen.getByText(/Sua jornada pode começar no seu ritmo/)).toBeTruthy();
    expect(screen.getByLabelText("0 dias de sequência")).toBeTruthy();
  });

  it("diferencia indisponibilidade de vazio e prioriza carregamento", async () => {
    const view = await render(<ProfileMetricsCard metrics={null} loading={false} />);
    expect(screen.getByText("Métricas indisponíveis no momento.")).toBeTruthy();
    expect(screen.queryByText(/Sua jornada pode começar/)).toBeNull();

    await view.rerender(<ProfileMetricsCard metrics={null} loading />);
    const skeleton = screen.getByLabelText("Carregando métricas do perfil");
    expect(skeleton.props.accessibilityState.busy).toBe(true);
    expect(screen.queryByText(/indisponíveis/)).toBeNull();
    expect(screen.queryByRole("header", { name: "Sua jornada" })).toBeNull();
  });

  it("com a fonte grande, mostra um quadro por linha para a unidade não partir (#418)", async () => {
    mockLargeText = true;
    await render(<ProfileMetricsCard metrics={metricsOf()} loading={false} />);

    expect(screen.getByLabelText("2 de 17 conquistas")).toHaveStyle({ flexBasis: "100%" });
  });

  it("com a fonte normal, mantém dois quadros por linha", async () => {
    await render(<ProfileMetricsCard metrics={metricsOf()} loading={false} />);

    expect(screen.getByLabelText("2 de 17 conquistas")).toHaveStyle({ flexBasis: "40%" });
  });
});
