import { render } from "@testing-library/react-native";
import { AccessibilityInfo, Animated } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import OnboardingScreen from "@/view/onboarding";
import type { ProceduralPlanetProps } from "@/view/components/ProceduralPlanet";

const mockState = { step: 1, totalSteps: 4, isLastStep: false };
const mockActions = { handleNext: jest.fn(), handleBack: jest.fn(), handleSkip: jest.fn() };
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
    mockState.step = 1;
    mockPlanetProps.length = 0;
    // A consulta da preferência de movimento nunca responde durante o teste.
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockImplementation(() => new Promise<boolean>(() => undefined));
  });

  afterEach(() => jest.restoreAllMocks());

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
