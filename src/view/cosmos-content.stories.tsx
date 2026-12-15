import { constellations, worlds } from "../model/entities/cosmos";
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { fn } from "storybook/test";
import { CosmosContent } from "./cosmos-content";

const meta = {
  title: "Telas/Cosmos",
  component: CosmosContent,
  // O planeta 3D monta uma cena WebGL pesada: o teste de fumaça abre estas histórias uma de cada vez (#502).
  tags: ["webgl"],
  parameters: { layout: "fullscreen", cosmicHome: true },
  decorators: [
    (Story) => (
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <Story />
      </SafeAreaProvider>
    ),
  ],
  args: {
    constellations, worlds, visible: true,
    message: "",
    busy: false,
    actions: { reload: fn(), equip: fn(), purchase: fn(async () => true) },
  },
} satisfies Meta<typeof CosmosContent>;
export default meta;
export const EmProgresso: StoryObj<typeof meta> = {
  args: {
    snapshot: {
      balance: 6,
      lit: ["lyra-1", "lyra-2"],
      equipped: "default-observatory",
    },
  },
};

export const PlanetaRevelado: StoryObj<typeof meta> = {
  args: {
    snapshot: {
      balance: 6,
      lit: ["lyra-1", "lyra-2", "lyra-3", "lyra-4", "lyra-5"],
      equipped: "default-observatory",
    },
  },
};

export const PrimeiraEstrela: StoryObj<typeof meta> = {
  args: {
    snapshot: { balance: 2, lit: [], equipped: "default-observatory" },
  },
};

/** Saldo que não dá para nenhuma estrela apagada: a nave de ajuda entra no mapa. */
export const SemMoedas: StoryObj<typeof meta> = {
  args: {
    snapshot: { balance: 1, lit: ["lyra-1"], equipped: "default-observatory" },
  },
};

export const Carregando: StoryObj<typeof meta> = {
  args: {
    snapshot: null,
  },
};
