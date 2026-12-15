import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { fn } from "storybook/test";
import { CosmosTutorialDialog } from "./CosmosTutorialDialog";

const meta = {
  title: "Componentes/CosmosTutorialDialog",
  component: CosmosTutorialDialog,
  parameters: { cosmicHome: true },
  args: { visible: true, worldId: "world-lyra", reduceMotion: false, onClose: fn() },
} satisfies Meta<typeof CosmosTutorialDialog>;
export default meta;

export const Aberto: StoryObj<typeof meta> = {};

export const MovimentoReduzido: StoryObj<typeof meta> = { args: { reduceMotion: true } };
