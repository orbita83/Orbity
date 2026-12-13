import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createDefaultCategories } from "@/model/entities/category";
import { RoutineDetailsScreenContent, type RoutineDetailsScreenContentProps } from "@/view/routine-details-content";
import { formatRoutinesCopy, ROUTINES_COPY } from "@/view/routinesCopy";

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

const baseProps = (overrides: Partial<RoutineDetailsScreenContentProps> = {}): RoutineDetailsScreenContentProps => ({
  routine: {
    id: "r1",
    title: "Rotina da manhã",
    icon: "general",
    days: [1, 3, 5],
    tasks: [
      { id: "t1", title: "Revisar resumos", done: false },
      { id: "t2", title: "Resolver exercícios", done: false },
    ],
    activeToday: true,
    doneToday: false,
  },
  completedCount: 0,
  doneToday: false,
  confirmDeleteVisible: false,
  inactiveNotice: null,
  categories: createDefaultCategories(),
  loading: false,
  errorKey: null,
  toggleTask: jest.fn(),
  moveTaskUp: jest.fn(),
  completeAll: jest.fn(),
  undoAll: jest.fn(),
  taskDraft: null,
  addedTaskTitle: null,
  openTaskDraft: jest.fn(),
  setTaskDraft: jest.fn(),
  submitTaskDraft: jest.fn(),
  closeTaskDraft: jest.fn(),
  dismissInactiveNotice: jest.fn(),
  requestDelete: jest.fn(),
  cancelDelete: jest.fn(),
  reload: jest.fn(async () => undefined),
  onBack: jest.fn(),
  onEdit: jest.fn(),
  onDeleted: jest.fn(),
  ...overrides,
});

describe("RoutineDetailsScreenContent", () => {
  it("expõe estado disabled acessível apenas no botão de subir do primeiro passo", async () => {
    const props = baseProps();
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutineDetailsScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const firstUpButton = screen.getByRole("button", {
      name: formatRoutinesCopy("task.first", { name: "Revisar resumos" }),
    });
    const secondUpButton = screen.getByRole("button", {
      name: formatRoutinesCopy("task.moveUp", { name: "Resolver exercícios" }),
    });

    expect(firstUpButton.props.accessibilityState.disabled).toBe(true);
    expect(secondUpButton.props.accessibilityState.disabled).toBe(false);

    await fireEvent.press(secondUpButton);
    expect(props.moveTaskUp).toHaveBeenCalledWith(1);
  });

  it("mostra o título fixo no topo e o nome da rotina só no card", async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutineDetailsScreenContent {...baseProps()} />
      </SafeAreaProvider>,
    );

    expect(screen.getByRole("header", { name: ROUTINES_COPY["details.title"] })).toBeTruthy();
    expect(screen.getAllByText("Rotina da manhã")).toHaveLength(1);
    expect(screen.getByRole("header", { name: "Rotina da manhã" })).toBeTruthy();
  });

  it.each([
    ["carregando", { routine: null, loading: true }],
    ["com erro", { routine: null, errorKey: "error.load" as const }],
    ["indisponível", { routine: null }],
  ])("mantém o título fixo %s", async (_state, overrides) => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutineDetailsScreenContent {...baseProps(overrides)} />
      </SafeAreaProvider>,
    );

    expect(screen.getByRole("header", { name: ROUTINES_COPY["details.title"] })).toBeTruthy();
  });

  describe("#504: adicionar tarefas no próprio detalhe", () => {
    const show = (overrides: Partial<RoutineDetailsScreenContentProps> = {}) => {
      const props = baseProps(overrides);
      return render(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...props} />
        </SafeAreaProvider>,
      ).then(() => props);
    };

    it("o botão abre o campo, sem ir para a edição, também com tarefas na rotina", async () => {
      const props = await show();
      await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.tasks.add"] }));
      expect(props.openTaskDraft).toHaveBeenCalledTimes(1);
      expect(props.onEdit).not.toHaveBeenCalled();
    });

    it("o campo aberto digita, adiciona pelo botão ou pelo teclado e fecha", async () => {
      const props = await show({ taskDraft: "Listar dúvidas" });
      const field = screen.getByLabelText(ROUTINES_COPY["details.tasks.draft"]);
      expect(screen.queryByRole("button", { name: ROUTINES_COPY["details.tasks.add"] })).toBeNull();

      await fireEvent.changeText(field, "Listar");
      expect(props.setTaskDraft).toHaveBeenCalledWith("Listar");
      await fireEvent(field, "submitEditing");
      await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.tasks.draft.addLabel"] }));
      expect(props.submitTaskDraft).toHaveBeenCalledTimes(2);
      await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.tasks.draft.closeLabel"] }));
      expect(props.closeTaskDraft).toHaveBeenCalledTimes(1);
    });

    it("sem texto, Adicionar fica desabilitado; a última adicionada é anunciada", async () => {
      await show({ taskDraft: "  ", addedTaskTitle: "Listar dúvidas" });
      const add = screen.getByRole("button", { name: ROUTINES_COPY["details.tasks.draft.addLabel"] });
      expect(add.props.accessibilityState.disabled).toBe(true);
      const status = screen.getByText(formatRoutinesCopy("details.tasks.draft.added", { name: "Listar dúvidas" }));
      expect(status.props.accessibilityLiveRegion).toBe("polite");
    });
  });
});
