import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ACHIEVEMENT_CATALOG } from "../model/entities/achievement";
import { buildStreakWeek } from "../model/entities/streak";
import { LocalDate } from "../model/entities/localDate";
import type { HomeSummary } from "../model/entities/homeSummary";
import type { HomeTodayItem } from "../viewmodel/useHomeViewModel";
import { HomeScreenContent, type HomeScreenContentProps } from "./index-content";
import { themes } from "./theme/tokens";

// Histórias com props fixas: nunca importam @/di (Technical Plan §7).
const zeroMetrics = { frame: { x: 0, y: 0, width: 390, height: 900 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };
const today = LocalDate.parse("2026-12-03");
const noop = () => undefined;

const summaryWith = (currentDays: number, completed: number, total: number): HomeSummary => ({
  streak: { currentDays, lastActiveDate: currentDays > 0 ? today : null, asOf: today },
  progress: { completed, total, ratio: total === 0 ? null : completed / total },
  focus: {
    canStart: total > 0,
    reason: total > 0 ? null : "no-targets",
    durations: [5, 10, 15, 20, 25, 30, 45],
    defaultDuration: 15,
    lastSession: total > 0 ? { targetTitle: "Revisar SOLID", focusedMinutes: 25, completedCycles: 1, endedAt: "" } : null,
  },
  stars: { total: 12, earnedToday: completed > 0 },
  week: buildStreakWeek(
    Array.from({ length: Math.min(currentDays, 4) }, (_, index) => today.addDays(-index)),
    today,
  ),
  localNow: "2026-12-03T09:30:00",
});

const todayItems: HomeTodayItem[] = [
  { id: "r1", kind: "routine", title: "Manhã de estudos", done: false, categoryId: "reading", categoryIcon: "reading", taskCount: 3 },
  { id: "t1", kind: "task", title: "Lista de exercícios de cálculo", done: false, categoryId: "mathematics", categoryIcon: "mathematics", timeRange: "14:00–15:00" },
  { id: "t2", kind: "task", title: "Revisar SOLID", done: true, categoryId: "programming", categoryIcon: "programming" },
];

const baseArgs: HomeScreenContentProps = {
  status: "ready",
  error: null,
  summary: summaryWith(0, 0, 0),
  name: "Ana",
  balance: 0,
  constellation: { name: "Lyra", lit: 0, total: 5, planetName: "Aurora" },
  // Com conquistas por alcançar, a próxima meta aparece (sem "Todas alcançadas" ao lado de 0/N).
  achievements: {
    unlocked: 0,
    total: ACHIEVEMENT_CATALOG.length,
    next: { definition: ACHIEVEMENT_CATALOG[0], current: 0, unlocked: false, unlockedDate: null, collected: 0 },
    pendingStars: 0,
  },
  todayItems: [],
  reduceMotion: false,
  onRetry: noop,
  onStartFocus: noop,
  onOpenSettings: noop,
  onOpenAchievements: noop,
  onOpenCosmos: noop,
  onOpenTasks: noop,
  onToggleTodayItem: noop,
  onOpenTodayItem: noop,
};

const meta = {
  title: "Telas/Início",
  component: HomeScreenContent,
  args: baseArgs,
  argTypes: {
    name: { control: "text" },
    balance: { control: "number" },
    reduceMotion: { control: "boolean" },
    starCelebration: { control: "number" },
    paused: { control: "boolean" },
    toggleFailed: { control: "boolean" },
    status: { control: false },
    error: { control: false },
    summary: { control: false },
    constellation: { control: false },
    achievements: { control: false },
    todayItems: { control: false },
    onRetry: { control: false },
    onStartFocus: { control: false },
    onOpenSettings: { control: false },
    onOpenAchievements: { control: false },
    onOpenCosmos: { control: false },
    onOpenTasks: { control: false },
    onToggleTodayItem: { control: false },
    onOpenTodayItem: { control: false },
    onRetryToggle: { control: false },
  },
  parameters: { cosmicHome: true, layout: "fullscreen" },
  decorators: [
    (Story) => (
      <SafeAreaProvider initialMetrics={zeroMetrics}>
        <View style={styles.frame}>
          <Story />
        </View>
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<HomeScreenContentProps>;

export default meta;
type Story = StoryObj<HomeScreenContentProps>;

export const Vazio: Story = { name: "Vazio · sem atividades" };
export const ComSequencia: Story = {
  name: "Com sequência · 4 dias, 1/5",
  args: {
    summary: summaryWith(4, 1, 5),
    balance: 12,
    constellation: { name: "Lyra", lit: 3, total: 5, planetName: "Aurora" },
    todayItems,
  },
};
export const MoedasAResgatar: Story = {
  name: "Conquistas · moedas a resgatar",
  args: {
    summary: summaryWith(4, 1, 5),
    balance: 4,
    achievements: {
      unlocked: 3,
      total: ACHIEVEMENT_CATALOG.length,
      next: { definition: ACHIEVEMENT_CATALOG[1], current: 9, unlocked: false, unlockedDate: null, collected: 0 },
      pendingStars: 1,
    },
    todayItems,
  },
};
export const ProgressoCompleto: Story = {
  name: "Progresso · 100% (5/5)",
  args: { summary: summaryWith(4, 5, 5), balance: 15, todayItems: todayItems.map((item) => ({ ...item, done: true })) },
};
export const EstrelaDoDia: Story = {
  name: "Estrela do dia · aviso, saldo e moeda",
  args: {
    summary: summaryWith(4, 1, 5),
    balance: 13,
    constellation: { name: "Lyra", lit: 3, total: 5, planetName: "Aurora" },
    todayItems,
    starCelebration: 1,
  },
};
const withActiveFocus = (cycleCompleted: boolean): HomeSummary => {
  const base = summaryWith(4, 1, 5);
  return {
    ...base,
    focus: {
      ...base.focus,
      activeSession: { id: "f1", targetTitle: "Revisar SOLID", phase: "focus", status: "running", cycleCompleted },
    },
  };
};
export const FocoAtivo: Story = {
  name: "Foco · sessão ativa",
  args: { summary: withActiveFocus(false), todayItems },
};
export const FocoCicloConcluido: Story = {
  name: "Foco · ciclo concluído",
  args: { summary: withActiveFocus(true), todayItems },
};
export const MovimentoReduzido: Story = {
  name: "Movimento reduzido",
  args: { summary: summaryWith(4, 1, 5), todayItems, reduceMotion: true },
};
export const Carregando: Story = { name: "Carregando", args: { status: "loading", summary: null } };
export const Erro: Story = {
  name: "Erro · nova tentativa",
  args: { status: "error", summary: null, error: { messageKey: "error.persistence", retryable: true } },
};
export const ErroDeEsquema: Story = {
  name: "Erro · versão do banco",
  args: { status: "error", summary: null, error: { messageKey: "error.schema", retryable: false } },
};

const styles = StyleSheet.create({
  frame: { width: 390, height: 900, backgroundColor: themes.cosmic.color.surface },
});
