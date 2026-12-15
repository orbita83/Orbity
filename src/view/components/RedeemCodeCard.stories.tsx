import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { fn } from "storybook/test";
import { RedeemCodeCard } from "./RedeemCodeCard";
import { themes } from "../theme/tokens";

const meta = {
  title: "Perfil/RedeemCodeCard",
  component: RedeemCodeCard,
  tags: ["autodocs"],
  args: { code: "", onChangeCode: fn(), onSubmit: fn(), theme: themes.cosmic },
  argTypes: { theme: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "Campo de código de Configurações. O envio e o resultado vêm da ViewModel; na prévia isolada, inspecione anatomia, foco, erro e aviso.",
      },
    },
  },
} satisfies Meta<typeof RedeemCodeCard>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Empty: Story = { name: "Vazio" };
export const Filled: Story = { name: "Com código", args: { code: "ORBITY-ASTROS" } };
export const Applying: Story = { name: "Aplicando", args: { code: "ORBITY-ASTROS", applying: true } };
export const Invalid: Story = {
  name: "Código recusado",
  args: { code: "ASTROS", error: "Código não reconhecido. Confira e tente de novo." },
};
export const AlreadyUsed: Story = {
  name: "Código já usado",
  args: { code: "ORBITY-ASTROS", error: "Este código já foi usado." },
};
export const Active: Story = {
  name: "Visualização ativa",
  args: { statusText: "Todos os astros estão liberados para visualização até 15:40." },
};
export const Light: Story = { name: "Claro", args: { theme: themes.light, code: "ORBITY-ASTROS" } };
export const Dark: Story = { name: "Escuro", args: { theme: themes.dark, code: "ORBITY-ASTROS" } };
