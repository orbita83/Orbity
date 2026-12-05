import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { StyleSheet, View } from "react-native";
import { expect, within } from "storybook/test";
import { themes } from "../theme/tokens";
import { ProgressBar } from "./ProgressBar";

const theme = themes.cosmic;

const meta = {
  title: "Design System/Barra de progresso",
  component: ProgressBar,
  tags: ["autodocs"],
  args: {
    now: 1,
    max: 3,
    accessibilityLabel: "Tarefas concluídas hoje",
    valueText: "1 de 3 concluídas, 33%",
    centerLabel: "33%",
  },
  parameters: {
    docs: {
      description: {
        component:
          "Barra com luz líquida do Detalhe da rotina (barra-progresso.md, 1.4). O gradiente do anel fica fixo na trilha " +
          "e o preenchimento o revela; a largura anda em `motion.progress.fill` e os brilhos (`effect.liquid.bar`) param " +
          "com movimento reduzido.",
      },
    },
  },
  decorators: [
    (Story) => (
      <View style={styles.stage}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const UmTerco: Story = {
  name: "1 de 3",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("33%")).toBeTruthy();
  },
};
export const DoisTercos: Story = { name: "2 de 3", args: { now: 2, valueText: "2 de 3 concluídas, 67%", centerLabel: "67%" } };
export const Completa: Story = { args: { now: 3, valueText: "3 de 3 concluídas, 100%", centerLabel: "100%" } };
export const Vazia: Story = { args: { now: 0, max: 0, valueText: "0 de 0 concluídas", centerLabel: undefined } };

const styles = StyleSheet.create({
  stage: { padding: theme.space.md, backgroundColor: theme.color.surface },
});
