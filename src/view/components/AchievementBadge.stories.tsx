import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { themes } from "../theme/tokens";
import { AchievementBadge } from "./AchievementBadge";

const meta = {
  title: "Conquistas/AchievementBadge",
  component: AchievementBadge,
  args: { icon: "emoji_events", unlocked: true },
  parameters: {
    docs: {
      description: {
        component:
          "Caixa da conquista (cartao-conquista.md). Bloqueada: contorno pendente, símbolo apagado e selo de cadeado, para o estado não depender só da cor.",
      },
    },
  },
} satisfies Meta<typeof AchievementBadge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Unlocked: Story = { name: "Desbloqueada" };
export const Locked: Story = { name: "Bloqueada", args: { unlocked: false } };
export const List: Story = { name: "Lista (56 dp)", args: { size: themes.cosmic.achievement.listSize } };
export const Medal: Story = { name: "Medalha (120 dp)", args: { size: themes.cosmic.achievement.medalSize } };
