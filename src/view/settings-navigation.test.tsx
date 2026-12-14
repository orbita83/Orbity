import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { usePathname } from "expo-router";
import { Linking, Text } from "react-native";
import RootLayout from "@/app/_layout";
import AchievementsScreen from "./achievements";
import CategoriesScreen from "./categories";
import SettingsScreen from "./settings";
import { mockStudentProfile } from "@/model/__fixtures__/studentProfile.fixture";
import type { IProfileUseCases } from "@/usecase/iProfileUseCases";
import { useProfileViewModel } from "@/viewmodel/useProfileViewModel";
import { useSettingsViewModel } from "@/viewmodel/useSettingsViewModel";

// ViewModels reais com o perfil sobre um Use Case falso: os atalhos navegam pelas ações da ViewModel.
const profileUseCases: IProfileUseCases = {
  getProfile: async () => mockStudentProfile,
  updateName: async (name) => ({ ...mockStudentProfile, name }),
};
const Settings = () => {
  const [state, actions] = useSettingsViewModel();
  const [profileState, profileActions] = useProfileViewModel(profileUseCases);
  return <SettingsScreen viewModel={{ ...state, ...actions }} profileViewModel={{ ...profileState, ...profileActions }} />;
};
const Path = () => <Text>{usePathname()}</Text>;
const routes = { _layout: RootLayout, index: Path, tasks: Path, routines: Path, cosmos: Path, achievements: AchievementsScreen, categories: CategoriesScreen, settings: Settings };

describe("Navegação integrada de Configurações", () => {
  it("a barra tem quatro abas e nenhuma delas é Perfil", async () => {
    await renderRouter(routes, { initialUrl: "/" });
    await waitFor(() => expect(screen.getAllByRole("tab")).toHaveLength(4));
    expect(screen.queryByRole("tab", { name: /Aba Perfil/ })).toBeNull();
  });

  it("chega à política por Configurações e entrega a URL oficial ao sistema", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    try {
      await renderRouter(routes, { initialUrl: "/settings" });
      await fireEvent.press(await screen.findByRole("link", { name: "Política de privacidade" }));
      await waitFor(() => expect(open).toHaveBeenCalledWith("https://orbita83.github.io/Orbity/privacidade/"));
      expect(screen.getByRole("header", { name: "Configurações" })).toBeTruthy();
      expect(screen.queryAllByRole("tab")).toHaveLength(0);
    } finally {
      open.mockRestore();
    }
  });

  it("mostra o perfil dentro de Configurações e volta ao início", async () => {
    await renderRouter(routes, { initialUrl: "/settings" });
    expect(await screen.findByRole("header", { name: "Sua jornada" })).toBeTruthy();
    expect(await screen.findByText(mockStudentProfile.name)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Voltar ao início" }));
    await waitFor(() => expect(screen.getByText("/")).toBeTruthy());
  });

  it.each(["Conquistas", "Categorias"])("abre %s pelo atalho, sem a barra, e volta às configurações", async (title) => {
    await renderRouter(routes, { initialUrl: "/settings" });
    await fireEvent.press(await screen.findByRole("link", { name: new RegExp(`^${title}`) }));
    await waitFor(() => expect(screen.getByRole("header", { name: title })).toBeTruthy());
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    await fireEvent.press(screen.getByRole("button", { name: "Voltar às configurações" }));
    await waitFor(() => expect(screen.getByRole("header", { name: "Configurações" })).toBeTruthy());
  });

  it.each(["achievements", "categories"])("volta às configurações após URL direta /%s", async (route) => {
    await renderRouter(routes, { initialUrl: `/${route}` });
    await fireEvent.press(screen.getByRole("button", { name: "Voltar às configurações" }));
    await waitFor(() => expect(screen.getByRole("header", { name: "Configurações" })).toBeTruthy());
  });
});
