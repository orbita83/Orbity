import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { StrikeText } from "@/view/components/StrikeText";
import { TaskCard } from "@/view/components/TaskCard";
import { themes } from "@/view/theme/tokens";

const layout = {
  nativeEvent: {
    lines: [
      { x: 0, y: 0, width: 180, height: 24, text: "Revisar funções de ", ascender: 0, descender: 0, capHeight: 0, xHeight: 0 },
      { x: 0, y: 24, width: 90, height: 24, text: "segundo grau", ascender: 0, descender: 0, capHeight: 0, xHeight: 0 },
    ],
  },
};

const strikes = () => screen.queryAllByTestId("strike-line", { includeHiddenElements: true });

describe("StrikeText (#404)", () => {
  it("desenha um risco de 2 dp em cada linha do texto quando riscado", async () => {
    await render(<StrikeText text="Revisar funções de segundo grau" struck />);
    await fireEvent(screen.getByText("Revisar funções de segundo grau"), "textLayout", layout);

    const lines = strikes();
    expect(lines).toHaveLength(2);
    const merged = StyleSheet.flatten(lines[1].props.style);
    expect(merged).toMatchObject({ height: themes.cosmic.focus.ringWidth, width: 90, left: 0 });
    expect(merged.backgroundColor).toBe(themes.cosmic.color.action);
  });

  it("risca e desfaz na hora, sem depender de um novo layout do texto", async () => {
    const view = await render(<StrikeText text="Ler capítulo 3" struck={false} />);
    await fireEvent(screen.getByText("Ler capítulo 3"), "textLayout", layout);
    expect(strikes()).toHaveLength(0);

    await view.rerender(<StrikeText text="Ler capítulo 3" struck />);
    expect(strikes()).toHaveLength(2);

    await view.rerender(<StrikeText text="Ler capítulo 3" struck={false} />);
    expect(strikes()).toHaveLength(0);
  });
});

describe("TaskCard concluído (#404)", () => {
  it("troca a cor do título e o risco junto com o estado", async () => {
    const view = await render(<TaskCard title="Ler capítulo 3" completed={false} onToggleCompleted={jest.fn()} />);
    const title = () => screen.getByText("Ler capítulo 3");
    await fireEvent(title(), "textLayout", layout);
    expect(StyleSheet.flatten(title().props.style).color).toBe(themes.cosmic.color["on-surface"]);
    expect(strikes()).toHaveLength(0);

    await view.rerender(<TaskCard title="Ler capítulo 3" completed onToggleCompleted={jest.fn()} />);
    expect(StyleSheet.flatten(title().props.style).color).toBe(themes.cosmic.color["on-surface-variant"]);
    expect(strikes()).toHaveLength(2);
    expect(screen.getByRole("checkbox", { name: "Desmarcar tarefa: Ler capítulo 3" }).props.accessibilityState.checked).toBe(true);
  });
});
