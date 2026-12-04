import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { fn } from "storybook/test";
import { constellations, worlds } from "../../model/entities/cosmos";
import { SkyMap } from "./SkyMap";

const all = (index: number) => constellations[index].stars.map((star) => star.id);

const meta = {
  title: "Cosmos/SkyMap",
  component: SkyMap,
  args: { constellations, worlds, lit: [], reduceMotion: false, onSelect: fn(), onClose: fn() },
  parameters: { layout: "fullscreen", cosmicHome: true },
  decorators: [
    (Story) => (
      <GestureHandlerRootView>
        <View style={{ height: 760 }}>
          <Story />
        </View>
      </GestureHandlerRootView>
    ),
  ],
} satisfies Meta<typeof SkyMap>;
export default meta;

export const CeuVazio: StoryObj<typeof meta> = {};

export const DuasCompletas: StoryObj<typeof meta> = {
  args: { lit: [...all(0), ...all(2), "cyg-1", "cyg-2", "vela-1"] },
};

export const TodasCompletas: StoryObj<typeof meta> = {
  args: { lit: constellations.flatMap((group) => group.stars.map((star) => star.id)) },
};
