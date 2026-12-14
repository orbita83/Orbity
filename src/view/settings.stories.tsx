import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { fn } from "storybook/test";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createStudentProfileFixture } from "@/model/__fixtures__/studentProfile.fixture";
import SettingsScreen from "./settings";

const viewModel = {
  policyUrl: "https://orbita83.github.io/Orbity/privacidade/",
  openingPolicy: false,
  error: null,
  handleReturn: fn(),
  handleOpenPrivacyPolicy: fn(async () => {}),
};
const profileViewModel = {
  profile: createStudentProfileFixture(),
  name: "Alex Silva",
  loading: false,
  saving: false,
  error: null,
  validationError: null,
  isEditingName: false,
  nameInput: "Alex Silva",
  loadProfile: fn(async () => {}),
  openEditNameModal: fn(),
  closeEditNameModal: fn(),
  setNameInput: fn(),
  saveName: fn(async () => true),
  clearError: fn(),
  handleOpenAchievements: fn(),
  handleOpenCategories: fn(),
  handleOpenCosmos: fn(),
  handleOpenHelp: fn(),
};
const meta = {
  title: "Configurações/settings",
  component: SettingsScreen,
  decorators: [(Story) => <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, right: 0, bottom: 0, left: 0 } }}><Story /></SafeAreaProvider>],
  tags: ["autodocs"],
  args: { viewModel, profileViewModel },
  argTypes: { viewModel: { control: false }, profileViewModel: { control: false } },
} satisfies Meta<typeof SettingsScreen>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "Padrão" };
export const Loading: Story = { name: "Perfil carregando", args: { profileViewModel: { ...profileViewModel, loading: true, profile: null, name: "" } } };
export const Empty: Story = { name: "Perfil vazio", args: { profileViewModel: { ...profileViewModel, name: "", profile: createStudentProfileFixture({ name: "", streakDays: 0, achievementsCount: 0, studyMinutes: 0, litStars: 0, cosmos: { worldName: "Observatório de Índigo", constellationName: "Lyra", constellationLit: 0, constellationTotal: 5 } }) } } };
export const EditingName: Story = { name: "Editando o nome", args: { profileViewModel: { ...profileViewModel, isEditingName: true } } };
export const ProfileError: Story = { name: "Erro no perfil", args: { profileViewModel: { ...profileViewModel, profile: null, name: "", error: "Não foi possível carregar os dados do perfil." } } };
export const NoCosmos: Story = { name: "Sem o Cosmos", args: { profileViewModel: { ...profileViewModel, profile: createStudentProfileFixture({ cosmos: null }) } } };
export const Opening: Story = { name: "Abrindo navegador", args: { viewModel: { ...viewModel, openingPolicy: true } } };
export const Error: Story = { name: "Falha de abertura", args: { viewModel: { ...viewModel, error: "Não foi possível abrir a política de privacidade. Tente novamente ou copie o endereço abaixo para o navegador." } } };
