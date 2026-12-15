import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { fn } from "storybook/test";
import { createDefaultCategories } from "../model/entities/category";
import { LocalDate } from "../model/entities/localDate";
import { ValidationError } from "../model/errors";
import type { ITaskUseCases } from "../usecase/iTaskUseCases";
import {
  DAY_STRIP_DAYS,
  TIME_PICKER_OPTIONS,
  buildDatePickerOptions,
  toStripDay,
  useNewTaskViewModel,
} from "../viewmodel/useNewTaskViewModel";
import { useTasksViewModel } from "../viewmodel/useTasksViewModel";
import { PROTOTYPE_TASKS } from "./__fixtures__/taskList.fixture";
import { NewTaskScreenContent, type NewTaskScreenContentProps } from "./new-task-content";
import { TasksScreenContent, type TasksScreenContentProps } from "./tasks-content";
import { themes } from "./theme/tokens";

// Histórias com props fixas ou estado em memória: nunca importam @/di.
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };
const noop = () => undefined;

const storyClock = {
  now: () => "2026-11-15T10:00:00-03:00",
  todayLocal: () => LocalDate.parse("2026-11-15"),
};

const createStoryTaskUseCases = (): ITaskUseCases => ({
  listTasks: async () => [],
  listCategories: async () => [...createDefaultCategories()],
  getTask: async () => {
    throw new ValidationError("Tarefa não encontrada.");
  },
  todayLocal: storyClock.todayLocal,
  // A validação completa fica no TaskUseCases (tarefas.md, G4). Aqui só o título obrigatório,
  // para a história mostrar o erro no campo, e a tarefa criada é devolvida.
  createTask: async (input) => {
    if (input.title.trim() === "") {
      throw new ValidationError("Dê um título para a tarefa.", "title");
    }
    return {
      id: "story-task",
      ...input,
      title: input.title.trim(),
      completed: false,
      pinned: false,
      createdAt: storyClock.now(),
      updatedAt: storyClock.now(),
    };
  },
  updateTask: async (input) => ({
    id: input.id,
    title: input.title ?? "",
    completed: false,
    pinned: false,
    createdAt: storyClock.now(),
    updatedAt: storyClock.now(),
  }),
  toggleTaskCompletion: async (id) => ({
    id,
    title: "",
    completed: true,
    pinned: false,
    createdAt: storyClock.now(),
    updatedAt: storyClock.now(),
  }),
  togglePinTasks: async () => [],
  deleteTasks: async () => undefined,
});

const pickTitles = (ids: string[]) => PROTOTYPE_TASKS.filter((task) => ids.includes(task.id)).map(({ id, title }) => ({ id, title }));

const baseArgs: TasksScreenContentProps = {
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
  selectFilter: fn(),
  setQuery: fn(),
  toggleCompleted: fn(),
  startSelection: fn(),
  toggleSelected: fn(),
  cancelSelection: fn(),
  allSelected: false,
  toggleSelectAll: fn(),
  pinSelected: fn(),
  togglePinTask: fn(),
  requestDeleteTask: fn(),
  requestDelete: fn(),
  cancelDelete: fn(),
  confirmDelete: fn(),
  reload: fn(async () => undefined),
  onCreateTask: fn(),
  onEditTask: fn(),
};

const meta = {
  title: "Telas/Tarefas",
  component: TasksScreenContent,
  args: baseArgs,
  argTypes: {
    filter: { control: "inline-radio", options: ["all", "pending", "completed"] },
    completedExpanded: { control: "boolean" },
    pendingCount: { control: "number" },
    totalCount: { control: "number" },
    selectionMode: { control: "boolean" },
    allSelectedPinned: { control: "boolean" },
    allSelected: { control: "boolean" },
    confirmDeleteVisible: { control: "boolean" },
    deleteCount: { control: "number" },
    loading: { control: "boolean" },
    errorKey: { control: false },
    visibleTasks: { control: false },
    completedTasks: { control: false },
    selectedIds: { control: false },
    deleteItems: { control: false },
    deletedTasksNotice: { control: false },
    categories: { control: false },
    toggleCompletedGroup: { control: false },
    selectFilter: { control: false },
    toggleCompleted: { control: false },
    startSelection: { control: false },
    toggleSelected: { control: false },
    cancelSelection: { control: false },
    toggleSelectAll: { control: false },
    pinSelected: { control: false },
    togglePinTask: { control: false },
    requestDelete: { control: false },
    requestDeleteTask: { control: false },
    cancelDelete: { control: false },
    confirmDelete: { control: false },
    undoDelete: { control: false },
    reload: { control: false },
    onCreateTask: { control: false },
    onEditTask: { control: false },
    onOpenTask: { control: false },
  },
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <SafeAreaProvider initialMetrics={metrics}>
        <View style={styles.frame}>
          <Story />
        </View>
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<TasksScreenContentProps>;

export default meta;
type Story = StoryObj<TasksScreenContentProps>;

export const Lista: Story = { name: "2 · Lista de tarefas" };
export const ConcluidasRecolhidas: Story = {
  name: "2 · Concluídas no grupo recolhido (#406)",
  args: {
    visibleTasks: PROTOTYPE_TASKS.filter((task) => !task.completed),
    completedTasks: PROTOTYPE_TASKS.filter((task) => task.completed),
    completedExpanded: false,
  },
};
export const ConcluidasAbertas: Story = {
  name: "2 · Concluídas no grupo aberto (#406)",
  args: {
    visibleTasks: PROTOTYPE_TASKS.filter((task) => !task.completed),
    completedTasks: PROTOTYPE_TASKS.filter((task) => task.completed),
    completedExpanded: true,
  },
};
export const SoConcluidas: Story = {
  name: "2 · Só concluídas, sem o planeta (#459)",
  args: {
    visibleTasks: [],
    completedTasks: PROTOTYPE_TASKS.filter((task) => task.completed),
    completedExpanded: false,
    pendingCount: 0,
    totalCount: PROTOTYPE_TASKS.filter((task) => task.completed).length,
  },
};
export const Vazia: Story = {
  name: "2 · Sem tarefas",
  args: { visibleTasks: [], pendingCount: 0, totalCount: 0 },
};
export const BuscaSemResultado: Story = {
  name: "2 · Busca sem resultado (#477)",
  args: { visibleTasks: [], query: "xyz" },
};
export const Selecao: Story = {
  name: "2.3 · Seleção múltipla",
  args: { selectionMode: true, selectedIds: ["a"] },
};
export const ConfirmarExclusaoIndividual: Story = {
  name: "2.3 · Confirmar exclusão individual",
  args: { selectionMode: true, selectedIds: ["a"], confirmDeleteVisible: true, deleteCount: 1, deleteItems: pickTitles(["a"]) },
};
export const ConfirmarExclusao: Story = {
  name: "2.3 · Confirmar exclusão múltipla",
  args: { selectionMode: true, selectedIds: ["a", "b"], confirmDeleteVisible: true, deleteCount: 2, deleteItems: pickTitles(["a", "b"]) },
};

const InteractiveList = () => {
  const [state, actions] = useTasksViewModel(PROTOTYPE_TASKS);
  return <TasksScreenContent {...state} {...actions} onCreateTask={noop} onEditTask={noop} />;
};
export const Interativa: Story = {
  name: "Interativa · filtros, conclusão e seleção (toque longo)",
  render: () => <InteractiveList />,
};

const storyTaskUseCases = createStoryTaskUseCases();

const InteractiveForm = () => {
  const [state, actions] = useNewTaskViewModel(storyTaskUseCases);
  return <NewTaskScreenContent {...state} {...actions} onClose={actions.reset} onFinish={actions.reset} />;
};
export const NovaTarefa: Story = {
  name: "2.1 e 2.2 · Nova tarefa (interativa)",
  render: () => <InteractiveForm />,
};

const storyToday = storyClock.todayLocal();
const storyStrip = Array.from({ length: DAY_STRIP_DAYS }, (_, offset) => toStripDay(storyToday.addDays(offset), storyToday));

/** Nova tarefa com props fixas: hoje, das 08:00 às 09:00, em Programação. */
const scheduledForm = (overrides: Partial<NewTaskScreenContentProps> = {}): NewTaskScreenContentProps => ({
  fields: {
    title: "Revisar SOLID",
    description: "",
    startDate: storyStrip[0].value,
    startTime: "08:00",
    endDate: storyStrip[0].value,
    endTime: "09:00",
    category: "programming",
  },
  titleError: false,
  rejectedSubmits: 0,
  formError: null,
  activePicker: null,
  dateOptions: buildDatePickerOptions(storyToday),
  timeOptions: TIME_PICKER_OPTIONS,
  categoryOptions: createDefaultCategories().map((category) => category.id),
  categories: createDefaultCategories(),
  submitting: false,
  created: false,
  dayStrip: storyStrip,
  selectedDay: storyStrip[0],
  startMinutes: 8 * 60,
  endMinutes: 9 * 60,
  durationMinutes: 60,
  timePicker: null,
  descriptionOpen: false,
  setField: fn(),
  selectCategory: fn(),
  openPicker: fn(),
  closePicker: fn(),
  submit: fn(),
  reset: fn(),
  selectDay: fn(),
  setStartMinutes: fn(),
  shiftStart: fn(),
  setDurationMinutes: fn(),
  setEndMinutes: fn(),
  clearTime: fn(),
  openTimePicker: fn(),
  pickHour: fn(),
  pickQuarter: fn(),
  backToHours: fn(),
  closeTimePicker: fn(),
  openDescription: fn(),
  onClose: fn(),
  onFinish: fn(),
  ...overrides,
});

export const NovaTarefaComHorario: Story = {
  name: "Nova tarefa · com dia, horário e categoria (1.4)",
  render: () => <NewTaskScreenContent {...scheduledForm()} />,
};
export const NovaTarefaGradeHorario: Story = {
  name: "Nova tarefa · grade de horário (1.4)",
  render: () => <NewTaskScreenContent {...scheduledForm({ timePicker: { target: "start", hour: 8 } })} />,
};
export const NovaTarefaSemTitulo: Story = {
  name: "Nova tarefa · aviso de título em branco",
  render: () => (
    <NewTaskScreenContent
      {...scheduledForm({ fields: { ...scheduledForm().fields, title: "" }, titleError: true, titleWarning: true })}
    />
  ),
};
export const NovaTarefaCriada: Story = {
  name: "Nova tarefa · Tarefa criada! (1.4)",
  render: () => <NewTaskScreenContent {...scheduledForm({ created: true })} />,
};

const styles = StyleSheet.create({
  frame: { width: 390, height: 844, backgroundColor: themes.cosmic.color.surface },
});
