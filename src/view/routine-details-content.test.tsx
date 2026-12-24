import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, ScrollView, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createDefaultCategories } from "@/model/entities/category";
import { LocalDate } from "@/model/entities/localDate";
import { buildRoutineWeek } from "@/model/entities/routine";
import { RoutineDetailsScreenContent, type RoutineDetailsScreenContentProps } from "@/view/routine-details-content";
import { formatRoutinesCopy, ROUTINES_COPY } from "@/view/routinesCopy";
import { cosmicColors, themes } from "@/view/theme/tokens";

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
  removeTask: jest.fn(),
  undoRemoveTask: jest.fn(),
  completeAll: jest.fn(),
  undoAll: jest.fn(),
  taskDraft: null,
  addedTaskTitle: null,
  addedTaskCount: 0,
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
    expect(props.toggleTask).not.toHaveBeenCalled();
  });

  it("#493: tocar no nome marca ou desmarca a tarefa com um único checkbox acessível por linha e mantém a seta independente", async () => {
    const props = baseProps({
      routine: {
        id: "r1",
        title: "Rotina da manhã",
        icon: "general",
        days: [1, 3, 5],
        tasks: [
          { id: "t1", title: "Revisar resumos", done: false },
          { id: "t2", title: "Resolver exercícios", done: true },
        ],
        activeToday: true,
        doneToday: false,
      },
      completedCount: 1,
    });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutineDetailsScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0].props.accessibilityState).toMatchObject({ checked: false });
    expect(checkboxes[1].props.accessibilityState).toMatchObject({ checked: true });

    await fireEvent.press(screen.getByText("Revisar resumos"));
    expect(props.toggleTask).toHaveBeenCalledWith("t1");

    await fireEvent.press(screen.getByText("Resolver exercícios"));
    expect(props.toggleTask).toHaveBeenCalledWith("t2");
    expect(props.moveTaskUp).not.toHaveBeenCalled();
  });

  it("#493: fora dos dias da rotina, tocar no nome dispara toggleTask com a mesma dica acessível da bolinha", async () => {
    const props = baseProps({
      routine: {
        id: "r1",
        title: "Rotina da manhã",
        icon: "general",
        days: [6],
        tasks: [{ id: "t1", title: "Revisar resumos", done: false }],
        activeToday: false,
        doneToday: false,
      },
    });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutineDetailsScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const checkbox = screen.getByRole("checkbox", {
      name: formatRoutinesCopy("task.complete", { name: "Revisar resumos" }),
    });
    expect(checkbox.props.accessibilityHint).toBe(ROUTINES_COPY["inactive.hint"]);

    await fireEvent.press(screen.getByText("Revisar resumos"));
    expect(props.toggleTask).toHaveBeenCalledWith("t1");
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
      expect(props.submitTaskDraft).toHaveBeenCalledTimes(1);
      await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.tasks.draft.addLabel"] }));
      expect(props.submitTaskDraft).toHaveBeenCalledTimes(2);
      await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.tasks.draft.closeLabel"] }));
      expect(props.closeTaskDraft).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["cabe inteiro: mostra também os botões", 400, 1000 + 200 + 16 - 400],
      ["não cabe: o campo tem prioridade", 120, 1000],
      ["nem o campo cabe: mostra a entrada, no fim do campo", 60, 1000 + 80 - 60],
    ])("com o teclado aberto, o bloco %s", async (_case, viewport, expected) => {
      const scrollTo = jest.spyOn(ScrollView.prototype as unknown as { scrollTo: (options: { y: number }) => void }, "scrollTo");
      await show({ taskDraft: "", addedTaskTitle: "Listar dúvidas", addedTaskCount: 1 });
      const layout = (y: number, height: number) => ({ nativeEvent: { layout: { x: 0, y, width: 320, height } } });
      // O evento sobe até quem mede: a rolagem, o bloco e o campo.
      await fireEvent(screen.getByText("Rotina da manhã"), "layout", layout(0, viewport));
      await fireEvent(screen.getByText(ROUTINES_COPY["details.tasks.draft.close"]), "layout", layout(1000, 200));
      await fireEvent(screen.getByText(ROUTINES_COPY["details.tasks.draft"]), "layout", layout(0, 80));
      expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ y: expected }));
    });

    it("sem texto, Adicionar fica desabilitado; a última adicionada é anunciada", async () => {
      await show({ taskDraft: "  ", addedTaskTitle: "Listar dúvidas" });
      const add = screen.getByRole("button", { name: ROUTINES_COPY["details.tasks.draft.addLabel"] });
      expect(add.props.accessibilityState.disabled).toBe(true);
      const status = screen.getByText(formatRoutinesCopy("details.tasks.draft.added", { name: "Listar dúvidas" }));
      expect(status.props.accessibilityLiveRegion).toBe("polite");
    });
  });

  describe("#584: tirar uma tarefa da rotina", () => {
    const renderWith = (overrides: Partial<RoutineDetailsScreenContentProps> = {}) => {
      const props = baseProps(overrides);
      return render(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...props} />
        </SafeAreaProvider>,
      ).then(() => props);
    };

    it("cada tarefa tem o próprio botão Remover, com alvo de 48 dp e quadrado de 32 dp, separado da marcação", async () => {
      const props = await renderWith();
      const remove = screen.getByRole("button", { name: formatRoutinesCopy("task.remove", { name: "Resolver exercícios" }) });
      expect(screen.getByRole("button", { name: formatRoutinesCopy("task.remove", { name: "Revisar resumos" }) })).toBeTruthy();
      const style = StyleSheet.flatten(remove.props.style);
      expect(style.width).toBeGreaterThanOrEqual(themes.cosmic.target.minSize);
      expect(style.height).toBeGreaterThanOrEqual(themes.cosmic.target.minSize);
      // 8 dp entre o alvo de remover e o de marcar a tarefa.
      expect(style.marginLeft).toBe(themes.cosmic.space.sm);
      const box = StyleSheet.flatten((remove.children[0] as typeof remove).props.style);
      expect(box.width).toBe(themes.cosmic.primitive["space-32"]);
      expect(box.height).toBe(themes.cosmic.primitive["space-32"]);
      expect(box.borderColor).toBe(themes.cosmic.color["border-control"]);

      await fireEvent.press(remove);
      expect(props.removeTask).toHaveBeenCalledWith("t2");
      expect(props.toggleTask).not.toHaveBeenCalled();
      expect(props.requestDelete).not.toHaveBeenCalled();
    });

    it("também aparece fora dos dias da rotina e com a rotina concluída", async () => {
      await renderWith({
        routine: { ...baseProps().routine!, activeToday: false, doneToday: true },
        doneToday: true,
      });
      expect(screen.getByRole("button", { name: formatRoutinesCopy("task.remove", { name: "Revisar resumos" }) })).toBeTruthy();
    });

    it("o aviso anuncia a remoção e oferece Desfazer", async () => {
      const props = await renderWith({ removedTaskNotice: { title: "Resolver exercícios", emptied: false, nonce: 1 } });
      expect(screen.getByText(formatRoutinesCopy("details.tasks.removed", { name: "Resolver exercícios" }))).toBeTruthy();
      await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.tasks.removed.undo"] }));
      expect(props.undoRemoveTask).toHaveBeenCalledTimes(1);
    });

    it("sem a última tarefa, o aviso diz que a rotina ficou sem tarefas e o atalho de adicionar continua", async () => {
      await renderWith({
        routine: { ...baseProps().routine!, tasks: [] },
        removedTaskNotice: { title: "Revisar resumos", emptied: true, nonce: 1 },
      });
      expect(screen.getByText(formatRoutinesCopy("details.tasks.removedLast", { name: "Revisar resumos" }))).toBeTruthy();
      expect(screen.getByText(ROUTINES_COPY["details.tasks.empty"])).toBeTruthy();
      expect(screen.getByRole("button", { name: ROUTINES_COPY["details.tasks.add"] })).toBeTruthy();
      expect(screen.queryByText(/excluída|perdeu|falhou/i)).toBeNull();
    });
  });

  describe("#494 e #600: sugestão de concluir no rodapé, com um único botão Concluir rotina", () => {
    it("mostra a linha Todas as tarefas marcadas acima do único botão de concluir", async () => {
      const props = baseProps({ suggestCompleteRoutine: true, completedCount: 2 });
      await render(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...props} />
        </SafeAreaProvider>,
      );

      const hint = screen.getByText(ROUTINES_COPY["details.suggestComplete.hint"]);
      expect(hint.props.accessibilityLiveRegion).toBe("polite");

      const buttons = screen.getAllByRole("button", { name: "Concluir rotina" });
      expect(buttons).toHaveLength(1);
      await fireEvent.press(buttons[0]);
      expect(props.completeAll).toHaveBeenCalledTimes(1);
    });

    it("oculta a sugestão quando suggestCompleteRoutine é falso, quando a rotina já está concluída ou fora do dia", async () => {
      const view = await render(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...baseProps({ suggestCompleteRoutine: false })} />
        </SafeAreaProvider>,
      );
      expect(screen.queryByText(ROUTINES_COPY["details.suggestComplete.hint"])).toBeNull();

      await view.rerender(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...baseProps({ suggestCompleteRoutine: true, doneToday: true })} />
        </SafeAreaProvider>,
      );
      expect(screen.queryByText(ROUTINES_COPY["details.suggestComplete.hint"])).toBeNull();

      await view.rerender(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...baseProps({
              suggestCompleteRoutine: true,
              routine: { id: "r1", title: "Rotina da manhã", icon: "general", days: [1, 3, 5], tasks: [], activeToday: false, doneToday: false },
            })} />
        </SafeAreaProvider>,
      );
      expect(screen.queryByText(ROUTINES_COPY["details.suggestComplete.hint"])).toBeNull();
    });
  });

  describe("#498: semana atual concluída no Detalhe da Rotina", () => {
    it("exibe os 7 dias da semana atual com rótulos distintos, estado semântico e sem mensagem punitiva", async () => {
      const wednesday = LocalDate.parse("2026-11-18");
      const week = buildRoutineWeek(
        { days: [1, 3, 5] },
        [LocalDate.parse("2026-11-16"), LocalDate.parse("2026-11-18")],
        wednesday,
      );
      await render(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...baseProps({ week })} />
        </SafeAreaProvider>,
      );

      expect(screen.getByRole("header", { name: ROUTINES_COPY["details.week.title"] })).toBeTruthy();
      expect(screen.getByRole("checkbox", { name: "Segunda-feira, concluída" }).props.accessibilityState).toEqual({
        checked: true,
        disabled: true,
      });
      expect(screen.getByRole("checkbox", { name: "Terça-feira, fora dos dias da rotina" }).props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
      expect(screen.getByRole("checkbox", { name: "Quarta-feira, hoje, concluída" }).props.accessibilityState).toEqual({
        checked: true,
        disabled: true,
      });
      expect(screen.getByRole("checkbox", { name: "Quinta-feira, fora dos dias da rotina" }).props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
      expect(screen.getByRole("checkbox", { name: "Sexta-feira, programada" }).props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
      expect(screen.getByRole("checkbox", { name: "Sábado, fora dos dias da rotina" }).props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
      expect(screen.getByRole("checkbox", { name: "Domingo, fora dos dias da rotina" }).props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
      // Nenhum texto punitivo, indicação de falta ou "não concluída" para futuro/fora da rotina.
      expect(screen.queryByText(/falta|perdeu|atras/i)).toBeNull();
      expect(screen.queryByLabelText(/não concluída/i)).toBeNull();
    });

    it("diferencia hoje pendente, passado sem registro e hoje fora dos dias da rotina", async () => {
      const wednesday = LocalDate.parse("2026-11-18");
      const week = buildRoutineWeek({ days: [1, 3, 5] }, [], wednesday);
      const view = await render(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...baseProps({ week })} />
        </SafeAreaProvider>,
      );

      expect(screen.getByRole("checkbox", { name: "Segunda-feira, sem registro" }).props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
      expect(screen.getByRole("checkbox", { name: "Quarta-feira, hoje, pendente" }).props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
      expect(screen.getByRole("checkbox", { name: "Sexta-feira, programada" }).props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });

      const unscheduledTodayWeek = buildRoutineWeek({ days: [1, 5] }, [], wednesday);
      await view.rerender(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...baseProps({ week: unscheduledTodayWeek })} />
        </SafeAreaProvider>,
      );
      expect(
        screen.getByRole("checkbox", { name: "Quarta-feira, hoje, fora dos dias da rotina" }).props.accessibilityState,
      ).toEqual({
        checked: false,
        disabled: true,
      });
    });
  });

  describe("#567: faixa \"Esta semana\" com o visual dourado da Tela Inicial", () => {
    const wednesday = LocalDate.parse("2026-11-18");
    const dotOf = (name: string) => {
      const day = screen.getByRole("checkbox", { name });
      return StyleSheet.flatten(day.children[1] && typeof day.children[1] !== "string" ? day.children[1].props.style : undefined);
    };

    it("marca hoje com \"Hoje\" em negrito, sem caixa em volta, e os dias ficam fixos", async () => {
      await render(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...baseProps({ week: buildRoutineWeek({ days: [1, 3, 5] }, [], wednesday) })} />
        </SafeAreaProvider>,
      );

      const label = screen.getByText(ROUTINES_COPY["details.week.today"]);
      expect(StyleSheet.flatten(label.props.style).fontWeight).toBe(themes.cosmic.font.title.fontWeight);
      const column = StyleSheet.flatten(screen.getByRole("checkbox", { name: "Quarta-feira, hoje, pendente" }).props.style);
      expect(column.borderWidth).toBeUndefined();
      expect(column.backgroundColor).toBeUndefined();
      expect(column.transform).toBeUndefined();
    });

    it("preenche de dourado com ✓ os dias da rotina e deixa só o contorno dourado nos outros", async () => {
      await render(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent
            {...baseProps({ week: buildRoutineWeek({ days: [1, 3, 5] }, [LocalDate.parse("2026-11-16")], wednesday) })}
          />
        </SafeAreaProvider>,
      );

      for (const name of ["Segunda-feira, concluída", "Quarta-feira, hoje, pendente", "Sexta-feira, programada"]) {
        expect(dotOf(name).backgroundColor).toBe(cosmicColors.streakFlame);
      }
      const off = dotOf("Terça-feira, fora dos dias da rotina");
      expect(off.backgroundColor).toBeUndefined();
      expect(off.borderColor).toBe(cosmicColors.streakFlame);
      expect(off.borderStyle).toBe("solid");
    });
  });

  describe("#499: folha de confirmação de exclusão (DeleteConfirmSheet) no Detalhe da Rotina", () => {
    it.each([
      ["sem tarefas", [], ROUTINES_COPY["sheet.message.none"], "0 tarefas"],
      ["com 1 tarefa", [{ id: "t1", title: "Revisar resumos", done: false }], ROUTINES_COPY["sheet.message.one"], "1 tarefa"],
      [
        "com várias tarefas",
        [
          { id: "t1", title: "Revisar resumos", done: false },
          { id: "t2", title: "Resolver exercícios", done: false },
        ],
        formatRoutinesCopy("sheet.message.other", { n: 2 }),
        "2 tarefas",
      ],
    ])("exibe título, item e mensagem correta %s; cancelar fecha e confirmar chama onDeleted", async (_label, tasks, expectedMessage, expectedDetail) => {
      const props = baseProps({
        confirmDeleteVisible: true,
        routine: {
          id: "r1",
          title: "Rotina da manhã",
          icon: "general",
          days: [1, 3, 5],
          tasks,
          activeToday: true,
          doneToday: false,
        },
      });
      await render(
        <SafeAreaProvider initialMetrics={metrics}>
          <RoutineDetailsScreenContent {...props} />
        </SafeAreaProvider>,
      );

      expect(screen.getByRole("header", { name: ROUTINES_COPY["sheet.title.one"] })).toBeTruthy();
      expect(screen.getByText(expectedMessage)).toBeTruthy();
      expect(screen.getByText(expectedDetail)).toBeTruthy();
      expect(screen.getByLabelText(ROUTINES_COPY["sheet.items"])).toBeTruthy();

      await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["sheet.cancel"] }));
      expect(props.cancelDelete).toHaveBeenCalledTimes(1);
      expect(props.onDeleted).not.toHaveBeenCalled();

      await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["sheet.confirm"] }));
      expect(props.cancelDelete).toHaveBeenCalledTimes(2);
      expect(props.onDeleted).toHaveBeenCalledWith("r1");
    });
  });

  describe("#583: rodapé com o teclado aberto", () => {
    const renderWith = (props: RoutineDetailsScreenContentProps) => (
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutineDetailsScreenContent {...props} />
      </SafeAreaProvider>
    );

    it("esconde o botão de concluir enquanto o teclado está aberto e o mostra de novo quando ele fecha", async () => {
      const props = baseProps({ taskDraft: "" });
      const view = await render(renderWith(props));
      const completeName = { name: ROUTINES_COPY["details.completeAll"] };
      expect(screen.getByRole("button", completeName)).toBeTruthy();

      await view.rerender(renderWith({ ...props, keyboardVisible: true }));
      expect(screen.queryByRole("button", completeName)).toBeNull();
      // O campo da tarefa nova continua na tela para a digitação.
      expect(screen.getByDisplayValue("")).toBeTruthy();

      await view.rerender(renderWith({ ...props, keyboardVisible: false }));
      await fireEvent.press(screen.getByRole("button", completeName));
      expect(props.completeAll).toHaveBeenCalledTimes(1);
    });

    it("com movimento reduzido, o rodapé volta já visível, sem começar transparente", async () => {
      // Troca direta, sem spyOn: restaurar o espião apagaria a resposta do mock global para os testes seguintes.
      const original = AccessibilityInfo.isReduceMotionEnabled;
      AccessibilityInfo.isReduceMotionEnabled = jest.fn(async () => true);
      try {
        const props = baseProps();
        const view = await render(renderWith(props));
        await view.rerender(renderWith({ ...props, keyboardVisible: true }));
        await view.rerender(renderWith({ ...props, keyboardVisible: false }));

        const button = screen.getByRole("button", { name: ROUTINES_COPY["details.completeAll"] });
        // A opacidade do rodapé (EnterTransition) fica num dos ancestrais do botão.
        const opacities: number[] = [];
        for (let node = button.parent; node; node = node.parent) {
          const opacity = (StyleSheet.flatten(node.props.style) as { opacity?: unknown } | undefined)?.opacity;
          if (typeof opacity === "number") opacities.push(opacity);
        }
        expect(opacities).not.toContain(0);
      } finally {
        AccessibilityInfo.isReduceMotionEnabled = original;
      }
    });

    it("com a rotina concluída hoje, o botão de desfazer também some com o teclado aberto", async () => {
      const props = baseProps({ doneToday: true });
      const view = await render(renderWith({ ...props, keyboardVisible: true }));
      const undoName = { name: ROUTINES_COPY["details.undoAll"] };
      expect(screen.queryByRole("button", undoName)).toBeNull();

      await view.rerender(renderWith({ ...props, keyboardVisible: false }));
      expect(screen.getByRole("button", undoName)).toBeTruthy();
    });
  });
});
