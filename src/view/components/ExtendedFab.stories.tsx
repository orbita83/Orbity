import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { fn } from "storybook/test";
import { ExtendedFab } from "./ExtendedFab";
import { MaterialSymbol } from "./MaterialSymbol";
import { themes } from "../theme/tokens";

const theme = themes.cosmic;

const meta = {
  title: "Design System/Botão flutuante estendido",
  component: ExtendedFab,
  tags: ["autodocs"],
  args: {
    label: "Nova tarefa",
    onPress: fn(),
    theme,
    icon: <MaterialSymbol name="add" color={theme.button.label} size={theme.navbar.iconSize} />,
  },
  argTypes: { theme: { control: false, table: { disable: true } }, icon: { control: false } },
  decorators: [
    (Story) => (
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 336 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
        <View style={{ height: theme.size.dockClearance * 3, backgroundColor: theme.color.surface }}>
          <Story />
        </View>
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<typeof ExtendedFab>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = { name: "Nova tarefa" };
