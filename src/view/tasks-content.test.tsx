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
import { DAY_STRIP_DAYS, TIME_PICKER_OPTIONS, buildDatePickerOptions, toStripDay } from "@/viewmodel/useNewTaskViewModel";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };

const listProps = (overrides: Partial<TasksScreenContentProps> = {}): TasksScreenContentProps => ({
  visibleTasks: [...PROTOTYPE_TASKS],
  pendingCount: 3,
  totalCount: 4,
  filter: "all",
  query: "",
  selectionMode: false,
  selectedIds: [],
  allSelectedPinned: false,
  confirmDeleteVisible: false,
  deleteCount: 0,
  deleteItems: [],
  loading: false,
  errorKey: null,
  selectFilter: jest.fn(),
  setQuery: jest.fn(),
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

  it("#477: busca abaixo do título, com mensagem própria sem resultado, e some na seleção", async () => {
    const props = listProps();
    const view = await renderInSafeArea(<TasksScreenContent {...props} />);
    await fireEvent.changeText(screen.getByLabelText(TASKS_COPY.search), "pdm");
    expect(props.setQuery).toHaveBeenCalledWith("pdm");

    const show = (overrides: Partial<TasksScreenContentProps>) =>
      view.rerender(
        <SafeAreaProvider initialMetrics={metrics}>
          <TasksScreenContent {...listProps(overrides)} />
        </SafeAreaProvider>,
      );
    await show({ visibleTasks: [], query: "xyz" });
    expect(screen.getByText(TASKS_COPY["noResults.title"])).toBeTruthy();
    expect(screen.queryByText(TASKS_COPY["empty.title"])).toBeNull();
    await show({ visibleTasks: [], totalCount: 0, pendingCount: 0, query: "xyz" });
    expect(screen.getByText(TASKS_COPY["empty.title"])).toBeTruthy();
    await show({ selectionMode: true, selectedIds: ["a"] });
    expect(screen.queryByLabelText(TASKS_COPY.search)).toBeNull();
  });

  it("#406: o grupo Concluídas fica fechado no fim, abre pelo cabeçalho e anuncia o estado", async () => {
    const pending = PROTOTYPE_TASKS.filter((task) => !task.completed);
    const done = PROTOTYPE_TASKS.filter((task) => task.completed);
    const toggleCompletedGroup = jest.fn();
    const props = listProps({ visibleTasks: pending, completedTasks: done, completedExpanded: false, toggleCompletedGroup });
    const view = await renderInSafeArea(<TasksScreenContent {...props} />);

    const header = screen.getByRole("button", { name: `Concluídas, ${done.length}` });
    expect(header.props.accessibilityState).toMatchObject({ expanded: false });
    expect(screen.getByText(`Concluídas (${done.length})`)).toBeTruthy();
    expect(screen.queryByText(done[0].title)).toBeNull();
    await fireEvent.press(header);
    expect(toggleCompletedGroup).toHaveBeenCalledTimes(1);

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <TasksScreenContent {...props} completedExpanded />
      </SafeAreaProvider>,
    );
    expect(screen.getByRole("button", { name: `Concluídas, ${done.length}` }).props.accessibilityState).toMatchObject({ expanded: true });
    expect(screen.getByText(done[0].title)).toBeTruthy();
  });

  it("#407: a lista é virtualizada: com muitas tarefas, só as primeiras são montadas de início", async () => {
    const many = Array.from({ length: 40 }, (_, index) => ({ ...PROTOTYPE_TASKS[0], id: `t-${index}`, title: `Tarefa ${index}` }));
    await renderInSafeArea(<TasksScreenContent {...listProps({ visibleTasks: many, pendingCount: 40, totalCount: 40 })} />);

    expect(screen.getByRole("header", { name: TASKS_COPY.title })).toBeTruthy();
    expect(screen.getByText("Tarefa 0")).toBeTruthy();
    expect(screen.queryByText("Tarefa 39")).toBeNull();
  });

  it("#408: Nova tarefa flutua fora da lista e some na seleção múltipla", async () => {
    const props = listProps();
    const view = await renderInSafeArea(<TasksScreenContent {...props} />);

    expect(screen.getByTestId("tasks-new-fab")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY.new }));
    expect(props.onCreateTask).toHaveBeenCalledTimes(1);

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <TasksScreenContent {...props} selectionMode selectedIds={["a"]} />
      </SafeAreaProvider>,
    );
    expect(screen.queryByTestId("tasks-new-fab")).toBeNull();
    expect(screen.queryByRole("button", { name: TASKS_COPY.new })).toBeNull();
  });

  it("#459: em Todos, só com concluídas no grupo, mostra o grupo e o resumo sem o planeta", async () => {
    const done = PROTOTYPE_TASKS.filter((task) => task.completed);
    await renderInSafeArea(
      <TasksScreenContent {...listProps({ visibleTasks: [], completedTasks: done, pendingCount: 0, totalCount: done.length })} />,
    );

    expect(screen.getByRole("button", { name: `Concluídas, ${done.length}` })).toBeTruthy();
    expect(screen.getByText(TASKS_COPY["summary.allDone"])).toBeTruthy();
    expect(screen.queryByText(TASKS_COPY["empty.pending.title"])).toBeNull();
    expect(screen.queryByText(TASKS_COPY["empty.title"])).toBeNull();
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
    expect(screen.queryByText(TASKS_COPY["empty.title"])).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["error.retry"] }));
    expect(props.reload).toHaveBeenCalledTimes(1);
  });

  it("#531: durante a nova tentativa, Tentar novamente anuncia busy e o cartão continua", async () => {
    await renderInSafeArea(
      <TasksScreenContent {...listProps({ errorKey: "error.load", reloading: true, visibleTasks: [], pendingCount: 0, totalCount: 0 })} />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(TASKS_COPY["error.load"]);
    expect(screen.getByRole("button", { name: TASKS_COPY["error.retry"] }).props.accessibilityState).toMatchObject({ busy: true });
  });

  it("#487: na falha ao salvar, mostra a mensagem sem Tentar novamente, que só releria a lista", async () => {
    await renderInSafeArea(<TasksScreenContent {...listProps({ errorKey: "error.save" })} />);
    expect(screen.getByRole("alert")).toHaveTextContent(TASKS_COPY["error.save"]);
    expect(screen.queryByRole("button", { name: TASKS_COPY["error.retry"] })).toBeNull();
  });

  it("#521: depois de uma falha ao salvar, a busca sem resultado continua avisando abaixo da mensagem", async () => {
    await renderInSafeArea(<TasksScreenContent {...listProps({ visibleTasks: [], query: "xyz", errorKey: "error.save" })} />);
    expect(screen.getByRole("alert")).toHaveTextContent(TASKS_COPY["error.save"]);
    expect(screen.getByText(TASKS_COPY["noResults.title"])).toBeTruthy();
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

const TODAY = LocalDate.parse("2026-12-03");
const sampleDateOptions = buildDatePickerOptions(TODAY);
const sampleStrip = Array.from({ length: DAY_STRIP_DAYS }, (_, offset) => toStripDay(TODAY.addDays(offset), TODAY));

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
  rejectedSubmits: 0,
  formError: null,
  activePicker: null,
  dateOptions: sampleDateOptions,
  timeOptions: TIME_PICKER_OPTIONS,
  categoryOptions: TASK_CATEGORY_IDS,
  submitting: false,
  created: false,
  dayStrip: sampleStrip,
  selectedDay: null,
  startMinutes: null,
  endMinutes: null,
  durationMinutes: null,
  timePicker: null,
  descriptionOpen: false,
  setField: jest.fn(),
  selectCategory: jest.fn(),
  openPicker: jest.fn(),
  closePicker: jest.fn(),
  submit: jest.fn(),
  reset: jest.fn(),
  selectDay: jest.fn(),
  setStartMinutes: jest.fn(),
  shiftStart: jest.fn(),
  setDurationMinutes: jest.fn(),
  setEndMinutes: jest.fn(),
  clearTime: jest.fn(),
  openTimePicker: jest.fn(),
  pickHour: jest.fn(),
  pickQuarter: jest.fn(),
  backToHours: jest.fn(),
  closeTimePicker: jest.fn(),
  openDescription: jest.fn(),
  onClose: jest.fn(),
  onFinish: jest.fn(),
  ...overrides,
});

/** Hoje (03/12/2026), das 08:00 às 09:00. */
const scheduledProps = (overrides: Partial<NewTaskScreenContentProps> = {}) =>
  formProps({
    fields: { ...formProps().fields, title: "Revisar SOLID", startDate: "03/12/2026", startTime: "08:00", endDate: "03/12/2026", endTime: "09:00" },
    selectedDay: sampleStrip[0],
    startMinutes: 480,
    endMinutes: 540,
    durationMinutes: 60,
    ...overrides,
  });

describe("NewTaskScreenContent", () => {
  it("título em destaque, categoria em círculos, faixa de dias, criar pelo rodapé e fechar sem criar", async () => {
    const props = formProps();
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByRole("header", { name: TASKS_COPY["form.title"] })).toBeTruthy();
    expect(screen.getByText(TASKS_COPY["form.name.label"])).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(TASKS_COPY["form.name"]), "Revisar SOLID");
    expect(props.setField).toHaveBeenCalledWith("title", "Revisar SOLID");

    expect(screen.getByRole("radio", { name: TASKS_COPY["form.category.empty"] }).props.accessibilityState.checked).toBe(true);
    await fireEvent.press(screen.getByRole("radio", { name: "Programação" }));
    expect(props.selectCategory).toHaveBeenCalledWith("programming");
    await fireEvent.press(screen.getByRole("radio", { name: TASKS_COPY["form.category.empty"] }));
    expect(props.selectCategory).toHaveBeenLastCalledWith(undefined);

    expect(screen.getByRole("radio", { name: TASKS_COPY["form.day.none"] }).props.accessibilityState.checked).toBe(true);
    await fireEvent.press(screen.getByRole("radio", { name: "Hoje, 3 de dezembro" }));
    expect(props.selectDay).toHaveBeenCalledWith("03/12/2026");
    await fireEvent.press(screen.getByRole("radio", { name: "sábado, 5 de dezembro" }));
    expect(props.selectDay).toHaveBeenCalledWith("05/12/2026");
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.day.other"] }));
    expect(props.openPicker).toHaveBeenCalledWith("startDate");
    expect(screen.queryByRole("header", { name: TASKS_COPY["form.schedule"] })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.submit"] }));
    expect(props.submit).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.close"] }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("com o dia escolhido e sem horário, oferece Manhã, Tarde, Noite e Outro", async () => {
    const props = formProps({ fields: { ...formProps().fields, startDate: "04/12/2026" }, selectedDay: sampleStrip[1] });
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByText("Amanhã, 4 de dezembro")).toBeTruthy();
    expect(screen.getByRole("header", { name: TASKS_COPY["form.schedule"] })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Manhã, 08:00" }));
    expect(props.setStartMinutes).toHaveBeenCalledWith(480);
    await fireEvent.press(screen.getByRole("button", { name: "Noite, 19:00" }));
    expect(props.setStartMinutes).toHaveBeenCalledWith(1140);
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.period.other"] }));
    expect(props.openTimePicker).toHaveBeenCalledWith("start");
  });

  it("com horário: − e +, início e término tocáveis, faixa do dia, duração, lembrete e Sem horário", async () => {
    const props = scheduledProps();
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.time.earlier"] }));
    expect(props.shiftStart).toHaveBeenCalledWith(-15);
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.time.later"] }));
    expect(props.shiftStart).toHaveBeenCalledWith(15);
    await fireEvent.press(screen.getByRole("button", { name: "Início, 08:00. Escolher outro horário" }));
    expect(props.openTimePicker).toHaveBeenCalledWith("start");
    await fireEvent.press(screen.getByRole("button", { name: "Término, 09:00. Escolher outro horário" }));
    expect(props.openTimePicker).toHaveBeenCalledWith("end");

    expect(screen.getByLabelText("Das 08:00 às 09:00")).toBeTruthy();
    expect(screen.getByRole("radio", { name: "1 h" }).props.accessibilityState.checked).toBe(true);
    await fireEvent.press(screen.getByRole("radio", { name: "2 h" }));
    expect(props.setDurationMinutes).toHaveBeenCalledWith(120);
    expect(screen.getByText("Lembrete às 08:00")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.schedule.none"] }));
    expect(props.clearTime).toHaveBeenCalledTimes(1);
  });

  it("duração fora dos atalhos e data fora da faixa aparecem como mais uma opção, selecionada", async () => {
    const props = scheduledProps({
      fields: { ...scheduledProps().fields, startDate: "20/12/2026", endDate: "20/12/2026", endTime: "09:30" },
      selectedDay: toStripDay(LocalDate.parse("2026-12-20"), TODAY),
      endMinutes: 570,
      durationMinutes: 90,
    });
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByRole("radio", { name: "1 h 30" }).props.accessibilityState.checked).toBe(true);
    expect(screen.getByRole("radio", { name: "domingo, 20 de dezembro" }).props.accessibilityState.checked).toBe(true);
    expect(screen.getByText("Dom, 20 de dezembro")).toBeTruthy();
  });

  it("grade de horário: horas, depois quartos de hora, com Voltar e Fechar", async () => {
    const hours = scheduledProps({ timePicker: { target: "start", hour: null } });
    await renderInSafeArea(<NewTaskScreenContent {...hours} />);
    expect(screen.getByRole("header", { name: TASKS_COPY["timeGrid.start.title"] })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "8 horas" }).props.accessibilityState.checked).toBe(true);
    await fireEvent.press(screen.getByRole("radio", { name: "14 horas" }));
    expect(hours.pickHour).toHaveBeenCalledWith(14);
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["timeGrid.close"] }));
    expect(hours.closeTimePicker).toHaveBeenCalledTimes(1);

    const minutes = scheduledProps({ timePicker: { target: "end", hour: 9 } });
    await renderInSafeArea(<NewTaskScreenContent {...minutes} />);
    expect(screen.getByRole("header", { name: "Termina às 09:" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "09:00" }).props.accessibilityState.checked).toBe(true);
    await fireEvent.press(screen.getByRole("radio", { name: "09:30" }));
    expect(minutes.pickQuarter).toHaveBeenCalledWith(30);
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["timeGrid.back"] }));
    expect(minutes.backToHours).toHaveBeenCalledTimes(1);
  });

  it("Outra data abre a lista de datas e repassa a escolha", async () => {
    const props = formProps({ activePicker: "startDate" });
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByRole("header", { name: TASKS_COPY["picker.date.title"] })).toBeTruthy();
    await fireEvent.press(screen.getByRole("radio", { name: "Amanhã, 04/12/2026" }));
    expect(props.selectDay).toHaveBeenCalledWith("04/12/2026");
  });

  it("descrição fica atrás de um botão e abre como campo de texto", async () => {
    const closed = formProps();
    await renderInSafeArea(<NewTaskScreenContent {...closed} />);
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.description.add"] }));
    expect(closed.openDescription).toHaveBeenCalledTimes(1);

    const open = formProps({ descriptionOpen: true });
    await renderInSafeArea(<NewTaskScreenContent {...open} />);
    await fireEvent.changeText(screen.getByLabelText(TASKS_COPY["form.description"]), "Capítulo 3");
    expect(open.setField).toHaveBeenCalledWith("description", "Capítulo 3");
  });

  it("mostra a categoria escolhida a partir do id (issue #159)", async () => {
    await renderInSafeArea(<NewTaskScreenContent {...formProps({ fields: { ...formProps().fields, category: "music" } })} />);
    expect(screen.getByRole("radio", { name: "Música" }).props.accessibilityState.checked).toBe(true);
    expect(screen.getByText("Música")).toBeTruthy();
  });

  it("com erro, mostra a mensagem do título ou erro do formulário", async () => {
    await renderInSafeArea(<NewTaskScreenContent {...formProps({ titleError: true })} />);
    expect(screen.getByRole("alert")).toHaveTextContent(TASKS_COPY["form.name.error"]);

    await renderInSafeArea(<NewTaskScreenContent {...formProps({ formError: "Data inválida." })} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Data inválida.");
  });

  it("título em branco: o aviso (toast) aparece só quando a ViewModel o liga, sem mudar o erro do campo", async () => {
    await renderInSafeArea(<NewTaskScreenContent {...formProps({ titleError: true })} />);
    expect(screen.queryByText(TASKS_COPY["form.name.warning"])).toBeNull();

    await renderInSafeArea(<NewTaskScreenContent {...formProps({ titleError: true, titleWarning: true })} />);
    expect(screen.getByText(TASKS_COPY["form.name.warning"])).toBeTruthy();
    expect(screen.getByText(TASKS_COPY["form.name.error"])).toBeTruthy();
  });

  it("2.2: depois de criar, mostra a confirmação com o título e o horário e volta para a lista", async () => {
    const props = scheduledProps({ created: true });
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByRole("header", { name: TASKS_COPY["created.title"] })).toBeTruthy();
    expect(screen.getByText("Revisar SOLID · Hoje às 08:00")).toBeTruthy();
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

    expect(screen.getByText(TASKS_COPY["created.fallbackTitle"])).toBeTruthy();
    expect(screen.queryByRole("button", { name: TASKS_COPY["reminder.exactAction"] })).toBeNull();
  });

  it("issue #213: lista as categorias salvas no DataSource, inclusive criadas e renomeadas", async () => {
    const categories = [
      createCategoryFixture({ id: "music", name: "Violão", icon: "star", isDefault: true }),
      createCategoryFixture({ id: "cat-fis", name: "Física", icon: "rocket", isDefault: false }),
    ];
    const props = formProps({
      categories,
      categoryOptions: ["music", "cat-fis"],
      fields: { ...formProps().fields, category: "cat-fis" },
    });
    await renderInSafeArea(<NewTaskScreenContent {...props} />);

    expect(screen.getByRole("radio", { name: "Física" }).props.accessibilityState.checked).toBe(true);
    expect(screen.getByRole("radio", { name: "Violão" })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "Idiomas" })).toBeNull();
  });

  it("#423: TaskCard mantém espaçamento mínimo de 8 dp entre alvos adjacentes", async () => {
    await renderInSafeArea(<TasksScreenContent {...listProps()} />);
    const [checkCircle] = screen.getAllByRole("checkbox", { name: /Concluir tarefa/ });
    const cardContainer = checkCircle.parent;
    expect(StyleSheet.flatten(cardContainer?.props.style).gap).toBe(themes.cosmic.space.sm);
  });
});
