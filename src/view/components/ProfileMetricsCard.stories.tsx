import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { ProfileMetricsCard } from "./ProfileMetricsCard";
import { themes } from "../theme/tokens";

const meta = { title: "Perfil/ProfileMetricsCard", component: ProfileMetricsCard, tags: ["autodocs"], args: { metrics: { streakDays: 12, achievementsCount: 5, achievementsTotal: 17, studyMinutes: 2520, litStars: 8 }, loading: false, theme: themes.cosmic }, argTypes: { theme: { control: false } } } satisfies Meta<typeof ProfileMetricsCard>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Success: Story = { name: "Sucesso",};
export const Loading: Story = { name: "Carregando", args: { loading: true } };
export const Empty: Story = { name: "Vazio", args: { metrics: { streakDays: 0, achievementsCount: 0, achievementsTotal: 17, studyMinutes: 0, litStars: 0 } } };
export const UnderOneHour: Story = { name: "Menos de uma hora de estudo", args: { metrics: { streakDays: 1, achievementsCount: 1, achievementsTotal: 17, studyMinutes: 15, litStars: 0 } } };
export const Unavailable: Story = { name: "Indisponível", args: { metrics: null } };
export const LargeValues: Story = { name: "Valores extensos", args: { metrics: { streakDays: 123456789, achievementsCount: 123456789, achievementsTotal: 123456789, studyMinutes: 123456789, litStars: 123456789 } } };
export const Light: Story = { name: "Claro", args: { theme: themes.light } };
export const Dark: Story = { name: "Escuro", args: { theme: themes.dark } };
