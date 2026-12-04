import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { ProgressBar } from "@/view/components/ProgressBar";
import { effectTokens, themes } from "@/view/theme/tokens";

const theme = themes.cosmic;

describe("ProgressBar", () => {
  it("anuncia o papel, o nome e o valor em texto", async () => {
    await render(
      <ProgressBar now={1} max={2} accessibilityLabel="Tarefas concluídas hoje" valueText="1 de 2 concluídas, 50%" centerLabel="50%" />,
    );

    const bar = screen.getByRole("progressbar", { name: "Tarefas concluídas hoje" });
    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 2, now: 1, text: "1 de 2 concluídas, 50%" });
    expect(screen.getByTestId("progress-bar-fill")).toHaveStyle({ width: "50%" });
  });

  it("a porcentagem no meio usa on-surface com a sombra escura e acompanha a fonte", async () => {
    await render(<ProgressBar now={2} max={3} accessibilityLabel="Progresso" valueText="2 de 3" centerLabel="67%" />);

    const label = screen.getByText("67%");
    const style = StyleSheet.flatten(label.props.style);
    expect(style.color).toBe(theme.color["on-surface"]);
    expect(style.textShadowColor).toBe(effectTokens.progressLabel.halo);
    expect(label.props.allowFontScaling).toBe(true);
  });

  it("sem nada concluído, mostra só a trilha", async () => {
    await render(<ProgressBar now={0} max={0} accessibilityLabel="Progresso" valueText="0 de 0" />);

    expect(screen.queryByTestId("progress-bar-fill")).toBeNull();
    expect(StyleSheet.flatten(screen.getByRole("progressbar").props.style).backgroundColor).toBe(theme.progress.track);
  });
});
