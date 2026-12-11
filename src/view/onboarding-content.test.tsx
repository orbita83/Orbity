import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Animated, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { OnboardingScreenContent, type OnboardingScreenContentProps } from "@/view/onboarding-content";
import { formatStreakSummary, ONBOARDING_COPY, ONBOARDING_STEPS } from "@/view/onboardingCopy";
import { PUNITIVE_TERMS } from "@/view/homeCopy";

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

    expect(timing).not.toHaveBeenCalled();

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <OnboardingScreenContent {...props} step={2} />
      </SafeAreaProvider>,
    );

    expect(timing).toHaveBeenCalledTimes(1);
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

  it.each([
    [1, ONBOARDING_COPY.welcome],
    [2, ONBOARDING_COPY.plan.summary],
    [3, formatStreakSummary()],
    [4, ONBOARDING_COPY.focus.summary],
  ])("lê a ilustração do passo %i como uma imagem com resumo", async (step, summary) => {
    await renderContent({ step, isLastStep: step === 4 });

    expect(screen.getByRole("image", { name: summary })).toBeTruthy();
  });

  it("resume a semana do passo 3 com os dias marcados por extenso", () => {
    expect(formatStreakSummary()).toBe("Exemplo: sequência de 3 dias, com segunda, terça e quarta marcadas.");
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
    const texts = [...ONBOARDING_STEPS.flatMap((step) => [step.title, step.body]), formatStreakSummary()]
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

  it("usa altura mínima e fluxo normal na fileira da semana do passo 3 para fonte ampliada (issue #414)", async () => {
    await renderContent({ step: 3 });

    const illustration = screen.getByRole("image", { name: formatStreakSummary() });
    const frameStyle = StyleSheet.flatten(illustration.props.style as StyleProp<ViewStyle>);
    expect(frameStyle?.minHeight).toBeGreaterThan(0);
    expect(frameStyle?.height).toBeUndefined();

    const streakBoard = illustration.children[0] as {
      props?: { style?: StyleProp<ViewStyle> };
      children?: { props?: { style?: StyleProp<ViewStyle> } }[];
    };
    const boardStyle = StyleSheet.flatten(streakBoard.props?.style);
    expect(boardStyle?.minHeight).toBeGreaterThan(0);
    expect(boardStyle?.height).toBeUndefined();

    const weekRow = streakBoard.children?.[1];
    expect(weekRow).toBeDefined();
    const weekStyle = StyleSheet.flatten(weekRow?.props?.style);
    expect(weekStyle?.flexDirection).toBe("row");
    expect(weekStyle?.position).toBeUndefined();

    const expectedCounts = new Map<string, number>();
    for (const day of ONBOARDING_COPY.streak.weekdays) {
      expectedCounts.set(day, (expectedCounts.get(day) ?? 0) + 1);
    }
    for (const [day, count] of expectedCounts) {
      expect(screen.getAllByText(day, { includeHiddenElements: true })).toHaveLength(count);
    }
  });
});
