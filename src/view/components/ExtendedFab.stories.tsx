import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { View } from "react-native";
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
      <View style={{ height: theme.size.dockClearance * 3, backgroundColor: theme.color.surface }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof ExtendedFab>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = { name: "Nova tarefa" };
