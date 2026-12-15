import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { CategoryChooser } from "@/view/components/CategoryChooser";
import { CheckCircle } from "@/view/components/CheckCircle";
import { DayStrip } from "@/view/components/DayStrip";
import { ScreenHeader } from "@/view/components/ScreenHeader";
import { TextField } from "@/view/components/TextField";
import { themes } from "@/view/theme/tokens";

describe("CheckCircle", () => {
  it("anuncia o estado e alterna ao tocar", async () => {
    const onToggle = jest.fn();
    await render(<CheckCircle checked={false} onToggle={onToggle} accessibilityLabel="Concluir tarefa Revisar SOLID" />);

    const box = screen.getByRole("checkbox", { name: "Concluir tarefa Revisar SOLID" });
    expect(box.props.accessibilityState.checked).toBe(false);
    await fireEvent.press(box);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("marcado, expõe checked verdadeiro", async () => {
    await render(<CheckCircle checked onToggle={jest.fn()} accessibilityLabel="Desmarcar tarefa" />);
    expect(screen.getByRole("checkbox").props.accessibilityState.checked).toBe(true);
  });

  // O Android só troca o traço quando `borderStyle` tem valor (#462): o contínuo precisa ser explícito.
  it("troca entre tracejado fora do dia e contínuo no dia, nos dois sentidos", async () => {
    const circle = (inactive: boolean) => (
      <CheckCircle checked={false} inactive={inactive} onToggle={jest.fn()} accessibilityLabel="Concluir rotina Cálculo" />
    );
    const borderStyle = () => StyleSheet.flatten(screen.getByTestId("check-circle-mark").props.style).borderStyle;

    await render(circle(true));
    expect(borderStyle()).toBe("dashed");
    await screen.rerender(circle(false));
    expect(borderStyle()).toBe("solid");
    await screen.rerender(circle(true));
    expect(borderStyle()).toBe("dashed");
  });
});

describe("ScreenHeader", () => {
  it("mostra o título como cabeçalho e volta pelo botão nomeado", async () => {
    const onBack = jest.fn();
    await render(<ScreenHeader title="Nova rotina" backLabel="Voltar sem criar" onBack={onBack} />);

    expect(screen.getByRole("header", { name: "Nova rotina" })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Voltar sem criar" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe("TextField", () => {
  it("no tema claro, placeholder e campo usam as cores do próprio tema", async () => {
    await render(<TextField label="Código" value="" onChangeText={jest.fn()} placeholder="Digite" theme={themes.light} />);
    const field = screen.getByLabelText("Código");
    expect(field.props.placeholderTextColor).toBe(themes.light.color["on-surface-variant"]);
    expect(StyleSheet.flatten(field.props.style).backgroundColor).toBe(themes.light.color["surface-variant"]);
  });

  it("tem rótulo visível, indica obrigatório e repassa o texto digitado", async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Nome da rotina" requirement="required" value="" onChangeText={onChangeText} />);

    expect(screen.getByText(/Nome da rotina/)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText("Nome da rotina, (obrigatório)"), "Matemática");
    expect(onChangeText).toHaveBeenCalledWith("Matemática");
  });

  it("com erro, mostra a mensagem como alerta e mantém o valor", async () => {
    await render(<TextField label="Nome da rotina" value="Mat" error="Dê um nome para a rotina." onChangeText={jest.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Dê um nome para a rotina.");
    expect(screen.getByLabelText("Nome da rotina").props.value).toBe("Mat");
  });

  it("sem erro, mostra o texto de ajuda", async () => {
    await render(<TextField label="Descrição" value="" helper="Ajuda a lembrar o objetivo." onChangeText={jest.fn()} />);
    expect(screen.getByText("Ajuda a lembrar o objetivo.")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("repassa autoComplete para o TextInput", async () => {
    await render(<TextField label="Nome do estudante" autoComplete="name" value="" onChangeText={jest.fn()} />);
    expect(screen.getByLabelText("Nome do estudante").props.autoComplete).toBe("name");
  });
});

describe("DayStrip", () => {
  it("#418: chips usam minWidth sem width fixa para expandir com texto ampliado", async () => {
    await render(
      <DayStrip
        accessibilityLabel="Dia"
        chips={[
          {
            key: "tomorrow",
            top: "Amanhã",
            main: "4",
            accessibilityLabel: "Amanhã, 4 de dezembro",
            selected: false,
            onPress: jest.fn(),
          },
        ]}
      />,
    );

    const chip = screen.getByRole("radio", { name: "Amanhã, 4 de dezembro" });
    const flatStyle = StyleSheet.flatten(chip.props.style);
    expect(flatStyle.minWidth).toBe(themes.cosmic.size.dayChipWidth);
    expect(flatStyle.width).toBeUndefined();
  });
});

describe("CategoryChooser", () => {
  it("#423: mantém espaçamento mínimo de 8 dp entre os botões de categoria", async () => {
    await render(
      <CategoryChooser
        accessibilityLabel="Categoria"
        options={[
          { id: "", label: "Sem categoria", symbol: "label" },
          { id: "math", label: "Matemática", symbol: "calculate" },
        ]}
        selectedId=""
        onSelect={jest.fn()}
      />,
    );

    const group = screen.getByRole("radio", { name: "Sem categoria" }).parent;
    expect(StyleSheet.flatten(group?.props.style).gap).toBe(themes.cosmic.space.sm);
  });
});
