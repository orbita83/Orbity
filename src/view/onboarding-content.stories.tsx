import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { OnboardingScreenContent, type OnboardingScreenContentProps } from "./onboarding-content";

// Histórias com props fixas: nunca importam @/di.
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };
const noop = () => undefined;

const baseArgs: OnboardingScreenContentProps = {
  step: 1,
  totalSteps: 4,
  isLastStep: false,
  reduceMotion: true,
  onNext: noop,
  onBack: noop,
  onSkip: noop,
};

const meta = {
  title: "Telas/Onboarding",
  component: OnboardingScreenContent,
  args: baseArgs,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <SafeAreaProvider initialMetrics={metrics}>
        <Story />
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<typeof OnboardingScreenContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BoasVindas: Story = { name: "0.1 · Boas-vindas" };
export const TarefasERotinas: Story = { name: "0.2 · Tarefas e rotinas", args: { step: 2 } };
export const SequenciaEPlaneta: Story = { name: "0.3 · Sequência e planeta", args: { step: 3 } };
export const FocoECosmos: Story = { name: "0.4 · Foco e Cosmos", args: { step: 4, isLastStep: true } };
