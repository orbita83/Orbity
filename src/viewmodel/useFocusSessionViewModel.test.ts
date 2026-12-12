import { act, renderHook, waitFor } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";
import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryFocusSessionDataSource } from "@/infra/datasources/memoryFocusSessionDataSource";
import { MemoryRoutineDataSource } from "@/infra/datasources/memoryRoutineDataSource";
import { MemoryTaskDataSource } from "@/infra/datasources/memoryTaskDataSource";
import { TaskActivityDataSource } from "@/infra/datasources/taskActivityDataSource";
import { createRoutineFixture } from "@/model/__fixtures__/routine.fixture";
import { createTaskFixture } from "@/model/__fixtures__/task.fixture";
import { LocalDate } from "@/model/entities/localDate";
import { DataSourceError, KeepAwakeServiceError } from "@/model/errors";
import type { IClockService } from "@/model/services/iClockService";
import type { IKeepAwakeService } from "@/model/services/iKeepAwakeService";
import { FocusScreenUseCases } from "@/usecase/focusScreenUseCases";
import { FocusUseCases } from "@/usecase/focusUseCases";
import type { IFocusUseCases } from "@/usecase/iFocusUseCases";
import {
  formatTimerMmSs,
  useFocusSessionViewModel,
} from "@/viewmodel/useFocusSessionViewModel";
import { FakeNotificationService } from "../../tests/fixtures/fakeNotificationService";

const mockNavigate = jest.fn();
const mockFocusCallbacks = new Set<() => void>();
const mockBlurCallbacks = new Set<() => void>();

jest.mock("expo-router", () => ({
  router: {
    navigate: (...args: unknown[]) => mockNavigate(...args),
  },
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import("react")>("react");
    const latest = React.useRef(callback);
    latest.current = callback;
    React.useEffect(() => {
      let cleanup = latest.current();
      // Simula a perda de foco da rota: roda a limpeza do efeito, como o expo-router.
      const blur = () => {
        if (typeof cleanup === "function") cleanup();
        cleanup = undefined;
      };
      const run = () => {
        blur();
        cleanup = latest.current();
      };
      mockFocusCallbacks.add(run);
      mockBlurCallbacks.add(blur);
      return () => {
        mockFocusCallbacks.delete(run);
        mockBlurCallbacks.delete(blur);
        blur();
      };
    }, []);
  },
}));

describe("useFocusSessionViewModel (issue #217)", () => {
  let appStateListeners: Set<(state: AppStateStatus) => void>;

  beforeEach(() => {
    mockNavigate.mockReset();
    mockFocusCallbacks.clear();
    mockBlurCallbacks.clear();
    appStateListeners = new Set();
    jest.spyOn(AppState, "addEventListener").mockImplementation((_, handler) => {
      appStateListeners.add(handler);
      return {
        remove: () => {
          appStateListeners.delete(handler);
        },
      };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const createHarness = (permission: "granted" | "denied" = "granted") => {
    let nowIso = "2026-11-25T14:00:00-03:00";
    const clock: IClockService = {
      now: () => nowIso,
      todayLocal: () => LocalDate.parse(nowIso.slice(0, 10)),
    };
    const tasks = new MemoryTaskDataSource();
    const routines = new MemoryRoutineDataSource(tasks);
    const focusSessions = new MemoryFocusSessionDataSource();
    const dailyActivity = new MemoryDailyActivityDataSource();
    const activities = new TaskActivityDataSource(tasks, routines);
    const notifications = new FakeNotificationService(permission, permission);
    let seq = 0;
    const useCases = new FocusUseCases(
      focusSessions,
      activities,
      clock,
      notifications,
      () => `focus-${++seq}`,
      dailyActivity,
    );

    return {
      useCases,
      clock,
      tasks,
      routines,
      dailyActivity,
      focusSessions,
      notifications,
      setNow: (next: string) => {
        nowIso = next;
      },
      emitAppState: (state: AppStateStatus) => {
        appStateListeners.forEach((listener) => listener(state));
      },
    };
  };

  it("formatTimerMmSs formata MM:SS arredondando segundos parciais para cima", () => {
    expect(formatTimerMmSs(15 * 60_000)).toBe("15:00");
    expect(formatTimerMmSs(59_100)).toBe("01:00");
    expect(formatTimerMmSs(59_000)).toBe("00:59");
    expect(formatTimerMmSs(0)).toBe("00:00");
  });

  it("inicia com estado limpo durante loading e carrega alvos, duração padrão 15 min e sequência", async () => {
    const { useCases, tasks, routines, dailyActivity } = createHarness();
    await tasks.create(createTaskFixture({ id: "t-1", title: "Revisar Álgebra" }));
    await routines.create(createRoutineFixture({ id: "r-1", title: "Rotina Matinal" }), []);
    await dailyActivity.recordDay(LocalDate.parse("2026-11-25"));

    const realLoad = useCases.loadSnapshot.bind(useCases);
    let releaseLoad!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseLoad = resolve;
    });
    jest.spyOn(useCases, "loadSnapshot").mockImplementationOnce(async () => {
      await gate;
      return realLoad();
    });

    const { result } = await renderHook(() => useFocusSessionViewModel(useCases));
    expect(result.current[0].loading).toBe(true);
    expect(result.current[0].targets).toEqual([]);

    await act(async () => {
      releaseLoad();
    });

    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].targets).toHaveLength(2);
    expect(result.current[0].selectedTarget?.title).toBe("Revisar Álgebra");
    expect(result.current[0].selectedDuration).toBe(15);
    expect(result.current[0].timerLabel).toBe("15:00");
    expect(result.current[0].streakDays).toBe(1);
    expect(result.current[0].planetFocusStage).toBe(0);
  });

  it("pausa e retoma na hora e volta ao estado anterior se a gravação falhar (#398)", async () => {
    const { useCases, tasks, emitAppState } = createHarness();
    await tasks.create(createTaskFixture({ id: "t-1", title: "Física Quântica" }));
    const { result } = await renderHook(() => useFocusSessionViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    // No Jest o AppState não começa ativo; com o app em primeiro plano, a falha dispara a recarga de recuperação.
    await act(async () => {
      emitAppState("active");
    });
    await act(async () => {
      await result.current[1].start();
    });

    let settle: (() => void) | null = null;
    const realPause = useCases.pauseSession.bind(useCases);
    jest.spyOn(useCases, "pauseSession").mockImplementationOnce(
      () => new Promise((resolve) => (settle = () => resolve(realPause()))),
    );
    let pausing: Promise<void> = Promise.resolve();
    await act(async () => {
      pausing = result.current[1].pause();
    });
    // Ainda gravando: o cronômetro já está pausado.
    expect(result.current[0].activeSession?.status).toBe("paused");
    await act(async () => {
      settle?.();
      await pausing;
    });
    expect(result.current[0].activeSession?.status).toBe("paused");

    jest.spyOn(useCases, "resumeSession").mockRejectedValueOnce(new DataSourceError("falhou"));
    // A recarga de recuperação fica presa até o teste liberar, para conferir o estado depois dela.
    const realLoad = useCases.loadSnapshot.bind(useCases);
    let releaseLoad!: () => void;
    let recovery: Promise<unknown> | null = null;
    const loadSpy = jest.spyOn(useCases, "loadSnapshot").mockImplementationOnce(() => {
      recovery = new Promise<void>((resolve) => (releaseLoad = resolve)).then(() => realLoad());
      return recovery as ReturnType<typeof realLoad>;
    });
    await act(async () => {
      await result.current[1].resume();
    });
    expect(result.current[0].activeSession?.status).toBe("paused");
    expect(result.current[0].errorKey).toBe("error.action");

    // A recarga reconcilia a sessão salva e não apaga o aviso da falha.
    expect(loadSpy).toHaveBeenCalledTimes(1);
    await act(async () => {
      releaseLoad();
      await recovery;
    });
    expect(result.current[0].activeSession?.status).toBe("paused");
    expect(result.current[0].errorKey).toBe("error.action");
  });

  it("inicia, pausa, retoma, recalcula ao voltar do segundo plano e evolui o planeta conforme RN-0006", async () => {
    const { useCases, tasks, setNow, emitAppState } = createHarness();
    await tasks.create(createTaskFixture({ id: "t-1", title: "Física Quântica" }));

    const { result } = await renderHook(() => useFocusSessionViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => {
      result.current[1].selectDuration(20);
    });
    expect(result.current[0].timerLabel).toBe("20:00");

    await act(async () => {
      await result.current[1].start();
    });
    expect(result.current[0].activeSession?.status).toBe("running");
    expect(result.current[0].planetFocusStage).toBe(1);
    expect(result.current[0].announcement?.kind).toBe("started");

    // Simula 11 minutos em segundo plano e retorno para "active": 55% concluído -> estágio 3.
    await act(async () => {
      setNow("2026-11-25T14:11:00-03:00");
      emitAppState("active");
    });
    await waitFor(() => expect(result.current[0].timerLabel).toBe("09:00"));
    expect(result.current[0].planetFocusStage).toBe(3);
    expect(result.current[0].totalFocusedMinutes).toBe(11);

    // Pausa e avança o relógio: tempo permanece congelado em 09:00.
    await act(async () => {
      await result.current[1].pause();
    });
    expect(result.current[0].activeSession?.status).toBe("paused");
    expect(result.current[0].announcement?.kind).toBe("paused");

    await act(async () => {
      setNow("2026-11-25T14:25:00-03:00");
      emitAppState("active");
    });
    expect(result.current[0].timerLabel).toBe("09:00");

    // Retoma a partir de 14:25 -> novo término às 14:34.
    await act(async () => {
      await result.current[1].resume();
    });
    expect(result.current[0].activeSession?.status).toBe("running");
    expect(result.current[0].activeSession?.cycleEndsAt).toBe("2026-11-25T14:34:00-03:00");

    // Falta 1 minuto -> emite marco discreto "one-minute-left" e estágio 4.
    await act(async () => {
      setNow("2026-11-25T14:33:15-03:00");
      emitAppState("active");
    });
    await waitFor(() => expect(result.current[0].timerLabel).toBe("00:45"));
    expect(result.current[0].planetFocusStage).toBe(4);
    expect(result.current[0].announcement?.kind).toBe("one-minute-left");
  });

  it("avança pelos 4 ciclos de foco até a pausa longa de 15 min e encerra registrando minutos reais", async () => {
    const { useCases, tasks, setNow } = createHarness();
    await tasks.create(createTaskFixture({ id: "t-1", title: "Redação" }));

    const { result } = await renderHook(() => useFocusSessionViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => {
      result.current[1].selectDuration(10);
    });
    await act(async () => {
      await result.current[1].start();
    });

    // Ciclos 1, 2 e 3 geram pausa curta (5 min); ciclo 4 gera pausa longa (15 min).
    setNow("2026-11-25T14:10:00-03:00");
    await act(async () => {
      await result.current[1].advanceCycle(); // fim foco 1 -> pausa curta
    });
    expect(result.current[0].activeSession?.phase).toBe("short-break");
    expect(result.current[0].timerLabel).toBe("05:00");

    setNow("2026-11-25T14:15:00-03:00");
    await act(async () => {
      await result.current[1].advanceCycle(); // fim pausa 1 -> foco 2
    });
    expect(result.current[0].currentCycleInSet).toBe(2);

    setNow("2026-11-25T14:25:00-03:00");
    await act(async () => {
      await result.current[1].advanceCycle(); // fim foco 2 -> pausa curta
    });
    setNow("2026-11-25T14:30:00-03:00");
    await act(async () => {
      await result.current[1].advanceCycle(); // fim pausa 2 -> foco 3
    });
    setNow("2026-11-25T14:40:00-03:00");
    await act(async () => {
      await result.current[1].advanceCycle(); // fim foco 3 -> pausa curta
    });
    setNow("2026-11-25T14:45:00-03:00");
    await act(async () => {
      await result.current[1].advanceCycle(); // fim pausa 3 -> foco 4
    });
    expect(result.current[0].currentCycleInSet).toBe(4);

    setNow("2026-11-25T14:55:00-03:00");
    await act(async () => {
      await result.current[1].advanceCycle(); // fim foco 4 -> pausa longa (15 min)!
    });
    expect(result.current[0].activeSession?.phase).toBe("long-break");
    expect(result.current[0].timerLabel).toBe("15:00");

    // Encerra a sessão com diálogo acolhedor: planeta volta ao estágio 0 e salva 40 min focados.
    await act(async () => {
      result.current[1].requestEnd();
    });
    expect(result.current[0].confirmEndVisible).toBe(true);

    await act(async () => {
      await result.current[1].confirmEnd();
    });
    expect(result.current[0].activeSession).toBeNull();
    expect(result.current[0].planetFocusStage).toBe(0);
    expect(result.current[0].lastEndedFocusedMinutes).toBe(40);
  });

  it("exibe aviso não bloqueante quando a permissão de notificações está negada (RF-0019 CA-06)", async () => {
    const { useCases, tasks } = createHarness("denied");
    await tasks.create(createTaskFixture({ id: "t-1", title: "História" }));

    const { result } = await renderHook(() => useFocusSessionViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => {
      await result.current[1].start();
    });
    expect(result.current[0].activeSession?.status).toBe("running");
    expect(result.current[0].permissionNoticeKey).toBe("notice.permission");

    await act(async () => {
      result.current[1].dismissPermissionNotice();
    });
    expect(result.current[0].permissionNoticeKey).toBeNull();
  });

  it("expõe errorKey quando o carregamento inicial falha", async () => {
    const failingUseCases: IFocusUseCases = {
      now: () => "2026-11-25T14:00:00-03:00",
      loadSnapshot: jest.fn().mockRejectedValue(new DataSourceError()),
      startSession: jest.fn(),
      pauseSession: jest.fn(),
      resumeSession: jest.fn(),
      advanceCycle: jest.fn(),
      endSession: jest.fn(),
      ensureNotificationPermission: jest.fn(),
      onCycleNotificationPress: () => () => undefined,
    };

    const { result } = await renderHook(() => useFocusSessionViewModel(failingUseCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].errorKey).toBe("error.load");
  });

  describe("sair pausa o foco em andamento (#433)", () => {
    const blurRoute = () => mockBlurCallbacks.forEach((blur) => blur());
    const focusRoute = () => mockFocusCallbacks.forEach((run) => run());

    const setup = async () => {
      const harness = createHarness();
      await harness.tasks.create(createTaskFixture({ id: "t-1", title: "Álgebra Linear" }));
      const rendered = await renderHook(() => useFocusSessionViewModel(harness.useCases));
      await waitFor(() => expect(rendered.result.current[0].loading).toBe(false));
      await act(async () => {
        await rendered.result.current[1].start();
      });
      expect(rendered.result.current[0].activeSession?.status).toBe("running");
      return { ...harness, ...rendered };
    };

    it("voltar pede confirmação e cancelar mantém o foco contando", async () => {
      const { result, focusSessions } = await setup();

      await act(async () => {
        result.current[1].handleBack();
      });
      expect(result.current[0].confirmLeaveVisible).toBe(true);
      expect(mockNavigate).not.toHaveBeenCalled();

      await act(async () => {
        result.current[1].cancelLeave();
      });
      expect(result.current[0].confirmLeaveVisible).toBe(false);
      expect(mockNavigate).not.toHaveBeenCalled();
      expect((await focusSessions.getActive())?.status).toBe("running");
    });

    it("confirmar a saída salva a pausa, cancela o aviso do ciclo e vai para o Início", async () => {
      const { result, useCases, focusSessions, notifications, setNow } = await setup();
      expect(await notifications.listScheduled()).toHaveLength(1);

      setNow("2026-11-25T14:05:00-03:00");
      await act(async () => {
        result.current[1].handleBack();
      });
      mockNavigate.mockImplementationOnce(() => blurRoute());
      await act(async () => {
        await result.current[1].confirmLeave();
      });
      await useCases.whenSideEffectsSettled();

      expect(mockNavigate).toHaveBeenCalledWith("/");
      const saved = await focusSessions.getActive();
      expect(saved?.status).toBe("paused");
      expect(saved?.pausedRemainingMs).toBe(10 * 60_000);
      expect(await notifications.listScheduled()).toHaveLength(0);
    });

    it("se a pausa não for salva ao confirmar, fica na tela com o erro", async () => {
      const { result, useCases } = await setup();
      jest.spyOn(useCases, "pauseSession").mockRejectedValueOnce(new DataSourceError("falhou"));

      await act(async () => {
        await result.current[1].confirmLeave();
      });
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(result.current[0].errorKey).toBe("error.action");
      expect(result.current[0].activeSession?.status).toBe("running");
    });

    it("ir para o segundo plano pausa no instante da saída e guarda o tempo restante", async () => {
      const { result, setNow, emitAppState } = await setup();

      setNow("2026-11-25T14:04:00-03:00");
      await act(async () => {
        result.current[1].handleBack(); // o aviso aberto não sobrevive à saída
      });
      await act(async () => {
        emitAppState("background");
      });
      setNow("2026-11-25T14:30:00-03:00");
      await act(async () => {
        emitAppState("active");
      });

      expect(result.current[0].activeSession?.status).toBe("paused");
      expect(result.current[0].timerLabel).toBe("11:00");
      expect(result.current[0].confirmLeaveVisible).toBe(false);
    });

    it("perder o foco da rota por outra navegação também pausa", async () => {
      const { result, focusSessions } = await setup();
      await act(async () => {
        blurRoute();
      });
      expect((await focusSessions.getActive())?.status).toBe("paused");
      await act(async () => {
        focusRoute();
      });
      expect(result.current[0].activeSession?.status).toBe("paused");
    });

    /** Prende o próximo `resumeSession` até o teste liberar. */
    const gateResume = (useCases: FocusUseCases) => {
      const real = useCases.resumeSession.bind(useCases);
      let release!: () => void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      jest.spyOn(useCases, "resumeSession").mockImplementationOnce(async () => {
        await gate;
        return real();
      });
      return () => release();
    };

    it("sair e voltar antes de o Retomar terminar ainda deixa o foco pausado", async () => {
      const { result, useCases, focusSessions, emitAppState } = await setup();
      await act(async () => {
        await result.current[1].pause();
      });
      const releaseResume = gateResume(useCases);
      let resuming!: Promise<void>;
      await act(async () => {
        resuming = result.current[1].resume();
      });
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        emitAppState("active");
      });
      await act(async () => {
        releaseResume();
        await resuming;
      });

      await waitFor(() => expect(result.current[0].activeSession?.status).toBe("paused"));
      expect((await focusSessions.getActive())?.status).toBe("paused");
    });

    it("o pedido de permissão ao iniciar não pausa o foco que acabou de começar", async () => {
      const { result, notifications, setNow, emitAppState } = await setup();
      await act(async () => {
        await result.current[1].confirmEnd();
      });
      notifications.setPermissionStatus("undetermined", "granted");
      const realRequest = notifications.requestPermission.bind(notifications);
      let answer!: () => void;
      const dialog = new Promise<void>((resolve) => (answer = resolve));
      jest.spyOn(notifications, "requestPermission").mockImplementationOnce(async (onPrompt) => {
        onPrompt?.();
        await dialog;
        return realRequest();
      });
      let starting!: Promise<void>;
      await act(async () => {
        starting = result.current[1].start();
      });
      await act(async () => {
        emitAppState("background");
      });
      setNow("2026-11-25T14:01:00-03:00");
      await act(async () => {
        emitAppState("active");
      });
      await act(async () => {
        answer();
        await starting;
      });
      expect(result.current[0].activeSession?.status).toBe("running");
      expect(await notifications.listScheduled()).toHaveLength(1);
    });

    it("sair de verdade enquanto o início grava deixa o foco pausado, mesmo voltando antes do fim", async () => {
      const { result, useCases, focusSessions, emitAppState } = await setup();
      await act(async () => {
        await result.current[1].confirmEnd();
      });
      const realStart = useCases.startSession.bind(useCases);
      let release!: () => void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      jest.spyOn(useCases, "startSession").mockImplementationOnce(async (input) => {
        const created = await realStart(input);
        await gate;
        return created;
      });
      let starting!: Promise<void>;
      await act(async () => {
        starting = result.current[1].start();
      });
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        emitAppState("active");
      });
      await act(async () => {
        release();
        await starting;
      });
      await waitFor(() => expect(result.current[0].activeSession?.status).toBe("paused"));
      expect((await focusSessions.getActive())?.status).toBe("paused");
    });

    it("sair antes de o diálogo de permissão abrir é uma saída real e pausa o foco", async () => {
      const { result, notifications, emitAppState } = await setup();
      await act(async () => {
        await result.current[1].confirmEnd();
      });
      notifications.setPermissionStatus("undetermined", "granted");
      const realRequest = notifications.requestPermission.bind(notifications);
      let open!: () => void;
      const preparing = new Promise<void>((resolve) => (open = resolve));
      jest.spyOn(notifications, "requestPermission").mockImplementationOnce(async (onPrompt) => {
        await preparing;
        return realRequest(onPrompt);
      });
      let starting!: Promise<void>;
      await act(async () => {
        starting = result.current[1].start();
      });
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        emitAppState("active");
      });
      await act(async () => {
        open();
        await starting;
      });
      await waitFor(() => expect(result.current[0].activeSession?.status).toBe("paused"));
    });

    it("uma segunda saída durante a gravação da primeira mantém o instante da primeira", async () => {
      const { result, useCases, setNow, emitAppState } = await setup();
      let fail!: () => void;
      jest.spyOn(useCases, "pauseSession").mockImplementationOnce(
        () => new Promise((_, reject) => (fail = () => reject(new DataSourceError("falhou")))),
      );
      setNow("2026-11-25T14:05:00-03:00");
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        emitAppState("active");
      });
      setNow("2026-11-25T14:07:00-03:00");
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        fail();
      });
      await act(async () => {
        emitAppState("active");
      });
      await waitFor(() => expect(result.current[0].activeSession?.status).toBe("paused"));
      expect(result.current[0].timerLabel).toBe("10:00");
    });

    it("avançar uma sessão encerrada pela exclusão da atividade mantém o erro e relê a sessão salva", async () => {
      const { result, focusSessions, useCases, emitAppState } = await setup();
      await act(async () => {
        emitAppState("active");
      });
      await focusSessions.endActiveByTarget("standalone-task", "t-1", useCases.now());
      await act(async () => {
        await result.current[1].advanceCycle();
      });
      await waitFor(() => expect(result.current[0].activeSession).toBeNull());
      expect(result.current[0].errorKey).toBe("error.action");
    });

    /** Monta a tela com uma sessão já gravada e o primeiro carregamento preso até o teste liberar. */
    const openWithStoredSession = async (advance: boolean) => {
      const harness = createHarness();
      await harness.tasks.create(createTaskFixture({ id: "t-1", title: "Álgebra Linear" }));
      await harness.useCases.startSession({ targetKind: "standalone-task", targetId: "t-1" });
      if (advance) {
        harness.setNow("2026-11-25T14:15:00-03:00");
        await harness.useCases.advanceCycle();
      }
      const realLoad = harness.useCases.loadSnapshot.bind(harness.useCases);
      let release!: () => void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      jest.spyOn(harness.useCases, "loadSnapshot").mockImplementation(async () => {
        await gate;
        return realLoad();
      });
      const rendered = await renderHook(() => useFocusSessionViewModel(harness.useCases));
      return { ...harness, ...rendered, releaseLoad: () => release() };
    };

    it.each([
      { name: "foco em andamento pede confirmação", advance: false },
      { name: "pausa curta sai direto", advance: true },
    ])("voltar antes do primeiro carregamento espera a sessão: $name", async ({ advance }) => {
      const { result, releaseLoad } = await openWithStoredSession(advance);
      await act(async () => {
        result.current[1].handleBack();
      });
      expect(mockNavigate).not.toHaveBeenCalled();
      await act(async () => {
        releaseLoad();
      });
      await waitFor(() => expect(result.current[0].loading).toBe(false));
      expect(result.current[0].confirmLeaveVisible).toBe(!advance);
      expect(mockNavigate).toHaveBeenCalledTimes(advance ? 1 : 0);
    });

    it("voltar com o primeiro carregamento em falha sai da tela", async () => {
      const { useCases } = createHarness();
      let fail!: () => void;
      jest.spyOn(useCases, "loadSnapshot").mockImplementationOnce(
        () => new Promise((_, reject) => (fail = () => reject(new DataSourceError("falhou")))),
      );
      const { result } = await renderHook(() => useFocusSessionViewModel(useCases));
      await act(async () => {
        result.current[1].handleBack();
      });
      expect(mockNavigate).not.toHaveBeenCalled();
      await act(async () => {
        fail();
      });
      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/"));
    });

    it("sair e voltar antes do primeiro carregamento ainda pausa o foco no instante da saída", async () => {
      const { result, focusSessions, setNow, emitAppState, releaseLoad } = await openWithStoredSession(false);
      setNow("2026-11-25T14:05:00-03:00");
      await act(async () => {
        emitAppState("background");
      });
      setNow("2026-11-25T14:08:00-03:00");
      await act(async () => {
        emitAppState("active");
      });
      await act(async () => {
        releaseLoad();
      });
      await waitFor(() => expect(result.current[0].activeSession?.status).toBe("paused"));
      expect(result.current[0].timerLabel).toBe("10:00");
      expect((await focusSessions.getActive())?.status).toBe("paused");
    });

    it("sair e voltar antes do primeiro carregamento não pausa a pausa curta nem o foco seguinte", async () => {
      const { result, setNow, emitAppState, releaseLoad } = await openWithStoredSession(true);
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        emitAppState("active");
      });
      await act(async () => {
        releaseLoad();
      });
      await waitFor(() => expect(result.current[0].activeSession?.phase).toBe("short-break"));
      expect(result.current[0].activeSession?.status).toBe("running");

      setNow("2026-11-25T14:20:00-03:00");
      await act(async () => {
        await result.current[1].advanceCycle();
      });
      expect(result.current[0].activeSession).toMatchObject({ phase: "focus", status: "running" });
    });

    it("Pausar e sair não troca a tela que o estudante abriu enquanto a pausa era salva", async () => {
      const { result, useCases, focusSessions } = await setup();
      const realPause = useCases.pauseSession.bind(useCases);
      let release!: () => void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      jest.spyOn(useCases, "pauseSession").mockImplementationOnce(async (at) => {
        await gate;
        return realPause(at);
      });
      let leaving!: Promise<void>;
      await act(async () => {
        leaving = result.current[1].confirmLeave();
      });
      await act(async () => {
        blurRoute(); // um lembrete tocado abriu Tarefas
      });
      await act(async () => {
        release();
        await leaving;
      });
      expect(mockNavigate).not.toHaveBeenCalled();
      expect((await focusSessions.getActive())?.status).toBe("paused");
    });

    it("o voltar adiado espera a pausa devida e, se ela falhar, fica na tela com o erro", async () => {
      const { result, useCases, setNow, emitAppState } = await setup();
      await act(async () => {
        await result.current[1].pause();
      });
      const releaseResume = gateResume(useCases);
      let resuming!: Promise<void>;
      await act(async () => {
        resuming = result.current[1].resume();
      });
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        emitAppState("active");
      });
      await act(async () => {
        result.current[1].handleBack();
      });
      let fail!: () => void;
      jest.spyOn(useCases, "pauseSession").mockImplementationOnce(
        () => new Promise((_, reject) => (fail = () => reject(new DataSourceError("falhou")))),
      );
      await act(async () => {
        releaseResume();
        await resuming;
        setNow("2026-11-25T14:20:00-03:00"); // o ciclo já teria terminado pelo relógio atual
      });
      expect(mockNavigate).not.toHaveBeenCalled();

      await act(async () => {
        fail();
      });
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(result.current[0].errorKey).toBe("error.action");
    });

    it("sessão encerrada durante a gravação da pausa não é anunciada como pausada nem sai da tela", async () => {
      const { result, focusSessions, useCases, emitAppState } = await setup();
      await act(async () => {
        emitAppState("active"); // a recarga depois do comando só acontece com o app ativo
      });
      const realSave = focusSessions.save.bind(focusSessions);
      jest.spyOn(focusSessions, "save").mockImplementationOnce(async (session) => {
        await focusSessions.endActiveByTarget("standalone-task", "t-1", useCases.now());
        return realSave(session);
      });
      await act(async () => {
        await result.current[1].confirmLeave();
      });
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(result.current[0].announcement?.kind).not.toBe("paused");
      await waitFor(() => expect(result.current[0].activeSession).toBeNull());
    });

    it("Pausar e sair durante um comando espera ele terminar e só sai com a pausa salva", async () => {
      const { result, useCases, focusSessions } = await setup();
      await act(async () => {
        await result.current[1].pause();
      });
      const releaseResume = gateResume(useCases);
      let resuming!: Promise<void>;
      await act(async () => {
        resuming = result.current[1].resume();
      });
      await act(async () => {
        await result.current[1].confirmLeave();
      });
      expect(mockNavigate).not.toHaveBeenCalled();

      await act(async () => {
        releaseResume();
        await resuming;
      });
      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/"));
      expect((await focusSessions.getActive())?.status).toBe("paused");
    });

    it("voltar enquanto a pausa grava espera o resultado e, se ela falhar, não sai", async () => {
      const { result, useCases } = await setup();
      let fail!: () => void;
      jest.spyOn(useCases, "pauseSession").mockImplementationOnce(
        () => new Promise((_, reject) => (fail = () => reject(new DataSourceError("falhou")))),
      );
      let pausing!: Promise<void>;
      await act(async () => {
        pausing = result.current[1].pause();
      });
      await act(async () => {
        result.current[1].handleBack();
      });
      expect(mockNavigate).not.toHaveBeenCalled();

      await act(async () => {
        fail();
        await pausing;
      });
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(result.current[0].errorKey).toBe("error.action");
      expect(result.current[0].confirmLeaveVisible).toBe(true);
    });

    it("uma pausa de saída que falhou é refeita na volta com o tempo do instante da saída", async () => {
      const { result, useCases, setNow, emitAppState } = await setup();
      jest.spyOn(useCases, "pauseSession").mockRejectedValueOnce(new DataSourceError("falhou"));
      setNow("2026-11-25T14:05:00-03:00");
      await act(async () => {
        emitAppState("background");
      });
      setNow("2026-11-25T14:40:00-03:00");
      await act(async () => {
        emitAppState("active");
      });
      await waitFor(() => expect(result.current[0].activeSession?.status).toBe("paused"));
      expect(result.current[0].timerLabel).toBe("10:00");
    });

    it("uma falha que chega depois da volta não impede a pausa da próxima saída", async () => {
      const { result, useCases, focusSessions, emitAppState } = await setup();
      let fail!: () => void;
      jest.spyOn(useCases, "pauseSession").mockImplementationOnce(
        () => new Promise((_, reject) => (fail = () => reject(new DataSourceError("falhou")))),
      );
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        emitAppState("active");
      });
      await act(async () => {
        fail();
      });
      expect(result.current[0].activeSession?.status).toBe("running");

      await act(async () => {
        emitAppState("background");
      });
      expect((await focusSessions.getActive())?.status).toBe("paused");
    });

    it("uma falha persistente ao pausar na saída não repete a gravação sem parar", async () => {
      const { useCases, emitAppState } = await setup();
      const pauseSpy = jest.spyOn(useCases, "pauseSession").mockRejectedValue(new DataSourceError("falhou"));
      await act(async () => {
        emitAppState("background");
      });
      expect(pauseSpy).toHaveBeenCalledTimes(1);
    });

    it("sessão já pausada e ciclo concluído saem sem confirmação", async () => {
      const { result, setNow } = await setup();
      await act(async () => {
        await result.current[1].pause();
      });
      await act(async () => {
        result.current[1].handleBack();
      });
      expect(mockNavigate).toHaveBeenCalledTimes(1);

      await act(async () => {
        await result.current[1].resume();
      });
      setNow("2026-11-25T14:20:00-03:00");
      await act(async () => {
        result.current[1].handleBack();
      });
      expect(mockNavigate).toHaveBeenCalledTimes(2);
      expect(result.current[0].confirmLeaveVisible).toBe(false);
    });

    it("a pausa curta continua contando fora da tela e sai sem confirmação", async () => {
      const { result, focusSessions, setNow, emitAppState } = await setup();
      setNow("2026-11-25T14:15:00-03:00");
      await act(async () => {
        await result.current[1].advanceCycle();
      });
      expect(result.current[0].activeSession?.phase).toBe("short-break");

      await act(async () => {
        emitAppState("background");
      });
      expect((await focusSessions.getActive())?.status).toBe("running");
      await act(async () => {
        emitAppState("active");
      });
      await act(async () => {
        result.current[1].handleBack();
      });
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });
  });

  describe("tela acesa no estudo ativo (#335, ADR-0005)", () => {
    const createKeepAwake = () => {
      const calls: [string, boolean][] = [];
      const active = new Set<string>();
      /** Com `failing.activation`, o sistema recusa toda ativação até o teste desligar a falha. */
      const failing = { activation: false };
      const setActive = jest.fn(async (ownerId: string, on: boolean) => {
        if (on && failing.activation) throw new KeepAwakeServiceError();
        calls.push([ownerId, on]);
        if (on) active.add(ownerId);
        else active.delete(ownerId);
      });
      const service: IKeepAwakeService = { setActive };
      return { service, setActive, calls, active, failing };
    };

    const blurRoute = () => mockBlurCallbacks.forEach((blur) => blur());
    const focusRoute = () => mockFocusCallbacks.forEach((run) => run());

    // No Jest, `AppState.currentState` é um mock de função; o app real começa em primeiro plano.
    let originalCurrentState: PropertyDescriptor | undefined;
    beforeEach(() => {
      originalCurrentState = Object.getOwnPropertyDescriptor(AppState, "currentState");
      Object.defineProperty(AppState, "currentState", { value: "active", configurable: true });
    });
    afterEach(() => {
      if (originalCurrentState) Object.defineProperty(AppState, "currentState", originalCurrentState);
    });

    const setup = async (options: { start?: boolean } = {}) => {
      const harness = createHarness();
      const keepAwake = createKeepAwake();
      const screen = new FocusScreenUseCases(keepAwake.service, harness.clock);
      await harness.tasks.create(createTaskFixture({ id: "t-1", title: "Álgebra Linear" }));
      const rendered = await renderHook(() => useFocusSessionViewModel(harness.useCases, screen));
      await waitFor(() => expect(rendered.result.current[0].loading).toBe(false));
      if (options.start !== false) {
        await act(async () => {
          await rendered.result.current[1].start();
        });
      }
      return { ...harness, ...keepAwake, screen, ...rendered };
    };

    it("mantém a tela acesa no estudo em execução e visível, e libera na pausa", async () => {
      const { result, active } = await setup();
      await waitFor(() => expect(active.size).toBe(1));
      expect(result.current[0].keepAwakeNoticeVisible).toBe(false);

      await act(async () => {
        await result.current[1].pause();
      });
      await waitFor(() => expect(active.size).toBe(0));

      await act(async () => {
        await result.current[1].resume();
      });
      await waitFor(() => expect(active.size).toBe(1));
    });

    it("libera ao iniciar a pausa curta do pomodoro e ao encerrar a sessão", async () => {
      const { result, active, setNow } = await setup();
      await waitFor(() => expect(active.size).toBe(1));

      setNow("2026-11-25T14:15:00-03:00");
      await act(async () => {
        await result.current[1].advanceCycle();
      });
      expect(result.current[0].activeSession?.phase).toBe("short-break");
      await waitFor(() => expect(active.size).toBe(0));

      setNow("2026-11-25T14:20:00-03:00");
      await act(async () => {
        await result.current[1].advanceCycle();
      });
      await waitFor(() => expect(active.size).toBe(1));

      await act(async () => {
        result.current[1].requestEnd();
      });
      await act(async () => {
        await result.current[1].confirmEnd();
      });
      await waitFor(() => expect(active.size).toBe(0));
    });

    it("não pede a tela acesa antes de confirmar a sessão carregada", async () => {
      const harness = createHarness();
      const keepAwake = createKeepAwake();
      await harness.tasks.create(createTaskFixture({ id: "t-1" }));
      await harness.useCases.startSession({ targetKind: "standalone-task", targetId: "t-1", durationMinutes: 15 });
      const realLoad = harness.useCases.loadSnapshot.bind(harness.useCases);
      let releaseLoad!: () => void;
      const gate = new Promise<void>((resolve) => {
        releaseLoad = resolve;
      });
      jest.spyOn(harness.useCases, "loadSnapshot").mockImplementationOnce(async () => {
        await gate;
        return realLoad();
      });

      await renderHook(() =>
        useFocusSessionViewModel(harness.useCases, new FocusScreenUseCases(keepAwake.service, harness.clock)),
      );
      expect(keepAwake.calls.some(([, on]) => on)).toBe(false);

      await act(async () => {
        releaseLoad();
      });
      await waitFor(() => expect(keepAwake.active.size).toBe(1));
    });

    it("libera ao ir para o segundo plano e só reativa depois de retomar a sessão pausada na saída", async () => {
      const { result, useCases, active, calls, emitAppState } = await setup();
      await waitFor(() => expect(active.size).toBe(1));

      await act(async () => {
        emitAppState("background");
      });
      await waitFor(() => expect(active.size).toBe(0));

      const realLoad = useCases.loadSnapshot.bind(useCases);
      let releaseLoad!: () => void;
      const gate = new Promise<void>((resolve) => {
        releaseLoad = resolve;
      });
      jest.spyOn(useCases, "loadSnapshot").mockImplementationOnce(async () => {
        await gate;
        return realLoad();
      });
      const callsBeforeReturn = calls.length;

      await act(async () => {
        emitAppState("active");
      });
      expect(calls.slice(callsBeforeReturn).some(([, on]) => on)).toBe(false);

      await act(async () => {
        releaseLoad();
      });
      // Sair pausou o foco (#433): a recarga de retorno não religa a tela, só o retomar.
      expect(result.current[0].activeSession?.status).toBe("paused");
      expect(active.size).toBe(0);
      await act(async () => {
        await result.current[1].resume();
      });
      await waitFor(() => expect(active.size).toBe(1));
    });

    it("um carregamento iniciado antes da saída não confirma a sessão depois do retorno", async () => {
      const { result, useCases, active, calls, emitAppState } = await setup();
      await waitFor(() => expect(active.size).toBe(1));

      const realLoad = useCases.loadSnapshot.bind(useCases);
      const gates: (() => void)[] = [];
      jest.spyOn(useCases, "loadSnapshot").mockImplementation(async () => {
        await new Promise<void>((resolve) => gates.push(resolve));
        return realLoad();
      });

      await act(async () => {
        emitAppState("active"); // recarga A, ainda visível
      });
      await act(async () => {
        emitAppState("background");
      });
      await waitFor(() => expect(active.size).toBe(0));
      await act(async () => {
        gates[0](); // A termina com o app em segundo plano: não confirma a sessão
      });
      await act(async () => {
        emitAppState("active"); // recarga B, depois do retorno
      });
      const callsAfterReturn = calls.length;
      expect(calls.slice(callsAfterReturn - 1).some(([, on]) => on)).toBe(false);
      expect(active.size).toBe(0);

      await act(async () => {
        gates[1]();
      });
      expect(result.current[0].activeSession?.status).toBe("paused");
      expect(active.size).toBe(0);
    });

    it("uma recarga iniciada antes de pausar não volta a sessão para em execução nem reativa a tela", async () => {
      const { result, useCases, active, emitAppState } = await setup();
      await waitFor(() => expect(active.size).toBe(1));

      const realLoad = useCases.loadSnapshot.bind(useCases);
      let staleSnapshot!: Awaited<ReturnType<typeof realLoad>>;
      let releaseLoad!: () => void;
      const gate = new Promise<void>((resolve) => {
        releaseLoad = resolve;
      });
      jest.spyOn(useCases, "loadSnapshot").mockImplementationOnce(async () => {
        staleSnapshot = await realLoad(); // lido com a sessão ainda em execução
        await gate;
        return staleSnapshot;
      });

      await act(async () => {
        emitAppState("active");
      });
      await waitFor(() => expect(staleSnapshot?.activeSession?.status).toBe("running"));

      await act(async () => {
        await result.current[1].pause();
      });
      await waitFor(() => expect(active.size).toBe(0));

      await act(async () => {
        releaseLoad();
      });
      expect(result.current[0].activeSession?.status).toBe("paused");
      expect(active.size).toBe(0);
    });

    it("um comando que termina depois do retorno ao app não deixa a sessão sem confirmação", async () => {
      const { result, useCases, active, emitAppState } = await setup();
      await waitFor(() => expect(active.size).toBe(1));
      await act(async () => {
        await result.current[1].pause();
      });
      await waitFor(() => expect(active.size).toBe(0));

      const realResume = useCases.resumeSession.bind(useCases);
      let releaseResume!: () => void;
      const resumeGate = new Promise<void>((resolve) => {
        releaseResume = resolve;
      });
      jest.spyOn(useCases, "resumeSession").mockImplementationOnce(async () => {
        await resumeGate;
        return realResume();
      });
      const realLoad = useCases.loadSnapshot.bind(useCases);
      let releaseLoad!: () => void;
      const loadGate = new Promise<void>((resolve) => {
        releaseLoad = resolve;
      });
      jest.spyOn(useCases, "loadSnapshot").mockImplementationOnce(async () => {
        await loadGate;
        return realLoad();
      });

      let resuming!: Promise<void>;
      await act(async () => {
        resuming = result.current[1].resume();
      });
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        emitAppState("active"); // recarga do retorno, ainda pendente
      });
      await act(async () => {
        releaseResume();
        await resuming;
      });
      await act(async () => {
        releaseLoad();
      });

      // A saída durante o comando deixa o foco pausado (#433): a tela só acende quando o estudante retoma.
      await waitFor(() => expect(result.current[0].activeSession?.status).toBe("paused"));
      expect(active.size).toBe(0);
      await act(async () => {
        await result.current[1].resume();
      });
      await waitFor(() => expect(active.size).toBe(1));
    });

    const gateNextLoad = (useCases: FocusUseCases) => {
      const realLoad = useCases.loadSnapshot.bind(useCases);
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      jest.spyOn(useCases, "loadSnapshot").mockImplementationOnce(async () => {
        await gate;
        return realLoad();
      });
      return () => release();
    };

    it("retomar com o app em segundo plano não confirma a sessão antes da recarga de retorno", async () => {
      const { result, useCases, active, calls, emitAppState } = await setup();
      await waitFor(() => expect(active.size).toBe(1));
      await act(async () => {
        await result.current[1].pause();
      });
      await waitFor(() => expect(active.size).toBe(0));

      const realResume = useCases.resumeSession.bind(useCases);
      let releaseResume!: () => void;
      const resumeGate = new Promise<void>((resolve) => {
        releaseResume = resolve;
      });
      jest.spyOn(useCases, "resumeSession").mockImplementationOnce(async () => {
        await resumeGate;
        return realResume();
      });

      let resuming!: Promise<void>;
      await act(async () => {
        resuming = result.current[1].resume();
      });
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        releaseResume();
        await resuming;
      });
      // O comando terminou com o app fora da tela: o foco fica pausado (#433).
      await waitFor(() => expect(result.current[0].activeSession?.status).toBe("paused"));

      const releaseReturnLoad = gateNextLoad(useCases);
      const callsBeforeReturn = calls.length;
      await act(async () => {
        emitAppState("active");
      });
      expect(calls.slice(callsBeforeReturn).some(([, on]) => on)).toBe(false);
      expect(active.size).toBe(0);

      await act(async () => {
        releaseReturnLoad();
      });
      // Sair pausou o foco (#433): a recarga de retorno não religa a tela, só o retomar.
      expect(result.current[0].activeSession?.status).toBe("paused");
      expect(active.size).toBe(0);
      await act(async () => {
        await result.current[1].resume();
      });
      await waitFor(() => expect(active.size).toBe(1));
    });

    it("iniciar com o app em segundo plano não confirma a sessão antes da recarga de retorno", async () => {
      const { result, useCases, active, calls, emitAppState } = await setup({ start: false });

      const realStart = useCases.startSession.bind(useCases);
      let releaseStart!: () => void;
      const startGate = new Promise<void>((resolve) => {
        releaseStart = resolve;
      });
      jest.spyOn(useCases, "startSession").mockImplementationOnce(async (input) => {
        await startGate;
        return realStart(input);
      });

      let starting!: Promise<void>;
      await act(async () => {
        starting = result.current[1].start();
      });
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        releaseStart();
        await starting;
      });
      // O comando terminou com o app fora da tela: o foco fica pausado (#433).
      await waitFor(() => expect(result.current[0].activeSession?.status).toBe("paused"));

      const releaseReturnLoad = gateNextLoad(useCases);
      const callsBeforeReturn = calls.length;
      await act(async () => {
        emitAppState("active");
      });
      expect(calls.slice(callsBeforeReturn).some(([, on]) => on)).toBe(false);
      expect(active.size).toBe(0);

      await act(async () => {
        releaseReturnLoad();
      });
      // Sair pausou o foco (#433): a recarga de retorno não religa a tela, só o retomar.
      expect(result.current[0].activeSession?.status).toBe("paused");
      expect(active.size).toBe(0);
      await act(async () => {
        await result.current[1].resume();
      });
      await waitFor(() => expect(active.size).toBe(1));
    });

    it("falha na recarga depois de um comando mantém a sessão, mostra o aviso da tela acesa e uma recarga posterior o remove", async () => {
      const { result, useCases, active, emitAppState } = await setup();
      await waitFor(() => expect(active.size).toBe(1));
      await act(async () => {
        await result.current[1].pause();
      });
      jest.spyOn(useCases, "loadSnapshot").mockRejectedValueOnce(new DataSourceError());

      await act(async () => {
        await result.current[1].resume();
      });

      await waitFor(() => expect(result.current[0].keepAwakeNoticeVisible).toBe(true));
      expect(result.current[0].activeSession?.status).toBe("running");
      expect(result.current[0].errorKey).toBeNull();
      expect(active.size).toBe(0);

      await act(async () => {
        emitAppState("active"); // nova recarga, agora bem-sucedida
      });
      await waitFor(() => expect(active.size).toBe(1));
      expect(result.current[0].keepAwakeNoticeVisible).toBe(false);
    });

    it("a retomada otimista não liga a tela acesa antes de a gravação terminar (#398)", async () => {
      const { result, useCases, active, calls } = await setup();
      await waitFor(() => expect(active.size).toBe(1));
      await act(async () => {
        await result.current[1].pause();
      });
      await waitFor(() => expect(active.size).toBe(0));

      const realResume = useCases.resumeSession.bind(useCases);
      let releaseResume!: () => void;
      const resumeGate = new Promise<void>((resolve) => {
        releaseResume = resolve;
      });
      jest.spyOn(useCases, "resumeSession").mockImplementationOnce(async () => {
        await resumeGate;
        return realResume();
      });

      const callsBeforeResume = calls.length;
      let resuming!: Promise<void>;
      await act(async () => {
        resuming = result.current[1].resume();
      });
      // O cronômetro já roda na tela, mas a tela acesa espera a sessão salva.
      expect(result.current[0].activeSession?.status).toBe("running");
      expect(calls.slice(callsBeforeResume).some(([, on]) => on)).toBe(false);

      await act(async () => {
        releaseResume();
        await resuming;
      });
      await waitFor(() => expect(active.size).toBe(1));
    });

    it("a confirmação de uma sessão pausada não autoriza a tela acesa depois que o retomar muda a sessão", async () => {
      const { result, useCases, active, calls, emitAppState } = await setup();
      await waitFor(() => expect(active.size).toBe(1));
      await act(async () => {
        await result.current[1].pause();
      });
      await waitFor(() => expect(active.size).toBe(0));

      const realResume = useCases.resumeSession.bind(useCases);
      let releaseResume!: () => void;
      const resumeGate = new Promise<void>((resolve) => {
        releaseResume = resolve;
      });
      jest.spyOn(useCases, "resumeSession").mockImplementationOnce(async () => {
        await resumeGate;
        return realResume();
      });

      let resuming!: Promise<void>;
      await act(async () => {
        resuming = result.current[1].resume();
      });
      await act(async () => {
        emitAppState("background");
      });
      await act(async () => {
        emitAppState("active"); // recarga de retorno confirma a sessão ainda pausada
      });
      await waitFor(() => expect(result.current[0].loading).toBe(false));

      const releaseAfterCommandLoad = gateNextLoad(useCases);
      const callsBeforeResume = calls.length;
      await act(async () => {
        releaseResume();
        await resuming;
      });
      expect(calls.slice(callsBeforeResume).some(([, on]) => on)).toBe(false);
      expect(active.size).toBe(0);

      await act(async () => {
        releaseAfterCommandLoad();
      });
      // A saída durante o comando deixa o foco pausado (#433): a tela só acende quando o estudante retoma.
      await waitFor(() => expect(result.current[0].activeSession?.status).toBe("paused"));
      expect(active.size).toBe(0);
      await act(async () => {
        await result.current[1].resume();
      });
      await waitFor(() => expect(active.size).toBe(1));
    });

    it("não reativa ao voltar com o ciclo de estudo já expirado", async () => {
      const { active, setNow, emitAppState } = await setup();
      await waitFor(() => expect(active.size).toBe(1));

      await act(async () => {
        emitAppState("background");
      });
      await waitFor(() => expect(active.size).toBe(0));

      setNow("2026-11-25T14:20:00-03:00");
      await act(async () => {
        emitAppState("active");
      });
      await waitFor(() => expect(active.size).toBe(0));
    });

    it("libera quando o ciclo chega ao fim com a tela aberta", async () => {
      const { result, active, setNow, emitAppState } = await setup();
      await waitFor(() => expect(active.size).toBe(1));

      setNow("2026-11-25T14:15:00-03:00");
      await act(async () => {
        emitAppState("active");
      });
      await waitFor(() => expect(result.current[0].cycleCompleted).toBe(true));
      await waitFor(() => expect(active.size).toBe(0));
    });

    it("libera ao perder o foco da rota e só reativa depois de retomar", async () => {
      const { result, active } = await setup();
      await waitFor(() => expect(active.size).toBe(1));

      await act(async () => {
        blurRoute();
      });
      await waitFor(() => expect(active.size).toBe(0));

      await act(async () => {
        focusRoute();
      });
      // Sair pausou o foco (#433): a recarga de retorno não religa a tela, só o retomar.
      expect(result.current[0].activeSession?.status).toBe("paused");
      expect(active.size).toBe(0);
      await act(async () => {
        await result.current[1].resume();
      });
      await waitFor(() => expect(active.size).toBe(1));
    });

    it("libera ao desmontar e cada montagem usa um consumidor próprio", async () => {
      const first = await setup();
      await waitFor(() => expect(first.active.size).toBe(1));
      const [firstOwner] = [...first.active];

      const second = await renderHook(() => useFocusSessionViewModel(first.useCases, first.screen));
      await waitFor(() => expect(first.active.size).toBe(2));
      const secondOwner = [...first.active].find((owner) => owner !== firstOwner);
      expect(secondOwner).toBeDefined();

      await act(async () => {
        first.unmount();
      });
      await waitFor(() => expect(first.active.has(firstOwner)).toBe(false));
      expect(first.active.has(secondOwner!)).toBe(true);

      await act(async () => {
        second.unmount();
      });
      await waitFor(() => expect(first.active.size).toBe(0));
    });

    it("recriar listeners e callbacks não cria consumidores nem ativações extras", async () => {
      const { result, calls, active } = await setup();
      await waitFor(() => expect(active.size).toBe(1));
      const activationsBefore = calls.filter(([, on]) => on).length;

      await act(async () => {
        result.current[1].requestEnd();
      });
      await act(async () => {
        result.current[1].cancelEnd();
      });

      const owners = new Set(calls.map(([owner]) => owner));
      expect(owners.size).toBe(1);
      expect(calls.filter(([, on]) => on).length).toBe(activationsBefore);
    });

    it("falha do recurso mostra aviso discreto e não altera a sessão nem bloqueia os controles", async () => {
      const { result, failing, active } = await setup({ start: false });
      failing.activation = true;

      await act(async () => {
        await result.current[1].start();
      });
      await waitFor(() => expect(result.current[0].keepAwakeNoticeVisible).toBe(true));
      expect(active.size).toBe(0);
      expect(result.current[0].activeSession?.status).toBe("running");
      expect(result.current[0].errorKey).toBeNull();

      await act(async () => {
        await result.current[1].pause();
      });
      expect(result.current[0].activeSession?.status).toBe("paused");
      await waitFor(() => expect(result.current[0].keepAwakeNoticeVisible).toBe(false));

      await act(async () => {
        await result.current[1].resume();
      });
      await waitFor(() => expect(result.current[0].keepAwakeNoticeVisible).toBe(true));
      await act(async () => {
        result.current[1].dismissKeepAwakeNotice();
      });
      expect(result.current[0].keepAwakeNoticeVisible).toBe(false);
    });

    it("falha na liberação ao desmontar não gera rejeição não tratada", async () => {
      const { setActive, active, unmount } = await setup();
      await waitFor(() => expect(active.size).toBe(1));
      setActive.mockRejectedValue(new KeepAwakeServiceError());

      await act(async () => {
        unmount();
      });
      await waitFor(() => expect(setActive).toHaveBeenLastCalledWith(expect.any(String), false));
    });

    it("libera quando o carregamento da sessão falha", async () => {
      const failingUseCases: IFocusUseCases = {
        now: () => "2026-11-25T14:00:00-03:00",
        loadSnapshot: jest.fn().mockRejectedValue(new DataSourceError()),
        startSession: jest.fn(),
        pauseSession: jest.fn(),
        resumeSession: jest.fn(),
        advanceCycle: jest.fn(),
        endSession: jest.fn(),
        ensureNotificationPermission: jest.fn(),
        onCycleNotificationPress: () => () => undefined,
      };
      const harness = createHarness();
      const keepAwake = createKeepAwake();

      const { result } = await renderHook(() =>
        useFocusSessionViewModel(failingUseCases, new FocusScreenUseCases(keepAwake.service, harness.clock)),
      );
      await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));
      expect(keepAwake.calls.some(([, on]) => on)).toBe(false);
    });

    it("modo protótipo não aciona o serviço", async () => {
      const keepAwake = createKeepAwake();
      const harness = createHarness();
      const { result } = await renderHook(() =>
        useFocusSessionViewModel(
          { prototype: true, keepAwakeNotice: true },
          new FocusScreenUseCases(keepAwake.service, harness.clock),
        ),
      );

      expect(result.current[0].keepAwakeNoticeVisible).toBe(true);
      expect(keepAwake.setActive).not.toHaveBeenCalled();
    });
  });
});
