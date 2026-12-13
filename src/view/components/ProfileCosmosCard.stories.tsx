import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { fn } from "storybook/test";
import { ProfileCosmosCard } from "./ProfileCosmosCard";
import { themes } from "../theme/tokens";

const meta = {
  title: "Perfil/ProfileCosmosCard",
  component: ProfileCosmosCard,
  tags: ["autodocs"],
  args: {
    cosmos: { worldName: "Observatório de Índigo", constellationName: "Lyra", constellationLit: 3, constellationTotal: 5 },
    onPress: fn(),
    theme: themes.cosmic,
  },
  argTypes: { theme: { control: false }, onPress: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "Cartão \"Seu cosmos\" do Perfil (#379): planeta equipado e constelação em andamento, com os pontos das " +
          "estrelas acesas e a contagem em texto. O toque abre o Cosmos pela ViewModel.",
      },
    },
  },
} satisfies Meta<typeof ProfileCosmosCard>;
export default meta;
type Story = StoryObj<typeof meta>;
export const EmAndamento: Story = { name: "Em andamento" };
export const Inicio: Story = {
  name: "Começando",
  args: { cosmos: { worldName: "Observatório de Índigo", constellationName: "Lyra", constellationLit: 0, constellationTotal: 5 } },
};
export const PlanetaLiberado: Story = {
  name: "Planeta liberado",
  args: { cosmos: { worldName: "Jardim Orbital de Cygnus", constellationName: "Orion", constellationLit: 5, constellationTotal: 6 } },
};
