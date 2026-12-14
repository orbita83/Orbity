import { fireEvent, render, screen } from "@testing-library/react-native";
import { ACHIEVEMENT_CATALOG } from "@/model/entities/achievement";
import { worlds } from "@/model/entities/cosmos";
import { ACHIEVEMENTS_COPY } from "@/view/achievementsCopy";
import {
  AchievementToast,
  DISMISS_DRAG,
  createUpwardDrag,
  isUpwardDrag,
  shouldDismissOnRelease,
} from "@/view/components/AchievementToast";
import { planetImages } from "@/view/planetImages";

const byId = (id: string) => ACHIEVEMENT_CATALOG.find((definition) => definition.id === id)!;

type JsonNode = { type?: string; props?: { source?: unknown }; children?: JsonNode[] };
const findImageSource = (node: unknown): unknown => {
  if (!node || typeof node !== "object") return undefined;
  const current = node as JsonNode;
  if (current.type === "Image") return current.props?.source;
  for (const child of current.children ?? []) {
    const found = findImageSource(child);
    if (found !== undefined) return found;
  }
  return undefined;
};

describe("AchievementToast", () => {
  it("#539: o leitor de tela pode dispensar o aviso sem abrir Conquistas", async () => {
    const onPress = jest.fn();
    const onDismiss = jest.fn();
    await render(
      <AchievementToast
        achievement={byId("tasks-10")}
        queued={0}
        leaving={false}
        reduceMotion
        onPress={onPress}
        onDismiss={onDismiss}
      />,
    );

    const toast = screen.getByRole("button", { name: /Conquista alcançada!/ });
    expect(toast.props.accessibilityActions).toEqual([{ name: "dismiss", label: ACHIEVEMENTS_COPY["toast.dismiss"] }]);
    await fireEvent(toast, "accessibilityAction", { nativeEvent: { actionName: "dismiss" } });
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("#539: só o arrasto vertical para cima assume o gesto, e ele dispensa a partir de metade do alvo", () => {
    expect(isUpwardDrag(0, -2)).toBe(false);
    expect(isUpwardDrag(0, 10)).toBe(false);
    expect(isUpwardDrag(30, -10)).toBe(false);
    expect(isUpwardDrag(2, -10)).toBe(true);
    expect(shouldDismissOnRelease(-(DISMISS_DRAG - 1))).toBe(false);
    expect(shouldDismissOnRelease(-DISMISS_DRAG)).toBe(true);
  });

  it("#539: um botão visível dispensa o aviso sem abrir Conquistas (MOB-6, ACE-9)", async () => {
    const onPress = jest.fn();
    const onDismiss = jest.fn();
    await render(
      <AchievementToast
        achievement={byId("tasks-10")}
        queued={0}
        leaving={false}
        reduceMotion
        onPress={onPress}
        onDismiss={onDismiss}
      />,
    );

    await fireEvent.press(screen.getByRole("button", { name: ACHIEVEMENTS_COPY["toast.dismiss"] }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("#539: sem onDismiss, o aviso não mostra o botão de dispensar", async () => {
    await render(
      <AchievementToast achievement={byId("tasks-10")} queued={0} leaving={false} reduceMotion onPress={jest.fn()} />,
    );

    expect(screen.queryByRole("button", { name: ACHIEVEMENTS_COPY["toast.dismiss"] })).toBeNull();
  });

  it("#539: o trecho que fez o gesto assumir conta no arrasto, porque o PanResponder zera o dy ao assumir", () => {
    const upward = createUpwardDrag();
    // O dedo sobe 8 dp e o gesto assume; a partir daí o PanResponder mede o dy do zero.
    upward.capture(-8);
    // Mais 16 dp depois de assumir: o arrasto total chega a 24 dp e dispensa.
    expect(upward.distance(-16)).toBe(-DISMISS_DRAG);
    expect(shouldDismissOnRelease(upward.distance(-16))).toBe(true);
    expect(shouldDismissOnRelease(-16)).toBe(false);

    // Cada gesto começa do zero.
    upward.reset();
    expect(upward.distance(-16)).toBe(-16);
    expect(shouldDismissOnRelease(upward.distance(-16))).toBe(false);
  });


  it("anuncia a conquista, as estrelas para coletar e abre ao tocar", async () => {
    const onPress = jest.fn();
    await render(
      <AchievementToast achievement={byId("tasks-10")} queued={0} leaving={false} reduceMotion onPress={onPress} />,
    );

    const toast = screen.getByRole("button", { name: /Conquista alcançada! Ritmo de estudo\. 2 de poeira estelar para coletar\. Toque/ });
    expect(toast.props.accessibilityLiveRegion).toBe("polite");
    expect(screen.getByText("2 de poeira estelar para coletar")).toBeTruthy();
    await fireEvent.press(toast);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("D13: a secreta tem título próprio e a fila aparece quando há mais avisos", async () => {
    await render(
      <AchievementToast achievement={byId("night-owl")} queued={2} leaving={false} reduceMotion onPress={jest.fn()} />,
    );

    expect(screen.getByText(ACHIEVEMENTS_COPY["toast.secretTitle"])).toBeTruthy();
    expect(screen.getByText("+2 na fila")).toBeTruthy();
  });

  it("exibe imagem do planeta, bônus real e rótulo de dispensa na variante de planeta desbloqueado", async () => {
    const onPress = jest.fn();
    await render(
      <AchievementToast
        planet={{ world: worlds[1], constellationName: "Lyra", bonus: 4 }}
        queued={0}
        leaving={false}
        reduceMotion
        onPress={onPress}
      />,
    );

    const toast = screen.getByRole("button", {
      name: "Planeta desbloqueado! Cristais de Lyra. +4 de poeira estelar de bônus. Toque para fechar.",
    });
    expect(toast.props.accessibilityLiveRegion).toBe("polite");
    expect(screen.getByText("Planeta desbloqueado!")).toBeTruthy();
    expect(screen.getByText("Cristais de Lyra")).toBeTruthy();
    expect(screen.getByText("+4 de poeira estelar de bônus")).toBeTruthy();
    expect(findImageSource(screen.toJSON())).toBe(planetImages["world-lyra"]);

    await fireEvent.press(toast);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
