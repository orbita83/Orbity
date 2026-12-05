import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { StyleSheet, View } from "react-native";
import { themes } from "../theme/tokens";
import { ChargeBar } from "./ChargeBar";
import { ProgressRing } from "./ProgressRing";

const theme = themes.cosmic;

const meta = {
  title: "Design System/Efeitos de luz",
  component: ChargeBar,
  tags: ["autodocs"],
  args: { progress: 0.6, running: true, reduceMotion: false },
  parameters: {
    docs: {
      description: {
        component:
          "Efeitos de luz da 1.4. A carga do ciclo (`effect.charge.*`) só aparece na barra da sessão do Modo Foco: " +
          "listras correm no trecho cheio, a aura cresce com o progresso e o núcleo pulsa na ponta, sem mudar a " +
          "altura da barra. A luz líquida (`effect.liquid.*`) só aparece no anel de progresso da Tela Inicial. " +
          "Os dois param com movimento reduzido.",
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
} satisfies Meta<typeof ChargeBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CargaNoInicio: Story = { name: "Carga · 20%", args: { progress: 0.2 } };
export const CargaQuaseCheia: Story = { name: "Carga · 90%", args: { progress: 0.9 } };
export const CargaPausada: Story = { name: "Carga · pausada", args: { running: false } };
export const CargaSemMovimento: Story = { name: "Carga · movimento reduzido", args: { reduceMotion: true } };
export const LuzLiquida: Story = {
  name: "Luz líquida · anel de progresso",
  render: () => <ProgressRing ratio={0.6} label="60%" reduceMotion={false} />,
};

const styles = StyleSheet.create({
  stage: { padding: theme.space.lg, gap: theme.space.md, backgroundColor: theme.color.surface },
});
