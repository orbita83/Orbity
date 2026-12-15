import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect, within } from "storybook/test";
import { LocalDate } from "../../model/entities/localDate";
import { buildStreakWeek } from "../../model/entities/streak";
import { StreakWeekCard } from "./StreakWeekCard";

const today = LocalDate.parse("2026-12-03");
const studied = buildStreakWeek([today, today.addDays(-1), today.addDays(-2), today.addDays(-3)], today);
const pendingToday = buildStreakWeek([today.addDays(-1), today.addDays(-2)], today);

const meta = {
  title: "Design System/Sequência com a semana",
  component: StreakWeekCard,
  tags: ["autodocs"],
  args: {
    days: 4,
    week: studied,
    reduceMotion: false,
    progress: {
      ratio: 0.2,
      percent: "20%",
      count: "1 de 5",
      unit: "concluídas",
      message: "A poeira estelar de hoje já é sua.",
      accessibilityLabel: "Seu progresso: 1 de 5 atividades concluídas. A poeira estelar de hoje já é sua.",
    },
  },
  argTypes: {
    week: { control: false },
    progress: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Resumo do dia da Tela Inicial (#380): chama e dias de sequência, anel compacto do progresso e a semana de " +
          "segunda a domingo em três letras. Hoje se distingue pelo rótulo \"Hoje\" em negrito; sem estudo, o círculo tem contorno dourado de 2 dp.",
      },
    },
  },
} satisfies Meta<typeof StreakWeekCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ComProgresso: Story = {
  name: "Com o progresso do dia",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Hoje")).toBeTruthy();
    await expect(canvas.getByText("1 de 5")).toBeTruthy();
  },
};
export const HojePendente: Story = { name: "Hoje ainda sem estudo", args: { days: 2, week: pendingToday } };
export const SemProgresso: Story = { name: "Só a sequência", args: { progress: undefined } };
export const Vazio: Story = {
  name: "Vazio",
  args: {
    days: 0,
    week: buildStreakWeek([], today),
    progress: {
      ratio: 0,
      percent: "0%",
      count: "0 de 0",
      unit: "concluídas",
      message: "Crie uma tarefa ou rotina para começar.",
      accessibilityLabel: "Seu progresso: 0 de 0 atividades concluídas. Crie uma tarefa ou rotina para começar.",
    },
  },
};
export const MovimentoReduzido: Story = { name: "Movimento reduzido", args: { reduceMotion: true } };
