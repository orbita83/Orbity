import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { fn } from "storybook/test";
import { COSMOS_COPY } from "../cosmosCopy";
import { CosmosGuideToast } from "./CosmosGuideToast";

const meta = {
  title: "Componentes/CosmosGuideToast",
  component: CosmosGuideToast,
  parameters: { cosmicHome: true },
  args: {
    variant: "star",
    title: COSMOS_COPY.guideStarTitle,
    body: COSMOS_COPY.guideStarBody,
    reduceMotion: false,
    onClose: fn(),
  },
} satisfies Meta<typeof CosmosGuideToast>;
export default meta;

export const PrimeiraEstrela: StoryObj<typeof meta> = {};

export const PlanetaBloqueado: StoryObj<typeof meta> = {
  args: {
    variant: "planet",
    worldId: "world-cygnus",
    title: COSMOS_COPY.guidePlanetTitle,
    body: COSMOS_COPY.guidePlanetBody("Cygnus", 5),
  },
};

export const MovimentoReduzido: StoryObj<typeof meta> = {
  args: { ...PlanetaBloqueado.args, reduceMotion: true },
};
