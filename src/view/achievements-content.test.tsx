import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ACHIEVEMENT_CATALOG, type AchievementProgress } from "@/model/entities/achievement";
import { LocalDate } from "@/model/entities/localDate";
import { AchievementsScreenContent, type AchievementsScreenContentProps } from "@/view/achievements-content";
import { ACHIEVEMENTS_COPY } from "@/view/achievementsCopy";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };
const byId = (id: string) => ACHIEVEMENT_CATALOG.find((definition) => definition.id === id)!;

const items: AchievementProgress[] = [
  { definition: byId("first-task"), current: 1, unlocked: true, unlockedDate: LocalDate.parse("2026-12-01") },
  { definition: byId("streak-7"), current: 5, unlocked: false, unlockedDate: null },
  { definition: byId("night-owl"), current: 1, unlocked: true, unlockedDate: LocalDate.parse("2026-12-02") },
];

const renderScreen = (overrides: Partial<AchievementsScreenContentProps> = {}) => {
  const props: AchievementsScreenContentProps = {
    loading: false,
    errorKey: null,
    items,
    secretsLeft: 4,
    query: "",
    highlightId: null,
    setQuery: jest.fn(),
    reload: jest.fn(async () => undefined),
    onReturn: jest.fn(),
    ...overrides,
  };
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <AchievementsScreenContent {...props} />
    </SafeAreaProvider>,
  ).then(() => props);
};

describe("AchievementsScreenContent", () => {
  it("mostra alcançadas com a data e metas com o progresso, ambos no nome acessível", async () => {
    await renderScreen();

    expect(screen.getByLabelText("Primeira tarefa, desbloqueada em 01/12/2026")).toBeTruthy();
    expect(screen.getByText("Desbloqueada em 01/12/2026")).toBeTruthy();
    expect(screen.getByText("5 de 7 dias")).toBeTruthy();
    expect(screen.getByLabelText(/Sequência de 7 dias, 5 de 7 dias/)).toBeTruthy();
  });

  it("D13: marca as secretas descobertas e avisa quantas faltam", async () => {
    await renderScreen();

    expect(screen.getByText(ACHIEVEMENTS_COPY.secret)).toBeTruthy();
    expect(screen.getByText(/Ainda há 4 conquistas secretas para descobrir/)).toBeTruthy();
  });

  it("busca pelo campo e, sem resultado, mostra o estado vazio sem o aviso das secretas", async () => {
    const props = await renderScreen({ query: "xadrez", items: [] });

    fireEvent.changeText(screen.getByLabelText(ACHIEVEMENTS_COPY.search), "foco");
    expect(props.setQuery).toHaveBeenCalledWith("foco");
    expect(screen.getByText(ACHIEVEMENTS_COPY["noResults.title"])).toBeTruthy();
    expect(screen.queryByText(/conquistas secretas para descobrir/)).toBeNull();
  });

  it("mostra a falha com a opção de tentar de novo", async () => {
    const props = await renderScreen({ errorKey: "error.persistence", items: [] });

    expect(screen.getByText(ACHIEVEMENTS_COPY["error.persistence"])).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: ACHIEVEMENTS_COPY["error.retry"] }));
    expect(props.reload).toHaveBeenCalledTimes(1);
  });

  it("volta ao perfil pelo cabeçalho", async () => {
    const props = await renderScreen();
    fireEvent.press(screen.getByRole("button", { name: ACHIEVEMENTS_COPY.backLabel }));
    expect(props.onReturn).toHaveBeenCalledTimes(1);
  });
});
