import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { fn } from "storybook/test";
import { ACHIEVEMENT_CATALOG } from "../../model/entities/achievement";
import { worlds } from "../../model/entities/cosmos";
import { AchievementToast } from "./AchievementToast";

const byId = (id: string) => ACHIEVEMENT_CATALOG.find((definition) => definition.id === id)!;

const meta = {
  title: "Feedback/AchievementToast",
  component: AchievementToast,
  args: { achievement: byId("first-task"), queued: 0, leaving: false, reduceMotion: false, onPress: fn(), onDismiss: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "Toast de conquista desbloqueada (toast-conquista.md): desliza do topo, fica 4 s e sai; vários entram em fila. Tocar abre a tela Conquistas; o botão de fechar ou arrastar para cima dispensa.",
      },
    },
  },
} satisfies Meta<typeof AchievementToast>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "Conquista alcançada" };
export const Secret: Story = { name: "Secreta descoberta", args: { achievement: byId("night-owl") } };
export const PlanetUnlocked: Story = {
  name: "Planeta desbloqueado",
  args: {
    achievement: undefined,
    planet: { world: worlds[1], constellationName: "Lyra", bonus: 4 },
  },
};
export const Queue: Story = { name: "Com fila", args: { queued: 2 } };
export const ReducedMotion: Story = { name: "Movimento reduzido", args: { reduceMotion: true } };
