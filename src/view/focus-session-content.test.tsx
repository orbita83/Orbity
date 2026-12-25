import { StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createFocusSessionFixture } from "@/model/__fixtures__/focusSession.fixture";
import { PUNITIVE_TERMS } from "@/view/homeCopy";
import { FOCUS_COPY, formatFocusCopy } from "@/view/focusCopy";
import {
  FocusSessionScreenContent,
  type FocusSessionScreenContentProps,
} from "@/view/focus-session-content";
import { cosmicColors, themes } from "@/view/theme/tokens";
import { constellations, worlds } from "@/model/entities/cosmos";
import { focusWorldChoices } from "@/view/focusWorldChoices";

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

const sampleTargets = [
  { kind: "standalone-task" as const, id: "t-1", title: "Estudar Cálculo II" },
  { kind: "routine" as const, id: "r-1", title: "Rotina Matinal" },
];

const propsWith = (
  overrides: Partial<FocusSessionScreenContentProps> = {},
): FocusSessionScreenContentProps => ({
  loading: false,
  submitting: false,
  errorKey: null,
  validationError: null,
  permissionNoticeKey: null,
  keepAwakeNoticeVisible: false,
  targets: sampleTargets,
  selectedTarget: sampleTargets[0],
  selectedDuration: 15,
  starsPerBlock: 2,
  activeSession: null,
  lastEndedSession: null,
  lastEndedFocusedMinutes: null,
  streakDays: 7,
  remainingMs: 15 * 60_000,
  timerLabel: "15:00",
  cycleCompleted: false,
  phaseProgress: 0,
  planetFocusStage: 0,
  currentCycleInSet: 1,
  totalFocusedMinutes: 0,
  confirmEndVisible: false,
  confirmLeaveVisible: false,
  announcement: null,
  reduceMotion: true,
  onBack: jest.fn(),
  reload: jest.fn().mockResolvedValue(undefined),
  selectTarget: jest.fn(),
  selectDuration: jest.fn(),
  start: jest.fn().mockResolvedValue(undefined),
  pause: jest.fn().mockResolvedValue(undefined),
  resume: jest.fn().mockResolvedValue(undefined),
  advanceCycle: jest.fn().mockResolvedValue(undefined),
  requestEnd: jest.fn(),
  cancelEnd: jest.fn(),
  confirmEnd: jest.fn().mockResolvedValue(undefined),
  cancelLeave: jest.fn(),
  confirmLeave: jest.fn().mockResolvedValue(undefined),
  dismissPermissionNotice: jest.fn(),
  dismissKeepAwakeNotice: jest.fn(),
  ...overrides,
});

const renderScreen = (props: FocusSessionScreenContentProps) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <FocusSessionScreenContent {...props} />
    </SafeAreaProvider>,
  );

describe("FocusSessionScreenContent (issue #217)", () => {
  it("RN-0001 CA-03: sem atividades cadastradas, bloqueia Iniciar foco e orienta de forma acolhedora", async () => {
    await renderScreen(propsWith({ targets: [], selectedTarget: null }));

    expect(screen.getByText(FOCUS_COPY["targets.empty"])).toBeTruthy();
    const startBtn = screen.getByRole("button", { name: FOCUS_COPY["start.cta"] });
    expect(startBtn.props.accessibilityState.disabled).toBe(true);
    expect(screen.queryByTestId("planet-focus-aura")).toBeNull();
  });

  it("RF-0019 e RN-0001 (ODS 1.4): escolhe a atividade no seletor, ajusta a duração no passo e inicia", async () => {
    const selectTarget = jest.fn();
    const selectDuration = jest.fn();
    const start = jest.fn().mockResolvedValue(undefined);
    await renderScreen(propsWith({ selectTarget, selectDuration, start }));

    // A linha da atividade diz a escolha atual e abre o seletor, que mantém os itens como rádio.
    const row = screen.getByTestId("focus-target-row");
    expect(row.props.accessibilityLabel).toBe(
      formatFocusCopy("targets.a11y", { title: sampleTargets[0].title, kind: FOCUS_COPY["targets.kind.task"] }),
    );
    await fireEvent.press(row);
    await fireEvent.press(screen.getByRole("radio", { name: /Rotina Matinal/ }));
    expect(selectTarget).toHaveBeenCalledWith(sampleTargets[1]);

    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["duration.increase"] }));
    expect(selectDuration).toHaveBeenLastCalledWith(20);
    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["duration.decrease"] }));
    expect(selectDuration).toHaveBeenLastCalledWith(10);

    const stepper = screen.getByTestId("focus-duration-stepper");
    expect(stepper.props.accessibilityRole).toBe("adjustable");
    expect(stepper.props.accessibilityValue).toEqual({ text: "15 minutos" });
    await fireEvent(stepper, "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    expect(selectDuration).toHaveBeenLastCalledWith(20);

    // A recompensa usa a moeda e o texto, nunca o símbolo ★ solto.
    expect(screen.getByText("2 de poeira estelar por bloco")).toBeTruthy();
    expect(JSON.stringify(screen.toJSON())).not.toContain("★");

    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["start.cta"] }));
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("#557: o preparo mostra as durações das pausas e limita a última sessão a duas linhas", async () => {
    await renderScreen(
      propsWith({
        lastEndedSession: createFocusSessionFixture({ targetTitle: "Estudar Cálculo II" }),
        lastEndedFocusedMinutes: 12,
      }),
    );

    const lastSession = screen.getByText(formatFocusCopy("lastSession.banner", { minutes: 12, title: "Estudar Cálculo II" }));
    expect(lastSession.props.numberOfLines).toBe(2);
    expect(screen.getByText("Pausa curta 5 min · longa 15 min")).toBeTruthy();
  });

  it("o passo de duração desliga o botão no limite da lista", async () => {
    await renderScreen(propsWith({ selectedDuration: 5 }));

    const decrease = screen.getByRole("button", { name: FOCUS_COPY["duration.decrease"] });
    expect(decrease.props.accessibilityState.disabled).toBe(true);
  });

  it("sessão ativa: exibe vínculo (RN-0001 CA-02), evolução RN-0006 no planeta e visor MM:SS sem live region por segundo", async () => {
    const pause = jest.fn().mockResolvedValue(undefined);
    const requestEnd = jest.fn();
    const active = createFocusSessionFixture({
      targetTitle: "Estudar Cálculo II",
      phase: "focus",
      status: "running",
    });

    await renderScreen(
      propsWith({
        activeSession: active,
        timerLabel: "11:24",
        phaseProgress: 0.55,
        planetFocusStage: 3,
        totalFocusedMinutes: 8,
        pause,
        requestEnd,
      }),
    );

    expect(screen.getByText("Estudar Cálculo II")).toBeTruthy();
    expect(screen.getByTestId("focus-linked-target-pill")).toBeTruthy();
    expect(screen.getByTestId("focus-controls-dock")).toBeTruthy();
    expect(screen.getByTestId("planet-procedural-layer")).toBeTruthy();
    expect(screen.getByTestId("planet-focus-aura")).toBeTruthy();
    expect(screen.getByTestId("planet-focus-stage-3")).toBeTruthy();
    expect(screen.queryByText("7")).toBeNull();
    expect(screen.queryByText("Ciclo de foco · 1 de 4")).toBeNull();
    expect(screen.queryByText(FOCUS_COPY["status.running"])).toBeNull();
    expect(screen.getByTestId("focus-session-status-a11y").props.accessibilityLabel).toBe(
      "Ciclo de foco · 1 de 4, Em andamento",
    );

    const timerNode = screen.getByTestId("focus-timer-display");
    expect(timerNode).toHaveTextContent("11:24");
    expect(timerNode.props.accessibilityRole).toBe("timer");
    expect(timerNode.props.accessibilityLabel).toBe(`${FOCUS_COPY["session.timerA11y"]}: 11:24`);
    expect(timerNode.props.accessibilityLiveRegion).toBeUndefined();
    expect(StyleSheet.flatten(timerNode.props.style).fontVariant).toEqual(["tabular-nums"]);

    expect(screen.queryByRole("button", { name: /Avançar ciclo/i })).toBeNull();
    expect(screen.queryByText(FOCUS_COPY["controls.pause"])).toBeNull();
    expect(screen.queryByText(FOCUS_COPY["controls.end"])).toBeNull();

    const toggleBtn = screen.getByTestId("focus-toggle-button");
    expect(toggleBtn.props.accessibilityLabel).toBe(FOCUS_COPY["controls.pause"]);
    const flattenedToggleStyle = StyleSheet.flatten(toggleBtn.props.style);
    expect(flattenedToggleStyle.width).toBe(themes.cosmic.target.minSize);
    expect(flattenedToggleStyle.height).toBe(themes.cosmic.target.minSize);

    const endBtn = screen.getByTestId("focus-end-button");
    expect(endBtn.props.accessibilityLabel).toBe(FOCUS_COPY["controls.end"]);
    const flattenedEndStyle = StyleSheet.flatten(endBtn.props.style);
    expect(flattenedEndStyle.width).toBe(themes.cosmic.target.minSize);
    expect(flattenedEndStyle.height).toBe(themes.cosmic.target.minSize);
    expect(flattenedEndStyle.borderColor).toBe(themes.cosmic.color["border-control"]);
    expect(flattenedToggleStyle.width).toBe(flattenedEndStyle.width);
    expect(flattenedToggleStyle.height).toBe(flattenedEndStyle.height);

    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["controls.pause"] }));
    expect(pause).toHaveBeenCalledTimes(1);
    expect(requestEnd).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["controls.end"] }));
    expect(requestEnd).toHaveBeenCalledTimes(1);
    expect(pause).toHaveBeenCalledTimes(1);
  });

  it("sessão pausada (issues #298 e #304): exibe Retomar e Encerrar foco como controles quadrados apenas com ícone e feedback isolado", async () => {
    const resume = jest.fn().mockResolvedValue(undefined);
    const requestEnd = jest.fn();
    const active = createFocusSessionFixture({
      targetTitle: "Rotina Matinal",
      targetKind: "routine",
      phase: "focus",
      status: "paused",
    });

    const { rerender } = await renderScreen(
      propsWith({
        activeSession: active,
        timerLabel: "06:00",
        cycleCompleted: false,
        phaseProgress: 0.6,
        planetFocusStage: 3,
        resume,
        requestEnd,
      }),
    );

    expect(screen.queryByRole("button", { name: /Avançar ciclo/i })).toBeNull();
    expect(screen.queryByRole("button", { name: FOCUS_COPY["controls.pause"] })).toBeNull();
    expect(screen.queryByText(FOCUS_COPY["controls.resume"])).toBeNull();
    expect(screen.queryByText(FOCUS_COPY["controls.end"])).toBeNull();
    expect(screen.queryByText("Ciclo de foco · 1 de 4")).toBeNull();
    expect(screen.queryByText(FOCUS_COPY["status.paused"])).toBeNull();
    expect(screen.getByTestId("focus-session-status-a11y").props.accessibilityLabel).toBe(
      "Ciclo de foco · 1 de 4, Pausado",
    );

    const toggleBtn = screen.getByTestId("focus-toggle-button");
    const endBtn = screen.getByTestId("focus-end-button");
    expect(toggleBtn.props.accessibilityLabel).toBe(FOCUS_COPY["controls.resume"]);
    expect(StyleSheet.flatten(toggleBtn.props.style).width).toBe(themes.cosmic.target.minSize);
    expect(StyleSheet.flatten(toggleBtn.props.style).height).toBe(themes.cosmic.target.minSize);
    expect(StyleSheet.flatten(endBtn.props.style).width).toBe(themes.cosmic.target.minSize);
    expect(StyleSheet.flatten(endBtn.props.style).height).toBe(themes.cosmic.target.minSize);

    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["controls.resume"] }));
    expect(resume).toHaveBeenCalledTimes(1);
    expect(requestEnd).not.toHaveBeenCalled();

    // Durante processamento assíncrono (submitting=true), o botão vizinho Encerrar foco não muda de aparência.
    await rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <FocusSessionScreenContent
          {...propsWith({
            activeSession: active,
            submitting: true,
            timerLabel: "06:00",
            cycleCompleted: false,
            phaseProgress: 0.6,
            planetFocusStage: 3,
            resume,
            requestEnd,
          })}
        />
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId("focus-paused-hint")).toBeTruthy();
    expect(screen.getByText(FOCUS_COPY["session.pausedHint"])).toBeTruthy();

    const endBtnWhileSubmitting = screen.getByTestId("focus-end-button");
    expect(StyleSheet.flatten(endBtnWhileSubmitting.props.style).backgroundColor).toBe(
      cosmicColors.sheet,
    );

    await rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <FocusSessionScreenContent
          {...propsWith({
            activeSession: active,
            submitting: false,
            timerLabel: "06:00",
            cycleCompleted: false,
            phaseProgress: 0.6,
            planetFocusStage: 3,
            resume,
            requestEnd,
          })}
        />
      </SafeAreaProvider>,
    );

    await fireEvent.press(screen.getByTestId("focus-end-button"));
    expect(requestEnd).toHaveBeenCalledTimes(1);
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it("ciclo concluído no 4º ciclo oferece Iniciar pausa longa e permissão negada mostra aviso não bloqueante", async () => {
    const advanceCycle = jest.fn().mockResolvedValue(undefined);
    const active = createFocusSessionFixture({
      phase: "focus",
      status: "running",
      completedFocusCycles: 3,
    });

    await renderScreen(
      propsWith({
        activeSession: active,
        timerLabel: "00:00",
        cycleCompleted: true,
        phaseProgress: 1,
        planetFocusStage: 4,
        currentCycleInSet: 4,
        permissionNoticeKey: "notice.permission",
        advanceCycle,
      }),
    );

    expect(screen.getByText(FOCUS_COPY["notice.permission"])).toBeTruthy();
    expect(screen.getByTestId("focus-cycle-completed-banner")).toBeTruthy();
    expect(screen.getByText(FOCUS_COPY["session.completedBanner"])).toBeTruthy();
    expect(screen.queryByText("Ciclo de foco · 4 de 4")).toBeNull();
    expect(screen.queryByText(FOCUS_COPY["status.completed"])).toBeNull();
    expect(screen.getByTestId("focus-session-status-a11y").props.accessibilityLabel).toBe(
      "Ciclo de foco · 4 de 4, Ciclo concluído",
    );
    await fireEvent.press(
      screen.getByRole("button", { name: FOCUS_COPY["controls.nextLongBreak"] }),
    );
    expect(advanceCycle).toHaveBeenCalledTimes(1);
  });

  it("#335: tela acesa indisponível mostra aviso discreto, dispensável, sem bloquear os controles", async () => {
    const dismissKeepAwakeNotice = jest.fn();
    const pause = jest.fn().mockResolvedValue(undefined);
    await renderScreen(
      propsWith({
        activeSession: createFocusSessionFixture({ phase: "focus", status: "running" }),
        timerLabel: "14:00",
        keepAwakeNoticeVisible: true,
        dismissKeepAwakeNotice,
        pause,
      }),
    );

    const message = FOCUS_COPY["notice.keepAwake"];
    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.getByTestId("focus-keep-awake-notice").props.accessibilityLiveRegion).toBe("polite");
    PUNITIVE_TERMS.forEach((term) => expect(message.toLowerCase()).not.toContain(term));
    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["controls.pause"] }));
    expect(pause).toHaveBeenCalledTimes(1);
    const dismissBtn = screen.getByRole("button", { name: FOCUS_COPY["notice.dismiss"] });
    expect(StyleSheet.flatten(dismissBtn.props.style).borderColor).toBe(themes.cosmic.color["border-control"]);
    await fireEvent.press(dismissBtn);
    expect(dismissKeepAwakeNotice).toHaveBeenCalledTimes(1);
  });

  it("#335: sem falha da tela acesa não há aviso", async () => {
    await renderScreen(
      propsWith({
        activeSession: createFocusSessionFixture({ phase: "focus", status: "running" }),
        timerLabel: "14:00",
      }),
    );

    expect(screen.queryByText(FOCUS_COPY["notice.keepAwake"])).toBeNull();
  });

  it("fase de pausa longa omite badges visuais acima da tarefa e preserva resumo acessível", async () => {
    const active = createFocusSessionFixture({
      targetTitle: "Estudar Cálculo II",
      phase: "long-break",
      status: "running",
      completedFocusCycles: 4,
      cycleDurationMs: 15 * 60_000,
    });

    await renderScreen(
      propsWith({
        activeSession: active,
        timerLabel: "14:10",
        phaseProgress: 0.06,
        planetFocusStage: 1,
        currentCycleInSet: 4,
      }),
    );

    expect(screen.queryByText("Pausa longa · 15 min")).toBeNull();
    expect(screen.queryByText(FOCUS_COPY["status.running"])).toBeNull();
    expect(screen.getByTestId("focus-session-status-a11y").props.accessibilityLabel).toBe(
      "Pausa longa · 15 min, Em andamento",
    );
  });

  it("EC-0007 e RNF-0002: diálogo de encerramento antecipado não contém nenhum termo punitivo", async () => {
    const confirmEnd = jest.fn().mockResolvedValue(undefined);
    const active = createFocusSessionFixture({ status: "paused" });

    await renderScreen(
      propsWith({
        activeSession: active,
        confirmEndVisible: true,
        confirmEnd,
      }),
    );

    expect(screen.getByText(FOCUS_COPY["confirmEnd.title"])).toBeTruthy();
    const serialized = JSON.stringify(screen.toJSON()).toLocaleLowerCase("pt-BR");
    for (const term of PUNITIVE_TERMS) {
      expect(serialized).not.toContain(term);
    }

    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["confirmEnd.confirm"] }));
    expect(confirmEnd).toHaveBeenCalledTimes(1);
  });

  it("#433: o aviso de saída explica a pausa, sem termos punitivos, e aciona cada escolha", async () => {
    const confirmLeave = jest.fn().mockResolvedValue(undefined);
    const cancelLeave = jest.fn();
    await renderScreen(
      propsWith({
        activeSession: createFocusSessionFixture({ status: "running" }),
        confirmLeaveVisible: true,
        confirmLeave,
        cancelLeave,
      }),
    );

    expect(screen.getByText(FOCUS_COPY["confirmLeave.title"])).toBeTruthy();
    expect(screen.getByText(FOCUS_COPY["confirmLeave.message"])).toBeTruthy();
    const serialized = JSON.stringify(screen.toJSON()).toLocaleLowerCase("pt-BR");
    for (const term of PUNITIVE_TERMS) {
      expect(serialized).not.toContain(term);
    }

    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["confirmLeave.cancel"] }));
    expect(cancelLeave).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["confirmLeave.confirm"] }));
    expect(confirmLeave).toHaveBeenCalledTimes(1);
  });

  it("ACE-6: rótulo acessível do seletor de atividade começa pelo rótulo visível", async () => {
    expect(FOCUS_COPY["targets.chooseA11y"].startsWith(FOCUS_COPY["targets.choose"])).toBe(true);

    await renderScreen(propsWith({ selectedTarget: null }));
    expect(screen.getByRole("button", { name: FOCUS_COPY["targets.chooseA11y"] })).toBeTruthy();
  });

  it("ACE-15: alertas de erro em setup e sessão ativa têm accessible e live region polite", async () => {
    const view = await renderScreen(propsWith({ errorKey: "error.action" }));
    const setupAlert = screen.getByRole("alert");
    expect(setupAlert.props.accessible).toBe(true);
    expect(setupAlert.props.accessibilityLiveRegion).toBe("polite");

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <FocusSessionScreenContent
          {...propsWith({
            activeSession: createFocusSessionFixture({ status: "running" }),
            errorKey: "error.action",
          })}
        />
      </SafeAreaProvider>,
    );
    const stageAlert = screen.getByRole("alert");
    expect(stageAlert.props.accessible).toBe(true);
    expect(stageAlert.props.accessibilityLiveRegion).toBe("polite");
  });
});

describe("FocusSessionScreenContent · escolha do astro (#611)", () => {
  const lyra = constellations.find((group) => group.worldId === "world-lyra")!;
  // Lyra completa, Cygnus com uma estrela, o resto apagado.
  const lit = [...lyra.stars.map((star) => star.id), constellations[1].stars[0].id];
  const choices = focusWorldChoices(worlds, constellations, lit);

  it("abre o seletor pela pílula do astro, com o Observatório primeiro, sem cadeado e sempre disponível", async () => {
    await renderScreen(propsWith({ world: worlds[0], worldChoices: choices, onSelectWorld: jest.fn() }));

    const chip = screen.getByRole("button", { name: formatFocusCopy("world.a11y", { name: worlds[0].name }) });
    expect(chip.props.accessibilityState.disabled).toBe(false);
    await fireEvent.press(chip);

    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(constellations.length + 1);
    expect(radios[0].props.accessibilityLabel).toBe(`${worlds[0].name}, sempre disponível`);
    expect(radios[0].props.accessibilityState).toEqual({ checked: true, disabled: false });
    expect(screen.getByText("Sempre disponível")).toBeTruthy();
  });

  it("só deixa escolher astros com a constelação completa; bloqueados mostram cadeado e estrelas, sem equipar", async () => {
    const onSelectWorld = jest.fn();
    await renderScreen(propsWith({ world: worlds[0], worldChoices: choices, onSelectWorld }));
    await fireEvent.press(screen.getByTestId("focus-world-chip"));

    const cygnus = screen.getByTestId(`planet-shop-card-${constellations[1].worldId}`);
    expect(cygnus.props.accessibilityState).toEqual({ checked: false, disabled: true });
    expect(cygnus.props.accessibilityHint).toBe(FOCUS_COPY["world.lockedHint"]);
    expect(screen.getByText(`${constellations[1].name} · 1/${constellations[1].stars.length}`)).toBeTruthy();
    await fireEvent.press(cygnus);
    expect(onSelectWorld).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId("planet-shop-card-world-lyra"));
    expect(onSelectWorld).toHaveBeenCalledWith("world-lyra");
  });

  it("escolher o astro já equipado só fecha o seletor; sem a lista carregada, a pílula fica desabilitada", async () => {
    const onSelectWorld = jest.fn();
    const view = await renderScreen(propsWith({ world: worlds[0], worldChoices: choices, onSelectWorld }));
    await fireEvent.press(screen.getByTestId("focus-world-chip"));
    await fireEvent.press(screen.getByTestId("planet-shop-card-default-observatory"));
    expect(onSelectWorld).not.toHaveBeenCalled();
    expect(screen.queryByRole("radio")).toBeNull();

    await view.rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <FocusSessionScreenContent {...propsWith({ world: worlds[0], worldChoices: [], onSelectWorld })} />
      </SafeAreaProvider>,
    );
    expect(screen.getByTestId("focus-world-chip").props.accessibilityState.disabled).toBe(true);
  });

  it("durante a sessão não há troca de astro", async () => {
    await renderScreen(
      propsWith({
        world: worlds[0],
        worldChoices: choices,
        onSelectWorld: jest.fn(),
        activeSession: createFocusSessionFixture(),
      }),
    );
    expect(screen.queryByTestId("focus-world-chip")).toBeNull();
  });
});

