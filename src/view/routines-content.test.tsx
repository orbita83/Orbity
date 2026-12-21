import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createCategoryFixture } from "@/model/__fixtures__/category.fixture";
import { LocalDate } from "@/model/entities/localDate";
import { PROTOTYPE_INACTIVE_ROUTINE, PROTOTYPE_ROUTINE_DETAILS, PROTOTYPE_ROUTINES } from "@/view/__fixtures__/routines.fixture";
import { NewRoutineScreenContent, type NewRoutineScreenContentProps } from "@/view/new-routine-content";
import { RoutineDetailsScreenContent, type RoutineDetailsScreenContentProps } from "@/view/routine-details-content";
import { ROUTINES_COPY, formatRoutineReturn, formatRoutinesCopy } from "@/view/routinesCopy";
import { RoutinesScreenContent, type RoutinesScreenContentProps } from "@/view/routines-content";
import { themes } from "@/view/theme/tokens";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };
const inSafeArea = (node: React.ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{node}</SafeAreaProvider>);

const listProps = (overrides: Partial<RoutinesScreenContentProps> = {}): RoutinesScreenContentProps => ({
  visibleRoutines: [...PROTOTYPE_ROUTINES],
  otherDaysRoutines: [],
  completedRoutines: [],
  completedExpanded: false,
  filter: "all",
  routineCount: 3,
  totalCount: 3,
  doneTodayCount: 1,
  query: "",
  lastDeleted: null,
  loading: false,
  errorKey: null,
  reload: jest.fn(),
  setQuery: jest.fn(),
  selectFilter: jest.fn(),
  toggleCompletedGroup: jest.fn(),
  toggleDoneToday: jest.fn(),
  togglePinned: jest.fn(),
  togglePinSelected: jest.fn(),
  duplicateRoutine: jest.fn(),
  deleteRoutine: jest.fn(),
  undoDelete: jest.fn(),
  dismissDeleted: jest.fn(),
  selectionMode: false,
  selectedIds: [],
  allSelectedPinned: false,
  pendingDelete: null,
  startSelection: jest.fn(),
  toggleSelected: jest.fn(),
  cancelSelection: jest.fn(),
  allSelected: false,
  toggleSelectAll: jest.fn(),
  requestDelete: jest.fn(),
  cancelDelete: jest.fn(),
  confirmDelete: jest.fn(),
  onCreateRoutine: jest.fn(),
  onOpenRoutine: jest.fn(),
  ...overrides,
});

describe("RoutinesScreenContent", () => {
  it("3: título, busca, Nova rotina e cards que abrem e concluem em toques separados", async () => {
    const props = listProps();
    await inSafeArea(<RoutinesScreenContent {...props} />);

    expect(screen.getByRole("header", { name: ROUTINES_COPY.title })).toBeTruthy();
    expect(screen.getByText("2 rotinas pendentes hoje")).toBeTruthy();
    expect(screen.getByText("1 de 2 tarefas · Seg, Qua e Sex")).toBeTruthy();

    const searchInput = screen.getByLabelText(ROUTINES_COPY.search);
    expect(StyleSheet.flatten(searchInput.parent?.props.style).borderColor).toBe(
      themes.cosmic.color["border-control"],
    );
    await fireEvent.changeText(searchInput, "ing");
    expect(props.setQuery).toHaveBeenCalledWith("ing");

    await fireEvent.press(screen.getByRole("link", { name: "Abrir rotina Inglês, 1 de 2 tarefas · Seg, Qua e Sex" }));
    expect(props.onOpenRoutine).toHaveBeenCalledWith("ing");
    await fireEvent.press(screen.getByRole("checkbox", { name: "Concluir rotina Inglês hoje" }));
    expect(props.toggleDoneToday).toHaveBeenCalledWith("ing");

    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY.new }));
    expect(props.onCreateRoutine).toHaveBeenCalledTimes(1);
  });

  it("#492: mostra andamento hoje com tarefas (singular e plural) e mantém texto original fora do dia ou sem tarefas", async () => {
    const props = listProps({
      visibleRoutines: [
        { id: "plural", title: "Matemática", icon: "mathematics", days: [1, 2, 3, 4, 5], taskCount: 3, completedTaskCount: 1, activeToday: true, doneToday: false, pinned: false },
        { id: "singular", title: "Leitura", icon: "reading", days: [0, 1, 2, 3, 4, 5, 6], taskCount: 1, completedTaskCount: 0, activeToday: true, doneToday: false, pinned: false },
        { id: "vazia", title: "Alongamento", icon: "general", days: [1, 3, 5], taskCount: 0, completedTaskCount: 0, activeToday: true, doneToday: false, pinned: false },
        PROTOTYPE_INACTIVE_ROUTINE,
      ],
    });
    await inSafeArea(<RoutinesScreenContent {...props} />);

    expect(screen.getByText("1 de 3 tarefas · Seg a Sex")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Abrir rotina Matemática, 1 de 3 tarefas · Seg a Sex" })).toBeTruthy();

    expect(screen.getByText("0 de 1 tarefa · Todos os dias")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Abrir rotina Leitura, 0 de 1 tarefa · Todos os dias" })).toBeTruthy();

    expect(screen.getByText("0 tarefas · Seg, Qua e Sex")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Abrir rotina Alongamento, 0 tarefas · Seg, Qua e Sex" })).toBeTruthy();

    expect(screen.getByText("2 tarefas · Dom e Sáb")).toBeTruthy();
    expect(
      screen.getByRole("link", {
        name: `Abrir rotina Revisão de fim de semana, 2 tarefas · Dom e Sáb, ${ROUTINES_COPY["inactive.today"]}`,
      }),
    ).toBeTruthy();
  });

  it("#460: Nova rotina flutua sobre a lista, com espaço no fim, e some na seleção múltipla", async () => {
    const view = await inSafeArea(<RoutinesScreenContent {...listProps()} />);
    const fab = screen.getByTestId("routines-new-fab");
    expect(StyleSheet.flatten(fab.props.style)).toMatchObject({ position: "absolute", bottom: themes.cosmic.space.md });
    expect(within(fab).getByRole("button", { name: ROUTINES_COPY.new })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: ROUTINES_COPY.new })).toHaveLength(1);

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutinesScreenContent {...listProps({ selectionMode: true, selectedIds: ["ing"] })} />
      </SafeAreaProvider>,
    );
    expect(screen.queryByTestId("routines-new-fab")).toBeNull();
  });

  it.each([
    ["rotina excluída", { lastDeleted: PROTOTYPE_ROUTINES[0] }, "Rotina Matemática excluída."],
    ["rotina fora do dia", { inactiveNotice: { days: [], nonce: 1 } }, ROUTINES_COPY["inactive.notice.fallback"]],
    ["rotina duplicada", { duplicatedNotice: "Matemática (cópia)" }, "Cópia criada: Matemática (cópia)"],
  ])("#460: o aviso de %s fica acima do botão flutuante", async (_name, overrides, message) => {
    await inSafeArea(<RoutinesScreenContent {...listProps(overrides)} />);
    await fireEvent(screen.getByTestId("routines-new-fab"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 180, height: 56 } } });

    const { space } = themes.cosmic;
    let node = screen.getByText(message).parent;
    while (node && StyleSheet.flatten(node.props.style)?.position !== "absolute") node = node.parent;
    expect(StyleSheet.flatten(node?.props.style).bottom).toBe(space.md + 56 + space.sm);
  });

  it("busca sem resultado e lista vazia têm mensagens próprias", async () => {
    const view = await inSafeArea(<RoutinesScreenContent {...listProps({ visibleRoutines: [], query: "xyz" })} />);
    expect(screen.getByText(ROUTINES_COPY["noResults.title"])).toBeTruthy();

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutinesScreenContent {...listProps({ visibleRoutines: [], routineCount: 0, totalCount: 0, doneTodayCount: 0 })} />
      </SafeAreaProvider>,
    );
    expect(screen.getByText(ROUTINES_COPY["empty.title"])).toBeTruthy();
  });

  it("3.4: depois de excluir, o aviso oferece Desfazer", async () => {
    const props = listProps({ lastDeleted: PROTOTYPE_ROUTINES[0] });
    await inSafeArea(<RoutinesScreenContent {...props} />);

    expect(screen.getByText("Rotina Matemática excluída.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["deleted.undo"] }));
    expect(props.undoDelete).toHaveBeenCalledTimes(1);
  });

  it("#464: exclusão em lote exibe contagem plural e Desfazer", async () => {
    const props = listProps({ deletedRoutinesNotice: { count: 2 } });
    await inSafeArea(<RoutinesScreenContent {...props} />);

    expect(screen.getByText("2 rotinas excluídas.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["deleted.undo"] }));
    expect(props.undoDelete).toHaveBeenCalledTimes(1);
  });

  it("#496: exibe confirmação acessível ao duplicar rotina sem alterar o filtro Concluídas", async () => {
    const props = listProps({
      filter: "completed",
      visibleRoutines: [PROTOTYPE_ROUTINES[0]],
      duplicatedNotice: "Matemática (cópia)",
    });
    const view = await inSafeArea(<RoutinesScreenContent {...props} />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(formatRoutinesCopy("duplicated.notice", { name: "Matemática (cópia)" }));
    expect(alert.props.accessibilityLiveRegion).toBe("polite");
    expect(props.selectFilter).not.toHaveBeenCalled();

    // Não compete com exclusão nem com aviso de rotina fora do dia.
    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutinesScreenContent {...props} lastDeleted={PROTOTYPE_ROUTINES[0]} />
      </SafeAreaProvider>,
    );
    expect(screen.queryByText("Cópia criada: Matemática (cópia)")).toBeNull();
    expect(screen.getByText("Rotina Matemática excluída.")).toBeTruthy();
  });

  it("R6 / #344: fora do dia, o círculo continua acionável para exibir o aviso com o próximo dia", async () => {
    const props = listProps({
      visibleRoutines: [],
      otherDaysRoutines: [PROTOTYPE_INACTIVE_ROUTINE],
      routineCount: 1,
      totalCount: 0,
      doneTodayCount: 0,
      inactiveNotice: {
        days: [5],
        nextActiveDay: { date: LocalDate.parse("2026-11-20"), weekday: 5, daysAhead: 4 },
        nonce: 1,
      },
    });
    await inSafeArea(<RoutinesScreenContent {...props} />);

    expect(screen.getByText(ROUTINES_COPY["inactive.today"])).toBeTruthy();
    expect(screen.getByText(ROUTINES_COPY["summary.noneToday"])).toBeTruthy();
    expect(screen.getByRole("header", { name: ROUTINES_COPY.otherDays })).toBeTruthy();
    const circle = screen.getByRole("checkbox", { name: "Concluir rotina Revisão de fim de semana hoje" });
    expect(circle.props.accessibilityHint).toBe(ROUTINES_COPY["inactive.hint"]);
    expect(circle.props.style).not.toEqual(expect.arrayContaining([expect.objectContaining({ opacity: 0.6 })]));
    await fireEvent.press(circle);
    expect(props.toggleDoneToday).toHaveBeenCalledWith(PROTOTYPE_INACTIVE_ROUTINE.id);
    expect(screen.getByRole("alert")).toHaveTextContent("Esta rotina é de sexta-feira. Volte nesse dia para concluí-la.");
  });

  it("F8: carregando mostra o esqueleto e não o estado vazio; um erro aparece com texto", async () => {
    const view = await inSafeArea(<RoutinesScreenContent {...listProps({ visibleRoutines: [], routineCount: 0, totalCount: 0, loading: true })} />);
    expect(screen.getByLabelText(ROUTINES_COPY.loading)).toBeTruthy();
    expect(screen.queryByText(ROUTINES_COPY["empty.title"])).toBeNull();

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutinesScreenContent {...listProps({ errorKey: "error.load" })} />
      </SafeAreaProvider>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(ROUTINES_COPY["error.load"]);
  });

  it("#468: na falha de leitura sem rotinas, oferece Tentar novamente e não diz que a lista está vazia", async () => {
    const props = listProps({ visibleRoutines: [], routineCount: 0, totalCount: 0, doneTodayCount: 0, errorKey: "error.load" });
    await inSafeArea(<RoutinesScreenContent {...props} />);

    expect(screen.getByRole("alert")).toHaveTextContent(ROUTINES_COPY["error.load"]);
    expect(screen.queryByText(ROUTINES_COPY["empty.title"])).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["error.retry"] }));
    expect(props.reload).toHaveBeenCalledTimes(1);
  });

  it("#468: na falha ao salvar, mostra a mensagem sem Tentar novamente, que só releria a lista", async () => {
    await inSafeArea(<RoutinesScreenContent {...listProps({ errorKey: "error.save" })} />);
    expect(screen.getByRole("alert")).toHaveTextContent(ROUTINES_COPY["error.save"]);
    expect(screen.queryByRole("button", { name: ROUTINES_COPY["error.retry"] })).toBeNull();
  });

  it("#521: depois de uma falha ao salvar, a busca sem resultado continua avisando abaixo da mensagem", async () => {
    await inSafeArea(<RoutinesScreenContent {...listProps({ visibleRoutines: [], query: "xyz", errorKey: "error.save" })} />);
    expect(screen.getByRole("alert")).toHaveTextContent(ROUTINES_COPY["error.save"]);
    expect(screen.getByText(ROUTINES_COPY["noResults.title"])).toBeTruthy();
  });

  it("#503: durante a nova tentativa, Tentar novamente anuncia busy e o cartão continua", async () => {
    await inSafeArea(<RoutinesScreenContent {...listProps({ visibleRoutines: [], errorKey: "error.load", reloading: true })} />);
    expect(screen.getByRole("alert")).toHaveTextContent(ROUTINES_COPY["error.load"]);
    expect(screen.getByRole("button", { name: ROUTINES_COPY["error.retry"] }).props.accessibilityState).toMatchObject({ busy: true });
  });

  it("issue #210: mostra quando a rotina volta tanto fora do dia quanto concluída hoje, acessível ao leitor de tela", async () => {
    expect(formatRoutineReturn({ date: LocalDate.parse("2026-11-17"), weekday: 2, daysAhead: 1 })).toBe("Volta amanhã");
    expect(formatRoutineReturn({ date: LocalDate.parse("2026-11-18"), weekday: 3, daysAhead: 2 })).toBe("Volta na quarta-feira");
    expect(formatRoutineReturn({ date: LocalDate.parse("2026-11-21"), weekday: 6, daysAhead: 5 })).toBe("Volta no sábado");
    expect(formatRoutineReturn({ date: LocalDate.parse("2026-11-23"), weekday: 1, daysAhead: 7 })).toBe(
      "Volta na próxima segunda-feira",
    );
    expect(formatRoutineReturn({ date: LocalDate.parse("2026-11-22"), weekday: 0, daysAhead: 7 })).toBe(
      "Volta no próximo domingo",
    );

    const completedWithNext = {
      ...PROTOTYPE_ROUTINES[0],
      doneToday: true,
      nextActiveDay: { date: LocalDate.parse("2026-11-17"), weekday: 2 as const, daysAhead: 1 as const },
    };
    const inactiveWithNext = {
      ...PROTOTYPE_INACTIVE_ROUTINE,
      nextActiveDay: { date: LocalDate.parse("2026-11-21"), weekday: 6 as const, daysAhead: 5 as const },
    };

    await inSafeArea(
      <RoutinesScreenContent
        {...listProps({ visibleRoutines: [completedWithNext], otherDaysRoutines: [inactiveWithNext], totalCount: 1, doneTodayCount: 1 })}
      />,
    );

    expect(screen.getByText("Volta amanhã")).toBeTruthy();
    expect(screen.getByText("Volta no sábado")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Abrir rotina Matemática, 3 de 3 tarefas · Seg a Sex · 07:00, Volta amanhã" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Abrir rotina Revisão de fim de semana, 2 tarefas · Dom e Sáb, Volta no sábado" }),
    ).toBeTruthy();
  });

  it("#467: resumo, filtros e mensagens próprias por filtro, como em Tarefas", async () => {
    const props = listProps({ totalCount: 2, doneTodayCount: 1 });
    const view = await inSafeArea(<RoutinesScreenContent {...props} />);
    expect(screen.getByText(ROUTINES_COPY["summary.one"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("radio", { name: "Filtrar por Pendentes" }));
    expect(props.selectFilter).toHaveBeenCalledWith("pending");

    const show = (overrides: Partial<RoutinesScreenContentProps>) =>
      view.rerender(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutinesScreenContent {...listProps({ visibleRoutines: [], ...overrides })} />
        </SafeAreaProvider>,
      );
    await show({ filter: "pending", totalCount: 1, doneTodayCount: 1 });
    expect(screen.getByText(ROUTINES_COPY["summary.allDone"])).toBeTruthy();
    expect(screen.getByText(ROUTINES_COPY["empty.pending.title"])).toBeTruthy();
    await show({ filter: "completed" });
    expect(screen.getByText(ROUTINES_COPY["empty.completed.title"])).toBeTruthy();
    await show({ filter: "completed", query: "xyz" });
    expect(screen.getByText(ROUTINES_COPY["noResults.title"])).toBeTruthy();
  });

  it("#467: o grupo Concluídas fica fechado, sem o planeta, e aberto mostra as rotinas com o mesmo menu", async () => {
    const props = listProps({ visibleRoutines: [], completedRoutines: [PROTOTYPE_ROUTINES[0]], totalCount: 1, routineCount: 1 });
    const view = await inSafeArea(<RoutinesScreenContent {...props} />);
    expect(screen.getByText("Concluídas (1)")).toBeTruthy();
    expect(screen.queryByText(ROUTINES_COPY["empty.pending.title"])).toBeNull();
    expect(screen.queryByText("Matemática")).toBeNull();
    const group = screen.getByRole("button", { name: "Concluídas, 1" });
    expect(group.props.accessibilityState.expanded).toBe(false);
    await fireEvent.press(group);
    expect(props.toggleCompletedGroup).toHaveBeenCalledTimes(1);

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutinesScreenContent {...props} completedExpanded />
      </SafeAreaProvider>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Opções da rotina Matemática" }));
    await fireEvent.press(screen.getByRole("menuitem", { name: ROUTINES_COPY["menu.delete"] }));
    expect(props.requestDelete).toHaveBeenCalledWith(["mat"]);
  });

  it("ODS 1.3: o \"•••\" abre Editar e Excluir, e o toque longo abre a seleção", async () => {
    const onEditRoutine = jest.fn();
    const props = listProps({ onEditRoutine });
    await inSafeArea(<RoutinesScreenContent {...props} />);

    await fireEvent.press(screen.getByRole("button", { name: "Opções da rotina Inglês" }));
    await fireEvent.press(screen.getByRole("menuitem", { name: ROUTINES_COPY["menu.edit"] }));
    expect(onEditRoutine).toHaveBeenCalledWith("ing");

    await fireEvent.press(screen.getByRole("button", { name: "Opções da rotina Inglês" }));
    await fireEvent.press(screen.getByRole("menuitem", { name: ROUTINES_COPY["menu.duplicate"] }));
    expect(props.duplicateRoutine).toHaveBeenCalledWith("ing");

    await fireEvent.press(screen.getByRole("button", { name: "Opções da rotina Inglês" }));
    await fireEvent.press(screen.getByRole("menuitem", { name: ROUTINES_COPY["menu.delete"] }));
    expect(props.requestDelete).toHaveBeenCalledWith(["ing"]);

    await fireEvent(screen.getByRole("link", { name: /^Abrir rotina Inglês/ }), "longPress");
    expect(props.startSelection).toHaveBeenCalledWith("ing");
  });

  it("3.5: na seleção, mostra o número, Selecionar todas e o Excluir com selo", async () => {
    const props = listProps({ selectionMode: true, selectedIds: ["mat", "ing"] });
    await inSafeArea(<RoutinesScreenContent {...props} />);

    expect(screen.getByLabelText("2 selecionadas")).toBeTruthy();
    expect(screen.queryByRole("button", { name: ROUTINES_COPY.new })).toBeNull();
    expect(screen.queryByLabelText(ROUTINES_COPY.search)).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Selecionar rotina Matemática" }).props.accessibilityState.checked).toBe(true);

    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["selection.selectAll"] }));
    expect(props.toggleSelectAll).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Excluir 2 rotinas" }));
    expect(props.requestDelete).toHaveBeenCalledTimes(1);
  });

  it("ODS 1.4: a folha de exclusão lista as rotinas e soma as tarefas que saem junto", async () => {
    const props = listProps({
      selectionMode: true,
      selectedIds: ["mat", "ing"],
      pendingDelete: {
        ids: ["mat", "ing"],
        title: "",
        taskCount: 5,
        items: [
          { id: "mat", title: "Matemática", icon: "mathematics", taskCount: 3 },
          { id: "ing", title: "Inglês", icon: "languages", taskCount: 2 },
        ],
      },
    });
    await inSafeArea(<RoutinesScreenContent {...props} />);

    expect(screen.getByRole("header", { name: "Excluir 2 rotinas?" })).toBeTruthy();
    expect(screen.getByText(formatRoutinesCopy("sheet.message.other", { n: 5 }))).toBeTruthy();
    expect(screen.getByText("3 tarefas")).toBeTruthy();
    expect(screen.queryByText(ROUTINES_COPY["delete.note"])).toBeNull();
    expect(screen.getByRole("button", { name: ROUTINES_COPY["sheet.cancel"] })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["sheet.confirm"] }));
    expect(props.confirmDelete).toHaveBeenCalledTimes(1);
  });

  it("#497: mostra sinal de fixação no card, Fixar/Desafixar no menu ••• e na seleção múltipla", async () => {
    const pinnedIngles = { ...PROTOTYPE_ROUTINES[1], pinned: true };
    const props = listProps({
      visibleRoutines: [pinnedIngles, PROTOTYPE_ROUTINES[2]],
    });
    const view = await inSafeArea(<RoutinesScreenContent {...props} />);

    expect(screen.queryByRole("image", { name: ROUTINES_COPY["card.pinned"] })).toBeNull();
    expect(screen.getAllByLabelText(/Fixada/)).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Abrir rotina Inglês, Fixada, 1 de 2 tarefas · Seg, Qua e Sex" }),
    ).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Opções da rotina Inglês" }));
    await fireEvent.press(screen.getByRole("menuitem", { name: ROUTINES_COPY["menu.unpin"] }));
    expect(props.togglePinned).toHaveBeenCalledWith("ing");

    await fireEvent.press(screen.getByRole("button", { name: "Opções da rotina Leitura antes de dormir" }));
    await fireEvent.press(screen.getByRole("menuitem", { name: ROUTINES_COPY["menu.pin"] }));
    expect(props.togglePinned).toHaveBeenCalledWith("leitura");

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutinesScreenContent {...props} selectionMode selectedIds={["ing", "leitura"]} allSelectedPinned={false} />
      </SafeAreaProvider>,
    );
    expect(screen.queryByRole("image", { name: ROUTINES_COPY["card.pinned"] })).toBeNull();
    expect(screen.getAllByLabelText(/Fixada/)).toHaveLength(1);
    expect(
      screen.getByRole("checkbox", { name: "Selecionar rotina Inglês, Fixada" }).props.accessibilityState.checked,
    ).toBe(true);
    expect(
      screen.getByRole("checkbox", { name: "Selecionar rotina Leitura antes de dormir" }).props.accessibilityState.checked,
    ).toBe(true);
    await fireEvent.press(screen.getByRole("button", { name: "Fixar 2 rotinas" }));
    expect(props.togglePinSelected).toHaveBeenCalledTimes(1);

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutinesScreenContent {...props} selectionMode selectedIds={["ing"]} allSelectedPinned />
      </SafeAreaProvider>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Desafixar 1 rotina" }));
    expect(props.togglePinSelected).toHaveBeenCalledTimes(2);
  });
});

const formProps = (overrides: Partial<NewRoutineScreenContentProps> = {}): NewRoutineScreenContentProps => ({
  name: "",
  icon: "general",
  description: "",
  days: [],
  startTime: null,
  timePicker: null,
  reminder: false,
  reminderPermissionNotice: null,
  tasks: ["Revisar conteúdo de cálculo", "Finalizar anotações da aula"],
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
  it("ODS 1.4: nome em destaque, ícone em círculos, dias de segunda a domingo, atalhos e tarefas", async () => {
    const props = formProps();
    await inSafeArea(<NewRoutineScreenContent {...props} />);

    expect(screen.getByText(ROUTINES_COPY["form.name.label"])).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(ROUTINES_COPY["form.name"]), "Matemática");
    expect(props.setName).toHaveBeenCalledWith("Matemática");

    expect(screen.getAllByRole("radio")).toHaveLength(7);
    await fireEvent.press(screen.getByRole("radio", { name: "Ciências" }));
    expect(props.setIcon).toHaveBeenCalledWith("science");

    const week = screen.getAllByRole("checkbox");
    expect(week.map((day) => day.props.accessibilityLabel)).toEqual([
      "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo",
    ]);
    await fireEvent.press(screen.getByRole("checkbox", { name: "segunda-feira" }));
    expect(props.toggleDay).toHaveBeenCalledWith(1);
    expect(screen.getByText(ROUTINES_COPY["form.days.none"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["form.days.weekend"] }));
    expect(props.setDays).toHaveBeenCalledWith([0, 6]);

    expect(screen.getByRole("header", { name: ROUTINES_COPY["form.steps"] })).toBeTruthy();
    expect(screen.getByText("2 tarefas")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Mover Finalizar anotações da aula para cima" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Remover Revisar conteúdo de cálculo" }));
    expect(props.removeTask).toHaveBeenCalledWith(0);
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["form.steps.add"] }));
    expect(props.addTask).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Adicionar a tarefa Fazer exercícios" }));
    expect(props.addSuggestedTask).toHaveBeenCalledWith("Fazer exercícios");

    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["form.description.add"] }));
    expect(props.openDescription).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["form.submit"] }));
    expect(props.submit).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["form.back"] }));
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it("resumo e atalho marcado acompanham os dias; sugestões já adicionadas somem", async () => {
    await inSafeArea(
      <NewRoutineScreenContent
        {...formProps({ days: [1, 2, 3, 4, 5], icon: "mathematics", tasks: ["Resolver exercícios"], descriptionOpen: true, description: "Cap. 2" })}
      />,
    );

    expect(screen.getAllByText("Seg a Sex")).toHaveLength(2);
    expect(screen.getByRole("button", { name: ROUTINES_COPY["form.days.weekdays"] }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByRole("checkbox", { name: "sábado" }).props.accessibilityState.checked).toBe(false);
    expect(screen.getByText("1 tarefa")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Adicionar a tarefa Resolver exercícios" })).toBeNull();
    expect(screen.getByRole("button", { name: "Adicionar a tarefa Revisar fórmulas" })).toBeTruthy();
    expect(screen.getByLabelText(ROUTINES_COPY["form.description"]).props.value).toBe("Cap. 2");
  });

  it("falha ao salvar: mostra o aviso e bloqueia o envio enquanto salva", async () => {
    const props = formProps({ formError: "Não foi possível salvar a rotina agora. Tente de novo.", submitting: true });
    await inSafeArea(<NewRoutineScreenContent {...props} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível salvar a rotina agora. Tente de novo.");
    expect(screen.getByRole("button", { name: ROUTINES_COPY["form.submit"] }).props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  it("F7, passo 4: depois de criar, mostra Rotina criada! com o nome e volta para a lista", async () => {
    const props = formProps({ created: true, name: "Matemática" });
    await inSafeArea(<NewRoutineScreenContent {...props} />);

    expect(screen.getByRole("header", { name: ROUTINES_COPY["created.title"] })).toBeTruthy();
    expect(screen.getByText("Matemática já está na sua lista.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["created.action"] }));
    expect(props.onFinish).toHaveBeenCalledTimes(1);
  });

  it("#137: na edição, mostra Editar rotina e Salvar, e confirma antes de descartar", async () => {
    const props = formProps({ editing: true, requestLeave: jest.fn(() => false) });
    const view = await inSafeArea(<NewRoutineScreenContent {...props} />);

    expect(screen.getByRole("header", { name: ROUTINES_COPY["form.editTitle"] })).toBeTruthy();
    expect(screen.getByRole("button", { name: ROUTINES_COPY["form.editSubmit"] })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["form.editBack"] }));
    expect(props.requestLeave).toHaveBeenCalledTimes(1);
    expect(props.onBack).not.toHaveBeenCalled();

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} discardVisible />
      </SafeAreaProvider>,
    );
    expect(screen.getByRole("header", { name: ROUTINES_COPY["discard.title"] })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["discard.confirm"] }));
    expect(props.cancelLeave).toHaveBeenCalled();
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it("#137: depois de salvar, mostra Rotina atualizada! e volta para a rotina", async () => {
    const props = formProps({ editing: true, created: true });
    await inSafeArea(<NewRoutineScreenContent {...props} />);

    expect(screen.getByRole("header", { name: ROUTINES_COPY["updated.title"] })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["updated.action"] }));
    expect(props.onFinish).toHaveBeenCalledTimes(1);
    expect(props.onBack).not.toHaveBeenCalled();
  });

  it("#461: o ✕ de Rotina atualizada! só fecha, sem abrir a rotina", async () => {
    const props = formProps({ editing: true, created: true });
    await inSafeArea(<NewRoutineScreenContent {...props} />);

    await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));
    expect(props.onBack).toHaveBeenCalledTimes(1);
    expect(props.onFinish).not.toHaveBeenCalled();
  });

  it("#137: carregando a rotina a editar, mostra o esqueleto e bloqueia o envio", async () => {
    await inSafeArea(<NewRoutineScreenContent {...formProps({ editing: true, loading: true })} />);
    expect(screen.getByLabelText(ROUTINES_COPY["details.loading"])).toBeTruthy();
    expect(screen.getByRole("button", { name: ROUTINES_COPY["form.editSubmit"] }).props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  it("com erros, mostra as duas mensagens", async () => {
    await inSafeArea(<NewRoutineScreenContent {...formProps({ nameError: true, daysError: true })} />);
    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(2);
    expect(alerts[1]).toHaveTextContent(ROUTINES_COPY["form.days.error"]);
  });

  it("issue #213: seletor de ícone usa as categorias salvas no DataSource mantendo Geral como primeira opção", async () => {
    const categories = [
      createCategoryFixture({ id: "music", name: "Violão", icon: "star", isDefault: true }),
      createCategoryFixture({ id: "cat-fis", name: "Física", icon: "rocket", isDefault: false }),
    ];
    const props = formProps({ categories });
    await inSafeArea(<NewRoutineScreenContent {...props} />);

    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Geral" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Violão" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Física" })).toBeTruthy();

    await fireEvent.press(screen.getByRole("radio", { name: "Física" }));
    expect(props.setIcon).toHaveBeenCalledWith("cat-fis");
  });
});

const detailsProps = (overrides: Partial<RoutineDetailsScreenContentProps> = {}): RoutineDetailsScreenContentProps => ({
  routine: PROTOTYPE_ROUTINE_DETAILS,
  completedCount: 1,
  doneToday: false,
  confirmDeleteVisible: false,
  loading: false,
  errorKey: null,
  toggleTask: jest.fn(),
  moveTaskUp: jest.fn(),
  completeAll: jest.fn(),
  undoAll: jest.fn(),
  taskDraft: null,
  addedTaskTitle: null,
  addedTaskCount: 0,
  openTaskDraft: jest.fn(),
  setTaskDraft: jest.fn(),
  submitTaskDraft: jest.fn(),
  closeTaskDraft: jest.fn(),
  requestDelete: jest.fn(),
  cancelDelete: jest.fn(),
  reload: jest.fn(),
  onBack: jest.fn(),
  onEdit: jest.fn(),
  onDeleted: jest.fn(),
  ...overrides,
});

describe("RoutineDetailsScreenContent", () => {
  it("#220: a largura do preenchimento da barra acompanha as tarefas concluídas, de 0% a 100%", async () => {
    // A largura anda em motion.progress.fill (600 ms): o relógio falso leva a barra até o valor final.
    jest.useFakeTimers();
    const settle = () => act(() => jest.advanceTimersByTime(themes.cosmic.motion.progressFill + 100));
    const total = PROTOTYPE_ROUTINE_DETAILS.tasks.length;
    await inSafeArea(<RoutineDetailsScreenContent {...detailsProps({ completedCount: 0 })} />);
    expect(screen.queryByTestId("progress-bar-fill")).toBeNull();

    await screen.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutineDetailsScreenContent {...detailsProps({ completedCount: 1 })} />
      </SafeAreaProvider>,
    );
    await settle();
    expect(screen.getByTestId("progress-bar-fill")).toHaveStyle({ width: `${(1 / total) * 100}%` });

    await screen.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutineDetailsScreenContent {...detailsProps({ completedCount: total })} />
      </SafeAreaProvider>,
    );
    await settle();
    expect(screen.getByTestId("progress-bar-fill")).toHaveStyle({ width: "100%" });
    jest.useRealTimers();
  });

  it("3.2: resumo, progresso, tarefas e Marcar como concluída", async () => {
    const props = detailsProps();
    await inSafeArea(<RoutineDetailsScreenContent {...props} />);

    expect(screen.getByRole("header", { name: "Matemática" })).toBeTruthy();
    // barra-progresso.md: contador e porcentagem em texto, fora da barra.
    expect(screen.getByText("1/3")).toBeTruthy();
    expect(screen.getByText("33%")).toBeTruthy();
    expect(screen.getByRole("progressbar").props.accessibilityValue).toMatchObject({
      now: 1,
      max: 3,
      text: "1 de 3 concluídas, 33%",
    });

    await fireEvent.press(screen.getByRole("checkbox", { name: "Concluir Resolver a lista de exercícios" }));
    expect(props.toggleTask).toHaveBeenCalledWith("b");
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.completeAll"] }));
    expect(props.completeAll).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.delete"] }));
    expect(props.requestDelete).toHaveBeenCalledTimes(1);
  });

  it("rotina concluída hoje: comemora, indica quando volta e troca o rodapé por Desmarcar todos", async () => {
    const props = detailsProps({
      completedCount: 3,
      doneToday: true,
      routine: {
        ...PROTOTYPE_ROUTINE_DETAILS,
        doneToday: true,
        nextActiveDay: { date: LocalDate.parse("2026-11-18"), weekday: 3, daysAhead: 2 },
      },
    });
    await inSafeArea(<RoutineDetailsScreenContent {...props} />);

    expect(screen.getByText(ROUTINES_COPY["details.allDone"])).toBeTruthy();
    expect(screen.getByText("Volta na quarta-feira")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.undoAll"] }));
    expect(props.undoAll).toHaveBeenCalledTimes(1);
  });

  it("R3: com todas as tarefas marcadas mas a rotina não concluída, o rodapé continua em Marcar como concluída", async () => {
    await inSafeArea(<RoutineDetailsScreenContent {...detailsProps({ completedCount: 3, doneToday: false })} />);
    expect(screen.getByRole("button", { name: ROUTINES_COPY["details.completeAll"] })).toBeTruthy();
    expect(screen.queryByText(ROUTINES_COPY["details.allDone"])).toBeNull();
  });

  it("R6 / #344: fora do dia, concluir e marcar continuam acionáveis e exibem o aviso informativo", async () => {
    const props = detailsProps({
      routine: { ...PROTOTYPE_ROUTINE_DETAILS, activeToday: false },
      inactiveNotice: {
        days: [1, 3, 5],
        nextActiveDay: { date: LocalDate.parse("2026-11-18"), weekday: 3, daysAhead: 2 },
        nonce: 1,
      },
    });
    await inSafeArea(<RoutineDetailsScreenContent {...props} />);

    expect(screen.getByText(ROUTINES_COPY["inactive.today"])).toBeTruthy();
    const complete = screen.getByRole("button", { name: ROUTINES_COPY["details.completeAll"] });
    expect(complete.props.accessibilityHint).toBe(ROUTINES_COPY["inactive.hint"]);
    const circle = screen.getByRole("checkbox", { name: "Concluir Resolver a lista de exercícios" });
    expect(circle.props.accessibilityHint).toBe(ROUTINES_COPY["inactive.hint"]);
    await fireEvent.press(complete);
    await fireEvent.press(circle);
    expect(props.completeAll).toHaveBeenCalledTimes(1);
    expect(props.toggleTask).toHaveBeenCalledWith("b");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Esta rotina é de Seg, Qua e Sex. Volta na quarta-feira para você concluí-la.",
    );
  });

  it("#137: Editar abre a edição da rotina, mesmo fora do dia", async () => {
    const props = detailsProps({ routine: { ...PROTOTYPE_ROUTINE_DETAILS, activeToday: false } });
    await inSafeArea(<RoutineDetailsScreenContent {...props} />);

    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.edit"] }));
    expect(props.onEdit).toHaveBeenCalledWith("mat");
  });

  it("F8: sem tarefas, mostra o estado vazio do ODS com o atalho para adicionar", async () => {
    const props = detailsProps({ completedCount: 0, routine: { ...PROTOTYPE_ROUTINE_DETAILS, tasks: [] } });
    await inSafeArea(<RoutineDetailsScreenContent {...props} />);
    expect(screen.getByText(ROUTINES_COPY["details.tasks.empty"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.tasks.add"] }));
    // #504: abre o campo na própria tela, sem ir para a edição.
    expect(props.openTaskDraft).toHaveBeenCalledTimes(1);
    expect(props.onEdit).not.toHaveBeenCalled();
    // Sem tarefas não há porcentagem (barra-progresso.md, estado Vazio).
    expect(screen.getByText("0/0")).toBeTruthy();
  });

  it("F8: carregando a rotina mostra o esqueleto", async () => {
    await inSafeArea(<RoutineDetailsScreenContent {...detailsProps({ routine: null, loading: true })} />);
    expect(screen.getByLabelText(ROUTINES_COPY["details.loading"])).toBeTruthy();
    expect(screen.queryByText(ROUTINES_COPY["details.missing.title"])).toBeNull();
  });

  it("3.3 (#499): confirmar a exclusão abre a folha DeleteConfirmSheet com Cancelar, Excluir e volta para a lista", async () => {
    const props = detailsProps({ confirmDeleteVisible: true });
    await inSafeArea(<RoutineDetailsScreenContent {...props} />);

    expect(screen.getByRole("header", { name: ROUTINES_COPY["sheet.title.one"] })).toBeTruthy();
    expect(screen.getByText(formatRoutinesCopy("sheet.message.other", { n: 3 }))).toBeTruthy();
    expect(screen.getByText("3 tarefas")).toBeTruthy();
    const sheetConfirm = screen.getByRole("button", { name: ROUTINES_COPY["sheet.confirm"] });
    const sheetCancel = screen.getByRole("button", { name: ROUTINES_COPY["sheet.cancel"] });

    expect(StyleSheet.flatten(sheetConfirm.props.style).backgroundColor).toBe(themes.cosmic.color.error);
    expect(StyleSheet.flatten(sheetCancel.props.style).borderColor).toBe(themes.cosmic.color["border-control"]);

    await fireEvent.press(sheetCancel);
    expect(props.cancelDelete).toHaveBeenCalledTimes(1);
    expect(props.onDeleted).not.toHaveBeenCalled();

    await fireEvent.press(sheetConfirm);
    expect(props.onDeleted).toHaveBeenCalledWith("mat");
  });

  it("sem rotina, mostra o estado indisponível com voltar", async () => {
    const props = detailsProps({ routine: null });
    await inSafeArea(<RoutineDetailsScreenContent {...props} />);
    expect(screen.getByText(ROUTINES_COPY["details.missing.title"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.back"] }));
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it("#503: no detalhe, a falha ao salvar mostra a mensagem sem Tentar novamente", async () => {
    await inSafeArea(<RoutineDetailsScreenContent {...detailsProps({ errorKey: "error.save" })} />);
    expect(screen.getByRole("alert")).toHaveTextContent(ROUTINES_COPY["error.save"]);
    expect(screen.queryByRole("button", { name: ROUTINES_COPY["error.retry"] })).toBeNull();
  });

  it("com erro ao carregar rotina, oferece Tentar novamente e aciona reload", async () => {
    const props = detailsProps({ routine: null, errorKey: "error.load" });
    await inSafeArea(<RoutineDetailsScreenContent {...props} />);
    expect(screen.getByRole("alert")).toHaveTextContent(ROUTINES_COPY["error.load"]);
    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["error.retry"] }));
    expect(props.reload).toHaveBeenCalledTimes(1);
  });

  it("com Desmarcar todos fora do dia da rotina, preserva contraste com contorno tracejado e segue acionável", async () => {
    const props = detailsProps({
      doneToday: true,
      routine: { ...PROTOTYPE_ROUTINE_DETAILS, activeToday: false, doneToday: true },
    });
    await inSafeArea(<RoutineDetailsScreenContent {...props} />);
    const undoBtn = screen.getByRole("button", { name: ROUTINES_COPY["details.undoAll"] });
    const style = StyleSheet.flatten(undoBtn.props.style);
    expect(style.opacity).toBeUndefined();
    expect(style.borderStyle).toBe("dashed");
    expect(undoBtn.props.accessibilityHint).toBe(ROUTINES_COPY["inactive.hint"]);
    await fireEvent.press(undoBtn);
    expect(props.undoAll).toHaveBeenCalledTimes(1);

    // A rotina passa a ser de hoje: o traço contínuo é explícito, para o Android trocar o desenho (#462).
    await screen.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutineDetailsScreenContent {...props} routine={{ ...PROTOTYPE_ROUTINE_DETAILS, activeToday: true, doneToday: true }} />
      </SafeAreaProvider>,
    );
    const activeBtn = screen.getByRole("button", { name: ROUTINES_COPY["details.undoAll"] });
    expect(StyleSheet.flatten(activeBtn.props.style).borderStyle).toBe("solid");
  });
});
