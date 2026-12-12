import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { themes } from "../theme/tokens";
import { RingedPlanetIcon } from "./RingedPlanetIcon";

const meta = {
  title: "Componentes/RingedPlanetIcon",
  component: RingedPlanetIcon,
  parameters: { cosmicHome: true },
  args: { size: themes.cosmic.size.dialogIcon },
} satisfies Meta<typeof RingedPlanetIcon>;
export default meta;

export const Padrao: StoryObj<typeof meta> = {};
