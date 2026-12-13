import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createDefaultCategories } from "@/model/entities/category";
import { TaskDetailsScreenContent, type TaskDetailsScreenContentProps } from "@/view/task-details-content";
import { TASKS_COPY } from "@/view/tasksCopy";
import type { TaskDetails } from "@/viewmodel/useTaskDetailsViewModel";

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

const TASK: TaskDetails = {
  id: "t1",
  title: "Estudar para IHC",
  description: "Capítulo 3",
  start: { weekday: 2, day: 20, month: 10, year: 2026, time: "14:00" },
  end: { weekday: 2, day: 20, month: 10, year: 2026, time: "15:00" },
  durationMinutes: 60,
  category: "reading",
  completed: false,
};

const renderDetails = async (overrides: Partial<TaskDetailsScreenContentProps> = {}) => {
  const props: TaskDetailsScreenContentProps = {
    task: TASK,
    categories: createDefaultCategories(),
    loading: false,
    errorKey: null,
    toggleCompleted: jest.fn(),
    reload: jest.fn(async () => undefined),
    onBack: jest.fn(),
    onEdit: jest.fn(),
    ...overrides,
  };
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <TaskDetailsScreenContent {...props} />
    </SafeAreaProvider>,
  );
  return props;
};

describe("TaskDetailsScreenContent (protótipo 0.4)", () => {
  it("mostra o resumo, o estado e o Quando com dia, hora e duração", async () => {
    await renderDetails();

    expect(screen.getByRole("header", { name: "Estudar para IHC" })).toBeTruthy();
    expect(screen.getByLabelText("Pendente")).toBeTruthy();
    expect(screen.getByLabelText("Categoria: Leitura")).toBeTruthy();
    expect(screen.getByText("1 h")).toBeTruthy();
    expect(screen.getByLabelText("Início: terça, 20 de outubro de 2026, 14:00")).toBeTruthy();
    expect(screen.getByLabelText("Término: terça, 20 de outubro de 2026, 15:00")).toBeTruthy();
    expect(screen.getAllByText("ter, 20 de outubro")).toHaveLength(2);
    expect(screen.queryByText(/Para excluir/)).toBeNull();
  });

  it("Editar no cabeçalho abre a edição e o rodapé conclui a tarefa", async () => {
    const props = await renderDetails();

    await fireEvent.press(screen.getByRole("button", { name: "Editar" }));
    expect(props.onEdit).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Marcar como concluída" }));
    expect(props.toggleCompleted).toHaveBeenCalledTimes(1);
  });

  it("concluída, mostra o selo Concluída e o botão de desmarcar", async () => {
    const props = await renderDetails({ task: { ...TASK, completed: true } });

    expect(screen.getByLabelText("Concluída")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Marcar como concluída" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Desmarcar conclusão" }));
    expect(props.toggleCompleted).toHaveBeenCalledTimes(1);
  });

  it("sem data nem categoria, oferece Definir data e diz Sem categoria", async () => {
    const props = await renderDetails({
      task: {
        ...TASK,
        start: undefined,
        end: undefined,
        durationMinutes: undefined,
        category: undefined,
        description: undefined,
      },
    });

    expect(screen.getByText("Sem data")).toBeTruthy();
    expect(screen.getByText("Sem categoria")).toBeTruthy();
    expect(screen.queryByText("1 h")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Definir data" }));
    expect(props.onEdit).toHaveBeenCalledTimes(1);
  });

  it("sem a tarefa, mostra o aviso de não encontrada", async () => {
    await renderDetails({ task: null });
    expect(screen.getByText("Tarefa não encontrada")).toBeTruthy();
  });

  it("com erro, exibe alerta sem engolir o botão Tentar novamente e aciona reload", async () => {
    const props = await renderDetails({ task: null, errorKey: "error.load" });

    const alert = screen.getByRole("alert");
    expect(alert.props.accessibilityLiveRegion).toBe("polite");
    expect(alert).toHaveTextContent(TASKS_COPY["error.load"]);
    expect(alert).not.toHaveTextContent(TASKS_COPY["error.retry"]);

    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["error.retry"] }));
    expect(props.reload).toHaveBeenCalledTimes(1);
  });
});
