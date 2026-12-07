import { fireEvent, render } from "@testing-library/react-native";
import { Animated } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { OnboardingSplash, type OnboardingSplashProps } from "@/view/components/OnboardingSplash";
import { ONBOARDING_COPY } from "@/view/onboardingCopy";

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
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("exibe o nome Orbity, o slogan e os três pontos com rótulo acessível", async () => {
    const view = await renderSplash({ reduceMotion: true });

    expect(view.getByRole("header", { name: ONBOARDING_COPY.splash.brand })).toBeTruthy();
    expect(view.getByText(ONBOARDING_COPY.splash.slogan)).toBeTruthy();
    expect(view.getByRole("progressbar", { name: ONBOARDING_COPY.splash.loadingLabel })).toBeTruthy();
    expect(view.getByTestId("splash-dot-0")).toBeTruthy();
    expect(view.getByTestId("splash-dot-1")).toBeTruthy();
    expect(view.getByTestId("splash-dot-2")).toBeTruthy();
  });

  it("não inicia animação de pulso quando reduceMotion está ativo", async () => {
    const loop = jest.spyOn(Animated, "loop");

    await renderSplash({ reduceMotion: true });

    expect(loop).not.toHaveBeenCalled();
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

    await view.unmount();
    expect(stop).toHaveBeenCalledTimes(3);
  });

  it("chama onContinue ao tocar na splash", async () => {
    const onContinue = jest.fn();
    const view = await renderSplash({ reduceMotion: true, onContinue });

    await fireEvent.press(view.getByTestId("onboarding-splash-surface"));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
