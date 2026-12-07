import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { OnboardingSplash, type OnboardingSplashProps } from "./OnboardingSplash";

// Histórias com props fixas: nunca importam @/di.
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };
const noop = () => undefined;

const baseArgs: OnboardingSplashProps = {
  reduceMotion: true,
  onContinue: noop,
};

const meta = {
  title: "Telas/Onboarding/Splash",
  component: OnboardingSplash,
  args: baseArgs,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <SafeAreaProvider initialMetrics={metrics}>
        <Story />
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<typeof OnboardingSplash>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MovimentoReduzido: Story = { name: "0.0 · Splash (movimento reduzido)" };
export const Animada: Story = { name: "0.0 · Splash (animada)", args: { reduceMotion: false } };
