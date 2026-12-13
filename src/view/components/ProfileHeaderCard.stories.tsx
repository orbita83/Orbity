import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { fn } from "storybook/test";
import { ProfileHeaderCard } from "./ProfileHeaderCard";
import { themes } from "../theme/tokens";

const meta = {
  title: "Perfil/ProfileHeaderCard",
  component: ProfileHeaderCard,
  tags: ["autodocs"],
  args: {
    name: "Alex Silva",
    subtitle: "Explorando Observatório de Índigo",
    loading: false,
    onEditPress: fn(),
  },
  argTypes: {
    theme: { control: false, table: { disable: true } },
    onEditPress: { control: false },
    name: {
      control: "text",
      description: "Nome completo do estudante exibido no cartão de identificação.",
    },
    subtitle: {
      control: "text",
      description: "Linha abaixo do nome: o planeta que o estudante explora no Cosmos.",
    },
    loading: {
      control: "boolean",
      description: "Exibe o estado de esqueleto enquanto as informações são carregadas.",
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Cartão de identificação do estudante no topo de Configurações (#379). " +
          "O cartão inteiro edita o nome e mostra \"Editar\" visível; avatar de 48 × 48 dp, " +
          "nome que quebra linha com o texto ampliado e o planeta explorado como subtítulo.",
      },
    },
  },
  render: (args, context) => (
    <ProfileHeaderCard
      {...args}
      theme={
        themes[
          context.globals.theme === "light"
            ? "light"
            : context.globals.theme === "dark"
              ? "dark"
              : "cosmic"
        ]
      }
    />
  ),
} satisfies Meta<typeof ProfileHeaderCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

export const Carregando: Story = {
  args: {
    loading: true,
  },
};

export const SemNome: Story = {
  name: "Sem nome (primeiro uso)",
  args: {
    name: "",
  },
};

export const SemCosmos: Story = {
  name: "Sem subtítulo",
  args: {
    subtitle: undefined,
  },
};

export const NomeLongo: Story = {
  args: {
    name: "Alexandre Henrique de Alencar Mendonça dos Santos",
  },
};
