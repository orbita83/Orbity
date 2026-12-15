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

export const Universo: Story = { name: "0.1 · Seu universo de estudos" };
export const Concluir: Story = { name: "0.2 · Conclua e veja acontecer", args: { step: 2 } };
export const Foco: Story = { name: "0.3 · Foque no seu tempo", args: { step: 3 } };
export const Planeta: Story = { name: "0.4 · Revele seu planeta", args: { step: 4, isLastStep: true } };
export const ComMovimento: Story = { name: "0.1 · Com movimento (órbita animada)", args: { reduceMotion: false } };
