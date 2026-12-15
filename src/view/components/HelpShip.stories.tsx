import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { View } from "react-native";
import { fn } from "storybook/test";
import { COSMOS_COPY } from "../cosmosCopy";
import { cosmicColors, themes } from "../theme/tokens";
import { HelpShip } from "./HelpShip";

const theme = themes.cosmic;

const meta = {
  title: "Componentes/HelpShip",
  component: HelpShip,
  parameters: { cosmicHome: true },
  args: { label: COSMOS_COPY.ship, reduceMotion: false, onPress: fn() },
  // Palco do tamanho do mapa da constelação: a nave desce até o canto inferior esquerdo.
  decorators: [
    (Story) => (
      <View
        style={{
          width: theme.size.dialogIcon * 3.5,
          aspectRatio: 1,
          overflow: "hidden",
          borderRadius: theme.radius.lg,
          backgroundColor: cosmicColors.sheet,
        }}
      >
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof HelpShip>;
export default meta;

export const Descida: StoryObj<typeof meta> = {};

export const MovimentoReduzido: StoryObj<typeof meta> = { args: { reduceMotion: true } };
