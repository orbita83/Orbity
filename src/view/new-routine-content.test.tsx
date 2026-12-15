import { fireEvent, render, screen } from "@testing-library/react-native";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createDefaultCategories } from "@/model/entities/category";
import { NewRoutineScreenContent, type NewRoutineScreenContentProps } from "@/view/new-routine-content";
import { formatRoutinesCopy, ROUTINES_COPY } from "@/view/routinesCopy";
import { themes } from "@/view/theme/tokens";

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

const baseProps = (overrides: Partial<NewRoutineScreenContentProps> = {}): NewRoutineScreenContentProps => ({
  name: "",
  icon: "general",
  description: "",
  days: [],
  tasks: [],
  draft: "",
  nameError: false,
  daysError: false,
  rejectedSubmits: 0,
  formError: null,
  submitting: false,
  created: false,
  editing: false,
  loading: false,
  discardVisible: false,
  categories: createDefaultCategories(),
  descriptionOpen: false,
  setName: jest.fn(),
  setIcon: jest.fn(),
  setDescription: jest.fn(),
  toggleDay: jest.fn(),
  setDays: jest.fn(),
  setDraft: jest.fn(),
  addTask: jest.fn(),
  addSuggestedTask: jest.fn(),
  renameTask: jest.fn(),
  removeTask: jest.fn(),
  moveTaskUp: jest.fn(),
  submit: jest.fn(),
  reset: jest.fn(),
  requestLeave: jest.fn(() => true),
  cancelLeave: jest.fn(),
  openDescription: jest.fn(),
  onBack: jest.fn(),
  onFinish: jest.fn(),
  ...overrides,
});

describe("NewRoutineScreenContent", () => {
  it("#584: o ✕ de cada passo fica à vista, com alvo de 48 dp e quadrado de 32 dp com contorno de controle, e remove só aquele passo", async () => {
    const props = baseProps({ tasks: ["Revisar", "Resolver"] });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const remove = screen.getByRole("button", { name: formatRoutinesCopy("task.remove", { name: "Resolver" }) });
    const style = StyleSheet.flatten(remove.props.style);
    expect(style.width).toBeGreaterThanOrEqual(themes.cosmic.target.minSize);
    expect(style.height).toBeGreaterThanOrEqual(themes.cosmic.target.minSize);
    const box = StyleSheet.flatten((remove.children[0] as typeof remove).props.style);
    expect(box.width).toBe(themes.cosmic.primitive["space-32"]);
    expect(box.borderColor).toBe(themes.cosmic.color["border-control"]);
    expect(box.backgroundColor).toBe(themes.cosmic.color["action-subtle"]);

    await fireEvent.press(remove);
    expect(props.removeTask).toHaveBeenCalledWith(1);
  });

  it("exibe rótulo visível acima do campo de descrição quando descriptionOpen é verdadeiro", async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...baseProps({ descriptionOpen: true })} />
      </SafeAreaProvider>,
    );

    expect(screen.getByText(ROUTINES_COPY["form.description"])).toBeTruthy();
    expect(screen.getByLabelText(ROUTINES_COPY["form.description"])).toBeTruthy();
  });

  it("oculta o campo e o rótulo de descrição quando descriptionOpen é falso", async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...baseProps({ descriptionOpen: false })} />
      </SafeAreaProvider>,
    );

    expect(screen.queryByText(ROUTINES_COPY["form.description"])).toBeNull();
    expect(screen.getByRole("button", { name: ROUTINES_COPY["form.description.add"] })).toBeTruthy();
  });

  it("exibe 'Voltar sem criar' ao criar e chama onBack ao tocar no botão de voltar", async () => {
    const props = baseProps({ editing: false });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const backButton = screen.getByRole("button", { name: "Voltar sem criar" });
    expect(backButton).toBeTruthy();
    await fireEvent.press(backButton);
    expect(props.requestLeave).toHaveBeenCalledTimes(1);
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it("exibe 'Voltar sem salvar' ao editar e chama onBack ao tocar no botão de voltar", async () => {
    const props = baseProps({ editing: true });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const backButton = screen.getByRole("button", { name: "Voltar sem salvar" });
    expect(backButton).toBeTruthy();
    await fireEvent.press(backButton);
    expect(props.requestLeave).toHaveBeenCalledTimes(1);
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it("#495: toca no passo, edita no lugar e confirma pelo teclado ou blur; texto vazio restaura o anterior", async () => {
    const props = baseProps({ tasks: ["Revisar resumos", "Resolver exercícios"] });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const editButton = screen.getByRole("button", {
      name: formatRoutinesCopy("form.steps.edit", { name: "Revisar resumos" }),
    });
    expect(editButton).toBeTruthy();

    expect(screen.queryByText(ROUTINES_COPY["form.steps.editInput"])).toBeNull();
    await fireEvent.press(editButton);
    expect(screen.getByText(ROUTINES_COPY["form.steps.editInput"])).toBeTruthy();
    const input = screen.getByLabelText(ROUTINES_COPY["form.steps.editInput"]);
    expect(input.props.value).toBe("Revisar resumos");

    await fireEvent.changeText(input, "Revisar fórmulas");
    await fireEvent(input, "submitEditing");
    expect(props.renameTask).toHaveBeenCalledWith(0, "Revisar fórmulas");

    // Texto vazio ao perder foco não chama renameTask e restaura a exibição do passo.
    await fireEvent.press(
      screen.getByRole("button", {
        name: formatRoutinesCopy("form.steps.edit", { name: "Resolver exercícios" }),
      }),
    );
    const secondInput = screen.getByLabelText(ROUTINES_COPY["form.steps.editInput"]);
    await fireEvent.changeText(secondInput, "   ");
    await fireEvent(secondInput, "blur");
    expect(props.renameTask).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Resolver exercícios")).toBeTruthy();
  });

  it("#495: tocar em Salvar durante edição inline aplica o novo texto antes de submeter", async () => {
    const props = baseProps({ editing: true, name: "Matemática", days: [1], tasks: ["Revisar"] });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} />
      </SafeAreaProvider>,
    );

    await fireEvent.press(
      screen.getByRole("button", {
        name: formatRoutinesCopy("form.steps.edit", { name: "Revisar" }),
      }),
    );
    const input = screen.getByLabelText(ROUTINES_COPY["form.steps.editInput"]);
    await fireEvent.changeText(input, "Revisar exercícios");

    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["form.editSubmit"] }));
    expect(props.renameTask).toHaveBeenCalledWith(0, "Revisar exercícios");
    expect(props.submit).toHaveBeenCalledWith({ index: 0, title: "Revisar exercícios" });
  });
});

describe("NewRoutineScreenContent: rolagem até o erro", () => {
  const tree = (props: NewRoutineScreenContentProps) => (
    <SafeAreaProvider initialMetrics={metrics}>
      <NewRoutineScreenContent {...props} />
    </SafeAreaProvider>
  );

  it("volta ao topo a cada envio recusado pelo nome, e não rola sem um novo envio", async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype as unknown as { scrollTo: (options: { y: number }) => void }, "scrollTo");
    const view = await render(tree(baseProps()));
    expect(scrollTo).not.toHaveBeenCalled();

    await view.rerender(tree(baseProps({ nameError: true, daysError: true, rejectedSubmits: 1 })));
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ y: 0 }));

    await view.rerender(tree(baseProps({ daysError: true, rejectedSubmits: 1 })));
    expect(scrollTo).toHaveBeenCalledTimes(1);

    await view.rerender(tree(baseProps({ daysError: true, rejectedSubmits: 2 })));
    expect(scrollTo).toHaveBeenCalledTimes(2);
    scrollTo.mockRestore();
  });
});
