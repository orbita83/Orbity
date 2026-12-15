import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LocalDate } from "@/model/entities/localDate";
import type { HomeSummary } from "@/model/entities/homeSummary";
import { buildStreakWeek } from "@/model/entities/streak";
import { HOME_COPY, PUNITIVE_TERMS, formatCopy } from "@/view/homeCopy";
import { HomeScreenContent, type HomeScreenContentProps } from "@/view/index-content";
import type { HomeTodayItem } from "@/viewmodel/useHomeViewModel";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 760 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };
const today = LocalDate.parse("2026-12-03");

const emptySummary: HomeSummary = {
  streak: { currentDays: 0, lastActiveDate: null, asOf: today },
  progress: { completed: 0, total: 0, ratio: null },
  focus: { canStart: false, reason: "no-targets", durations: [5, 10, 15, 20, 25, 30], defaultDuration: 15 },
  week: buildStreakWeek([], today),
  localNow: "2026-12-03T09:00:00",
};

const activeSummary: HomeSummary = {
  streak: { currentDays: 2, lastActiveDate: today, asOf: today },
  progress: { completed: 1, total: 4, ratio: 0.25 },
  focus: {
    canStart: true,
    reason: null,
    durations: [5, 10, 15, 20, 25, 30],
    defaultDuration: 15,
    lastSession: { targetTitle: "Revisar SOLID", focusedMinutes: 25, completedCycles: 1, endedAt: "" },
  },
  stars: { total: 3, earnedToday: true },
  week: buildStreakWeek([today, today.addDays(-1)], today),
  localNow: "2026-12-03T15:00:00",
};

const propsWith = (overrides: Partial<HomeScreenContentProps> = {}): HomeScreenContentProps => ({
  status: "ready",
  error: null,
  summary: emptySummary,
  reduceMotion: true,
  onRetry: jest.fn(),
  ...overrides,
});

const renderContent = (props: HomeScreenContentProps) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <HomeScreenContent {...props} />
    </SafeAreaProvider>,
  );

// Inclui textos visíveis e nomes acessíveis da árvore renderizada.
const allText = () => JSON.stringify(screen.toJSON());

describe("HomeScreenContent (ODS 1.4)", () => {
  it("CUJ 1: estado vazio mostra 0 dias, o convite, 0 de 0 e o foco bloqueado com o motivo", async () => {
    await renderContent(propsWith());

    expect(screen.getByText("0")).toBeTruthy();
    // ODS 1.4 (revisto em 04/12/2026): o convite de 0 dias fica só no nome acessível do card.
    expect(screen.queryByText(HOME_COPY["streak.empty"])).toBeNull();
    expect(screen.getByLabelText(new RegExp(HOME_COPY["streak.empty"]))).toBeTruthy();
    expect(screen.getByText(formatCopy("progress.count", { completed: 0, total: 0 }))).toBeTruthy();
    expect(screen.getByText(HOME_COPY["progress.unit"])).toBeTruthy();
    expect(screen.getByText(HOME_COPY["progress.empty"])).toBeTruthy();

    const start = screen.getByRole("button", { name: HOME_COPY["focus.start"] });
    expect(start.props.accessibilityState.disabled).toBe(true);
    expect(start.props.accessibilityHint).toBe(HOME_COPY["focus.blocked"]);
    expect(screen.getByText(HOME_COPY["focus.blocked"])).toBeTruthy();
    expect(screen.getByText(HOME_COPY["today.empty"])).toBeTruthy();
  });

  it("cabeçalho: data, saudação pelo horário e Configurações ativo quando onOpenSettings existe", async () => {
    const onOpenSettings = jest.fn();
    const view = await renderContent(propsWith({ name: "Ana", onOpenSettings }));

    expect(screen.getByText("Quinta-feira, 3 de dezembro")).toBeTruthy();
    expect(screen.getByRole("header", { name: "Bom dia, Ana" })).toBeTruthy();
    const settings = screen.getByRole("button", { name: HOME_COPY.settings });
    expect(settings.props.accessibilityState.disabled).toBe(false);
    await fireEvent.press(settings);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <HomeScreenContent {...propsWith({ onOpenSettings: undefined })} />
      </SafeAreaProvider>,
    );
    expect(screen.getByRole("button", { name: HOME_COPY.settings }).props.accessibilityState.disabled).toBe(true);
  });

  it("sequência: o card lê os dias, a semana, o dia de hoje e o progresso do dia num só rótulo (#380)", async () => {
    await renderContent(propsWith({ summary: activeSummary }));

    expect(
      screen.getByLabelText(
        new RegExp(
          "^2 dias de sequência\\. Sua semana: estudou quarta e quinta\\. Hoje é quinta\\. " +
            "Seu progresso: 1 de 4 atividades concluídas\\.",
        ),
      ),
    ).toBeTruthy();
  });

  it("semana: dias com três letras e hoje marcado com o rótulo \"Hoje\" (#380)", async () => {
    await renderContent(propsWith({ summary: activeSummary }));

    for (const day of ["Seg", "Ter", "Qua", "Sex", "Sáb", "Dom"]) expect(screen.getByText(day)).toBeTruthy();
    expect(screen.getByText(HOME_COPY["streak.today"])).toBeTruthy();
    // Hoje é quinta: "Qui" dá lugar a "Hoje".
    expect(screen.queryByText("Qui")).toBeNull();
  });

  it("ordem: \"Para hoje\" vem logo depois do resumo, antes do Modo Foco e dos atalhos (#380)", async () => {
    await renderContent(propsWith({ summary: activeSummary }));

    const text = allText();
    const position = (value: string) => text.indexOf(value);
    expect(position(HOME_COPY["streak.today"])).toBeLessThan(position(HOME_COPY["today.title"]));
    expect(position(HOME_COPY["today.title"])).toBeLessThan(position(HOME_COPY["focus.title"]));
    expect(position(HOME_COPY["focus.title"])).toBeLessThan(position(HOME_COPY["achievements.unit"]));
  });

  it("atalhos: saldo abre o Cosmos e o troféu abre Conquistas, com o contexto no rótulo", async () => {
    const onOpenCosmos = jest.fn();
    const onOpenAchievements = jest.fn();
    await renderContent(
      propsWith({
        summary: activeSummary,
        balance: 12,
        constellation: { name: "Lyra", lit: 3, total: 5, planetName: "Aurora" },
        achievements: { unlocked: 2, total: 20, next: null, pendingStars: 0 },
        onOpenCosmos,
        onOpenAchievements,
      }),
    );

    const coin = screen.getByRole("button", {
      name: "Poeira estelar: 12. Lyra: 3 de 5 estrelas acesas para liberar Aurora. Abrir Cosmos",
    });
    expect(screen.getByText("Lyra 3/5")).toBeTruthy();
    // #435: o número conta moedas, com o nome "Poeira estelar", e não estrelas.
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByText("Poeira estelar")).toBeTruthy();
    expect(screen.queryByText("estrelas")).toBeNull();
    await fireEvent.press(coin);
    expect(onOpenCosmos).toHaveBeenCalledTimes(1);

    const trophy = screen.getByRole("button", { name: /^Conquistas: 2 de 20 alcançadas/ });
    expect(screen.getByText("2/20")).toBeTruthy();
    await fireEvent.press(trophy);
    expect(onOpenAchievements).toHaveBeenCalledTimes(1);
  });

  it.each([
    [0, null, "Conquistas: 2 de 20 alcançadas. Todas alcançadas. Abrir conquistas"],
    [1, "+1", "Conquistas: 2 de 20 alcançadas. 1 de poeira estelar para coletar. Todas alcançadas. Abrir conquistas"],
    [5, "+5", "Conquistas: 2 de 20 alcançadas. 5 de poeira estelar para coletar. Todas alcançadas. Abrir conquistas"],
  ])("#435: com %i moedas a resgatar, o selo do troféu mostra %s", async (pendingStars, badge, name) => {
    await renderContent(
      propsWith({
        summary: activeSummary,
        achievements: { unlocked: 2, total: 20, next: null, pendingStars },
        onOpenAchievements: jest.fn(),
      }),
    );

    expect(screen.getByRole("button", { name })).toBeTruthy();
    if (badge) expect(screen.getByText(badge)).toBeTruthy();
    else expect(screen.queryByTestId("home-pending-stars")).toBeNull();
  });

  it("#435: o risco de \"Para hoje\" aparece e some na hora, sem reabrir a tela", async () => {
    const item: HomeTodayItem = { id: "t1", kind: "task", title: "Ler capítulo 3", done: false };
    const tree = (done: boolean) => (
      <SafeAreaProvider initialMetrics={metrics}>
        <HomeScreenContent {...propsWith({ summary: activeSummary, todayItems: [{ ...item, done }] })} />
      </SafeAreaProvider>
    );
    const strikes = () => screen.queryAllByTestId("strike-line", { includeHiddenElements: true });
    const view = await render(tree(false));
    await fireEvent(screen.getByText("Ler capítulo 3"), "textLayout", {
      nativeEvent: { lines: [{ x: 0, y: 0, width: 120, height: 24 }] },
    });
    expect(strikes()).toHaveLength(0);

    await view.rerender(tree(true));
    expect(strikes()).toHaveLength(1);

    await view.rerender(tree(false));
    expect(strikes()).toHaveLength(0);
  });

  it("progresso e foco: porcentagem em texto, estrela do dia e última sessão", async () => {
    const onStartFocus = jest.fn();
    await renderContent(propsWith({ summary: activeSummary, onStartFocus }));

    // O número do anel é decorativo (fica no rótulo do card); a busca inclui os ocultos ao leitor de tela.
    expect(screen.getByText("25%", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText(HOME_COPY["progress.starEarnedToday"])).toBeTruthy();
    expect(screen.getByText('Última sessão: 25 min em "Revisar SOLID"')).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: HOME_COPY["focus.start"] }));
    expect(onStartFocus).toHaveBeenCalledTimes(1);
  });

  it("#538: com a sessão ativa, o card oferece Retomar foco", async () => {
    const onStartFocus = jest.fn();
    const summary: HomeSummary = {
      ...activeSummary,
      focus: {
        ...activeSummary.focus,
        activeSession: { id: "f1", targetTitle: "Física", phase: "focus", status: "paused", cycleCompleted: false },
      },
    };
    await renderContent(propsWith({ summary, onStartFocus }));

    expect(screen.getByText(formatCopy("focus.activeDescription", { title: "Física" }))).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: HOME_COPY["focus.resume"] }));
    expect(onStartFocus).toHaveBeenCalledTimes(1);
  });

  it("#538: com o ciclo de foco concluído, o card mostra a conclusão e oferece seguir para a pausa", async () => {
    const onStartFocus = jest.fn();
    const summary: HomeSummary = {
      ...activeSummary,
      focus: {
        ...activeSummary.focus,
        activeSession: { id: "f1", targetTitle: "Física", phase: "focus", status: "running", cycleCompleted: true },
      },
    };
    await renderContent(propsWith({ summary, onStartFocus }));

    expect(screen.getByText(formatCopy("focus.cycleCompletedDescription", { title: "Física" }))).toBeTruthy();
    expect(screen.queryByText(formatCopy("focus.activeDescription", { title: "Física" }))).toBeNull();
    expect(screen.queryByRole("button", { name: HOME_COPY["focus.resume"] })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: HOME_COPY["focus.toBreak"] }));
    expect(onStartFocus).toHaveBeenCalledTimes(1);
  });

  it("#538: com a pausa concluída, o card oferece seguir para o próximo foco", async () => {
    const summary: HomeSummary = {
      ...activeSummary,
      focus: {
        ...activeSummary.focus,
        activeSession: { id: "f1", targetTitle: "Física", phase: "short-break", status: "running", cycleCompleted: true },
      },
    };
    await renderContent(propsWith({ summary, onStartFocus: jest.fn() }));

    expect(screen.getByRole("button", { name: HOME_COPY["focus.toNextFocus"] })).toBeTruthy();
  });

  it("Para hoje: concluir pelo círculo e Ver tarefas abre Tarefas", async () => {
    const items: HomeTodayItem[] = [
      { id: "t1", kind: "task", title: "Lista de cálculo", done: false, categoryIcon: "mathematics", timeRange: "14:00" },
      { id: "r1", kind: "routine", title: "Manhã", done: true, taskCount: 1 },
    ];
    const onToggleTodayItem = jest.fn();
    const onOpenTasks = jest.fn();
    await renderContent(propsWith({ summary: activeSummary, todayItems: items, onToggleTodayItem, onOpenTasks }));

    expect(screen.getByText("Tarefa · 14:00")).toBeTruthy();
    expect(screen.getByText("Rotina · 1 tarefa")).toBeTruthy();
    await fireEvent.press(screen.getByRole("checkbox", { name: "Concluir Lista de cálculo" }));
    expect(onToggleTodayItem).toHaveBeenCalledWith(items[0]);
    expect(screen.getByRole("checkbox", { name: "Desmarcar Manhã" }).props.accessibilityState.checked).toBe(true);

    await fireEvent.press(screen.getByRole("link", { name: HOME_COPY["today.seeAllLabel"] }));
    expect(onOpenTasks).toHaveBeenCalledTimes(1);
  });

  it("#402: o resto da linha de Para hoje é um botão à parte que abre o detalhe", async () => {
    const items: HomeTodayItem[] = [
      { id: "t1", kind: "task", title: "Lista de cálculo", done: false, timeRange: "14:00" },
      { id: "r1", kind: "routine", title: "Manhã", done: false, taskCount: 2 },
    ];
    const onToggleTodayItem = jest.fn();
    const onOpenTodayItem = jest.fn();
    await renderContent(propsWith({ summary: activeSummary, todayItems: items, onToggleTodayItem, onOpenTodayItem }));

    const task = screen.getByRole("button", { name: "Lista de cálculo, Tarefa · 14:00" });
    expect(task.props.accessibilityHint).toBe(HOME_COPY["today.openTaskHint"]);
    await fireEvent.press(task);
    expect(onOpenTodayItem).toHaveBeenCalledWith(items[0]);
    expect(onToggleTodayItem).not.toHaveBeenCalled();

    const routine = screen.getByRole("button", { name: "Manhã, Rotina · 2 tarefas" });
    expect(routine.props.accessibilityHint).toBe(HOME_COPY["today.openRoutineHint"]);
    await fireEvent.press(routine);
    expect(onOpenTodayItem).toHaveBeenLastCalledWith(items[1]);
  });

  it("#402: o link de Para hoje diz para onde leva", () => {
    expect(HOME_COPY["today.seeAll"]).toBe("Ver tarefas");
    expect(HOME_COPY["today.seeAllLabel"].startsWith(HOME_COPY["today.seeAll"])).toBe(true);
  });

  it("ODS 1.4, passo 7: o aviso da estrela do dia aparece só depois do ganho", async () => {
    const view = await renderContent(propsWith());
    expect(screen.queryByText(HOME_COPY["starEarned.notice"])).toBeNull();

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <HomeScreenContent {...propsWith({ starCelebration: 1 })} />
      </SafeAreaProvider>,
    );
    expect(screen.getByRole("alert", { name: HOME_COPY["starEarned.notice"] })).toBeTruthy();
  });

  it("NIE-9: quando um toque em \"Para hoje\" não é salvo, o aviso oferece tentar de novo", async () => {
    const onRetryToggle = jest.fn();
    const view = await renderContent(propsWith());
    expect(screen.queryByText(HOME_COPY["error.toggle"])).toBeNull();

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <HomeScreenContent {...propsWith({ toggleFailed: true, onRetryToggle })} />
      </SafeAreaProvider>,
    );
    expect(screen.getByText(HOME_COPY["error.toggle"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: HOME_COPY["error.retry"] }));
    expect(onRetryToggle).toHaveBeenCalledTimes(1);
  });

  it("CUJ 4: carregando mostra esqueleto acessível", async () => {
    await renderContent(propsWith({ status: "loading", summary: null }));

    expect(screen.getByLabelText(HOME_COPY.loading)).toBeTruthy();
  });

  it("CUJ 4: erro com nova tentativa mostra a mensagem e o botão, sem o número", async () => {
    const onRetry = jest.fn();
    await renderContent(
      propsWith({ status: "error", summary: null, error: { messageKey: "error.persistence", retryable: true }, onRetry }),
    );

    expect(screen.getByText(HOME_COPY["error.persistence"])).toBeTruthy();
    expect(screen.queryByText("0")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: HOME_COPY["error.retry"] }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("CUJ 4: erro de versão do banco mostra a mensagem, sem botão", async () => {
    await renderContent(
      propsWith({ status: "error", summary: null, error: { messageKey: "error.schema", retryable: false } }),
    );

    expect(screen.getByText(HOME_COPY["error.schema"])).toBeTruthy();
    expect(screen.queryByRole("button", { name: HOME_COPY["error.retry"] })).toBeNull();
  });

  it("RNF-0002: nenhum texto na tela tem termo punitivo", async () => {
    await renderContent(propsWith({ summary: activeSummary }));
    const text = allText().toLocaleLowerCase("pt-BR");
    for (const term of PUNITIVE_TERMS) expect(text).not.toContain(term);
  });

  it("WCAG 1.3.4: em paisagem, o conteúdo respeita a área segura horizontal", async () => {
    const landscapeMetrics = {
      frame: { x: 0, y: 0, width: 844, height: 310 },
      insets: { top: 24, bottom: 0, left: 44, right: 44 },
    };

    await render(
      <SafeAreaProvider initialMetrics={landscapeMetrics}>
        <HomeScreenContent {...propsWith({ onOpenSettings: jest.fn() })} />
      </SafeAreaProvider>,
    );

    const scroll = screen.getByTestId("home-scroll");
    const style = StyleSheet.flatten(scroll.props.contentContainerStyle);
    expect(style.paddingLeft).toBe(16 + 44);
    expect(style.paddingRight).toBe(16 + 44);
    expect(screen.getByRole("button", { name: HOME_COPY.settings })).toBeTruthy();
  });
});
