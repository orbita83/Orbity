import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { cosmosStarsExample, cosmosStarsFew } from "./__fixtures__/cosmosStars.fixture";
import { CosmosScreenContent, type CosmosScreenContentProps } from "./cosmos-content";
import { themes } from "./theme/tokens";

// Histórias com props fixas: nunca importam @/di.
const metrics = { frame: { x: 0, y: 0, width: 390, height: 760 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };
const noop = () => undefined;

const baseArgs: CosmosScreenContentProps = {
  status: "ready",
  error: null,
  stars: cosmosStarsExample,
  view: "graph",
  selectedId: null,
  reduceMotion: true,
  onRetry: noop,
  onChangeView: noop,
  onSelect: noop,
  onClearSelection: noop,
  onOpenFromList: noop,
};

const meta = {
  title: "Telas/Cosmos",
  component: CosmosScreenContent,
  args: baseArgs,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <SafeAreaProvider initialMetrics={metrics}>
        <View style={styles.frame}>
          <Story />
        </View>
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<typeof CosmosScreenContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Constelacao: Story = { name: "Constelação · 24 estrelas" };
export const EstrelaSelecionada: Story = {
  name: "Estrela selecionada",
  args: { selectedId: cosmosStarsExample[8].id },
};
export const ConquistaSelecionada: Story = {
  name: "Conquista selecionada",
  args: { selectedId: cosmosStarsExample[3].id },
};
export const Lista: Story = { name: "Lista", args: { view: "list" } };
export const PoucasEstrelas: Story = { name: "Primeiras estrelas", args: { stars: cosmosStarsFew } };
export const Vazio: Story = { name: "Vazio · sem estrelas", args: { stars: [] } };
export const Carregando: Story = { name: "Carregando", args: { status: "loading", stars: [] } };
export const Erro: Story = { name: "Erro com nova tentativa", args: { status: "error", error: { retryable: true }, stars: [] } };

const styles = StyleSheet.create({
  frame: { width: 390, height: 760, backgroundColor: themes.cosmic.color.surface },
});
