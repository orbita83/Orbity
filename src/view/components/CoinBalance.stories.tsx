import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { StyleSheet, Text, View } from "react-native";
import { fn } from "storybook/test";
import { themes } from "../theme/tokens";
import { CoinBalance } from "./CoinBalance";
import { CoinIcon } from "./CoinIcon";
import { CollectStarsButton } from "./CollectStarsButton";
import { PrimaryButton } from "./PrimaryButton";

const theme = themes.cosmic;

const meta = {
  title: "Design System/Moeda e saldo",
  component: CoinBalance,
  tags: ["autodocs"],
  args: { balance: 7 },
  parameters: {
    docs: {
      description: {
        component:
          "Moeda do Orbity (ODS 1.4): a poeira estelar que se ganha e se gasta, em quatro tamanhos. O saldo é uma " +
          "pílula de 40 dp com a moeda e o número, anunciado como \"Poeira estelar: N\". O botão Coletar usa " +
          "o reflexo laminado, que some com movimento reduzido.",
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
} satisfies Meta<typeof CoinBalance>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Saldo: Story = {};

export const SaldoCarregando: Story = { args: { balance: null } };

export const Tamanhos: Story = {
  render: () => (
    <View style={styles.row}>
      {(["badge", "text", "button", "balance"] as const).map((size) => (
        <View key={size} style={styles.size}>
          <CoinIcon size={size} />
          <Text style={styles.caption}>{size}</Text>
        </View>
      ))}
      <View style={styles.size}>
        <CoinIcon size="text" collected />
        <Text style={styles.caption}>coletada</Text>
      </View>
    </View>
  ),
};

export const BotaoColetar: Story = {
  render: () => (
    <View style={styles.column}>
      <CollectStarsButton pending={2} collected={0} title="Ritmo de estudo" onCollect={fn()} />
      <CollectStarsButton pending={0} collected={2} title="Ritmo de estudo" onCollect={fn()} />
    </View>
  ),
};

export const BotaoPrincipalComReflexo: Story = {
  render: () => (
    <PrimaryButton theme={theme} label="Iniciar foco" shine onPress={fn()} />
  ),
};

const styles = StyleSheet.create({
  stage: { padding: theme.space.lg, gap: theme.space.md, backgroundColor: theme.color.surface },
  row: { flexDirection: "row", alignItems: "flex-end", gap: theme.space.lg },
  size: { alignItems: "center", gap: theme.space.sm },
  caption: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  column: { gap: theme.space.md },
});
