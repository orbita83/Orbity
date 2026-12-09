import { fireEvent, render } from "@testing-library/react-native";
import { AccessibilityInfo, Animated } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import OnboardingScreen from "@/view/onboarding";
import type { ProceduralPlanetProps } from "@/view/components/ProceduralPlanet";
import { ONBOARDING_COPY } from "@/view/onboardingCopy";

const mockState = { showSplash: false, step: 1, totalSteps: 4, isLastStep: false };
const mockActions = {
  handleDismissSplash: jest.fn(),
  handleNext: jest.fn(),
  handleBack: jest.fn(),
  handleSkip: jest.fn(),
};
jest.mock("@/viewmodel/useOnboardingViewModel", () => ({
  useOnboardingViewModel: () => [mockState, mockActions],
}));

const mockPlanetProps: ProceduralPlanetProps[] = [];
jest.mock("@/view/components/ProceduralPlanet", () => ({
  ProceduralPlanet: (props: ProceduralPlanetProps) => {
    mockPlanetProps.push(props);
    return null;
  },
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };

const screen = () => (
  <SafeAreaProvider initialMetrics={metrics}>
    <OnboardingScreen />
  </SafeAreaProvider>
);

describe("OnboardingScreen", () => {
  beforeEach(() => {
    mockState.showSplash = false;
    mockState.step = 1;
    mockActions.handleDismissSplash.mockClear();
    mockPlanetProps.length = 0;
    // A consulta da preferência de movimento nunca responde durante o teste.
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(() => new Promise<boolean>(() => undefined));
  });

  afterEach(() => jest.restoreAllMocks());

  it("exibe a splash antes dos passos e permite avançar por toque sem animar antes da preferência de movimento", async () => {
    const loop = jest.spyOn(Animated, "loop");
    mockState.showSplash = true;

    const view = await render(screen());

    expect(view.getByText(ONBOARDING_COPY.splash.brand)).toBeTruthy();
    expect(view.getByText(ONBOARDING_COPY.splash.slogan)).toBeTruthy();
    expect(loop).not.toHaveBeenCalled();

    await fireEvent.press(view.getByRole("button", { name: ONBOARDING_COPY.splash.continueLabel }));
    expect(mockActions.handleDismissSplash).toHaveBeenCalledTimes(1);
    expect(mockPlanetProps).toHaveLength(0);
  });

  it("não desenha o planeta animado em nenhum passo, como o protótipo 0.4", async () => {
    const view = await render(screen());
    for (const step of [2, 3, 4]) {
      mockState.step = step;
      await view.rerender(screen());
    }

    expect(mockPlanetProps).toHaveLength(0);
  });

  it("com a preferência de movimento pendente, a troca de passo não desliza", async () => {
    const timing = jest.spyOn(Animated, "timing");
    const view = await render(screen());

    mockState.step = 2;
    await view.rerender(screen());

    expect(timing).not.toHaveBeenCalled();
  });
});
