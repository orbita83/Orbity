import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createCategoryFixture } from "@/model/__fixtures__/category.fixture";
import { LocalDate } from "@/model/entities/localDate";
import { TASK_CATEGORY_IDS } from "@/model/entities/task";
import { PROTOTYPE_TASKS } from "@/view/__fixtures__/taskList.fixture";
import { NewTaskScreenContent, type NewTaskScreenContentProps } from "@/view/new-task-content";
import { TASKS_COPY } from "@/view/tasksCopy";
import { TasksScreenContent, type TasksScreenContentProps } from "@/view/tasks-content";
import { themes } from "@/view/theme/tokens";
import { TIME_PICKER_OPTIONS, buildDatePickerOptions } from "@/viewmodel/useNewTaskViewModel";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };

const listProps = (overrides: Partial<TasksScreenContentProps> = {}): TasksScreenContentProps => ({
  visibleTasks: [...PROTOTYPE_TASKS],
  pendingCount: 3,
  totalCount: 4,
  filter: "all",
  selectionMode: false,
  selectedIds: [],
  allSelectedPinned: false,
  confirmDeleteVisible: false,
  deleteCount: 0,
  deleteItems: [],
  loading: false,
  errorKey: null,
  selectFilter: jest.fn(),
  toggleCompleted: jest.fn(),
  startSelection: jest.fn(),
  toggleSelected: jest.fn(),
  cancelSelection: jest.fn(),
  allSelected: false,
  toggleSelectAll: jest.fn(),
  pinSelected: jest.fn(),
  togglePinTask: jest.fn(),
  requestDeleteTask: jest.fn(),
  requestDelete: jest.fn(),
  cancelDelete: jest.fn(),
  confirmDelete: jest.fn(),
  reload: jest.fn(async () => undefined),
  onCreateTask: jest.fn(),
  onEditTask: jest.fn(),
  ...overrides,
});

const renderInSafeArea = (node: React.ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{node}</SafeAreaProvider>);

describe("TasksScreenContent", () => {
  it("2: mostra título, resumo, filtros em grupo de rádio, Nova tarefa e os cards", async () => {
    const props = listProps();
    await renderInSafeArea(<TasksScreenContent {...props} />);

    expect(screen.getByRole("header", { name: TASKS_COPY.title })).toBeTruthy();
    expect(screen.getByText("3 tarefas pendentes")).toBeTruthy();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByText("Estudar para a prova de Cálculo")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY.new }));
    expect(props.onCreateTask).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole("checkbox", { name: "Concluir tarefa: Estudar para PDM" }));
    expect(props.toggleCompleted).toHaveBeenCalledWith("b");
  });

  it("#25: mostra a tag de categoria antes do prazo, separada dele, só nas tarefas com categoria", async () => {
    await renderInSafeArea(<TasksScreenContent {...listProps()} />);

    expect(screen.getByLabelText("Categoria: Matemática")).toBeTruthy();
    expect(screen.getByLabelText("Categoria: Programação")).toBeTruthy();
    expect(screen.getAllByLabelText(/^Categoria: /)).toHaveLength(2);
    // O prazo continua como texto próprio, sem o rótulo da categoria colado.
    expect(screen.getByText("19/10 · 08:00–09:00")).toBeTruthy();
    expect(screen.queryByText(/Matemática · /)).toBeNull();
  });

  it("#25: o conteúdo do card anuncia o título, a categoria com o prefixo e o prazo num rótulo só", async () => {
    await renderInSafeArea(<TasksScreenContent {...listProps()} />);

    // Com toque longo, o VoiceOver lê só o grupo; o prefixo "Categoria:" precisa estar nele.
    expect(screen.getByLabelText("Estudar para a prova de Cálculo, Categoria: Matemática, 19/10 · 08:00–09:00")).toBeTruthy();
    expect(screen.getByLabelText("Estudar para IHC, 20/10 · 14:00–15:00")).toBeTruthy();
  });

  it("sem tarefas, mostra o planeta com o estado vazio e esconde o resumo redundante (ODS 1.3)", async () => {
    await renderInSafeArea(<TasksScreenContent {...listProps({ visibleTasks: [], pendingCount: 0, totalCount: 0 })} />);
    expect(screen.getByText(TASKS_COPY["empty.title"])).toBeTruthy();
    expect(screen.queryByText(TASKS_COPY["summary.empty"])).toBeNull();
  });

  it("com o filtro Pendentes vazio, mostra a mensagem própria do filtro", async () => {
    await renderInSafeArea(<TasksScreenContent {...listProps({ visibleTasks: [], filter: "pending", pendingCount: 0, totalCount: 2 })} />);
    expect(screen.getByText(TASKS_COPY["empty.pending.title"])).toBeTruthy();
  });

  it("enquanto carrega sem tarefas visíveis, exibe o esqueleto acessível", async () => {
    await renderInSafeArea(<TasksScreenContent {...listProps({ loading: true, visibleTasks: [], pendingCount: 0, totalCount: 0 })} />);
    expect(screen.getByLabelText(TASKS_COPY.loading)).toBeTruthy();
  });

  it("com aviso de exclusão recente, exibe Snackbar com Desfazer", async () => {
    const undoDelete = jest.fn();
    await renderInSafeArea(
      <TasksScreenContent
        {...listProps({
          deletedTasksNotice: { count: 1, title: "Estudar para PDM" },
          undoDelete,
        })}
      />,
    );

    expect(screen.getByText('Tarefa "Estudar para PDM" excluída.')).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["deleted.undo"] }));
    expect(undoDelete).toHaveBeenCalledTimes(1);
  });

  it("com erro, exibe alerta e aciona reload ao tentar novamente", async () => {
    const props = listProps({ errorKey: "error.load", visibleTasks: [], pendingCount: 0, totalCount: 0 });
    await renderInSafeArea(<TasksScreenContent {...props} />);

    expect(screen.getByRole("alert")).toHaveTextContent(TASKS_COPY["error.load"]);
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["error.retry"] }));
    expect(props.reload).toHaveBeenCalledTimes(1);
  });

  it("2.3: na seleção, troca o cabeçalho, mostra a barra de ações e alterna rótulo de fixar/desafixar", async () => {
    const props = listProps({ selectionMode: true, selectedIds: ["a"] });
    await renderInSafeArea(<TasksScreenContent {...props} />);

    expect(screen.getByLabelText("1 selecionada")).toBeTruthy();
    expect(screen.queryByRole("button", { name: TASKS_COPY.new })).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Selecionar tarefa: Estudar para a prova de Cálculo" }).props.accessibilityState.checked).toBe(true);
    expect(screen.getByRole("button", { name: TASKS_COPY["selection.pin.one"] })).toBeTruthy();

    // ODS 1.3: editar é sempre de uma tarefa só; sai da barra de seleção e fica no "•••" e no detalhe.
    expect(screen.queryByRole("button", { name: TASKS_COPY["action.edit"] })).toBeNull();

    await fireEvent.press(screen.getByRole("checkbox", { name: "Selecionar tarefa: Estudar para PDM" }));
    expect(props.toggleSelected).toHaveBeenCalledWith("b");

    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["selection.delete.one"] }));
    expect(props.requestDelete).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Sair da seleção" }));
    expect(props.cancelSelection).toHaveBeenCalledTimes(1);

    await renderInSafeArea(<TasksScreenContent {...listProps({ selectionMode: true, selectedIds: ["a"], allSelectedPinned: true })} />);
    expect(screen.getByRole("button", { name: TASKS_COPY["selection.unpin.one"] })).toBeTruthy();

    // Com todas marcadas, o botão de texto vira "Limpar" e a mesma ação desmarca tudo.
    const allProps = listProps({ selectionMode: true, selectedIds: ["a", "b"], allSelected: true });
    await renderInSafeArea(<TasksScreenContent {...allProps} />);
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["selection.clear"] }));
    expect(allProps.toggleSelectAll).toHaveBeenCalledTimes(1);

  });

  it("ODS 1.4: a folha de exclusão lista as tarefas e mostra Excluir destrutivo ao lado de Cancelar", async () => {
    const titles = (ids: string[]) => PROTOTYPE_TASKS.filter((task) => ids.includes(task.id)).map(({ id, title }) => ({ id, title }));
    const singleProps = listProps({ selectionMode: true, selectedIds: ["a"], confirmDeleteVisible: true, deleteCount: 1, deleteItems: titles(["a"]) });
    const view = await renderInSafeArea(<TasksScreenContent {...singleProps} />);

    expect(screen.getByRole("header", { name: TASKS_COPY["delete.title.one"] })).toBeTruthy();
    expect(screen.getByText(TASKS_COPY["delete.message"])).toBeTruthy();
    // A tarefa aparece no card da lista e de novo na folha.
    expect(screen.getAllByText("Estudar para a prova de Cálculo")).toHaveLength(2);
    const singleConfirm = screen.getByRole("button", { name: TASKS_COPY["delete.confirm"] });
    const singleCancel = screen.getByRole("button", { name: TASKS_COPY["delete.cancel"] });
    expect(StyleSheet.flatten(singleConfirm.props.style).backgroundColor).toBe(themes.cosmic.button.bgDestructive);
    expect(StyleSheet.flatten(singleCancel.props.style).backgroundColor).toBeUndefined();
    expect(StyleSheet.flatten(singleCancel.props.style).borderColor).toBe(themes.cosmic.color["border-control"]);

    const props = listProps({ selectionMode: true, selectedIds: ["a", "b"], confirmDeleteVisible: true, deleteCount: 2, deleteItems: titles(["a", "b"]) });
    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <TasksScreenContent {...props} />
      </SafeAreaProvider>,
    );

    expect(screen.getByRole("header", { name: "Excluir 2 tarefas?" })).toBeTruthy();
    const batchConfirm = screen.getByRole("button", { name: TASKS_COPY["delete.confirm"] });
    const batchCancel = screen.getByRole("button", { name: TASKS_COPY["delete.cancel"] });
    expect(StyleSheet.flatten(batchConfirm.props.style).backgroundColor).toBe(themes.cosmic.button.bgDestructive);
    expect(StyleSheet.flatten(batchCancel.props.style).backgroundColor).toBeUndefined();
    expect(StyleSheet.flatten(batchCancel.props.style).borderColor).toBe(themes.cosmic.color["border-control"]);

    await fireEvent.press(batchCancel);
    expect(props.cancelDelete).toHaveBeenCalledTimes(1);
    await fireEvent.press(batchConfirm);
    expect(props.confirmDelete).toHaveBeenCalledTimes(1);
  });

  it("issue #213: exibe nos cards o nome e o ícone atualizados das categorias do DataSource", async () => {
    const categories = [
      createCategoryFixture({ id: "mathematics", name: "Cálculo I", icon: "star", isDefault: true }),
      createCategoryFixture({ id: "cat-fis", name: "Física", icon: "rocket", isDefault: false }),
    ];
    const props = listProps({
      categories,
      visibleTasks: [
        { id: "t1", title: "Limites", category: "mathematics", completed: false, pinned: false },
        { id: "t2", title: "Cinemática", category: "cat-fis", completed: false, pinned: false },
      ],
    });
    await renderInSafeArea(<TasksScreenContent {...props} />);

    expect(screen.getByLabelText("Categoria: Cálculo I")).toBeTruthy();
    expect(screen.getByLabelText("Categoria: Física")).toBeTruthy();
  });

  it("ODS 1.3: o toque no card abre o detalhe e o \"•••\" abre o menu com Editar, Fixar e Excluir", async () => {
    const onOpenTask = jest.fn();
    const onEditTask = jest.fn();
    const props = listProps({ onOpenTask, onEditTask });
    await renderInSafeArea(<TasksScreenContent {...props} />);

    await fireEvent.press(screen.getByLabelText("Estudar para IHC, 20/10 · 14:00–15:00"));
    expect(onOpenTask).toHaveBeenCalledWith("c");

    await fireEvent.press(screen.getByRole("button", { name: "Opções da tarefa: Estudar para IHC" }));
    expect(screen.getByRole("menuitem", { name: TASKS_COPY["action.edit"] })).toBeTruthy();
    await fireEvent.press(screen.getByRole("menuitem", { name: TASKS_COPY["action.pin"] }));
    expect(props.togglePinTask).toHaveBeenCalledWith("c");

    await fireEvent.press(screen.getByRole("button", { name: "Opções da tarefa: Estudar para IHC" }));
    await fireEvent.press(screen.getByRole("menuitem", { name: TASKS_COPY["menu.delete"] }));
    expect(props.requestDeleteTask).toHaveBeenCalledWith("c");

    await fireEvent.press(screen.getByRole("button", { name: "Opções da tarefa: Estudar para IHC" }));
    await fireEvent.press(screen.getByRole("menuitem", { name: TASKS_COPY["action.edit"] }));
    expect(onEditTask).toHaveBeenCalledWith("c");
  });
});

const sampleDateOptions = buildDatePickerOptions(LocalDate.parse("2026-11-15"));

const formProps = (overrides: Partial<NewTaskScreenContentProps> = {}): NewTaskScreenContentProps => ({
  fields: {
    title: "",
    description: "",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    category: undefined,
  },
  titleError: false,
  formError: null,
  activePicker: null,
  dateOptions: sampleDateOptions,
  timeOptions: TIME_PICKER_OPTIONS,
  categoryOptions: TASK_CATEGORY_IDS,
  submitting: false,
  created: false,
  setField: jest.fn(),
  selectCategory: jest.fn(),
  openPicker: jest.fn(),
  closePicker: jest.fn(),
  submit: jest.fn(),
  reset: jest.fn(),
  onClose: jest.fn(),
  onFinish: jest.fn(),
  ...overrides,

});

describe("NewTaskScreenContent", () => {
  it("2.1: campos com rótulo, fechar sem criar, abrir seletores e criar pelo rodapé", async () => {
    const props = formProps();
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByRole("header", { name: TASKS_COPY["form.title"] })).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText("Título da tarefa, (obrigatório)"), "Revisar SOLID");
    expect(props.setField).toHaveBeenCalledWith("title", "Revisar SOLID");

    const dateInputs = screen.getAllByLabelText(TASKS_COPY["form.date"]);
    const timeInputs = screen.getAllByLabelText(TASKS_COPY["form.time"]);
    expect(dateInputs[0].props.maxLength).toBe(10);
    expect(dateInputs[0].props.keyboardType).toBe("numeric");
    expect(timeInputs[0].props.maxLength).toBe(5);
    expect(timeInputs[0].props.keyboardType).toBe("numeric");

    await fireEvent.changeText(dateInputs[0], "16112026");
    expect(props.setField).toHaveBeenCalledWith("startDate", "16112026");

    await fireEvent.changeText(timeInputs[0], "0830");
    expect(props.setField).toHaveBeenCalledWith("startTime", "0830");

    await fireEvent.press(screen.getByRole("button", { name: "Escolher data de Início na lista" }));
    expect(props.openPicker).toHaveBeenCalledWith("startDate");

    await fireEvent.press(screen.getByRole("button", { name: "Escolher horário de Início na lista" }));
    expect(props.openPicker).toHaveBeenCalledWith("startTime");

    await fireEvent.press(screen.getByRole("button", { name: "Categoria: Sem categoria" }));
    expect(props.openPicker).toHaveBeenCalledWith("category");

    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.submit"] }));
    expect(props.submit).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.close"] }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("abre o seletor ativo e repassa a escolha", async () => {
    const props = formProps({ activePicker: "category" });
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByRole("header", { name: TASKS_COPY["picker.category.title"] })).toBeTruthy();
    await fireEvent.press(screen.getByRole("radio", { name: "Programação" }));
    expect(props.selectCategory).toHaveBeenCalledWith("programming");
  });

  it("mostra rótulo e ícone da categoria escolhida a partir do id (issue #159)", async () => {
    await renderInSafeArea(<NewTaskScreenContent {...formProps({ fields: { ...formProps().fields, category: "music" } })} />);
    expect(screen.getByRole("button", { name: "Categoria: Música" })).toBeTruthy();
  });

  it("com erro, mostra a mensagem do título ou erro do formulário", async () => {
    await renderInSafeArea(<NewTaskScreenContent {...formProps({ titleError: true })} />);
    expect(screen.getByRole("alert")).toHaveTextContent(TASKS_COPY["form.name.error"]);

    await renderInSafeArea(<NewTaskScreenContent {...formProps({ formError: "Data inválida." })} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Data inválida.");
  });

  it("2.2: depois de criar, mostra a confirmação e volta para a lista", async () => {
    const props = formProps({ created: true });
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByRole("header", { name: TASKS_COPY["created.title"] })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["created.action"] }));
    expect(props.onFinish).toHaveBeenCalledTimes(1);
  });

  it("no modo de edição, exibe cabeçalho, botão e diálogo de atualização", async () => {
    const props = formProps({ editing: true });
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByRole("header", { name: TASKS_COPY["form.editTitle"] })).toBeTruthy();
    expect(screen.getByRole("button", { name: TASKS_COPY["form.editClose"] })).toBeTruthy();
    expect(screen.getByRole("button", { name: TASKS_COPY["form.editSubmit"] })).toBeTruthy();

    await renderInSafeArea(<NewTaskScreenContent {...formProps({ editing: true, created: true })} />);
    expect(screen.getByRole("header", { name: TASKS_COPY["updated.title"] })).toBeTruthy();
    expect(screen.getByText(TASKS_COPY["updated.message"])).toBeTruthy();
    expect(screen.getByRole("button", { name: TASKS_COPY["updated.action"] })).toBeTruthy();
  });

  it("exibe a indicação acolhedora e não bloqueante quando a permissão de notificações está desativada", async () => {
    await renderInSafeArea(
      <NewTaskScreenContent
        {...formProps({
          created: true,
          reminderPermissionNotice: TASKS_COPY["reminder.permissionNotice"],
        })}
      />,
    );

    expect(screen.getAllByText(TASKS_COPY["reminder.permissionNotice"]).length).toBeGreaterThanOrEqual(1);
  });

  it("issue #293: convida a permitir alarmes exatos na confirmação, sem tirar a ação principal", async () => {
    const allowExactReminders = jest.fn();
    const onFinish = jest.fn();
    await renderInSafeArea(
      <NewTaskScreenContent
        {...formProps({ created: true, exactReminderPrompt: true, allowExactReminders, onFinish })}
      />,
    );

    expect(screen.getByText(TASKS_COPY["reminder.exactNotice"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["reminder.exactAction"] }));
    expect(allowExactReminders).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["created.action"] }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("issue #293: sem convite, a confirmação mostra só a ação principal", async () => {
    await renderInSafeArea(<NewTaskScreenContent {...formProps({ created: true, allowExactReminders: jest.fn() })} />);

    expect(screen.getByText(TASKS_COPY["created.message"])).toBeTruthy();
    expect(screen.queryByRole("button", { name: TASKS_COPY["reminder.exactAction"] })).toBeNull();
  });

  it("issue #213: lista no seletor as categorias salvas no DataSource, inclusive criadas e renomeadas", async () => {
    const categories = [
      createCategoryFixture({ id: "music", name: "Violão", icon: "star", isDefault: true }),
      createCategoryFixture({ id: "cat-fis", name: "Física", icon: "rocket", isDefault: false }),
    ];
    const props = formProps({
      activePicker: "category",
      categories,
      categoryOptions: ["music", "cat-fis"],
      fields: { ...formProps().fields, category: "cat-fis" },
    });
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByRole("button", { name: "Categoria: Física" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Violão" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Física" })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "Idiomas" })).toBeNull();
  });
});
