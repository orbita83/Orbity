import { fireEvent, render, screen } from "@testing-library/react-native";
import { Animated } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { OnboardingScreenContent, type OnboardingScreenContentProps } from "@/view/onboarding-content";
import { ONBOARDING_COPY, ONBOARDING_STEPS } from "@/view/onboardingCopy";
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

    expect(screen.getByRole("header", { name: copy.title })).toBeTruthy();
    expect(screen.getByText(copy.body)).toBeTruthy();
    expect(screen.getAllByText(`Passo ${step} de 4`).length).toBeGreaterThan(0);
    expect(screen.getByLabelText(`Passo ${step} de 4`, { exact: true })).toBeTruthy();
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

  it("permite pular em qualquer passo pelo ✕, com nome acessível", async () => {
    const props = await renderContent({ step: 2 });

    await fireEvent.press(screen.getByRole("button", { name: ONBOARDING_COPY.skip }));

    expect(props.onSkip).toHaveBeenCalledTimes(1);
  });

  it("não usa termos punitivos", () => {
    const texts = [...ONBOARDING_STEPS.flatMap((step) => [step.title, step.body])].join(" ").toLowerCase();

    PUNITIVE_TERMS.forEach((term) => expect(texts).not.toContain(term.toLowerCase()));
  });
});
