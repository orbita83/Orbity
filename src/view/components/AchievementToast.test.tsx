import { fireEvent, render, screen } from "@testing-library/react-native";
import { ACHIEVEMENT_CATALOG } from "@/model/entities/achievement";
import { ACHIEVEMENTS_COPY } from "@/view/achievementsCopy";
import { AchievementToast } from "@/view/components/AchievementToast";

const byId = (id: string) => ACHIEVEMENT_CATALOG.find((definition) => definition.id === id)!;

describe("AchievementToast", () => {
  it("anuncia a conquista, a estrela e abre ao tocar", async () => {
    const onPress = jest.fn();
    await render(
      <AchievementToast achievement={byId("first-task")} queued={0} leaving={false} reduceMotion onPress={onPress} />,
    );

    const toast = screen.getByRole("button", { name: /Conquista alcançada! Primeira tarefa\. \+1 estrela\. Toque/ });
    expect(toast.props.accessibilityLiveRegion).toBe("polite");
    expect(screen.getByText(ACHIEVEMENTS_COPY["toast.reward"])).toBeTruthy();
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
});
