import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Animated, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { OnboardingScreenContent, type OnboardingScreenContentProps } from "@/view/onboarding-content";
import { constellations } from "@/model/entities/cosmos";
import { FOCUS_DURATIONS, focusStarsPerBlock } from "@/model/entities/focusDuration";
import { focusBlockReward, formatWeekSummary, ONBOARDING_COPY, ONBOARDING_STEPS } from "@/view/onboardingCopy";
import { PUNITIVE_TERMS } from "@/view/homeCopy";
import { themes } from "@/view/theme/tokens";

const theme = themes.cosmic;

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };

const renderContent = async (overrides: Partial<OnboardingScreenContentProps> = {}) => {
  const props: OnboardingScreenContentProps = {
    step: 1,
    totalSteps: 4,
    isLastStep: false,
    reduceMotion: true,
    onNext: jest.fn(),
    onBack: jest.fn(),
    onSkip: jest.fn(),
    ...overrides,
  };
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <OnboardingScreenContent {...props} />
    </SafeAreaProvider>,
  );
  return props;
};

describe("OnboardingScreenContent", () => {
  it.each([1, 2, 3, 4])("mostra título, texto e posição do passo %i", async (step) => {
    await renderContent({ step, isLastStep: step === 4 });
    const copy = ONBOARDING_STEPS[step - 1];

    // O título anuncia a posição junto, já que é ele que recebe o foco ao trocar de passo.
    expect(screen.getByRole("header", { name: `Passo ${step} de 4: ${copy.title}` })).toBeTruthy();
    expect(screen.getByText(copy.body)).toBeTruthy();
    expect(screen.getByText(`Passo ${step} de 4`, { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: `Passo ${step} de 4` })).toBeTruthy();
  });

  it("não anima a primeira entrada e só desliza quando o passo muda", async () => {
    const timing = jest.spyOn(Animated, "timing");
    const props = { step: 1, totalSteps: 4, isLastStep: false, reduceMotion: false, onNext: jest.fn(), onBack: jest.fn(), onSkip: jest.fn() };
    const view = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <OnboardingScreenContent {...props} />
      </SafeAreaProvider>,
    );

    // Só a troca de passo desliza (300 ms); os loops das demonstrações têm outra duração.
    const slides = () => timing.mock.calls.filter(([, config]) => config.duration === theme.motion.durationMedium).length;
    expect(slides()).toBe(0);

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <OnboardingScreenContent {...props} step={2} />
      </SafeAreaProvider>,
    );

    expect(slides()).toBe(1);
    timing.mockRestore();
  });

  it("leva o foco do leitor de tela ao título quando o passo muda", async () => {
    const send = jest.spyOn(AccessibilityInfo, "sendAccessibilityEvent").mockImplementation(() => undefined);
    const props = { step: 1, totalSteps: 4, isLastStep: false, reduceMotion: true, onNext: jest.fn(), onBack: jest.fn(), onSkip: jest.fn() };
    const view = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <OnboardingScreenContent {...props} />
      </SafeAreaProvider>,
    );
    expect(send).not.toHaveBeenCalled();

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <OnboardingScreenContent {...props} step={2} />
      </SafeAreaProvider>,
    );

    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][1]).toBe("focus");
    send.mockRestore();
  });

  it("lê a demonstração do passo 1 como uma imagem com resumo", async () => {
    await renderContent({ step: 1 });

    expect(screen.getByRole("image", { name: ONBOARDING_COPY.universe.summary })).toBeTruthy();
  });

  it.each([2, 3, 4])("deixa o passo %i sem imagem única, para cada controle ter o seu papel e nome", async (step) => {
    await renderContent({ step, isLastStep: step === 4 });

    expect(screen.queryByRole("image", { name: ONBOARDING_COPY.universe.summary })).toBeNull();
  });

  describe("passo 2: concluir", () => {
    const first = ONBOARDING_COPY.conclude.tasks[0].title;
    const second = ONBOARDING_COPY.conclude.tasks[1].title;
    const complete = (title: string) => screen.getByRole("checkbox", { name: `Concluir ${title}` });

    it("começa sem estudo hoje, com a sequência e o saldo de partida", async () => {
      await renderContent({ step: 2 });

      expect(screen.getByLabelText("2 dias seguidos")).toBeTruthy();
      expect(screen.getByLabelText("Poeira estelar: 12")).toBeTruthy();
      expect(screen.getByLabelText(formatWeekSummary(false))).toBeTruthy();
    });

    it("a primeira conclusão do dia acende hoje e rende 1 de poeira estelar", async () => {
      await renderContent({ step: 2 });

      await fireEvent.press(complete(first));

      expect(complete(first)).toBeChecked();
      expect(screen.getByLabelText("3 dias seguidos. Você ganhou 1 de poeira estelar hoje.")).toBeTruthy();
      expect(screen.getByLabelText("Poeira estelar: 13")).toBeTruthy();
      expect(screen.getByLabelText(formatWeekSummary(true))).toBeTruthy();
    });

    it("anuncia a sequência, o ganho e o saldo em regiões ativas já montadas antes da mudança (WCAG 4.1.3)", async () => {
      await renderContent({ step: 2 });
      // As regiões existem antes da conclusão, para o leitor de tela anunciar a mudança de texto delas.
      const streak = screen.getByLabelText("2 dias seguidos");
      const balance = screen.getByLabelText("Poeira estelar: 12");
      expect(streak.props.accessibilityLiveRegion).toBe("polite");
      expect(balance.props.accessibilityLiveRegion).toBe("polite");

      await fireEvent.press(complete(first));

      expect(screen.getByLabelText("3 dias seguidos. Você ganhou 1 de poeira estelar hoje.").props.accessibilityLiveRegion).toBe("polite");
      expect(screen.getByLabelText("Poeira estelar: 13").props.accessibilityLiveRegion).toBe("polite");
    });

    it("a segunda conclusão só marca a tarefa, sem render de novo, e desmarcar tudo desfaz o exemplo", async () => {
      await renderContent({ step: 2 });

      await fireEvent.press(complete(first));
      await fireEvent.press(complete(second));
      expect(screen.getByLabelText("3 dias seguidos. Você ganhou 1 de poeira estelar hoje.")).toBeTruthy();
      expect(screen.getByLabelText("Poeira estelar: 13")).toBeTruthy();

      await fireEvent.press(complete(first));
      await fireEvent.press(complete(second));
      expect(screen.getByLabelText("2 dias seguidos")).toBeTruthy();
      expect(screen.getByLabelText("Poeira estelar: 12")).toBeTruthy();
    });

    it("resume a semana por extenso, com os dias estudados", () => {
      expect(formatWeekSummary(false)).toBe("Sequência de 2 dias, com segunda e terça estudados. Hoje é quarta.");
      expect(formatWeekSummary(true)).toBe("Sequência de 3 dias, com segunda, terça e quarta estudados. Hoje é quarta.");
    });
  });

  describe("passo 3: foco", () => {
    it("começa em 15 minutos e mostra a poeira estelar do bloco", async () => {
      await renderContent({ step: 3 });

      expect(screen.getByText("15")).toBeTruthy();
      expect(screen.getByLabelText("2 de poeira estelar")).toBeTruthy();
    });

    it("muda os minutos pelas durações do app e recalcula a poeira estelar", async () => {
      await renderContent({ step: 3 });

      await fireEvent.press(screen.getByRole("button", { name: ONBOARDING_COPY.focus.increase }));
      await fireEvent.press(screen.getByRole("button", { name: ONBOARDING_COPY.focus.increase }));
      expect(screen.getByText("25")).toBeTruthy();
      expect(screen.getByLabelText("3 de poeira estelar")).toBeTruthy();

      await fireEvent.press(screen.getByRole("button", { name: ONBOARDING_COPY.focus.decrease }));
      expect(screen.getByText("20")).toBeTruthy();
    });

    it("desabilita o menos na menor duração e o mais na maior", async () => {
      await renderContent({ step: 3 });
      const less = ONBOARDING_COPY.focus.decrease;
      const more = ONBOARDING_COPY.focus.increase;

      for (let index = 0; index < FOCUS_DURATIONS.length; index += 1) await fireEvent.press(screen.getByRole("button", { name: less }));
      expect(screen.getByText("5")).toBeTruthy();
      expect(screen.getByRole("button", { name: less })).toBeDisabled();

      for (let index = 0; index < FOCUS_DURATIONS.length; index += 1) {
        const button = screen.getByRole("button", { name: more });
        if (button.props.accessibilityState?.disabled) break;
        await fireEvent.press(button);
      }
      expect(screen.getByText("45")).toBeTruthy();
      expect(screen.getByLabelText("5 de poeira estelar")).toBeTruthy();
      expect(screen.getByRole("button", { name: more })).toBeDisabled();
    });

    it("anuncia a poeira estelar do bloco em região ativa já montada antes de a duração mudar (WCAG 4.1.3)", async () => {
      await renderContent({ step: 3 });

      expect(screen.getByLabelText("2 de poeira estelar").props.accessibilityLiveRegion).toBe("polite");
      await fireEvent.press(screen.getByRole("button", { name: ONBOARDING_COPY.focus.increase }));
      expect(screen.getByLabelText("2 de poeira estelar").props.accessibilityLiveRegion).toBe("polite");
    });

    it("usa as mesmas durações e a mesma conta de poeira estelar do Modo Foco", () => {
      expect([...ONBOARDING_COPY.focus.durations]).toEqual([...FOCUS_DURATIONS]);
      for (const minutes of FOCUS_DURATIONS) expect(focusBlockReward(minutes)).toBe(focusStarsPerBlock(minutes));
    });
  });

  describe("passo 4: revelar", () => {
    const lightSheliak = () => screen.getByRole("button", { name: "Acender Sheliak por 4 de poeira estelar" });
    const lightSulafat = () => screen.getByRole("button", { name: "Acender Sulafat por 5 de poeira estelar" });

    it("começa com três estrelas acesas e duas por acender, com preço", async () => {
      await renderContent({ step: 4, isLastStep: true });
      await fireEvent(screen.getByTestId("onboarding-reveal-map"), "layout", { nativeEvent: { layout: { width: 300, height: 260, x: 0, y: 0 } } });

      expect(screen.getByLabelText("Poeira estelar: 13")).toBeTruthy();
      expect(screen.getByLabelText("Vega acesa")).toBeTruthy();
      expect(lightSheliak()).toBeTruthy();
      expect(lightSulafat()).toBeTruthy();
    });

    it("gasta o preço de cada estrela e, completa, revela o planeta com o bônus", async () => {
      await renderContent({ step: 4, isLastStep: true });
      await fireEvent(screen.getByTestId("onboarding-reveal-map"), "layout", { nativeEvent: { layout: { width: 300, height: 260, x: 0, y: 0 } } });

      await fireEvent.press(lightSheliak());
      expect(screen.getByLabelText("Poeira estelar: 9")).toBeTruthy();
      expect(screen.getByLabelText("Sheliak acesa")).toBeTruthy();
      expect(screen.queryByRole("image", { name: ONBOARDING_COPY.reveal.planet })).toBeNull();

      await fireEvent.press(lightSulafat());
      expect(screen.getByLabelText("Poeira estelar: 8")).toBeTruthy();
      expect(screen.getByRole("image", { name: ONBOARDING_COPY.reveal.planet })).toBeTruthy();
      expect(screen.getByText("Cristais de Lyra revelado!")).toBeTruthy();
    });

    it("mantém o mesmo botão ao acender, desabilitado, para o foco do leitor de tela não se perder", async () => {
      await renderContent({ step: 4, isLastStep: true });
      await fireEvent(screen.getByTestId("onboarding-reveal-map"), "layout", { nativeEvent: { layout: { width: 300, height: 260, x: 0, y: 0 } } });

      expect(screen.getByRole("button", { name: "Vega acesa" })).toBeDisabled();
      await fireEvent.press(lightSheliak());

      expect(screen.getByRole("button", { name: "Sheliak acesa" })).toBeDisabled();
      expect(screen.getByLabelText("Poeira estelar: 9").props.accessibilityLiveRegion).toBe("polite");
    });

    it.each([272, 312, 420])("deixa 56 dp entre os centros de Sheliak e Sulafat com o mapa de %i dp, para os alvos de 48 dp terem 8 dp de respiro", async (width) => {
      await renderContent({ step: 4, isLastStep: true });
      await fireEvent(screen.getByTestId("onboarding-reveal-map"), "layout", { nativeEvent: { layout: { width, height: 200, x: 0, y: 0 } } });
      const top = (name: string) =>
        StyleSheet.flatten(screen.getByRole("button", { name }).props.style as StyleProp<ViewStyle>)?.top as number;

      expect(top("Acender Sheliak por 4 de poeira estelar") - top("Acender Sulafat por 5 de poeira estelar")).toBeGreaterThanOrEqual(56);
    });

    it("usa a constelação Lyra do Cosmos: estrelas, preços, posições, ligações e bônus", () => {
      const lyra = constellations.find((item) => item.id === "lyra");
      expect(lyra).toBeDefined();
      expect(ONBOARDING_COPY.reveal.stars.map(({ name, cost, x, y }) => ({ name, cost, x, y }))).toEqual(
        lyra?.stars.map(({ name, cost, x, y }) => ({ name, cost, x, y })),
      );
      expect(ONBOARDING_COPY.reveal.edges).toEqual(lyra?.edges);
      expect(ONBOARDING_COPY.reveal.bonus).toBe(lyra?.bonus);
    });
  });

  it("não anima nada sozinho no passo 1 com movimento reduzido", async () => {
    const loop = jest.spyOn(Animated, "loop");
    await renderContent({ step: 1, reduceMotion: true });

    expect(loop).not.toHaveBeenCalled();
    loop.mockRestore();
  });

  it("avança pelo botão Próximo", async () => {
    const props = await renderContent();

    await fireEvent.press(screen.getByRole("button", { name: ONBOARDING_COPY.next }));

    expect(props.onNext).toHaveBeenCalledTimes(1);
  });

  it("não mostra Voltar no primeiro passo e volta pelo botão nos demais", async () => {
    await renderContent({ step: 1 });
    expect(screen.queryByRole("button", { name: ONBOARDING_COPY.back })).toBeNull();
  });

  it("volta um passo pelo botão Voltar", async () => {
    const props = await renderContent({ step: 3 });

    await fireEvent.press(screen.getByRole("button", { name: ONBOARDING_COPY.back }));

    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it("troca o rótulo para Começar no último passo", async () => {
    await renderContent({ step: 4, isLastStep: true });

    expect(screen.getByRole("button", { name: ONBOARDING_COPY.start })).toBeTruthy();
    expect(screen.queryByRole("button", { name: ONBOARDING_COPY.next })).toBeNull();
  });

  it("permite pular em qualquer passo pelo botão Pular, com nome acessível que começa pelo texto visível", async () => {
    const props = await renderContent({ step: 2 });

    expect(screen.getByText(ONBOARDING_COPY.skipText)).toBeTruthy();
    expect(ONBOARDING_COPY.skip.startsWith(ONBOARDING_COPY.skipText)).toBe(true);
    await fireEvent.press(screen.getByRole("button", { name: ONBOARDING_COPY.skip }));

    expect(props.onSkip).toHaveBeenCalledTimes(1);
  });

  it("não usa termos punitivos", () => {
    const texts = [...ONBOARDING_STEPS.flatMap((step) => [step.title, step.body]), formatWeekSummary(true)]
      .join(" ")
      .toLowerCase();

    PUNITIVE_TERMS.forEach((term) => expect(texts).not.toContain(term.toLowerCase()));
  });

  it("aplica a área segura horizontal em paisagem no container da tela (issue #414)", async () => {
    const landscapeMetrics = {
      frame: { x: 0, y: 0, width: 844, height: 390 },
      insets: { top: 0, bottom: 20, left: 44, right: 44 },
    };
    await render(
      <SafeAreaProvider initialMetrics={landscapeMetrics}>
        <OnboardingScreenContent
          step={1}
          totalSteps={4}
          isLastStep={false}
          reduceMotion
          onNext={jest.fn()}
          onBack={jest.fn()}
          onSkip={jest.fn()}
        />
      </SafeAreaProvider>,
    );

    const tree = screen.toJSON() as { children?: { props?: { style?: StyleProp<ViewStyle> } }[] };
    const screenNode = tree.children?.[0];
    const screenStyle = StyleSheet.flatten(screenNode?.props?.style);
    expect(screenStyle?.paddingLeft).toBe(44);
    expect(screenStyle?.paddingRight).toBe(44);
  });

  it("não fixa a altura da demonstração dos passos com texto, para a fonte ampliada (issue #414)", async () => {
    await renderContent({ step: 2 });

    const week = screen.getByLabelText(formatWeekSummary(false));
    const weekStyle = StyleSheet.flatten(week.props.style as StyleProp<ViewStyle>);
    expect(weekStyle?.flexDirection).toBe("row");
    expect(weekStyle?.height).toBeUndefined();
    expect(weekStyle?.position).toBeUndefined();

    for (const day of new Set(ONBOARDING_COPY.conclude.weekdays)) {
      const expected = ONBOARDING_COPY.conclude.weekdays.filter((item) => item === day).length;
      expect(screen.getAllByText(day, { includeHiddenElements: true })).toHaveLength(expected);
    }
  });
});
