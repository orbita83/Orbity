import { fireEvent, render, screen } from "@testing-library/react-native";
import { createStudentProfileFixture } from "@/model/__fixtures__/studentProfile.fixture";
import type { ProfileActions, ProfileState } from "@/viewmodel/useProfileViewModel";
import SettingsScreen from "./settings";

// Isola a apresentação; a navegação real é exercitada em settings-navigation.test.tsx.
jest.mock("./components/MaterialSymbol", () => ({ MaterialSymbol: () => null }));

jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: jest.requireActual<typeof import("react-native")>("react-native").View,
}));

const createViewModel = () => ({
  policyUrl: "https://orbita83.github.io/Orbity/privacidade/",
  openingPolicy: false,
  error: null as string | null,
  handleReturn: jest.fn(),
  handleOpenPrivacyPolicy: jest.fn(async () => {}),
});

const createProfileViewModel = (): ProfileState & ProfileActions => ({
  profile: createStudentProfileFixture(),
  loading: false,
  saving: false,
  error: null,
  validationError: null,
  isEditingName: false,
  nameInput: "Alex Silva",
  loadProfile: jest.fn(async () => {}),
  openEditNameModal: jest.fn(),
  closeEditNameModal: jest.fn(),
  setNameInput: jest.fn(),
  saveName: jest.fn(async () => true),
  clearError: jest.fn(),
  handleOpenAchievements: jest.fn(),
  handleOpenCategories: jest.fn(),
});

describe("Configurações e privacidade", () => {
  it("explica a abertura externa e encaminha o toque", async () => {
    const viewModel = createViewModel();
    await render(<SettingsScreen viewModel={viewModel} profileViewModel={createProfileViewModel()} />);
    const button = screen.getByRole("link", { name: "Política de privacidade" });
    expect(button.props.accessibilityHint).toContain("navegador externo");
    await fireEvent.press(button);
    expect(viewModel.handleOpenPrivacyPolicy).toHaveBeenCalledTimes(1);
    expect(screen.getByText(viewModel.policyUrl).props.selectable).toBe(true);
  }, 30000);

  it("anuncia a abertura em andamento e desabilita a ação", async () => {
    await render(<SettingsScreen viewModel={{ ...createViewModel(), openingPolicy: true }} profileViewModel={createProfileViewModel()} />);
    expect(screen.getByRole("link", { name: "Política de privacidade" }).props.accessibilityState)
      .toEqual({ busy: true, disabled: true });
    expect(screen.getByText("Abrindo o navegador…")).toBeTruthy();
  });

  it("mostra erro e mantém o endereço disponível para copiar", async () => {
    const viewModel = { ...createViewModel(), error: "Não foi possível abrir a política." };
    await render(<SettingsScreen viewModel={viewModel} profileViewModel={createProfileViewModel()} />);
    expect(screen.getByRole("alert").props.children).toBe(viewModel.error);
    expect(screen.getByText(viewModel.policyUrl).props.selectable).toBe(true);
  });

  it("volta ao início pelo cabeçalho", async () => {
    const viewModel = createViewModel();
    await render(<SettingsScreen viewModel={viewModel} profileViewModel={createProfileViewModel()} />);
    await fireEvent.press(screen.getByRole("button", { name: "Voltar ao início" }));
    expect(viewModel.handleReturn).toHaveBeenCalledTimes(1);
  });
});

describe("Configurações: seção Meu perfil", () => {
  it("mostra o título da seção como cabeçalho e o nome do estudante", async () => {
    const profile = createProfileViewModel();
    await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    expect(screen.getByRole("header", { name: "Meu perfil" })).toBeTruthy();
    const studentName = screen.getByText(profile.profile?.name ?? "");
    expect(studentName).toBeTruthy();
    expect(studentName.props.numberOfLines).toBeUndefined();
  });

  it("abre a edição do nome e salva pelo modal", async () => {
    const profile = createProfileViewModel();
    const view = await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    await fireEvent.press(screen.getByLabelText("Editar nome do perfil"));
    expect(profile.openEditNameModal).toHaveBeenCalledTimes(1);

    await view.rerender(<SettingsScreen viewModel={createViewModel()} profileViewModel={{ ...profile, isEditingName: true, nameInput: "Alex Silva Atualizado" }} />);
    expect(screen.getByText("Editar nome")).toBeTruthy();
    expect(screen.getByDisplayValue("Alex Silva Atualizado")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Salvar" }));
    expect(profile.saveName).toHaveBeenCalledTimes(1);
  });

  it("mostra o erro do perfil e permite tentar de novo", async () => {
    const profile = { ...createProfileViewModel(), profile: null, error: "Falha na conexão de rede." };
    await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    expect(screen.getByText("Falha na conexão de rede.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(profile.clearError).toHaveBeenCalledTimes(1);
    expect(profile.loadProfile).toHaveBeenCalledTimes(1);
  });

  it("encaminha os atalhos Conquistas e Categorias", async () => {
    const profile = createProfileViewModel();
    await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    await fireEvent.press(screen.getByRole("link", { name: "Conquistas" }));
    await fireEvent.press(screen.getByRole("link", { name: "Categorias" }));
    expect(profile.handleOpenAchievements).toHaveBeenCalledTimes(1);
    expect(profile.handleOpenCategories).toHaveBeenCalledTimes(1);
  });

  it("oculta os atalhos durante o carregamento e os mantém quando a consulta falha", async () => {
    const profile = createProfileViewModel();
    const view = await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={{ ...profile, loading: true, profile: null }} />);
    expect(screen.queryByRole("link", { name: "Conquistas" })).toBeNull();
    expect(screen.getByLabelText("Carregando métricas do perfil")).toBeTruthy();
    // A política de privacidade continua disponível enquanto o perfil carrega.
    expect(screen.getByRole("link", { name: "Política de privacidade" })).toBeTruthy();

    await view.rerender(<SettingsScreen viewModel={createViewModel()} profileViewModel={{ ...profile, profile: null, error: "Falha temporária." }} />);
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByText("Métricas indisponíveis no momento.")).toBeTruthy();
  });

  it("preserva dados conhecidos durante salvamento e erro de edição", async () => {
    const profile = { ...createProfileViewModel(), saving: true, error: "Não foi possível salvar o nome." };
    await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    expect(screen.getByLabelText("42 horas de estudo")).toBeTruthy();
    expect(screen.queryByLabelText("Carregando métricas do perfil")).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });
});
