import { Tabs } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { themes } from "@/view/theme/tokens";
import { AchievementToastHost } from "@/view/components/AchievementToastHost";
import { AppLifecycle } from "@/view/components/AppLifecycle";
import { MainTabBar } from "@/view/components/MainTabBar";
import { OnboardingGate } from "@/view/components/OnboardingGate";
import { ScreenFocusProvider } from "@/view/components/ScreenFocus";

// Fundo da janela raiz na cor da barra de abas (navbar.bg): é o que o Android mostra atrás da
// barra de navegação do sistema, que assim continua a MainTabBar em vez de ficar branca.
// Numa recarga a activity pode não estar pronta quando o módulo carrega e a chamada é rejeitada
// ("The current activity is no longer available", #578): a falha é ignorada aqui e a cor é aplicada
// de novo quando o layout monta, já com a activity viva.
const applyWindowBackground = () => {
  SystemUI.setBackgroundColorAsync(themes.cosmic.navbar.bg).catch(() => undefined);
};
applyWindowBackground();

/** Reaplica o fundo da janela quando o layout monta (#578). Não desenha nada. */
const WindowBackground = () => {
  useEffect(applyWindowBackground, []);
  return null;
};

// A splash nativa fica até o OnboardingGate saber se a apresentação deve aparecer (#396). O gate sempre
// termina (sucesso, falha ou prazo), então a splash nunca fica presa; erros do módulo nativo são ignorados.
SplashScreen.preventAutoHideAsync().catch(() => undefined);
const hideNativeSplash = () => {
  SplashScreen.hideAsync().catch(() => undefined);
};

type ScreenNavigation = {
  isFocused: () => boolean;
  addListener: (event: "focus" | "blur", callback: () => void) => () => void;
};

/**
 * Envolve cada aba e diz a ela se está em foco (#397). O Tabs mantém montadas as abas já visitadas; com
 * isso, o céu e o planeta delas param de animar fora de foco.
 */
const FocusAwareScreen = ({ navigation, children }: { navigation: ScreenNavigation; children: ReactNode }) => {
  const [focused, setFocused] = useState(() => navigation.isFocused());
  useEffect(() => {
    const offFocus = navigation.addListener("focus", () => setFocused(true));
    const offBlur = navigation.addListener("blur", () => setFocused(false));
    return () => {
      offFocus();
      offBlur();
    };
  }, [navigation]);
  return <ScreenFocusProvider focused={focused}>{children}</ScreenFocusProvider>;
};

const RootLayout = () => (
  <>
    <WindowBackground />
    <StatusBar style="light" />
    {/* O Expo Router 58 não aceita mais initialRouteName aqui: sem anchor, a aba inicial é a primeira tela (index). */}
    <Tabs
      backBehavior="firstRoute"
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <MainTabBar {...props} />}
      screenLayout={({ navigation, children }) => <FocusAwareScreen navigation={navigation}>{children}</FocusAwareScreen>}
    >
      <Tabs.Screen name="index" options={{ title: "Início" }} />
      <Tabs.Screen name="tasks" options={{ title: "Tarefas" }} />
      <Tabs.Screen name="routines" options={{ title: "Rotinas" }} />
      <Tabs.Screen name="cosmos" options={{ title: "Cosmos" }} />
      <Tabs.Screen name="achievements" />
      <Tabs.Screen name="categories" />
      <Tabs.Screen name="settings" options={{ title: "Configurações" }} />
      {/*
        Telas empilhadas sobre as abas: sem item na barra, que a MainTabBar esconde nelas. Elas não usam
        href: null, porque no Expo Router 58 uma aba oculta não pode ficar em foco e volta para a inicial.
      */}
      <Tabs.Screen name="new-task" options={{ title: "Nova tarefa" }} />
      <Tabs.Screen name="new-routine" options={{ title: "Nova rotina" }} />
      <Tabs.Screen name="routine-details" options={{ title: "Rotina" }} />
      <Tabs.Screen name="task-details" options={{ title: "Tarefa" }} />
      <Tabs.Screen name="focus-session" options={{ title: "Modo Foco" }} />
      <Tabs.Screen name="onboarding" options={{ title: "Apresentação" }} />
    </Tabs>
    {/*
      Efeitos globais da sessão (ADR-0003): lembretes com o app aberto e toque no lembrete.
      Fica depois das abas para que o navegador já exista quando o toque do início a frio navegar (#270).
    */}
    <AppLifecycle />
    {/* Toast global de conquista desbloqueada, sobre todas as telas (#216, conquistas.md D5). */}
    <AchievementToastHost />
    {/* Primeira abertura: leva à apresentação (F0) e cobre a tela até saber se ela deve aparecer. */}
    <OnboardingGate onReady={hideNativeSplash} />
  </>
);

export default RootLayout;
