import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ACHIEVEMENT_CATALOG, type AchievementProgress } from "@/model/entities/achievement";
import { LocalDate } from "@/model/entities/localDate";
import { AchievementsScreenContent, type AchievementsScreenContentProps } from "@/view/achievements-content";
import { ACHIEVEMENTS_COPY } from "@/view/achievementsCopy";
import { themes } from "@/view/theme/tokens";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };
const byId = (id: string) => ACHIEVEMENT_CATALOG.find((definition) => definition.id === id)!;

const items: AchievementProgress[] = [
  { definition: byId("first-task"), current: 1, unlocked: true, unlockedDate: LocalDate.parse("2026-12-01"), collected: 1 },
  { definition: byId("streak-7"), current: 5, unlocked: false, unlockedDate: null, collected: 0 },
  { definition: byId("night-owl"), current: 1, unlocked: true, unlockedDate: LocalDate.parse("2026-12-02"), collected: 0 },
];

const renderScreen = (overrides: Partial<AchievementsScreenContentProps> = {}) => {
  const props: AchievementsScreenContentProps = {
    loading: false,
    errorKey: null,
    items,
    secretsLeft: 4,
    query: "",
    highlightId: null,
    selected: null,
    balance: 7,
    pendingCount: 1,
    pendingStars: 2,
    collecting: null,
    lastCollect: null,
    returnTo: "settings",
    collect: jest.fn(async () => undefined),
    collectAll: jest.fn(async () => undefined),
    setQuery: jest.fn(),
    openDetail: jest.fn(),
    closeDetail: jest.fn(),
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

    expect(screen.getByLabelText("Primeira tarefa, desbloqueada em 01/12/2026. Vale 1 de poeira estelar")).toBeTruthy();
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

    const searchInput = screen.getByLabelText(ACHIEVEMENTS_COPY.search);
    expect(StyleSheet.flatten(searchInput.parent?.props.style).borderColor).toBe(
      themes.cosmic.color["border-control"],
    );
    await fireEvent.changeText(searchInput, "foco");
    expect(props.setQuery).toHaveBeenCalledWith("foco");
    expect(screen.getByText(ACHIEVEMENTS_COPY["noResults.title"])).toBeTruthy();
    expect(screen.queryByText(/conquistas secretas para descobrir/)).toBeNull();
  });

  it("mostra a falha com a opção de tentar de novo", async () => {
    const props = await renderScreen({ errorKey: "error.persistence", items: [] });

    expect(screen.getByText(ACHIEVEMENTS_COPY["error.persistence"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ACHIEVEMENTS_COPY["error.retry"] }));
    expect(props.reload).toHaveBeenCalledTimes(1);
  });

  it("#333: tocar numa conquista pede o detalhe dela", async () => {
    const props = await renderScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Primeira tarefa, desbloqueada em 01/12/2026. Vale 1 de poeira estelar" }));
    expect(props.openDetail).toHaveBeenCalledWith("first-task");
  });

  it("#333: o detalhe da alcançada mostra a medalha, o critério, a data e as estrelas coletadas", async () => {
    await renderScreen({ selected: items[0] });

    expect(screen.getByRole("header", { name: "Primeira tarefa" })).toBeTruthy();
    expect(screen.getAllByText(byId("first-task").criterion).length).toBeGreaterThan(0);
    expect(screen.getByText(ACHIEVEMENTS_COPY["detail.unlocked"])).toBeTruthy();
    expect(screen.getAllByText("1 de poeira estelar coletada").length).toBeGreaterThan(0);
  });

  it("ODS 1.4: a conquista com estrelas pendentes tem o botão Coletar, e o detalhe também", async () => {
    const props = await renderScreen({ selected: items[2] });

    const buttons = screen.getAllByRole("button", { name: "Coletar 2 de poeira estelar de Coruja do cosmos" });
    expect(buttons.length).toBe(2);
    await fireEvent.press(buttons[0]);
    expect(props.collect).toHaveBeenCalledWith("night-owl");
  });

  it("ODS 1.4: durante uma coleta, as outras coletas ficam desabilitadas", async () => {
    await renderScreen({ selected: items[2], collecting: "first-task" });

    for (const button of screen.getAllByRole("button", { name: "Coletar 2 de poeira estelar de Coruja do cosmos" })) {
      expect(button.props.accessibilityState.disabled).toBe(true);
    }
  });

  it("ODS 1.4: mostra o saldo no topo e o valor de cada conquista", async () => {
    await renderScreen();

    expect(screen.getByLabelText("Poeira estelar: 7")).toBeTruthy();
    expect(screen.getByLabelText(/Sequência de 7 dias, 5 de 7 dias.*Vale 2 de poeira estelar/)).toBeTruthy();
  });

  it("ODS 1.4: com mais de uma conquista pendente, oferece Coletar tudo", async () => {
    const props = await renderScreen({ pendingCount: 2, pendingStars: 3 });

    expect(screen.getByText("2 conquistas com 3 de poeira estelar para coletar")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Coletar tudo: 3 de poeira estelar de 2 conquistas" }));
    expect(props.collectAll).toHaveBeenCalledTimes(1);
  });

  it("ODS 1.4: anuncia o resultado da coleta ao leitor de tela", async () => {
    await renderScreen({ lastCollect: { target: "night-owl", amount: 2, balance: 9, key: 1 }, balance: 9 });

    expect(screen.getByText("+2 de poeira estelar coletada. Saldo: 9.")).toBeTruthy();
  });

  it("ODS 1.4: sem o saldo novo, o anúncio fica só com a quantidade", async () => {
    await renderScreen({ lastCollect: { target: "night-owl", amount: 2, balance: null, key: 1 }, balance: 7 });

    expect(screen.getByText("+2 de poeira estelar coletada.")).toBeTruthy();
  });

  it("#333: o detalhe da ainda não alcançada mostra o progresso e quanto falta, sem tom punitivo", async () => {
    await renderScreen({ selected: items[1] });

    expect(screen.getByText("Progresso: 5 de 7 dias")).toBeTruthy();
    expect(screen.getByText("Faltam 2 dias para esta conquista.")).toBeTruthy();
    expect(screen.queryByText(ACHIEVEMENTS_COPY["detail.unlocked"])).toBeNull();
  });

  it("#333: o ✕ fecha o detalhe", async () => {
    const props = await renderScreen({ selected: items[0] });
    await fireEvent.press(screen.getByRole("button", { name: ACHIEVEMENTS_COPY["detail.close"] }));
    expect(props.closeDetail).toHaveBeenCalledTimes(1);
  });

  it("#333: tocar no véu fecha o detalhe; tocar dentro do cartão não", async () => {
    const props = await renderScreen({ selected: items[0] });

    await fireEvent.press(screen.getByText(ACHIEVEMENTS_COPY["detail.unlocked"]));
    expect(props.closeDetail).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId("achievement-detail-scrim"));
    expect(props.closeDetail).toHaveBeenCalledTimes(1);
  });

  it("#333: depois que o detalhe fecha, o foco volta à conquista de origem", async () => {
    const focus = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent").mockImplementation(() => undefined);
    try {
      const props = await renderScreen({ selected: items[0] });
      expect(focus).not.toHaveBeenCalled();

      await screen.rerender(
        <SafeAreaProvider initialMetrics={metrics}>
          <AchievementsScreenContent {...props} selected={null} />
        </SafeAreaProvider>,
      );
      // O pedido espera o Modal terminar de fechar (motion.duration.medium).
      expect(focus).not.toHaveBeenCalled();
      await waitFor(() => expect(focus).toHaveBeenCalledWith(expect.anything(), "focus"));
    } finally {
      focus.mockRestore();
    }
  });

  it("volta às configurações pelo cabeçalho", async () => {
    const props = await renderScreen();
    await fireEvent.press(screen.getByRole("button", { name: ACHIEVEMENTS_COPY.backLabel }));
    expect(props.onReturn).toHaveBeenCalledTimes(1);
  });

  it("aberta pelo Início, o cabeçalho diz que volta ao início", async () => {
    await renderScreen({ returnTo: "home" });
    expect(screen.getByRole("button", { name: ACHIEVEMENTS_COPY.backLabelHome })).toBeTruthy();
  });
});
