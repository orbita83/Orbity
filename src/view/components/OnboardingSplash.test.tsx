import { fireEvent, render } from "@testing-library/react-native";
import { Animated } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { CosmicSkyProps } from "@/view/components/CosmicSky";
import { OnboardingSplash, type OnboardingSplashProps } from "@/view/components/OnboardingSplash";
import { ONBOARDING_COPY } from "@/view/onboardingCopy";

const mockSkyProps: CosmicSkyProps[] = [];
jest.mock("@/view/components/CosmicSky", () => ({
  CosmicSky: (props: CosmicSkyProps) => {
    mockSkyProps.push(props);
    return null;
  },
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

const renderSplash = (props: OnboardingSplashProps = {}) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <OnboardingSplash {...props} />
    </SafeAreaProvider>,
  );

describe("OnboardingSplash", () => {
  beforeEach(() => {
    mockSkyProps.length = 0;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("exibe o nome Orbity, o slogan e os três pontos decorativos, sem anunciar carregamento", async () => {
    const view = await renderSplash({ reduceMotion: true });

    expect(view.getByRole("header", { name: ONBOARDING_COPY.splash.brand })).toBeTruthy();
    expect(view.getByText(ONBOARDING_COPY.splash.slogan)).toBeTruthy();
    expect(view.queryByRole("progressbar")).toBeNull();
    const dots = view.getByTestId("splash-dots", { includeHiddenElements: true });
    expect(dots.props.accessible).toBe(false);
    expect(dots.props.importantForAccessibility).toBe("no-hide-descendants");
    expect(view.getByTestId("splash-dot-0", { includeHiddenElements: true })).toBeTruthy();
    expect(view.getByTestId("splash-dot-1", { includeHiddenElements: true })).toBeTruthy();
    expect(view.getByTestId("splash-dot-2", { includeHiddenElements: true })).toBeTruthy();
  });

  it("não inicia animação de pulso e mantém o céu estático quando reduceMotion está ativo", async () => {
    const loop = jest.spyOn(Animated, "loop");

    await renderSplash({ reduceMotion: true });

    expect(loop).not.toHaveBeenCalled();
    expect(mockSkyProps[mockSkyProps.length - 1]?.reduceMotion).toBe(true);
  });

  it("inicia a animação dos três pontos quando reduceMotion está desativado", async () => {
    const start = jest.fn();
    const stop = jest.fn();
    const loop = jest.spyOn(Animated, "loop").mockReturnValue({
      start,
      stop,
      reset: jest.fn(),
    });

    const view = await renderSplash({ reduceMotion: false });

    expect(loop).toHaveBeenCalledTimes(3);
    expect(start).toHaveBeenCalledTimes(3);
    expect(mockSkyProps[mockSkyProps.length - 1]?.reduceMotion).toBe(false);

    await view.unmount();
    expect(stop).toHaveBeenCalledTimes(3);
  });

  it("oferece ação acessível de avanço imediato e mantém o toque na superfície", async () => {
    const onContinue = jest.fn();
    const view = await renderSplash({ reduceMotion: true, onContinue });

    const continueButton = view.getByRole("button", { name: ONBOARDING_COPY.splash.continueLabel });
    expect(continueButton.props.accessibilityHint).toBe(ONBOARDING_COPY.splash.continueHint);
    expect(continueButton.props.accessibilityState).toEqual({ disabled: false });
    expect(view.getByText(ONBOARDING_COPY.splash.continueText)).toBeTruthy();

    await fireEvent.press(continueButton);
    expect(onContinue).toHaveBeenCalledTimes(1);

    await fireEvent.press(view.getByTestId("onboarding-splash-surface"));
    expect(onContinue).toHaveBeenCalledTimes(2);
  });
});
