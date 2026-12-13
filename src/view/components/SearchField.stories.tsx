import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { useState } from "react";
import { View } from "react-native";
import { fn } from "storybook/test";
import { themes } from "../theme/tokens";
import { SearchField, type SearchFieldProps } from "./SearchField";

const theme = themes.cosmic;

const Typing = (args: SearchFieldProps) => {
  const [value, setValue] = useState(args.value);
  return <SearchField {...args} value={value} onChangeText={setValue} />;
};

const meta = {
  title: "Design System/Busca em lista",
  component: SearchField,
  tags: ["autodocs"],
  args: { label: "Buscar rotinas", value: "", onChangeText: fn() },
  render: (args) => <Typing {...args} />,
  decorators: [
    (Story) => (
      <View style={{ padding: theme.space.md, backgroundColor: theme.color.surface }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vazia: Story = { name: "Sem texto" };
export const Preenchida: Story = { name: "Com texto", args: { value: "Inglês" } };
