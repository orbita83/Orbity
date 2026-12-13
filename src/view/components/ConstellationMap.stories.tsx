import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { fn } from "storybook/test";
import { constellations } from "../../model/entities/cosmos";
import { ConstellationMap } from "./ConstellationMap";

const lyra = constellations[0];

const meta = {
  title: "Cosmos/ConstellationMap",
  component: ConstellationMap,
  args: {
    constellation: lyra,
    lit: ["lyra-1", "lyra-2"],
    selectedId: "lyra-3",
    ignitingStarId: null,
    reduceMotion: false,
    active: true,
    onSelectStar: fn(),
    starLabel: (star, isLit) => `${star.name}, ${isLit ? "acesa" : "apagada"}`,
  },
  parameters: {
    cosmicHome: true,
    docs: {
      description: {
        component:
          "Mapa vetorial da constelação (grafo-constelacao.md): exibe estrelas acesas com halo dourado, arestas iluminadas contínuas vs. tracejadas e onda de ignição após compra.",
      },
    },
  },
} satisfies Meta<typeof ConstellationMap>;
export default meta;

type Story = StoryObj<typeof meta>;

export const EmProgresso: Story = {};

export const Completa: Story = {
  args: {
    lit: lyra.stars.map((star) => star.id),
    selectedId: null,
  },
};

export const MovimentoReduzido: Story = {
  args: {
    ignitingStarId: "lyra-2",
    reduceMotion: true,
  },
};
