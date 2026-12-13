import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { fn } from "storybook/test";
import { ProfileShortcutItem } from "./ProfileShortcutItem";
import { themes } from "../theme/tokens";

const meta = { title: "Perfil/ProfileShortcutItem", component: ProfileShortcutItem, tags: ["autodocs"], args: { title: "Conquistas", description: "Acompanhe suas conquistas", icon: "emoji_events", onPress: fn(), theme: themes.cosmic }, argTypes: { theme: { control: false } }, parameters: { docs: { description: { component: "Atalho do Perfil. O destino vem da ViewModel pela ação `onPress`; na prévia isolada, inspecione anatomia, foco e estados." } } } } satisfies Meta<typeof ProfileShortcutItem>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Achievements: Story = { name: "Conquistas", args: { value: "5 de 17" } };
export const Categories: Story = { name: "Categorias", args: { title: "Categorias", description: "Organize suas categorias de estudo", icon: "category", value: "6" } };
export const Help: Story = { name: "Como funciona?", args: { title: "Como funciona?", description: "Rever a apresentação do Orbity", icon: "help_outline" } };
export const External: Story = { name: "Link externo", args: { title: "Política de privacidade", description: "Abre a política no navegador externo.", icon: "shield", external: true } };
export const Busy: Story = { name: "Abrindo", args: { title: "Política de privacidade", description: "Abre a política no navegador externo.", icon: "shield", external: true, busy: true } };
export const Loading: Story = { name: "Carregando", args: { loading: true } };
export const Light: Story = { name: "Claro", args: { theme: themes.light } };
export const Dark: Story = { name: "Escuro", args: { theme: themes.dark } };
