import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { fn } from "storybook/test";
import { ACHIEVEMENT_CATALOG, type AchievementProgress } from "../model/entities/achievement";
import { LocalDate } from "../model/entities/localDate";
import { AchievementsScreenContent, type AchievementsScreenContentProps } from "./achievements-content";

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

const UNLOCKED: Record<string, string> = {
  "first-task": "2026-11-16",
  "streak-3": "2026-11-19",
  "night-owl": "2026-11-21",
};
const CURRENT: Record<string, number> = { "tasks-10": 7, "streak-7": 5, "stars-5": 4, "first-routine": 0 };

const STORY_ITEMS: AchievementProgress[] = ACHIEVEMENT_CATALOG.filter(
  (definition) => !definition.hidden || UNLOCKED[definition.id],
).map((definition) => {
  const date = UNLOCKED[definition.id];
  return {
    definition,
    current: date ? definition.target : Math.min(CURRENT[definition.id] ?? 0, definition.target),
    unlocked: Boolean(date),
    unlockedDate: date ? LocalDate.parse(date) : null,
    // A primeira tarefa já foi coletada; as outras desbloqueadas esperam o Coletar (ODS 1.4).
    collected: definition.id === "first-task" ? definition.reward : 0,
  };
});

const baseArgs: AchievementsScreenContentProps = {
  loading: false,
  errorKey: null,
  items: STORY_ITEMS,
  secretsLeft: 4,
  query: "",
  highlightId: null,
  selected: null,
  balance: 7,
  pendingCount: 2,
  pendingStars: 3,
  collecting: null,
  lastCollect: null,
  returnTo: "settings",
  collect: fn(async () => undefined),
  collectAll: fn(async () => undefined),
  setQuery: fn(),
  openDetail: fn(),
  closeDetail: fn(),
  reload: fn(async () => undefined),
  onReturn: fn(),
};

const meta = {
  title: "Perfil/Conquistas",
  component: AchievementsScreenContent,
  decorators: [
    (Story) => (
      <SafeAreaProvider initialMetrics={metrics}>
        <Story />
      </SafeAreaProvider>
    ),
  ],
  args: baseArgs,
  parameters: {
    docs: {
      description: {
        component:
          "Tela Conquistas (#216): busca, conquistas alcançadas com a data, metas com o progresso \"x de y\" e o aviso das secretas que faltam descobrir.",
      },
    },
  },
} satisfies Meta<typeof AchievementsScreenContent>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "Com progresso" };
export const Highlighted: Story = { name: "Destaque vindo do toast", args: { highlightId: "night-owl" } };
export const DetailUnlocked: Story = {
  name: "Detalhe da conquista alcançada",
  args: { selected: STORY_ITEMS.find((item) => item.definition.id === "first-task") ?? null },
};
export const DetailLocked: Story = {
  name: "Detalhe da conquista ainda não alcançada",
  args: { selected: STORY_ITEMS.find((item) => item.definition.id === "streak-7") ?? null },
};
export const DetailSecret: Story = {
  name: "Detalhe da secreta descoberta",
  args: { selected: STORY_ITEMS.find((item) => item.definition.id === "night-owl") ?? null },
};
export const NoResults: Story = { name: "Busca sem resultado", args: { query: "xadrez", items: [] } };
export const Loading: Story = { name: "Carregando", args: { loading: true, items: [] } };
export const Error: Story = { name: "Falha ao carregar", args: { errorKey: "error.persistence", items: [] } };
