import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { fn, userEvent, within } from "storybook/test";
import { useNewRoutineViewModel } from "../viewmodel/useNewRoutineViewModel";
import { useRoutineDetailsViewModel } from "../viewmodel/useRoutineDetailsViewModel";
import { useRoutinesViewModel } from "../viewmodel/useRoutinesViewModel";
import { createDefaultCategories } from "../model/entities/category";
import { LocalDate } from "../model/entities/localDate";
import { buildRoutineWeek, type RoutineDetails as RoutineDetailsEntity } from "../model/entities/routine";
import type { IRoutineUseCases } from "../usecase/iRoutineUseCases";
import { PROTOTYPE_INACTIVE_ROUTINE, PROTOTYPE_ROUTINE_DETAILS, PROTOTYPE_ROUTINES } from "./__fixtures__/routines.fixture";
import { NewRoutineScreenContent, type NewRoutineScreenContentProps } from "./new-routine-content";
import { RoutineDetailsScreenContent } from "./routine-details-content";
import { RoutinesScreenContent, type RoutinesScreenContentProps } from "./routines-content";
import { formatRoutinesCopy, ROUTINES_COPY } from "./routinesCopy";
import { themes } from "./theme/tokens";

// Histórias com props fixas, ViewModel em memória ou dublê de IRoutineUseCases: nunca importam @/di.
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };
const noop = () => undefined;

const baseArgs: RoutinesScreenContentProps = {
  visibleRoutines: PROTOTYPE_ROUTINES.slice(1),
  otherDaysRoutines: [],
  completedRoutines: [PROTOTYPE_ROUTINES[0]],
  completedExpanded: false,
  filter: "all",
  routineCount: 3,
  totalCount: 3,
  doneTodayCount: 1,
  query: "",
  lastDeleted: null,
  duplicatedNotice: null,
  loading: false,
  errorKey: null,
  setQuery: fn(),
  selectFilter: fn(),
  toggleCompletedGroup: fn(),
  toggleDoneToday: fn(),
  togglePinned: fn(),
  togglePinSelected: fn(),
  duplicateRoutine: fn(),
  deleteRoutine: fn(),
  undoDelete: fn(),
  dismissDeleted: fn(),
  selectionMode: false,
  selectedIds: [],
  allSelectedPinned: false,
  pendingDelete: null,
  startSelection: fn(),
  toggleSelected: fn(),
  cancelSelection: fn(),
  allSelected: false,
  toggleSelectAll: fn(),
  requestDelete: fn(),
  cancelDelete: fn(),
  confirmDelete: fn(),
  reload: fn(),
  onCreateRoutine: fn(),
  onOpenRoutine: fn(),
};

const meta = {
  title: "Telas/Rotinas",
  component: RoutinesScreenContent,
  args: baseArgs,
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
} satisfies Meta<RoutinesScreenContentProps>;

export default meta;
type Story = StoryObj<RoutinesScreenContentProps>;

export const Lista: Story = { name: "3 · Rotinas" };
/** #460: com a lista longa, "Nova rotina" continua à vista e o último card não fica atrás dela. */
export const ListaLonga: Story = {
  name: "3 · Lista longa com o botão flutuante (#460)",
  args: {
    visibleRoutines: Array.from({ length: 4 }, (_, round) =>
      PROTOTYPE_ROUTINES.map((routine) => ({ ...routine, id: `${routine.id}-${round}` })),
    ).flat(),
  },
};
export const Vazia: Story = { name: "3 · Sem rotinas", args: { visibleRoutines: [], completedRoutines: [], routineCount: 0, totalCount: 0, doneTodayCount: 0 } };
export const RotinaExcluida: Story = {
  name: "3.4 · Rotina excluída",
  args: { completedRoutines: [], routineCount: 2, totalCount: 2, doneTodayCount: 0, lastDeleted: PROTOTYPE_ROUTINES[0] },
};

const InteractiveList = () => {
  const [state, actions] = useRoutinesViewModel(PROTOTYPE_ROUTINES);
  return <RoutinesScreenContent {...state} {...actions} onCreateRoutine={noop} onOpenRoutine={noop} />;
};
export const Interativa: Story = { name: "Interativa · busca e conclusão", render: () => <InteractiveList /> };

export const ForaDoDia: Story = {
  name: "3 · Rotina fora do dia (R6)",
  args: {
    visibleRoutines: [
      ...PROTOTYPE_ROUTINES.slice(1),
      { id: "sem-tarefas", title: "Alongamento rápido", icon: "general", days: [0, 1, 2, 3, 4, 5, 6], taskCount: 0, completedTaskCount: 0, activeToday: true, doneToday: false, pinned: false },
    ],
    otherDaysRoutines: [PROTOTYPE_INACTIVE_ROUTINE],
    routineCount: 5,
    totalCount: 4,
  },
};
/** #497: rotinas fixadas aparecem no topo de cada grupo com o alfinete no card e Fixar/Desafixar na seleção. */
export const FixadasNoTopo: Story = {
  name: "3 · Rotinas fixadas no topo (#497)",
  args: {
    visibleRoutines: [
      { ...PROTOTYPE_ROUTINES[2], pinned: true },
      PROTOTYPE_ROUTINES[1],
    ],
    otherDaysRoutines: [{ ...PROTOTYPE_INACTIVE_ROUTINE, pinned: true }],
    completedRoutines: [{ ...PROTOTYPE_ROUTINES[0], pinned: true }],
    completedExpanded: true,
    routineCount: 4,
    totalCount: 3,
  },
};
export const SelecaoComFixar: Story = {
  name: "3.5 · Seleção múltipla com Fixar (#497)",
  args: {
    visibleRoutines: [
      { ...PROTOTYPE_ROUTINES[2], pinned: true },
      PROTOTYPE_ROUTINES[1],
    ],
    selectionMode: true,
    selectedIds: [PROTOTYPE_ROUTINES[2].id, PROTOTYPE_ROUTINES[1].id],
    allSelectedPinned: false,
  },
};
/** #467: o grupo "Concluídas (N)" aberto, depois de "Outros dias". */
export const ConcluidasAbertas: Story = {
  name: "3 · Concluídas abertas (#467)",
  args: { otherDaysRoutines: [PROTOTYPE_INACTIVE_ROUTINE], routineCount: 4, completedExpanded: true },
};
export const SemPendentes: Story = {
  name: "3 · Filtro Pendentes vazio (#467)",
  args: { visibleRoutines: [], completedRoutines: [], filter: "pending", totalCount: 1 },
};

export const ErroAoCarregar: Story = {
  name: "3 · Erro ao carregar",
  args: { visibleRoutines: [], completedRoutines: [], routineCount: 0, totalCount: 0, doneTodayCount: 0, errorKey: "error.load" },
};
export const ErroAoSalvar: Story = { name: "3 · Erro ao salvar", args: { errorKey: "error.save" } };
export const Carregando: Story = { name: "3 · Carregando (esqueleto)", args: { visibleRoutines: [], completedRoutines: [], routineCount: 0, loading: true } };

/** Rotina que a história de edição carrega pelo dublê. */
const STORY_AT = "2026-11-16T08:00:00-03:00";
const STORY_WEDNESDAY = LocalDate.parse("2026-11-18");
const STORY_WEEK = buildRoutineWeek(
  { days: [1, 2, 3, 4, 5] },
  [LocalDate.parse("2026-11-16"), LocalDate.parse("2026-11-17")],
  STORY_WEDNESDAY,
);
const STORY_DETAILS: RoutineDetailsEntity = {
  routine: {
    id: "story-routine",
    title: PROTOTYPE_ROUTINE_DETAILS.title,
    description: PROTOTYPE_ROUTINE_DETAILS.description,
    icon: PROTOTYPE_ROUTINE_DETAILS.icon,
    days: [1, 2, 3, 4, 5],
    pinned: false,
    createdAt: STORY_AT,
    updatedAt: STORY_AT,
  },
  taskCount: PROTOTYPE_ROUTINE_DETAILS.tasks.length,
  completedTaskCount: PROTOTYPE_ROUTINE_DETAILS.tasks.filter((task) => task.done).length,
  activeToday: true,
  doneToday: false,
  occurrenceDate: STORY_WEDNESDAY.toString(),
  tasks: PROTOTYPE_ROUTINE_DETAILS.tasks.map((task, position) => ({
    task: {
      id: task.id,
      title: task.title,
      completed: false,
      pinned: false,
      createdAt: STORY_AT,
      updatedAt: STORY_AT,
      routineId: "story-routine",
      position,
    },
    checkedToday: task.done,
  })),
  week: STORY_WEEK,
};

/** Dublê do caso de uso: a história não grava nada nem importa a composição real. */
const unsaved = (): Promise<never> => Promise.reject(new Error("Sem gravação no Storybook"));
const storyRoutineUseCases: IRoutineUseCases = {
  listRoutines: async () => [],
  listCategories: async () => [...createDefaultCategories()],
  getRoutine: async (id) => (id === STORY_DETAILS.routine.id ? STORY_DETAILS : null),
  createRoutine: async (input) => ({
    id: "story-routine",
    title: input.title,
    icon: "general",
    days: [],
    pinned: false,
    createdAt: "2026-11-16T08:00:00-03:00",
    updatedAt: "2026-11-16T08:00:00-03:00",
  }),
  duplicateRoutine: unsaved,
  updateRoutine: unsaved,
  setPinned: unsaved,
  deleteRoutine: async () => undefined,
  restoreRoutine: async () => undefined,
  completeOccurrence: unsaved,
  reopenOccurrence: unsaved,
  toggleRoutineTask: unsaved,
  addRoutineTask: unsaved,
  moveRoutineTaskUp: unsaved,
  removeRoutineTask: unsaved,
  restoreRoutineTask: unsaved,
};

const InteractiveForm = () => {
  const [state, actions] = useNewRoutineViewModel(storyRoutineUseCases);
  return <NewRoutineScreenContent {...state} {...actions} onBack={actions.reset} onFinish={actions.reset} />;
};
export const NovaRotina: Story = { name: "3.1 · Nova rotina (interativa)", render: () => <InteractiveForm /> };

const InteractiveEdit = () => {
  const [state, actions] = useNewRoutineViewModel(storyRoutineUseCases, STORY_DETAILS.routine.id);
  return <NewRoutineScreenContent {...state} {...actions} onBack={noop} onFinish={noop} />;
};
export const EditarRotina: Story = { name: "3.1 · Editar rotina (#137)", render: () => <InteractiveEdit /> };

/** Nova rotina com props fixas, como no protótipo 0.4 (modo editar). */
const fixedForm = (overrides: Partial<NewRoutineScreenContentProps> = {}): NewRoutineScreenContentProps => ({
  name: "Matemática",
  icon: "mathematics",
  description: "",
  days: [1, 2, 3, 4, 5],
  startTime: null,
  timePicker: null,
  reminder: false,
  reminderPermissionNotice: null,
  tasks: ["Revisar conteúdo de cálculo", "Resolver a lista de exercícios", "Revisar as anotações da aula"],
  draft: "",
  nameError: false,
  daysError: false,
  rejectedSubmits: 0,
  formError: null,
  submitting: false,
  created: false,
  editing: true,
  loading: false,
  discardVisible: false,
  descriptionOpen: false,
  setName: fn(),
  setIcon: fn(),
  setDescription: fn(),
  toggleDay: fn(),
  setDays: fn(),
  openTimePicker: fn(),
  pickHour: fn(),
  pickQuarter: fn(),
  backToHours: fn(),
  closeTimePicker: fn(),
  clearTime: fn(),
  toggleReminder: fn(),
  setDraft: fn(),
  addTask: fn(),
  addSuggestedTask: fn(),
  renameTask: fn(),
  removeTask: fn(),
  moveTaskUp: fn(),
  submit: fn(),
  reset: fn(),
  requestLeave: () => true,
  cancelLeave: fn(),
  openDescription: fn(),
  onBack: fn(),
  onFinish: fn(),
  ...overrides,
});
export const NovaRotinaPreenchida: Story = {
  name: "Nova rotina · preenchida (1.4)",
  render: () => <NewRoutineScreenContent {...fixedForm()} />,
};
export const EditarTarefaRotina: Story = {
  name: "Nova rotina · editar tarefa no lugar (#495)",
  render: () => <NewRoutineScreenContent {...fixedForm()} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: formatRoutinesCopy("form.steps.edit", { name: "Resolver a lista de exercícios" }) }),
    );
  },
};
export const NovaRotinaErros: Story = {
  name: "Nova rotina · sem nome e sem dia (1.4)",
  render: () => (
    <NewRoutineScreenContent {...fixedForm({ editing: false, name: "", icon: "general", days: [], tasks: [], nameError: true, daysError: true })} />
  ),
};
export const NovaRotinaCriada: Story = {
  name: "Nova rotina · Rotina criada! (1.4)",
  render: () => <NewRoutineScreenContent {...fixedForm({ editing: false, created: true })} />,
};
export const NovaRotinaComHorario: Story = {
  name: "Nova rotina · com horário (#501)",
  render: () => <NewRoutineScreenContent {...fixedForm({ startTime: "07:30" })} />,
};
export const NovaRotinaComLembrete: Story = {
  name: "Nova rotina · com lembrete (#501)",
  render: () => <NewRoutineScreenContent {...fixedForm({ startTime: "07:30", reminder: true })} />,
};
export const NovaRotinaGradeHorario: Story = {
  name: "Nova rotina · grade de horário (#501)",
  render: () => <NewRoutineScreenContent {...fixedForm({ startTime: "07:30", timePicker: { hour: null } })} />,
};
export const DescartarAlteracoes: Story = {
  name: "Editar rotina · Descartar alterações? (1.4)",
  render: () => <NewRoutineScreenContent {...fixedForm({ discardVisible: true })} />,
};

const InteractiveDetails = ({
  confirm = false,
  inactive = false,
  allDone = false,
  empty = false,
  single = false,
}: {
  confirm?: boolean;
  inactive?: boolean;
  allDone?: boolean;
  empty?: boolean;
  /** Só a primeira tarefa, para mostrar a remoção da última (#584). */
  single?: boolean;
}) => {
  const initial = empty
    ? { ...PROTOTYPE_ROUTINE_DETAILS, tasks: [] }
    : single
    ? { ...PROTOTYPE_ROUTINE_DETAILS, tasks: PROTOTYPE_ROUTINE_DETAILS.tasks.slice(0, 1) }
    : allDone
    ? { ...PROTOTYPE_ROUTINE_DETAILS, tasks: PROTOTYPE_ROUTINE_DETAILS.tasks.map((task) => ({ ...task, done: true })) }
    : PROTOTYPE_ROUTINE_DETAILS;
  const [state, actions] = useRoutineDetailsViewModel({ ...initial, activeToday: !inactive, week: STORY_WEEK });
  return <RoutineDetailsScreenContent {...state} {...actions} confirmDeleteVisible={confirm || state.confirmDeleteVisible} onBack={noop} onEdit={noop} onDeleted={noop} />;
};
export const Detalhe: Story = { name: "3.2 · Detalhe da rotina (interativa)", render: () => <InteractiveDetails /> };
export const DetalheSemanaConcluida: Story = {
  name: "3.2 · Semana atual concluída (#498)",
  render: () => <InteractiveDetails allDone />,
};
export const DetalheCompleto: Story = { name: "3.2 · Detalhe com 100% concluído (#220)", render: () => <InteractiveDetails allDone /> };
export const DetalheSugestaoConcluir: Story = { name: "3.2 · Sugestão de concluir rotina (#494, #600)", render: () => <InteractiveDetails allDone /> };
export const DetalheForaDoDia: Story = { name: "3.2 · Detalhe fora do dia (R6)", render: () => <InteractiveDetails inactive /> };
export const DetalheSemTarefas: Story = { name: "3.2 · Detalhe sem tarefas (#504)", render: () => <InteractiveDetails empty /> };
export const DetalheAdicionandoTarefa: Story = {
  name: "3.2 · Adicionando tarefa (#504)",
  render: () => <InteractiveDetails />,
  // O campo é aberto e preenchido pelas próprias ações: depois, dá para editar, adicionar e fechar.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: ROUTINES_COPY["details.tasks.add"] }));
    const field = await canvas.findByLabelText(ROUTINES_COPY["details.tasks.draft"]);
    await userEvent.type(field, "Listar dúvidas");
    await userEvent.click(canvas.getByRole("button", { name: ROUTINES_COPY["details.tasks.draft.addLabel"] }));
    await canvas.findByText(formatRoutinesCopy("details.tasks.draft.added", { name: "Listar dúvidas" }));
    await userEvent.type(field, "Corrigir o simulado");
  },
};
export const DetalheTarefaRemovida: Story = {
  name: "3.2 · Tarefa removida com Desfazer (#584)",
  render: () => <InteractiveDetails />,
  // Tira a primeira tarefa pelo ✕ da linha: o aviso com "Desfazer" aparece e devolve a tarefa ao lugar.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first] = PROTOTYPE_ROUTINE_DETAILS.tasks;
    await userEvent.click(canvas.getByRole("button", { name: formatRoutinesCopy("task.remove", { name: first.title }) }));
    await canvas.findByText(formatRoutinesCopy("details.tasks.removed", { name: first.title }));
  },
};
export const DetalheUltimaTarefaRemovida: Story = {
  name: "3.2 · Última tarefa removida (#584)",
  render: () => <InteractiveDetails single />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first] = PROTOTYPE_ROUTINE_DETAILS.tasks;
    await userEvent.click(canvas.getByRole("button", { name: formatRoutinesCopy("task.remove", { name: first.title }) }));
    await canvas.findByText(formatRoutinesCopy("details.tasks.removedLast", { name: first.title }));
  },
};
export const ExcluirRotina: Story = { name: "3.3 · Excluir rotina (folha #499)", render: () => <InteractiveDetails confirm /> };

const styles = StyleSheet.create({
  frame: { width: 390, height: 844, backgroundColor: themes.cosmic.color.surface },
});
