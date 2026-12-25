import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { View } from "react-native";
import { fn } from "storybook/test";
import { themes } from "../theme/tokens";
import { PlanetShopDialog, ShopButton, type PlanetShopItem } from "./PlanetShopDialog";

const items: PlanetShopItem[] = [
  { id: "lyra", name: "Lyra", worldId: "world-lyra", worldName: "Cristais de Lyra", lit: 5, total: 5 },
  { id: "cygnus", name: "Cygnus", worldId: "world-cygnus", worldName: "Jardim Orbital de Cygnus", lit: 2, total: 5 },
  { id: "orion", name: "Orion", worldId: "world-orion", worldName: "Farol de Orion", lit: 0, total: 6 },
  { id: "vela", name: "Vela", worldId: "world-vela", worldName: "Mar Sereno de Vela", lit: 0, total: 4 },
];

const meta = {
  title: "Componentes/PlanetShopDialog",
  component: PlanetShopDialog,
  parameters: { cosmicHome: true },
  args: { visible: true, items, selectedIndex: 1, reduceMotion: false, onSelect: fn(), onClose: fn() },
} satisfies Meta<typeof PlanetShopDialog>;
export default meta;

export const Aberta: StoryObj<typeof meta> = {};

export const Botao: StoryObj<typeof meta> = {
  args: { visible: false },
  render: (args) => (
    <View style={{ padding: themes.cosmic.space.lg }}>
      <ShopButton items={args.items} selectedIndex={args.selectedIndex} onPress={fn()} />
    </View>
  ),
};

/** Variante do Modo Foco (#611): Observatório sempre disponível e bloqueados sem poder ser escolhidos. */
export const EscolhaNoFoco: StoryObj<typeof meta> = {
  args: {
    items: [
      {
        id: "default-observatory",
        name: "",
        worldId: "default-observatory",
        worldName: "Observatório de Índigo",
        lit: 0,
        total: 0,
        alwaysAvailable: true,
      },
      ...items,
    ],
    selectedIndex: 0,
    title: "Astro do foco",
    closeLabel: "Fechar a escolha do astro",
    lockedDisabled: true,
    lockedHint: "Complete a constelação no Cosmos para usar este astro no foco",
  },
};
