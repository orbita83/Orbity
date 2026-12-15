import { render } from "@testing-library/react-native";
import * as SystemUI from "expo-system-ui";
import RootLayout from "@/app/_layout";
import { themes } from "@/view/theme/tokens";

// O layout raiz pinta o fundo da janela atrás da barra de navegação do sistema (#145). Numa recarga a
// activity pode não existir ainda e a chamada é rejeitada (#578): a falha não pode virar erro não tratado e a
// cor tem de ser aplicada de novo quando o layout monta.
jest.mock("expo-system-ui", () => ({ setBackgroundColorAsync: jest.fn(() => Promise.resolve()) }));
jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: () => Promise.resolve(true),
  hideAsync: () => Promise.resolve(),
}));
jest.mock("expo-status-bar", () => ({ StatusBar: () => null }));
jest.mock("expo-router", () => {
  const Screen = () => null;
  const Tabs = Object.assign(() => null, { Screen });
  return { Tabs };
});
jest.mock("@/view/components/AchievementToastHost", () => ({ AchievementToastHost: () => null }));
jest.mock("@/view/components/AppLifecycle", () => ({ AppLifecycle: () => null }));
jest.mock("@/view/components/MainTabBar", () => ({ MainTabBar: () => null }));
jest.mock("@/view/components/OnboardingGate", () => ({ OnboardingGate: () => null }));

const mockSetBackground = SystemUI.setBackgroundColorAsync as jest.Mock;

describe("RootLayout: fundo da janela atrás da barra do sistema", () => {
  beforeEach(() => mockSetBackground.mockReset());

  it("aplica a cor da barra de abas quando o layout monta", async () => {
    mockSetBackground.mockResolvedValue(undefined);

    await render(<RootLayout />);

    expect(mockSetBackground).toHaveBeenCalledWith(themes.cosmic.navbar.bg);
  });

  it("ignora a rejeição do módulo nativo (activity indisponível), sem erro não tratado", async () => {
    mockSetBackground.mockRejectedValue(new Error("The current activity is no longer available"));
    const unhandled = jest.fn();
    process.on("unhandledRejection", unhandled);

    await render(<RootLayout />);
    await new Promise((resolve) => setTimeout(resolve, 0));

    process.off("unhandledRejection", unhandled);
    expect(mockSetBackground).toHaveBeenCalled();
    expect(unhandled).not.toHaveBeenCalled();
  });
});
