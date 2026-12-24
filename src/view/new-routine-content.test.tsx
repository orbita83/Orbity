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
  startTime: null,
  timePicker: null,
  reminder: false,
  reminderPermissionNotice: null,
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
  openTimePicker: jest.fn(),
  pickHour: jest.fn(),
  pickQuarter: jest.fn(),
  backToHours: jest.fn(),
  closeTimePicker: jest.fn(),
  clearTime: jest.fn(),
  toggleReminder: jest.fn(),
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

  it("#501: sem horário, o chip convida a definir; com horário, mostra o valor e oferece Sem horário", async () => {
    const props = baseProps();
    const { rerender } = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} />
      </SafeAreaProvider>,
    );
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["form.time.addLabel"] }));
    expect(props.openTimePicker).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: ROUTINES_COPY["form.time.clearLabel"] })).toBeNull();

    const withTime = baseProps({ startTime: "07:30" });
    await rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...withTime} />
      </SafeAreaProvider>,
    );
    const chip = screen.getByRole("button", { name: formatRoutinesCopy("form.time.changeLabel", { time: "07:30" }) });
    expect(StyleSheet.flatten(chip.props.style).minHeight).toBeGreaterThanOrEqual(themes.cosmic.target.minSize);
    expect(screen.getByText("07:30")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["form.time.clearLabel"] }));
    expect(withTime.clearTime).toHaveBeenCalledTimes(1);
  });

  it("#501: com horário, o lembrete é um interruptor com o estado no texto; sem horário, não aparece", async () => {
    const props = baseProps();
    const { rerender } = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} />
      </SafeAreaProvider>,
    );
    expect(screen.queryByRole("switch")).toBeNull();

    const on = baseProps({ startTime: "19:00", reminder: true });
    await rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...on} />
      </SafeAreaProvider>,
    );
    const toggle = screen.getByRole("switch", { name: formatRoutinesCopy("form.reminder.label", { time: "19:00" }) });
    expect(toggle.props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByText(ROUTINES_COPY["form.reminder.on"])).toBeTruthy();
    await fireEvent.press(toggle);
    expect(on.toggleReminder).toHaveBeenCalledTimes(1);

    await rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...baseProps({ startTime: "19:00", reminder: false })} />
      </SafeAreaProvider>,
    );
    expect(screen.getByRole("switch").props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByText(ROUTINES_COPY["form.reminder.off"])).toBeTruthy();
  });

  it("#501: sem permissão, o aviso de sucesso explica como ativar as notificações", async () => {
    const notice = "Rotina salva! Para receber o lembrete no horário dela, ative as notificações nas configurações do aparelho.";
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...baseProps({ name: "Inglês", created: true, reminderPermissionNotice: notice })} />
      </SafeAreaProvider>,
    );
    expect(screen.getByText(notice)).toBeTruthy();
  });

  it("#501: a grade mostra as horas e, depois da hora, os quartos de hora marcando o horário atual", async () => {
    const props = baseProps({ startTime: "07:30", timePicker: { hour: null } });
    const { rerender } = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} />
      </SafeAreaProvider>,
    );
    expect(screen.getByText(ROUTINES_COPY["timeGrid.title"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("radio", { name: formatRoutinesCopy("timeGrid.hour", { h: 8 }) }));
    expect(props.pickHour).toHaveBeenCalledWith(8);

    const minutes = baseProps({ startTime: "07:30", timePicker: { hour: 7 } });
    await rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...minutes} />
      </SafeAreaProvider>,
    );
    expect(screen.getByText(formatRoutinesCopy("timeGrid.minutes", { hour: "07" }))).toBeTruthy();
    await fireEvent.press(screen.getByRole("radio", { name: "07:45" }));
    expect(minutes.pickQuarter).toHaveBeenCalledWith(45);
    expect(screen.getByRole("radio", { name: "07:30" }).props.accessibilityState).toMatchObject({ checked: true });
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
