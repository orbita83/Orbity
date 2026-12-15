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
  name: "Alex Silva",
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
  handleOpenCosmos: jest.fn(),
  handleOpenHelp: jest.fn(),
});

describe("Configurações e privacidade", () => {
  it("explica a abertura externa e encaminha o toque", async () => {
    const viewModel = createViewModel();
    await render(<SettingsScreen viewModel={viewModel} profileViewModel={createProfileViewModel()} />);
    const button = screen.getByRole("link", { name: "Política de privacidade" });
    expect(button.props.accessibilityHint).toContain("navegador externo");
    await fireEvent.press(button);
    expect(viewModel.handleOpenPrivacyPolicy).toHaveBeenCalledTimes(1);
    // A política é uma linha de link, não um botão primário: o endereço só aparece se a abertura falhar.
    expect(screen.queryByRole("button", { name: "Política de privacidade" })).toBeNull();
    expect(screen.queryByText(viewModel.policyUrl)).toBeNull();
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

  it("mostra a seção de código só quando a ViewModel do código é passada e encaminha o envio", async () => {
    const { rerender } = await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={createProfileViewModel()} />);
    expect(screen.queryByRole("header", { name: "Código" })).toBeNull();

    const codeViewModel = {
      code: "ORBITY-ASTROS",
      applying: false,
      error: null as string | null,
      statusText: null as string | null,
      setCode: jest.fn(),
      submit: jest.fn(async () => {}),
    };
    await rerender(<SettingsScreen viewModel={createViewModel()} profileViewModel={createProfileViewModel()} codeViewModel={codeViewModel} />);
    expect(screen.getByRole("header", { name: "Código" })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Aplicar código" }));
    expect(codeViewModel.submit).toHaveBeenCalledTimes(1);
  });

  it("volta ao início pelo cabeçalho", async () => {
    const viewModel = createViewModel();
    await render(<SettingsScreen viewModel={viewModel} profileViewModel={createProfileViewModel()} />);
    await fireEvent.press(screen.getByRole("button", { name: "Voltar ao início" }));
    expect(viewModel.handleReturn).toHaveBeenCalledTimes(1);
  });
});

describe("Configurações: perfil (#379)", () => {
  it("mostra o nome e as seções na ordem da proposta, sem subtítulo \"Explorando\"", async () => {
    const profile = createProfileViewModel();
    await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    expect(screen.getByText(profile.name)).toBeTruthy();
    expect(screen.queryByText(/^Explorando/)).toBeNull();
    const headers = screen.getAllByRole("header").map((header) => header.props.children);
    expect(headers).toEqual(["Configurações", "Sua jornada", "Atalhos", "Ajuda e privacidade"]);
    expect(screen.getByText(profile.name).props.numberOfLines).toBeUndefined();
  });

  it("abre a edição do nome pelo cartão inteiro e salva pelo modal", async () => {
    const profile = createProfileViewModel();
    const view = await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    const card = screen.getByRole("button", { name: "Alex Silva. Editar nome" });
    await fireEvent.press(card);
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

  it("encaminha os atalhos Conquistas e Categorias, com o resumo de cada um", async () => {
    const profile = createProfileViewModel();
    await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    await fireEvent.press(screen.getByRole("link", { name: "Conquistas, 5 de 17" }));
    await fireEvent.press(screen.getByRole("link", { name: "Categorias, 6" }));
    expect(profile.handleOpenAchievements).toHaveBeenCalledTimes(1);
    expect(profile.handleOpenCategories).toHaveBeenCalledTimes(1);
  });

  it("abre o Cosmos pelo cartão Seu cosmos, que mostra a constelação em andamento", async () => {
    const profile = createProfileViewModel();
    await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    const card = screen.getByRole("link", {
      name: "Seu cosmos: Observatório de Índigo. Constelação Lyra, 3 de 5 estrelas",
    });
    expect(screen.getByText("Lyra 3/5")).toBeTruthy();
    await fireEvent.press(card);
    expect(profile.handleOpenCosmos).toHaveBeenCalledTimes(1);
  });

  it("não mostra o cartão do Cosmos nem o subtítulo quando o perfil não tem o resumo do Cosmos", async () => {
    const profile = { ...createProfileViewModel(), profile: createStudentProfileFixture({ cosmos: null }) };
    await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    expect(screen.queryByRole("link", { name: /^Seu cosmos/ })).toBeNull();
    expect(screen.queryByText(/^Explorando/)).toBeNull();
  });

  it("abre \"Como funciona?\" em Ajuda e privacidade (ajuda consistente, NIE-10)", async () => {
    const profile = createProfileViewModel();
    await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    await fireEvent.press(screen.getByRole("link", { name: "Como funciona?" }));
    expect(profile.handleOpenHelp).toHaveBeenCalledTimes(1);
  });

  it("oculta os atalhos durante o carregamento e os mantém quando a consulta falha", async () => {
    const profile = createProfileViewModel();
    const view = await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={{ ...profile, loading: true, profile: null }} />);
    expect(screen.queryByRole("link", { name: /^Conquistas/ })).toBeNull();
    expect(screen.getByLabelText("Carregando métricas do perfil")).toBeTruthy();
    // A política de privacidade continua disponível enquanto o perfil carrega.
    expect(screen.getByRole("link", { name: "Política de privacidade" })).toBeTruthy();

    await view.rerender(<SettingsScreen viewModel={createViewModel()} profileViewModel={{ ...profile, profile: null, error: "Falha temporária." }} />);
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByText("Métricas indisponíveis no momento.")).toBeTruthy();
  });

  it("preserva dados conhecidos durante salvamento e erro de edição", async () => {
    const profile = { ...createProfileViewModel(), saving: true, error: "Não foi possível salvar o nome." };
    await render(<SettingsScreen viewModel={createViewModel()} profileViewModel={profile} />);
    expect(screen.getByLabelText("42 horas de estudo")).toBeTruthy();
    expect(screen.queryByLabelText("Carregando métricas do perfil")).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(5);
  });
});
