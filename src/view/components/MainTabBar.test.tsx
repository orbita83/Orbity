import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { MainTabBar, type MainTabBarProps } from "./MainTabBar";

const mockInsets = { top: 0, right: 0, bottom: 24, left: 0 };

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => mockInsets,
}));

const routes = ["index", "tasks", "routines", "cosmos", "new-routine"].map(
  (name) => ({ key: `${name}-key`, name }),
);

const createProps = (index: number) => {
  const navigateToTab = jest.fn();
  const emit = jest.fn(() => ({ defaultPrevented: false }));

  const props = {
    state: { index, routes },
    emitter: { emit },
    navigateToTab,
  } as unknown as MainTabBarProps;

  return { props, navigateToTab, emit };
};

describe("MainTabBar", () => {
  it("seleciona Início na entrada e acompanha a rota exibida", async () => {
    const initial = createProps(0);
    const view = await render(<MainTabBar {...initial.props} />);

    expect(screen.getByRole("tab", { name: /Aba Início/ }).props.accessibilityState.selected).toBe(true);

    await view.rerender(<MainTabBar {...createProps(3).props} />);
    expect(screen.getByRole("tab", { name: /Aba Cosmos/ }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByRole("tab", { name: /Aba Início/ }).props.accessibilityState.selected).toBe(false);
  });

  it("navega ao tocar outra aba e não empilha a aba atual", async () => {
    const { props, navigateToTab, emit } = createProps(0);
    await render(<MainTabBar {...props} />);

    await fireEvent.press(screen.getByRole("tab", { name: /Aba Tarefas/ }));
    expect(emit).toHaveBeenCalledWith({ type: "tabPress", target: "tasks-key", canPreventDefault: true });
    expect(navigateToTab).toHaveBeenCalledWith("tasks-key");

    await fireEvent.press(screen.getByRole("tab", { name: /Aba Início/ }));
    expect(navigateToTab).toHaveBeenCalledTimes(1);
  });

  it("some nas telas empilhadas, como Nova rotina e Modo Foco", async () => {
    await render(<MainTabBar {...createProps(4).props} />);
    expect(screen.queryByRole("tab")).toBeNull();

    const { props } = createProps(0);
    const focusRoutes = [...routes, { key: "focus-session-key", name: "focus-session" }];
    await render(<MainTabBar {...props} state={{ ...props.state, routes: focusRoutes, index: focusRoutes.length - 1 }} />);
    expect(screen.queryByRole("tab")).toBeNull();
  });

  it("some quando a tela pede tabBarStyle display none, como na seleção múltipla", async () => {
    const { props } = createProps(1);
    const withHiddenBar = { ...props, descriptors: { "tasks-key": { options: { tabBarStyle: { display: "none" } } } } } as unknown as MainTabBarProps;
    await render(<MainTabBar {...withHiddenBar} />);
    expect(screen.queryByRole("tab")).toBeNull();
  });

  it("respeita um evento de navegação cancelado", async () => {
    const { props, navigateToTab, emit } = createProps(0);
    emit.mockReturnValue({ defaultPrevented: true });
    await render(<MainTabBar {...props} />);

    await fireEvent.press(screen.getByRole("tab", { name: /Aba Cosmos/ }));
    expect(navigateToTab).not.toHaveBeenCalled();
  });
  it("mostra quatro abas, sem Perfil", async () => {
    await render(<MainTabBar {...createProps(0).props} />);
    expect(screen.getAllByRole("tab")).toHaveLength(4);
    expect(screen.queryByRole("tab", { name: /Aba Perfil/ })).toBeNull();
  });

  it.each(["achievements", "categories", "settings"])("some na rota %s, aberta por cima das abas", async (name) => {
    const { props } = createProps(0);
    const hiddenRoutes = [...routes, { key: `${name}-key`, name }];
    await render(<MainTabBar {...props} state={{ ...props.state, routes: hiddenRoutes, index: hiddenRoutes.length - 1 }} />);
    expect(screen.queryByRole("tab")).toBeNull();
  });

  it("respeita insets horizontais de área segura em paisagem", async () => {
    mockInsets.left = 44;
    mockInsets.right = 44;
    try {
      const { props } = createProps(0);
      await render(<MainTabBar {...props} />);
      const root = screen.toJSON() as { props?: { style?: StyleProp<ViewStyle> } };
      const containerStyle = StyleSheet.flatten(root.props?.style) ?? {};
      expect(containerStyle.paddingLeft).toBe(44);
      expect(containerStyle.paddingRight).toBe(44);
      expect(containerStyle.paddingBottom).toBe(24);
    } finally {
      mockInsets.left = 0;
      mockInsets.right = 0;
    }
  });

});
