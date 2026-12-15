import { act, renderHook, waitFor } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";
import { ACHIEVEMENT_CATALOG } from "@/model/entities/achievement";
import { LocalDate } from "@/model/entities/localDate";
import type { HomeSummary } from "@/model/entities/homeSummary";
import { DataSourceError, DayChangedError, SchemaVersionError } from "@/model/errors";
import type { IFocusUseCases } from "@/usecase/iFocusUseCases";
import type { IHomeUseCases } from "@/usecase/iHomeUseCases";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";
import type { IProfileUseCases } from "@/usecase/iProfileUseCases";
import type { IRoutineUseCases } from "@/usecase/iRoutineUseCases";
import type { ITaskUseCases } from "@/usecase/iTaskUseCases";
import { AGENDA_SETTLE_MS, selectCurrentConstellation, summarizeAchievements, useHomeViewModel } from "@/viewmodel/useHomeViewModel";
import { FakeDayChangeService } from "../../tests/fixtures/fakeDayChangeService";

// Navegação do Expo Router isolada: o foco é disparado pelo teste com `focusScreen()`.
const mockNavigate = jest.fn();
const mockSetParams = jest.fn();
const mockSetOptions = jest.fn();
const mockNavigation = { setOptions: (...args: unknown[]) => mockSetOptions(...args) };
let mockParams: Record<string, string | undefined> = {};
const mockFocusCallbacks = new Set<() => void>();
jest.mock("expo-router", () => ({
  router: {
    navigate: (...args: unknown[]) => mockNavigate(...args),
    setParams: (...args: unknown[]) => mockSetParams(...args),
  },
  // Registra o efeito de foco enquanto o hook está montado; `focusScreen()` simula a tela ganhando foco.
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import("react")>("react");
    const latest = React.useRef(callback);
    latest.current = callback;
    React.useEffect(() => {
      const run = () => {
        latest.current();
      };
      mockFocusCallbacks.add(run);
      return () => {
        mockFocusCallbacks.delete(run);
      };
    }, []);
  },
  useLocalSearchParams: () => mockParams,
  useNavigation: () => mockNavigation,
}));
const focusScreen = () => mockFocusCallbacks.forEach((run) => run());

beforeEach(() => {
  mockParams = {};
  mockFocusCallbacks.clear();
});

const today = LocalDate.parse("2026-11-14");

const summaryWith = (currentDays: number, completed = 0, total = 0): HomeSummary => ({
  streak: { currentDays, lastActiveDate: currentDays > 0 ? today : null, asOf: today },
  progress: { completed, total, ratio: total === 0 ? null : completed / total },
  focus: { canStart: false, reason: "no-targets", durations: [5, 10, 15, 20, 25, 30], defaultDuration: 15 },
});

const useCasesFrom = (...results: (HomeSummary | Error)[]): IHomeUseCases & { dayChange: FakeDayChangeService } => {
  const loadHome = jest.fn<Promise<HomeSummary>, []>();
  const dayChange = new FakeDayChangeService();
  for (const result of results) {
    if (result instanceof Error) loadHome.mockRejectedValueOnce(result);
    else loadHome.mockResolvedValueOnce(result);
  }
  return {
    loadHome,
    subscribeDayChange: (listener) => dayChange.subscribe(listener),
    dayChange,
  };
};

describe("useHomeViewModel", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("começa carregando e fica pronto com o resumo", async () => {
    const useCases = useCasesFrom(summaryWith(12, 3, 30));
    const { result } = await renderHook(() => useHomeViewModel(useCases));

    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    expect(result.current[0].summary?.streak.currentDays).toBe(12);
    expect(result.current[0].progressLabel).toBe("3/30");
    expect(result.current[0].error).toBeNull();
  });

  it("RN-0007: sem atividades, o rótulo do progresso é 0/0", async () => {
    const useCases = useCasesFrom(summaryWith(0));
    const { result } = await renderHook(() => useHomeViewModel(useCases));

    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    expect(result.current[0].progressLabel).toBe("0/0");
  });

  it("DataSourceError: erro com nova tentativa e sem resumo", async () => {
    const useCases = useCasesFrom(new DataSourceError(), summaryWith(2));
    const { result } = await renderHook(() => useHomeViewModel(useCases));

    await waitFor(() => expect(result.current[0].status).toBe("error"));
    expect(result.current[0].error).toEqual({ messageKey: "error.persistence", retryable: true });
    expect(result.current[0].summary).toBeNull();

    await act(async () => {
      await result.current[1].retry();
    });
    expect(result.current[0].status).toBe("ready");
    expect(result.current[0].summary?.streak.currentDays).toBe(2);
  });

  it("SchemaVersionError: erro sem nova tentativa", async () => {
    const useCases = useCasesFrom(new SchemaVersionError());
    const { result } = await renderHook(() => useHomeViewModel(useCases));

    await waitFor(() => expect(result.current[0].status).toBe("error"));
    expect(result.current[0].error).toEqual({ messageKey: "error.schema", retryable: false });
  });

  it("RF-0015 CA-06, D17 e issue #210: mudança de dia recalcula sem passar por carregando", async () => {
    const useCases = useCasesFrom(summaryWith(5), summaryWith(0));
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    const statuses: string[] = [];
    await act(async () => {
      useCases.dayChange.emitDayChange(LocalDate.parse("2026-11-15"));
      statuses.push(result.current[0].status);
    });

    await waitFor(() => expect(result.current[0].summary?.streak.currentDays).toBe(0));
    expect(useCases.loadHome).toHaveBeenCalledTimes(2);
    expect(statuses).not.toContain("loading");
    expect(result.current[0].status).toBe("ready");
  });

  it("remove a assinatura do serviço de mudança de dia ao desmontar", async () => {
    const useCases = useCasesFrom(summaryWith(5));
    const { result, unmount } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    expect(useCases.dayChange.listenerCount).toBe(1);

    await unmount();
    expect(useCases.dayChange.listenerCount).toBe(0);
  });

  it("erro num recálculo depois de pronto mantém o valor anterior", async () => {
    const useCases = useCasesFrom(summaryWith(5), new DataSourceError());
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    await act(async () => {
      useCases.dayChange.emitDayChange(LocalDate.parse("2026-11-15"));
    });

    await waitFor(() => expect(useCases.loadHome).toHaveBeenCalledTimes(2));
    expect(result.current[0].status).toBe("ready");
    expect(result.current[0].summary?.streak.currentDays).toBe(5);
  });

  it("refresh recalcula sequência e progresso ao voltar para a aba sem voltar para carregando", async () => {
    const useCases = useCasesFrom(summaryWith(0, 0, 1), summaryWith(1, 1, 1));
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    expect(result.current[0].progressLabel).toBe("0/1");

    await act(async () => {
      await result.current[1].refresh();
    });

    expect(result.current[0].status).toBe("ready");
    expect(result.current[0].summary?.streak.currentDays).toBe(1);
    expect(result.current[0].progressLabel).toBe("1/1");
  });

  it("ODS 1.4: carrega nome, saldo, constelação, conquistas e o \"Para hoje\" pelos casos de uso", async () => {
    const useCases = useCasesFrom(...Array.from({ length: 4 }, () => summaryWith(2, 0, 1)));
    const task = { id: "t1", title: "Revisar SOLID", completed: false, pinned: false, category: "programming" };
    const extras = {
      tasks: {
        listTasks: jest.fn().mockResolvedValue([task]),
        listCategories: jest.fn().mockResolvedValue([{ id: "programming", icon: "programming" }]),
        todayLocal: () => today,
        toggleTaskCompletion: jest.fn().mockResolvedValue(undefined),
      } as unknown as ITaskUseCases,
      routines: { listRoutines: jest.fn().mockResolvedValue([]) } as unknown as IRoutineUseCases,
      profile: { getProfile: jest.fn().mockResolvedValue({ name: "Ana" }) } as unknown as IProfileUseCases,
      cosmos: { load: jest.fn().mockResolvedValue({ balance: 7, lit: [] }) } as unknown as ICosmosUseCases,
    };
    const achievements = {
      listAchievements: jest.fn().mockResolvedValue([]),
    } as unknown as IAchievementUseCases;
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, achievements, extras));

    await waitFor(() => expect(result.current[0].todayItems).toHaveLength(1));
    await waitFor(() => expect(result.current[0].balance).toBe(7));
    expect(result.current[0].name).toBe("Ana");
    expect(result.current[0].constellation?.lit).toBe(0);
    expect(result.current[0].achievements).toEqual({ unlocked: 0, total: 0, next: null, pendingStars: 0 });
    expect(result.current[0].todayItems[0]).toMatchObject({ id: "t1", kind: "task", categoryIcon: "programming" });

    await act(async () => {
      await result.current[1].toggleTodayItem(result.current[0].todayItems[0]);
    });
    expect(extras.tasks.toggleTaskCompletion).toHaveBeenCalledWith("t1");
    // #402: o toque relê o resumo, a lista, o saldo e as conquistas, mas não o perfil.
    expect(extras.profile.getProfile).toHaveBeenCalledTimes(1);
    expect(extras.cosmos.load).toHaveBeenCalledTimes(2);
    expect(achievements.listAchievements).toHaveBeenCalledTimes(2);
  });

  it("#402: concluir um item com o nome ainda carregando não perde o nome", async () => {
    const useCases = useCasesFrom(...Array.from({ length: 4 }, () => summaryWith(1, 0, 1)));
    const task = { id: "t1", title: "Revisar SOLID", completed: false, pinned: false };
    let resolveProfile: (profile: { name: string }) => void = () => undefined;
    const extras = {
      tasks: {
        listTasks: jest.fn().mockResolvedValue([task]),
        listCategories: jest.fn().mockResolvedValue([]),
        todayLocal: () => today,
        toggleTaskCompletion: jest.fn().mockResolvedValue(undefined),
      } as unknown as ITaskUseCases,
      routines: { listRoutines: jest.fn().mockResolvedValue([]) } as unknown as IRoutineUseCases,
      profile: {
        getProfile: jest
          .fn()
          .mockImplementationOnce(() => new Promise((resolve) => (resolveProfile = resolve)))
          .mockResolvedValue({ name: "Ana" }),
      } as unknown as IProfileUseCases,
    };
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, undefined, extras));
    await waitFor(() => expect(result.current[0].todayItems).toHaveLength(1));

    await act(async () => {
      await result.current[1].toggleTodayItem(result.current[0].todayItems[0]);
    });
    await act(async () => resolveProfile({ name: "Ana" }));
    await waitFor(() => expect(result.current[0].name).toBe("Ana"));
  });

  it("rotina do \"Para hoje\" conclui e desfaz a ocorrência de hoje", async () => {
    const useCases = useCasesFrom(...Array.from({ length: 4 }, () => summaryWith(0, 0, 1)));
    const routines = {
      listRoutines: jest.fn().mockResolvedValue([]),
      completeOccurrence: jest.fn().mockResolvedValue(undefined),
      reopenOccurrence: jest.fn().mockResolvedValue(undefined),
    } as unknown as IRoutineUseCases;
    const tasks = {
      listTasks: jest.fn().mockResolvedValue([]),
      listCategories: jest.fn().mockResolvedValue([]),
      todayLocal: () => today,
    } as unknown as ITaskUseCases;
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, undefined, { tasks, routines }));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    await act(async () => {
      await result.current[1].toggleTodayItem({ id: "r1", kind: "routine", title: "Manhã", done: false, occurrenceDate: "2026-11-14" });
    });
    // #505: a ação leva o dia da ocorrência que estava na tela.
    expect(routines.completeOccurrence).toHaveBeenCalledWith("r1", "2026-11-14");
    await act(async () => {
      await result.current[1].toggleTodayItem({ id: "r1", kind: "routine", title: "Manhã", done: true, occurrenceDate: "2026-11-14" });
    });
    expect(routines.reopenOccurrence).toHaveBeenCalledWith("r1", "2026-11-14");
  });

  it("#505: se o dia virou antes da releitura, a rotina não é gravada e não há o que tentar de novo", async () => {
    const useCases = useCasesFrom(...Array.from({ length: 4 }, () => summaryWith(0, 0, 1)));
    const routines = {
      listRoutines: jest.fn().mockResolvedValue([]),
      completeOccurrence: jest.fn().mockRejectedValue(new DayChangedError()),
    } as unknown as IRoutineUseCases;
    const tasks = {
      listTasks: jest.fn().mockResolvedValue([]),
      listCategories: jest.fn().mockResolvedValue([]),
      todayLocal: () => today,
    } as unknown as ITaskUseCases;
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, undefined, { tasks, routines }));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    await act(async () => {
      await result.current[1].toggleTodayItem({ id: "r1", kind: "routine", title: "Manhã", done: false, occurrenceDate: "2026-11-13" });
    });
    expect(routines.completeOccurrence).toHaveBeenCalledWith("r1", "2026-11-13");
    expect(result.current[0].toggleFailed).toBe(false);
    expect(result.current[0].starCelebration).toBe(0);
  });

  it("NOR-3 e NIE-9: se concluir e a releitura falham, a marcação volta e dá para tentar de novo", async () => {
    const useCases = useCasesFrom(...Array.from({ length: 6 }, () => summaryWith(1, 0, 1)));
    const task = { id: "t1", title: "Revisar SOLID", completed: false, pinned: false, startDate: "14/11/2026" };
    const tasks = {
      listTasks: jest
        .fn()
        .mockResolvedValueOnce([task])
        .mockRejectedValueOnce(new DataSourceError("leitura"))
        // A nova tentativa relê antes de gravar: ainda pendente, então grava.
        .mockResolvedValueOnce([task])
        .mockResolvedValue([{ ...task, completed: true }]),
      listCategories: jest.fn().mockResolvedValue([]),
      todayLocal: () => today,
      toggleTaskCompletion: jest.fn().mockRejectedValueOnce(new DataSourceError("gravação")).mockResolvedValue(undefined),
    } as unknown as ITaskUseCases;
    const routines = { listRoutines: jest.fn().mockResolvedValue([]) } as unknown as IRoutineUseCases;
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, undefined, { tasks, routines }));
    await waitFor(() => expect(result.current[0].todayItems).toHaveLength(1));
    expect(result.current[0].toggleFailed).toBe(false);

    await act(async () => {
      await result.current[1].toggleTodayItem(result.current[0].todayItems[0]);
    });
    expect(result.current[0].todayItems[0].done).toBe(false);
    expect(result.current[0].toggleFailed).toBe(true);
    expect(result.current[0].starCelebration).toBe(0);

    await act(async () => {
      await result.current[1].retryToggle();
    });
    expect(tasks.toggleTaskCompletion).toHaveBeenCalledTimes(2);
    expect(result.current[0].toggleFailed).toBe(false);
    expect(result.current[0].todayItems[0].done).toBe(true);
  });

  it("#402: um toque que falhou sem gravar não relê as conquistas", async () => {
    const useCases = { ...useCasesFrom(...Array.from({ length: 4 }, () => summaryWith(1, 0, 1))), dataVersion: () => 7 };
    const task = { id: "t1", title: "Revisar SOLID", completed: false, pinned: false, startDate: "14/11/2026" };
    const tasks = {
      listTasks: jest.fn().mockResolvedValue([task]),
      listCategories: jest.fn().mockResolvedValue([]),
      todayLocal: () => today,
      toggleTaskCompletion: jest.fn().mockRejectedValue(new DataSourceError("gravação")),
    } as unknown as ITaskUseCases;
    const routines = { listRoutines: jest.fn().mockResolvedValue([]) } as unknown as IRoutineUseCases;
    const achievements = { listAchievements: jest.fn().mockResolvedValue([]) } as unknown as IAchievementUseCases;
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, achievements, { tasks, routines }));
    await waitFor(() => expect(result.current[0].todayItems).toHaveLength(1));
    const readsBefore = (achievements.listAchievements as jest.Mock).mock.calls.length;

    await act(async () => {
      await result.current[1].toggleTodayItem(result.current[0].todayItems[0]);
    });
    expect(result.current[0].toggleFailed).toBe(true);
    expect(achievements.listAchievements).toHaveBeenCalledTimes(readsBefore);
  });

  it("Tentar de novo não reabre uma tarefa que foi concluída em outra tela depois da falha", async () => {
    const useCases = useCasesFrom(...Array.from({ length: 6 }, () => summaryWith(1, 0, 1)));
    const task = { id: "t1", title: "Revisar SOLID", completed: false, pinned: false, startDate: "14/11/2026" };
    const tasks = {
      listTasks: jest
        .fn()
        .mockResolvedValueOnce([task])
        .mockResolvedValueOnce([task])
        // Concluída em Tarefas entre a falha e a nova tentativa.
        .mockResolvedValue([{ ...task, completed: true }]),
      listCategories: jest.fn().mockResolvedValue([]),
      todayLocal: () => today,
      toggleTaskCompletion: jest.fn().mockRejectedValueOnce(new DataSourceError("gravação")).mockResolvedValue(undefined),
    } as unknown as ITaskUseCases;
    const routines = { listRoutines: jest.fn().mockResolvedValue([]) } as unknown as IRoutineUseCases;
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, undefined, { tasks, routines }));
    await waitFor(() => expect(result.current[0].todayItems).toHaveLength(1));

    await act(async () => {
      await result.current[1].toggleTodayItem(result.current[0].todayItems[0]);
    });
    expect(result.current[0].toggleFailed).toBe(true);

    await act(async () => {
      await result.current[1].retryToggle();
    });
    expect(tasks.toggleTaskCompletion).toHaveBeenCalledTimes(1);
    expect(result.current[0].toggleFailed).toBe(false);
    expect(result.current[0].todayItems[0].done).toBe(true);
  });

  it("Tentar de novo não conclui uma tarefa que foi reagendada para outro dia depois da falha", async () => {
    const useCases = useCasesFrom(...Array.from({ length: 6 }, () => summaryWith(1, 0, 1)));
    const task = { id: "t1", title: "Revisar SOLID", completed: false, pinned: false, startDate: "14/11/2026" };
    const tasks = {
      listTasks: jest
        .fn()
        .mockResolvedValueOnce([task])
        .mockResolvedValueOnce([task])
        // Reagendada para amanhã entre a falha e a nova tentativa.
        .mockResolvedValue([{ ...task, startDate: "15/11/2026" }]),
      listCategories: jest.fn().mockResolvedValue([]),
      todayLocal: () => today,
      toggleTaskCompletion: jest.fn().mockRejectedValueOnce(new DataSourceError("gravação")).mockResolvedValue(undefined),
    } as unknown as ITaskUseCases;
    const routines = { listRoutines: jest.fn().mockResolvedValue([]) } as unknown as IRoutineUseCases;
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, undefined, { tasks, routines }));
    await waitFor(() => expect(result.current[0].todayItems).toHaveLength(1));
    await act(async () => {
      await result.current[1].toggleTodayItem(result.current[0].todayItems[0]);
    });

    await act(async () => {
      await result.current[1].retryToggle();
    });
    expect(tasks.toggleTaskCompletion).toHaveBeenCalledTimes(1);
    expect(result.current[0].toggleFailed).toBe(false);
  });

  it("duas novas tentativas ao mesmo tempo gravam uma vez só", async () => {
    const useCases = useCasesFrom(...Array.from({ length: 8 }, () => summaryWith(1, 0, 1)));
    const task = { id: "t1", title: "Revisar SOLID", completed: false, pinned: false, startDate: "14/11/2026" };
    const tasks = {
      listTasks: jest.fn().mockResolvedValue([task]),
      listCategories: jest.fn().mockResolvedValue([]),
      todayLocal: () => today,
      toggleTaskCompletion: jest.fn().mockRejectedValueOnce(new DataSourceError("gravação")).mockResolvedValue(undefined),
    } as unknown as ITaskUseCases;
    const routines = { listRoutines: jest.fn().mockResolvedValue([]) } as unknown as IRoutineUseCases;
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, undefined, { tasks, routines }));
    await waitFor(() => expect(result.current[0].todayItems).toHaveLength(1));
    await act(async () => {
      await result.current[1].toggleTodayItem(result.current[0].todayItems[0]);
    });
    expect(result.current[0].toggleFailed).toBe(true);

    await act(async () => {
      const retry = result.current[1].retryToggle;
      await Promise.all([retry(), retry()]);
    });
    expect(tasks.toggleTaskCompletion).toHaveBeenCalledTimes(2);
  });

  it("um segundo toque no mesmo item, com a gravação pendente, é ignorado", async () => {
    const useCases = useCasesFrom(...Array.from({ length: 6 }, () => summaryWith(1, 0, 1)));
    const task = { id: "t1", title: "Revisar SOLID", completed: false, pinned: false, startDate: "14/11/2026" };
    let finish: () => void = () => undefined;
    const tasks = {
      listTasks: jest.fn().mockResolvedValue([task]),
      listCategories: jest.fn().mockResolvedValue([]),
      todayLocal: () => today,
      toggleTaskCompletion: jest.fn(() => new Promise<void>((resolve) => (finish = resolve))),
    } as unknown as ITaskUseCases;
    const routines = { listRoutines: jest.fn().mockResolvedValue([]) } as unknown as IRoutineUseCases;
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, undefined, { tasks, routines }));
    await waitFor(() => expect(result.current[0].todayItems).toHaveLength(1));
    const item = result.current[0].todayItems[0];

    await act(async () => {
      const first = result.current[1].toggleTodayItem(item);
      await result.current[1].toggleTodayItem({ ...item, done: true });
      finish();
      await first;
    });
    expect(tasks.toggleTaskCompletion).toHaveBeenCalledTimes(1);
  });

  describe("#438: o item concluído fica no mesmo lugar", () => {
    const setup = async (count = 7, startDate = "10/11/2026") => {
      let version = 0;
      let saved = Array.from({ length: count }, (_, index) => ({
        id: `t${index}`, title: `T${index}`, completed: false, pinned: false, startDate, startTime: `0${index}:00`,
      }));
      const tasks = {
        listTasks: jest.fn(async () => saved),
        listCategories: jest.fn().mockResolvedValue([]),
        todayLocal: () => today,
        toggleTaskCompletion: jest.fn(async (id: string) => {
          version += 1;
          saved = saved.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task));
        }),
      };
      const extras = {
        tasks: tasks as unknown as ITaskUseCases,
        routines: { listRoutines: jest.fn().mockResolvedValue([]) } as unknown as IRoutineUseCases,
      };
      const useCases = { loadHome: jest.fn().mockResolvedValue(summaryWith(1, 0, 7)), dataVersion: () => version };
      const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, undefined, extras));
      await waitFor(() => expect(result.current[0].todayItems).toHaveLength(Math.min(count, 5)));
      const ids = () => result.current[0].todayItems.map((item) => item.id);
      const toggle = (index: number) =>
        act(async () => {
          await result.current[1].toggleTodayItem(result.current[0].todayItems[index]);
        });
      return { result, ids, toggle, tasks, useCases };
    };

    it("concluir e desmarcar não movem o item nem trazem outro para a lista", async () => {
      const { result, ids, toggle } = await setup();
      await toggle(1);
      expect(ids()).toEqual(["t0", "t1", "t2", "t3", "t4"]);
      expect(result.current[0].todayItems[1].done).toBe(true);
      await toggle(1);
      expect(ids()).toEqual(["t0", "t1", "t2", "t3", "t4"]);
      expect(result.current[0].todayItems[1].done).toBe(false);
    });

    it("a tarefa concluída que não conta mais para hoje sai sozinha, sem trocar de tela; um toque novo recomeça a espera", async () => {
      const { ids, toggle } = await setup();
      jest.useFakeTimers();
      try {
        await toggle(1);
        await act(async () => jest.advanceTimersByTime(AGENDA_SETTLE_MS - 1));
        expect(ids()).toEqual(["t0", "t1", "t2", "t3", "t4"]);
        await toggle(2);
        await act(async () => jest.advanceTimersByTime(AGENDA_SETTLE_MS - 1));
        expect(ids()).toEqual(["t0", "t1", "t2", "t3", "t4"]);
        await act(async () => jest.advanceTimersByTime(1));
        expect(ids()).toEqual(["t0", "t3", "t4", "t5", "t6"]);
      } finally {
        jest.useRealTimers();
      }
    });

    it("se a gravação do toque seguinte falha, a tarefa concluída antes ainda sai sozinha", async () => {
      const { result, ids, toggle, tasks } = await setup();
      jest.useFakeTimers();
      try {
        await toggle(1);
        tasks.toggleTaskCompletion.mockRejectedValueOnce(new DataSourceError("gravação"));
        await toggle(2);
        expect(result.current[0].toggleFailed).toBe(true);
        expect(ids()).toEqual(["t0", "t1", "t2", "t3", "t4"]);
        await act(async () => jest.advanceTimersByTime(AGENDA_SETTLE_MS));
        expect(ids()).toEqual(["t0", "t2", "t3", "t4", "t5"]);
        expect(result.current[0].toggleFailed).toBe(true);
      } finally {
        jest.useRealTimers();
      }
    });

    it.each(["falhou", "ainda não terminou"])("um toque novo recomeça a espera mesmo se a remontagem anterior %s", async (situation) => {
      const { ids, toggle, tasks } = await setup();
      jest.useFakeTimers();
      try {
        await toggle(1);
        tasks.listTasks.mockImplementationOnce(() =>
          situation === "falhou" ? Promise.reject(new DataSourceError("leitura")) : new Promise(() => undefined),
        );
        await act(async () => jest.advanceTimersByTime(AGENDA_SETTLE_MS));
        await toggle(2);
        expect(ids()).toEqual(["t0", "t1", "t2", "t3", "t4"]);
        await act(async () => jest.advanceTimersByTime(AGENDA_SETTLE_MS));
        expect(ids()).toEqual(["t0", "t3", "t4", "t5", "t6"]);
      } finally {
        jest.useRealTimers();
      }
    });

    it("a tarefa de hoje concluída continua riscada no lugar depois da espera", async () => {
      const { result, ids, toggle } = await setup(3, "14/11/2026");
      jest.useFakeTimers();
      try {
        await toggle(1);
        await act(async () => jest.advanceTimersByTime(AGENDA_SETTLE_MS));
        expect(ids()).toEqual(["t0", "t1", "t2"]);
        expect(result.current[0].todayItems[1].done).toBe(true);
      } finally {
        jest.useRealTimers();
      }
    });

    it("ao voltar para a Início, a lista é montada de novo, com prioridade para as pendentes", async () => {
      const { ids, toggle, useCases } = await setup();
      await toggle(1);
      const reads = useCases.loadHome.mock.calls.length;
      await act(async () => {
        focusScreen();
      });
      await waitFor(() => expect(ids()).toEqual(["t0", "t2", "t3", "t4", "t5"]));
      expect(useCases.loadHome).toHaveBeenCalledTimes(reads);
    });

    it("desmarcar uma tarefa atrasada que falhou pode ser tentado de novo", async () => {
      const { result, ids, toggle, tasks } = await setup();
      await toggle(1);
      tasks.toggleTaskCompletion.mockRejectedValueOnce(new DataSourceError("gravação"));
      await toggle(1);
      expect(result.current[0].toggleFailed).toBe(true);
      expect(result.current[0].todayItems[1].done).toBe(true);
      await act(async () => {
        await result.current[1].retryToggle();
      });
      expect(result.current[0].toggleFailed).toBe(false);
      expect(ids()).toEqual(["t0", "t1", "t2", "t3", "t4"]);
      expect(result.current[0].todayItems[1].done).toBe(false);
    });
  });

  it("ODS 1.4, passo 7: celebra só quando concluir rende a estrela de hoje", async () => {
    const withStar = (earnedToday: boolean): HomeSummary => ({ ...summaryWith(1, earnedToday ? 1 : 0, 2), stars: { total: 3, earnedToday } });
    const useCases = useCasesFrom(withStar(false), withStar(true), withStar(true), withStar(true), withStar(true));
    const tasks = {
      listTasks: jest.fn().mockResolvedValue([]),
      listCategories: jest.fn().mockResolvedValue([]),
      todayLocal: () => today,
      toggleTaskCompletion: jest.fn().mockResolvedValue(undefined),
    } as unknown as ITaskUseCases;
    const routines = { listRoutines: jest.fn().mockResolvedValue([]) } as unknown as IRoutineUseCases;
    const { result } = await renderHook(() => useHomeViewModel(useCases, undefined, undefined, { tasks, routines }));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    expect(result.current[0].starCelebration).toBe(0);

    await act(async () => {
      await result.current[1].toggleTodayItem({ id: "t1", kind: "task", title: "Cálculo", done: false });
    });
    expect(result.current[0].starCelebration).toBe(1);

    // Com a estrela já ganha, concluir outra atividade não repete o aviso.
    await act(async () => {
      await result.current[1].toggleTodayItem({ id: "t2", kind: "task", title: "SOLID", done: false });
    });
    expect(result.current[0].starCelebration).toBe(1);
  });
});

describe("useHomeViewModel (navegação)", () => {
  beforeEach(() => {
    mockNavigate.mockReset();
  });

  it("recalcula a Home quando a aba ganha foco", async () => {
    const useCases = useCasesFrom(summaryWith(1), summaryWith(2));
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].summary?.streak.currentDays).toBe(2));
    expect(useCases.loadHome).toHaveBeenCalledTimes(2);
  });

  it("o primeiro foco, com a leitura da montagem em andamento, não lê tudo de novo", async () => {
    let finish!: (summary: HomeSummary) => void;
    const useCases = useCasesFrom();
    (useCases.loadHome as jest.Mock)
      .mockImplementationOnce(() => new Promise<HomeSummary>((resolve) => { finish = resolve; }))
      .mockResolvedValueOnce(summaryWith(2));
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    expect(result.current[0].focused).toBe(false);
    await act(async () => {
      focusScreen();
    });
    expect(result.current[0].focused).toBe(true);
    expect(useCases.loadHome).toHaveBeenCalledTimes(1);
    await act(async () => {
      finish(summaryWith(1));
    });
    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    // Terminada a leitura, um foco novo volta a recalcular.
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].summary?.streak.currentDays).toBe(2));
    expect(useCases.loadHome).toHaveBeenCalledTimes(2);
  });

  it("handleOpenFocus navega para /focus-session e toque na notificação de ciclo abre a sessão", async () => {
    let notificationHandler: (() => void) | undefined;
    const focusUseCases: IFocusUseCases = {
      now: () => "2026-11-14T10:00:00-03:00",
      loadSnapshot: jest.fn(),
      startSession: jest.fn(),
      pauseSession: jest.fn(),
      resumeSession: jest.fn(),
      advanceCycle: jest.fn(),
      endSession: jest.fn(),
      ensureNotificationPermission: jest.fn(),
      onCycleNotificationPress: (listener) => {
        notificationHandler = listener;
        return () => {
          notificationHandler = undefined;
        };
      },
    };
    const useCases = useCasesFrom(summaryWith(3, 1, 2));
    const { result, unmount } = await renderHook(() => useHomeViewModel(useCases, focusUseCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    await act(async () => {
      result.current[1].handleOpenFocus();
    });
    expect(mockNavigate).toHaveBeenCalledWith("/focus-session");

    mockNavigate.mockClear();
    await act(async () => {
      notificationHandler?.();
    });
    expect(mockNavigate).toHaveBeenCalledWith("/focus-session");

    await unmount();
    expect(notificationHandler).toBeUndefined();
  });

  it("recalcula a Home ao retornar do segundo plano via AppState com a Início em foco", async () => {
    let appStateListener: ((state: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
      appStateListener = listener;
      return { remove: () => undefined };
    });

    const useCases = { ...useCasesFrom(summaryWith(1), summaryWith(4)), dataVersion: () => 0 };
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    await act(async () => {
      focusScreen();
    });
    expect(useCases.loadHome).toHaveBeenCalledTimes(1);

    await act(async () => {
      appStateListener?.("active");
    });
    await waitFor(() => expect(result.current[0].summary?.streak.currentDays).toBe(4));
  });

  it("#402: voltar do segundo plano com outra aba na frente não relê agora, só ao voltar para a Início", async () => {
    let appStateListener: ((state: AppStateStatus) => void) | undefined;
    jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
      appStateListener = listener;
      return { remove: () => undefined };
    });

    const useCases = { ...useCasesFrom(summaryWith(1), summaryWith(4)), dataVersion: () => 0 };
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    await act(async () => {
      appStateListener?.("active");
    });
    expect(useCases.loadHome).toHaveBeenCalledTimes(1);

    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].summary?.streak.currentDays).toBe(4));
    expect(useCases.loadHome).toHaveBeenCalledTimes(2);
  });

  it("#402: ao ganhar foco, só relê se algo foi salvo desde a última leitura", async () => {
    let version = 0;
    const useCases = { ...useCasesFrom(summaryWith(1), summaryWith(2)), dataVersion: () => version };
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    await act(async () => {
      focusScreen();
    });
    expect(useCases.loadHome).toHaveBeenCalledTimes(1);

    version = 1;
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].summary?.streak.currentDays).toBe(2));
    expect(useCases.loadHome).toHaveBeenCalledTimes(2);
  });

  it("#538: com o foco correndo, ao ganhar foco relê o resumo mesmo sem gravação nova", async () => {
    const running = (cycleCompleted: boolean): HomeSummary => {
      const base = summaryWith(1);
      return {
        ...base,
        focus: {
          ...base.focus,
          activeSession: { id: "s1", targetTitle: "Revisar", phase: "focus", status: "running", cycleCompleted },
        },
      };
    };
    const useCases = { ...useCasesFrom(running(false), running(true)), dataVersion: () => 0 };
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    // O cronômetro chegou a zero com outra aba na frente: nada foi gravado, mas o card precisa mudar.
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].summary?.focus.activeSession?.cycleCompleted).toBe(true));
    expect(useCases.loadHome).toHaveBeenCalledTimes(2);

    // Com o ciclo já concluído, não há o que mudar sem gravação: não relê de novo.
    await act(async () => {
      focusScreen();
    });
    expect(useCases.loadHome).toHaveBeenCalledTimes(2);
  });

  it("#538: com o foco pausado, ao ganhar foco não relê o resumo sem gravação nova", async () => {
    const base = summaryWith(1);
    const paused: HomeSummary = {
      ...base,
      focus: {
        ...base.focus,
        activeSession: { id: "s1", targetTitle: "Revisar", phase: "focus", status: "paused", cycleCompleted: false },
      },
    };
    const useCases = { ...useCasesFrom(paused), dataVersion: () => 0 };
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    await act(async () => {
      focusScreen();
    });
    expect(useCases.loadHome).toHaveBeenCalledTimes(1);
  });

  it("#402: uma releitura que falhou não conta como atual; o próximo foco tenta de novo", async () => {
    let version = 1;
    const useCases = {
      ...useCasesFrom(summaryWith(1), new DataSourceError("falha"), summaryWith(3)),
      dataVersion: () => version,
    };
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    // Outra tela grava; ao voltar, a releitura falha e a tela mantém o valor anterior.
    version = 2;
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(useCases.loadHome).toHaveBeenCalledTimes(2));
    expect(result.current[0].summary?.streak.currentDays).toBe(1);

    // Sem gravação nova, o próximo foco ainda relê, porque a leitura anterior falhou.
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].summary?.streak.currentDays).toBe(3));
  });

  it("#402: tocar numa linha de \"Para hoje\" abre o detalhe da tarefa ou da rotina, com volta para a Início", async () => {
    const useCases = useCasesFrom(summaryWith(1));
    const { result } = await renderHook(() => useHomeViewModel(useCases));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    await act(async () => {
      result.current[1].handleOpenTodayItem({ id: "t1", kind: "task", title: "SOLID", done: false });
    });
    expect(mockNavigate).toHaveBeenLastCalledWith({ pathname: "/task-details", params: { id: "t1", from: "home" } });

    await act(async () => {
      result.current[1].handleOpenTodayItem({ id: "r1", kind: "routine", title: "Leitura", done: false });
    });
    expect(mockNavigate).toHaveBeenLastCalledWith({ pathname: "/routine-details", params: { id: "r1", from: "home" } });
  });
});

describe("summarizeAchievements e selectCurrentConstellation (ODS 1.4)", () => {
  it("conta as alcançadas, inclusive secretas, e aponta a meta visível mais perto", () => {
    const all = ACHIEVEMENT_CATALOG.map((definition) => ({
      definition,
      current: definition.id === "tasks-10" ? 9 : 0,
      unlocked: definition.id === "first-task",
      unlockedDate: definition.id === "first-task" ? today : null,
      collected: 0,
    }));

    const summary = summarizeAchievements(all);

    expect(summary.unlocked).toBe(1);
    expect(summary.total).toBe(ACHIEVEMENT_CATALOG.length);
    expect(summary.next?.definition.id).toBe("tasks-10");
    expect(summary.next?.definition.hidden).toBe(false);
  });

  it("#435: soma só as estrelas a coletar das conquistas alcançadas", () => {
    const collected: Record<string, number> = { "first-task": 1, "tasks-10": 1, "streak-14": 0 };
    const all = ACHIEVEMENT_CATALOG.map((definition) => ({
      definition,
      current: 0,
      unlocked: definition.id in collected,
      unlockedDate: definition.id in collected ? today : null,
      collected: collected[definition.id] ?? 0,
    }));

    // first-task já coletada (0), tasks-10 falta 1 de 2 e streak-14 faltam as 3.
    expect(summarizeAchievements(all).pendingStars).toBe(4);
  });

  it("a constelação atual é a primeira incompleta", () => {
    const first = selectCurrentConstellation([]);
    expect(first.lit).toBe(0);
    expect(first.total).toBeGreaterThan(0);
    expect(first.planetName).not.toBe("");
  });
});
