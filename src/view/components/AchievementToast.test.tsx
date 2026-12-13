import { fireEvent, render, screen } from "@testing-library/react-native";
import { ACHIEVEMENT_CATALOG } from "@/model/entities/achievement";
import { worlds } from "@/model/entities/cosmos";
import { ACHIEVEMENTS_COPY } from "@/view/achievementsCopy";
import { AchievementToast } from "@/view/components/AchievementToast";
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
