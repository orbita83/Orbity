import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { MaterialSymbol } from "./MaterialSymbol";
import { SecondaryButton } from "./SecondaryButton";
import { themes } from "../theme/tokens";

const theme = themes.cosmic;

const meta = {
  title: "Design System/Botão secundário tonal",
  component: SecondaryButton,
  tags: ["autodocs"],
  args: { label: "Desmarcar conclusão", onPress: fn() },
  argTypes: {
    onPress: { control: false },
    icon: { control: false },
    label: { control: "text", description: "Rótulo visível e nome anunciado pelo leitor de tela." },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Ação que desfaz a principal no mesmo lugar dela (botao.md, 1.4). Fundo `color.action-subtle`, " +
          "contorno `color.border-control` e altura de botão, sem reflexo.",
      },
    },
  },
} satisfies Meta<typeof SecondaryButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ComIcone: Story = {
  name: "Com ícone",
  args: { icon: <MaterialSymbol name="undo" color={theme.color["on-surface"]} size={theme.navbar.iconSize} /> },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Desmarcar conclusão" }));
    await expect(args.onPress).toHaveBeenCalled();
  },
};
export const SoTexto: Story = { name: "Só texto" };
