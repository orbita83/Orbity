import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { View } from "react-native";
import { expect, within } from "storybook/test";
import { WeekDayDot, WeekDayLabel, weekDayColumnStyle, weekRowStyle, type WeekDayDotState } from "./WeekDayDot";

const days: { label: string; state: WeekDayDotState; isToday?: boolean }[] = [
  { label: "Seg", state: "done" },
  { label: "Ter", state: "off" },
  { label: "Qua", state: "open" },
  { label: "Hoje", state: "pendingToday", isToday: true },
  { label: "Sex", state: "upcoming" },
  { label: "Sáb", state: "off" },
  { label: "Dom", state: "upcoming" },
];

const Week = () => (
  <View style={weekRowStyle}>
    {days.map((day) => (
      <View key={day.label} style={weekDayColumnStyle}>
        <WeekDayLabel label={day.label} isToday={day.isToday ?? false} />
        <WeekDayDot state={day.state} />
      </View>
    ))}
  </View>
);

const meta = {
  title: "Design System/Dia da semana",
  component: Week,
  tags: ["autodocs"],
} satisfies Meta<typeof Week>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Os cinco estados da faixa "Esta semana" da rotina (#567), com o visual da sequência da Tela Inicial. */
export const TodosOsEstados: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Hoje")).toBeInTheDocument();
  },
};
