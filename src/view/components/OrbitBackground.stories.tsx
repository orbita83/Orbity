import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { StyleSheet, Text, View } from "react-native";
import { expect, within } from "storybook/test";
import { OrbitBackground } from "./OrbitBackground";
import { themes } from "../theme/tokens";

const theme = themes.cosmic;

const Frame = () => (
  <View style={styles.screen}>
    <OrbitBackground />
    <Text accessibilityRole="header" style={styles.title}>
      Bom dia, Ana
    </Text>
    <Text style={styles.body}>O fundo fica atrás do conteúdo e não recebe toques.</Text>
  </View>
);

const meta = {
  title: "Design System/Fundo de órbitas",
  component: Frame,
  parameters: {
    docs: {
      description: {
        component:
          "Fundo das telas (#373): órbitas de missão paradas, dois astros e um brilho suave de `color.action` no canto. " +
          "Substitui o céu animado, que fica só na sessão de foco. Decorativo, estático e fora do leitor de tela.",
      },
    },
  },
} satisfies Meta<typeof Frame>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {
  name: "Padrão",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Bom dia, Ana")).toBeTruthy();
  },
};

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 640, gap: theme.space.sm, padding: theme.space.md, backgroundColor: theme.color.surface },
  title: { ...theme.font.title, color: theme.color["on-surface"] },
  body: { ...theme.font.body, color: theme.color["on-surface-variant"] },
});
