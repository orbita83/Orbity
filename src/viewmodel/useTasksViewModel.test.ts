import { act, renderHook, waitFor } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";
import { MemoryCategoryDataSource } from "@/infra/datasources/memoryCategoryDataSource";
import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryTaskDataSource } from "@/infra/datasources/memoryTaskDataSource";
import { createCategoryFixture } from "@/model/__fixtures__/category.fixture";
import { createTaskFixture } from "@/model/__fixtures__/task.fixture";
import { LocalDate } from "@/model/entities/localDate";
import { DataSourceError } from "@/model/errors";
import type { IClockService } from "@/model/services/iClockService";
import type { ITaskUseCases } from "@/usecase/iTaskUseCases";
import { TaskUseCases } from "@/usecase/taskUseCases";
import { PROTOTYPE_TASKS } from "@/view/__fixtures__/taskList.fixture";
import { formatTaskDueLabel, useTasksViewModel } from "@/viewmodel/useTasksViewModel";
import { UNDO_WINDOW_MS } from "@/viewmodel/undoWindow";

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

/**
 * Captura os ouvintes do `AppState` e devolve o original no fim. No preset, `addEventListener` já é um mock:
 * `spyOn` + `mockRestore` apagaria a implementação padrão para os testes seguintes.
 */
const captureAppState = () => {
  const original = AppState.addEventListener;
  const listeners = new Set<(state: AppStateStatus) => void>();
  AppState.addEventListener = ((_: string, listener: (state: AppStateStatus) => void) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  }) as unknown as typeof AppState.addEventListener;
  return {
    emit: (state: AppStateStatus) => listeners.forEach((listener) => listener(state)),
    restore: () => {
      AppState.addEventListener = original;
    },
  };
};

beforeEach(() => {
  mockParams = {};
  mockFocusCallbacks.clear();
});

const ids = (tasks: { id: string }[]) => tasks.map((task) => task.id);

const clock: IClockService = {
  now: () => "2026-11-15T10:00:00-03:00",
  todayLocal: () => LocalDate.parse("2026-11-15"),
};

describe("useTasksViewModel", () => {
  it("começa sem tarefas quando uma lista vazia é passada", async () => {
    const { result } = await renderHook(() => useTasksViewModel([]));
    expect(result.current[0].visibleTasks).toEqual([]);
    expect(result.current[0].totalCount).toBe(0);
    expect(result.current[0].loading).toBe(false);
  });

  it("filtra pendentes e concluídas", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    expect(result.current[0].pendingCount).toBe(3);

    await act(async () => result.current[1].selectFilter("completed"));
    expect(ids(result.current[0].visibleTasks)).toEqual(["d"]);

    await act(async () => result.current[1].selectFilter("pending"));
    expect(ids(result.current[0].visibleTasks)).toEqual(["a", "b", "c"]);
  });

  it("#406: em Todos, as concluídas ficam num grupo fechado no fim; o filtro Concluídas mostra todas", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    expect(ids(result.current[0].visibleTasks)).toEqual(["a", "b", "c"]);
    expect(ids(result.current[0].completedTasks)).toEqual(["d"]);
    expect(result.current[0].completedExpanded).toBe(false);

    await act(async () => result.current[1].toggleCompletedGroup());
    expect(result.current[0].completedExpanded).toBe(true);
    await act(async () => result.current[1].toggleSelectAll());
    expect(result.current[0].selectedIds).toEqual(["a", "b", "c", "d"]);
    await act(async () => result.current[1].cancelSelection());

    await act(async () => result.current[1].selectFilter("completed"));
    expect(ids(result.current[0].visibleTasks)).toEqual(["d"]);
    expect(result.current[0].completedTasks).toEqual([]);
  });

  it("#406: a tarefa concluída nesta visita fica riscada na lista e vai para o grupo ao trocar de filtro ou sair da aba", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    await act(async () => result.current[1].toggleCompleted("a"));
    // Fica riscada no mesmo lugar até trocar de filtro ou sair da aba.
    expect(ids(result.current[0].visibleTasks)).toEqual(["a", "b", "c"]);
    expect(result.current[0].visibleTasks[0].completed).toBe(true);
    expect(ids(result.current[0].completedTasks)).toEqual(["d"]);

    // #438: desmarcar também não muda o lugar.
    await act(async () => result.current[1].toggleCompleted("a"));
    expect(ids(result.current[0].visibleTasks)).toEqual(["a", "b", "c"]);
    expect(result.current[0].visibleTasks[0].completed).toBe(false);
    await act(async () => result.current[1].toggleCompleted("a"));

    // #507: tocar no filtro já escolhido não muda nada.
    await act(async () => result.current[1].selectFilter("all"));
    expect(ids(result.current[0].visibleTasks)).toEqual(["a", "b", "c"]);
    expect(result.current[0].visibleTasks[0].completed).toBe(true);

    // Trocar de filtro (ou sair da aba) leva as concluídas desta visita para o grupo.
    await act(async () => result.current[1].selectFilter("pending"));
    await act(async () => result.current[1].selectFilter("all"));
    expect(ids(result.current[0].visibleTasks)).toEqual(["b", "c"]);
    expect(ids(result.current[0].completedTasks).sort()).toEqual(["a", "d"]);
  });

  it("#507: recolher Concluídas tira da seleção as tarefas que ficaram escondidas", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    await act(async () => result.current[1].toggleCompletedGroup());
    await act(async () => result.current[1].startSelection("d"));
    await act(async () => result.current[1].toggleSelectAll());
    expect(result.current[0].selectedIds).toEqual(["a", "b", "c", "d"]);

    await act(async () => result.current[1].toggleCompletedGroup());
    expect(result.current[0].completedExpanded).toBe(false);
    expect(result.current[0].selectedIds).toEqual(["a", "b", "c"]);
    expect(result.current[0].deleteCount).toBe(3);
    // Abrir de novo não devolve nada à seleção.
    await act(async () => result.current[1].toggleCompletedGroup());
    expect(result.current[0].selectedIds).toEqual(["a", "b", "c"]);
  });

  it("concluir e desmarcar atualiza a contagem de pendentes", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    await act(async () => result.current[1].toggleCompleted("a"));
    expect(result.current[0].pendingCount).toBe(2);
    await act(async () => result.current[1].toggleCompleted("a"));
    expect(result.current[0].pendingCount).toBe(3);
  });

  it("F6: toque longo abre a seleção, e marcar todas seleciona as visíveis", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    await act(async () => result.current[1].startSelection("b"));
    expect(result.current[0].selectionMode).toBe(true);
    expect(result.current[0].selectedIds).toEqual(["b"]);

    await act(async () => result.current[1].toggleSelected("c"));
    await act(async () => result.current[1].toggleSelected("b"));
    expect(result.current[0].selectedIds).toEqual(["c"]);

    // #406: "d" está concluída, no grupo fechado; marcar todas pega só o que está à vista.
    await act(async () => result.current[1].toggleSelectAll());
    expect(result.current[0].selectedIds).toEqual(["a", "b", "c"]);
    expect(result.current[0].allSelected).toBe(true);

    // ODS 1.4: com todas marcadas, "Limpar" desmarca todas e a seleção continua aberta.
    await act(async () => result.current[1].toggleSelectAll());
    expect(result.current[0].selectedIds).toEqual([]);
    expect(result.current[0].selectionMode).toBe(true);

    await act(async () => result.current[1].cancelSelection());
    expect(result.current[0].selectionMode).toBe(false);
  });

  it("fixar leva as selecionadas para o topo e desafixa quando todas já estão fixadas", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    await act(async () => result.current[1].startSelection("c"));
    await act(async () => result.current[1].pinSelected());
    expect(ids(result.current[0].visibleTasks)[0]).toBe("c");
    expect(result.current[0].visibleTasks[0].pinned).toBe(true);
    expect(result.current[0].selectionMode).toBe(false);

    await act(async () => result.current[1].startSelection("c"));
    expect(result.current[0].allSelectedPinned).toBe(true);
    await act(async () => result.current[1].pinSelected());
    expect(result.current[0].visibleTasks.find((t) => t.id === "c")?.pinned).toBe(false);
  });

  it("excluir só acontece depois da confirmação", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    await act(async () => result.current[1].startSelection("a"));
    await act(async () => result.current[1].requestDelete());
    expect(result.current[0].confirmDeleteVisible).toBe(true);
    expect(result.current[0].totalCount).toBe(4);

    await act(async () => result.current[1].cancelDelete());
    expect(result.current[0].totalCount).toBe(4);
    // Cancelar a exclusão sai da seleção: nada fica marcado.
    expect(result.current[0].confirmDeleteVisible).toBe(false);
    expect(result.current[0].selectionMode).toBe(false);
    expect(result.current[0].selectedIds).toEqual([]);

    await act(async () => result.current[1].startSelection("a"));
    await act(async () => result.current[1].requestDelete());
    await act(async () => result.current[1].confirmDelete());
    expect(result.current[0].totalCount).toBe(3);
    expect(result.current[0].selectionMode).toBe(false);
  });

  it("sem nada selecionado, pedir exclusão não abre a confirmação", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    await act(async () => result.current[1].startSelection("a"));
    await act(async () => result.current[1].toggleSelected("a"));
    await act(async () => result.current[1].requestDelete());
    expect(result.current[0].confirmDeleteVisible).toBe(false);
  });

  it("carrega, conclui, fixa em toggle e exclui tarefas usando os casos de uso", async () => {
    const taskRepo = new MemoryTaskDataSource([
      createTaskFixture({
        id: "t1",
        title: "Estudar Cálculo",
        category: "mathematics",
        startDate: "15/11/2026",
        startTime: "08:00",
        endTime: "09:00",
        createdAt: "2026-11-15T08:00:00-03:00",
      }),
      createTaskFixture({
        id: "t2",
        title: "Revisar SOLID",
        category: "programming",
        createdAt: "2026-11-15T07:00:00-03:00",
      }),
    ]);
    const activityRepo = new MemoryDailyActivityDataSource();
    const useCases = new TaskUseCases(taskRepo, activityRepo, clock);

    const { result } = await renderHook(() => useTasksViewModel(useCases));

    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].visibleTasks).toHaveLength(2);
    expect(result.current[0].visibleTasks[0]).toMatchObject({
      id: "t1",
      dueLabel: "15/11 · 08:00–09:00",
      category: "mathematics",
    });

    await act(async () => result.current[1].toggleCompleted("t1"));
    await waitFor(() => expect(result.current[0].pendingCount).toBe(1));
    expect((await activityRepo.listDays()).map(String)).toEqual(["2026-11-15"]);

    await act(async () => result.current[1].startSelection("t2"));
    await act(async () => result.current[1].pinSelected());
    await waitFor(() => expect(ids(result.current[0].visibleTasks)[0]).toBe("t2"));

    await act(async () => result.current[1].startSelection("t2"));
    await act(async () => result.current[1].requestDelete());
    await act(async () => result.current[1].confirmDelete());
    await waitFor(() => expect(result.current[0].totalCount).toBe(1));
  });

  it("marca a tarefa na hora ao concluir e desfaz a marcação se a gravação falhar (#398)", async () => {
    const taskRepo = new MemoryTaskDataSource([createTaskFixture({ id: "t1", title: "Estudar" })]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), clock);
    let finish: (() => void) | null = null;
    let fail = false;
    const original = useCases.toggleTaskCompletion.bind(useCases);
    useCases.toggleTaskCompletion = (id: string) =>
      new Promise((resolve, reject) => {
        finish = () => (fail ? reject(new DataSourceError("falhou")) : resolve(original(id)));
      });

    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].toggleCompleted("t1"));
    // Ainda gravando: a tela já mostra concluída.
    expect(result.current[0].visibleTasks.find((task) => task.id === "t1")?.completed).toBe(true);
    await act(async () => finish?.());
    await waitFor(() => expect(result.current[0].pendingCount).toBe(0));

    fail = true;
    await act(async () => result.current[1].toggleCompleted("t1"));
    expect(result.current[0].visibleTasks.find((task) => task.id === "t1")?.completed).toBe(false);
    await act(async () => finish?.());
    await waitFor(() => expect(result.current[0].visibleTasks.find((task) => task.id === "t1")?.completed).toBe(true));
    expect(result.current[0].errorKey).toBe("error.save");
  });

  it("#487: se a tarefa foi gravada e só o registro do dia falhou, a tela mostra a conclusão salva", async () => {
    const taskRepo = new MemoryTaskDataSource([createTaskFixture({ id: "t1", title: "Estudar" })]);
    const activityRepo = new MemoryDailyActivityDataSource();
    jest.spyOn(activityRepo, "recordDay").mockRejectedValue(new DataSourceError("falhou"));
    const useCases = new TaskUseCases(taskRepo, activityRepo, clock);

    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].toggleCompleted("t1"));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect((await taskRepo.findById("t1"))?.completed).toBe(true);
    // A marcação e o `updatedAt` salvos, que ordenam as concluídas.
    expect(result.current[0].visibleTasks.find((task) => task.id === "t1")).toMatchObject({
      completed: true,
      updatedAt: clock.now(),
    });
  });

  it("#487: uma releitura que falha enquanto a recuperação da conclusão espera mantém error.load", async () => {
    const taskRepo = new MemoryTaskDataSource([createTaskFixture({ id: "t1", title: "Estudar" })]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), clock);
    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    jest.spyOn(useCases, "toggleTaskCompletion").mockRejectedValue(new DataSourceError("falhou"));
    const realGetTask = useCases.getTask.bind(useCases);
    let finishGetTask: () => void = () => undefined;
    const getTask = jest.spyOn(useCases, "getTask").mockImplementation(
      (id: string) =>
        new Promise((resolve, reject) => {
          finishGetTask = () => void realGetTask(id).then(resolve, reject);
        }),
    );
    jest.spyOn(useCases, "listTasks").mockRejectedValue(new DataSourceError("falhou"));

    await act(async () => result.current[1].toggleCompleted("t1"));
    await waitFor(() => expect(getTask).toHaveBeenCalled());
    await act(async () => result.current[1].reload());
    expect(result.current[0].errorKey).toBe("error.load");

    await act(async () => finishGetTask());
    await waitFor(() => expect(result.current[0].visibleTasks.find((task) => task.id === "t1")?.completed).toBe(false));
    expect(result.current[0].errorKey).toBe("error.load");
  });

  it("ignora um segundo toque com a gravação pendente e, se reabrir falhar, a tarefa volta às concluídas (#398)", async () => {
    const taskRepo = new MemoryTaskDataSource([createTaskFixture({ id: "t1", title: "Estudar", completed: true })]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), clock);
    let rejectSave: (error: Error) => void = () => undefined;
    const toggle = jest.fn(
      () => new Promise<never>((_, reject) => (rejectSave = reject)),
    );
    useCases.toggleTaskCompletion = toggle;

    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(ids(result.current[0].completedTasks)).toEqual(["t1"]);

    await act(async () => result.current[1].toggleCompleted("t1"));
    await act(async () => result.current[1].toggleCompleted("t1"));
    expect(toggle).toHaveBeenCalledTimes(1);

    await act(async () => rejectSave(new DataSourceError("falhou")));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(ids(result.current[0].completedTasks)).toEqual(["t1"]);
    expect(ids(result.current[0].visibleTasks)).not.toContain("t1");
  });

  it("permite desfazer a exclusão de tarefas dentro da janela antes de confirmar no repositório", async () => {
    jest.useFakeTimers();
    try {
      const taskRepo = new MemoryTaskDataSource([
        createTaskFixture({ id: "t1", title: "Estudar Cálculo", createdAt: "2026-11-15T08:00:00-03:00" }),
      ]);
      const deleteSpy = jest.spyOn(taskRepo, "deleteMany");
      const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), clock);

      const { result } = await renderHook(() => useTasksViewModel(useCases));
      await waitFor(() => expect(result.current[0].loading).toBe(false));

      await act(async () => result.current[1].requestDeleteTask("t1"));
      await act(async () => result.current[1].confirmDelete());
      expect(result.current[0].totalCount).toBe(0);
      expect(result.current[0].deletedTasksNotice).toEqual({ count: 1, title: "Estudar Cálculo" });
      expect(deleteSpy).not.toHaveBeenCalled();

      await act(async () => result.current[1].undoDelete());
      expect(result.current[0].totalCount).toBe(1);
      expect(result.current[0].deletedTasksNotice).toBeNull();
      expect(deleteSpy).not.toHaveBeenCalled();

      await act(async () => result.current[1].requestDeleteTask("t1"));
      await act(async () => result.current[1].confirmDelete());
      // Prazo único de 6 s para o "Desfazer" em todo o app (#588).
      expect(UNDO_WINDOW_MS).toBe(6000);
      await act(async () => {
        jest.advanceTimersByTime(UNDO_WINDOW_MS - 1);
      });
      expect(result.current[0].deletedTasksNotice).not.toBeNull();
      expect(deleteSpy).not.toHaveBeenCalled();
      await act(async () => {
        jest.advanceTimersByTime(1);
      });
      await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith(["t1"]));
      expect(result.current[0].deletedTasksNotice).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it("#531: durante Tentar novamente, a releitura fica em andamento e o erro continua até o resultado", async () => {
    const taskRepo = new MemoryTaskDataSource([createTaskFixture({ id: "t1", title: "Estudar" })]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), clock);
    const list = jest.spyOn(useCases, "listTasks").mockRejectedValueOnce(new DataSourceError());
    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));
    expect(result.current[0].reloading).toBe(false);

    let fail: () => void = () => undefined;
    list.mockImplementationOnce(() => new Promise((_, reject) => (fail = () => reject(new DataSourceError()))));
    let retry: Promise<void> = Promise.resolve();
    await act(async () => {
      retry = result.current[1].reload();
    });
    expect(result.current[0].reloading).toBe(true);
    expect(result.current[0].errorKey).toBe("error.load");

    // Falhou de novo: o cartão continua, e o botão volta a aceitar toque.
    await act(async () => {
      fail();
      await retry;
    });
    expect(result.current[0].reloading).toBe(false);
    expect(result.current[0].errorKey).toBe("error.load");

    let finish: (tasks: Awaited<ReturnType<typeof useCases.listTasks>>) => void = () => undefined;
    list.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    await act(async () => {
      retry = result.current[1].reload();
    });
    expect(result.current[0].errorKey).toBe("error.load");
    await act(async () => {
      finish([createTaskFixture({ id: "t1", title: "Estudar" })]);
      await retry;
    });
    expect(result.current[0].reloading).toBe(false);
    expect(result.current[0].errorKey).toBeNull();
    expect(result.current[0].totalCount).toBe(1);
  });

  it("#531: uma gravação que falha durante a releitura continua avisada quando a leitura termina", async () => {
    const taskRepo = new MemoryTaskDataSource([createTaskFixture({ id: "t1", title: "Estudar" })]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), clock);
    const list = jest.spyOn(useCases, "listTasks").mockRejectedValueOnce(new DataSourceError());
    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));

    let finish: (tasks: Awaited<ReturnType<typeof useCases.listTasks>>) => void = () => undefined;
    list.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    let retry: Promise<void> = Promise.resolve();
    await act(async () => {
      retry = result.current[1].reload();
    });
    jest.spyOn(useCases, "togglePinTasks").mockRejectedValueOnce(new DataSourceError("falhou"));
    await act(async () => result.current[1].togglePinTask("t1"));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));

    await act(async () => {
      finish([createTaskFixture({ id: "t1", title: "Estudar" })]);
      await retry;
    });
    expect(result.current[0].errorKey).toBe("error.save");
    expect(result.current[0].reloading).toBe(false);
  });

  it("#531: a nova tentativa que dá certo troca o erro de leitura pela falha da conclusão que esperava por ela", async () => {
    const taskRepo = new MemoryTaskDataSource([createTaskFixture({ id: "t1", title: "Estudar" })]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), clock);
    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    // A conclusão falha e espera a releitura da tarefa.
    jest.spyOn(useCases, "toggleTaskCompletion").mockRejectedValueOnce(new DataSourceError("falhou"));
    const realGetTask = useCases.getTask.bind(useCases);
    let finishGetTask: () => void = () => undefined;
    jest.spyOn(useCases, "getTask").mockImplementationOnce(
      (id: string) => new Promise((resolve, reject) => (finishGetTask = () => void realGetTask(id).then(resolve, reject))),
    );
    await act(async () => result.current[1].toggleCompleted("t1"));
    // Uma releitura falha e publica o erro de leitura.
    const list = jest.spyOn(useCases, "listTasks").mockRejectedValueOnce(new DataSourceError());
    await act(async () => focusScreen());
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));

    // A nova tentativa começa; a recuperação da conclusão termina no meio e mantém o erro de leitura.
    let finish: (tasks: Awaited<ReturnType<typeof useCases.listTasks>>) => void = () => undefined;
    list.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    let retry: Promise<void> = Promise.resolve();
    await act(async () => {
      retry = result.current[1].reload();
    });
    await act(async () => finishGetTask());
    expect(result.current[0].errorKey).toBe("error.load");

    await act(async () => {
      finish([createTaskFixture({ id: "t1", title: "Estudar" })]);
      await retry;
    });
    expect(result.current[0].errorKey).toBe("error.save");
  });

  it("#531: a falha da conclusão aparece mesmo quando ela e a nova tentativa terminam antes da renderização", async () => {
    const taskRepo = new MemoryTaskDataSource([createTaskFixture({ id: "t1", title: "Estudar" })]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), clock);
    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    // A conclusão falha e espera a releitura da tarefa.
    jest.spyOn(useCases, "toggleTaskCompletion").mockRejectedValueOnce(new DataSourceError("falhou"));
    const realGetTask = useCases.getTask.bind(useCases);
    let finishGetTask: () => void = () => undefined;
    jest.spyOn(useCases, "getTask").mockImplementationOnce(
      (id: string) => new Promise((resolve, reject) => (finishGetTask = () => void realGetTask(id).then(resolve, reject))),
    );
    await act(async () => result.current[1].toggleCompleted("t1"));
    // Uma releitura falha e publica o erro de leitura.
    const list = jest.spyOn(useCases, "listTasks").mockRejectedValueOnce(new DataSourceError());
    await act(async () => focusScreen());
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));

    // A nova tentativa começa; a recuperação da conclusão e a leitura terminam juntas, sem renderização entre elas.
    let finish: (tasks: Awaited<ReturnType<typeof useCases.listTasks>>) => void = () => undefined;
    list.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    let retry: Promise<void> = Promise.resolve();
    await act(async () => {
      retry = result.current[1].reload();
    });
    await act(async () => {
      finishGetTask();
      await Promise.resolve();
      await Promise.resolve();
      finish([createTaskFixture({ id: "t1", title: "Estudar" })]);
      await retry;
    });
    expect(result.current[0].errorKey).toBe("error.save");
  });

  it("#531: a releitura ao voltar à aba não anuncia a nova tentativa", async () => {
    const taskRepo = new MemoryTaskDataSource([createTaskFixture({ id: "t1", title: "Estudar" })]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), clock);
    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    let finish: (tasks: Awaited<ReturnType<typeof useCases.listTasks>>) => void = () => undefined;
    jest.spyOn(useCases, "listTasks").mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));

    await act(async () => focusScreen());
    expect(result.current[0].reloading).toBe(false);
    await act(async () => finish([]));
  });

  it("#531: se a exclusão falhar, a releitura devolve as tarefas e o aviso da gravação continua", async () => {
    jest.useFakeTimers();
    try {
      const taskRepo = new MemoryTaskDataSource([createTaskFixture({ id: "t1", title: "Estudar" })]);
      jest.spyOn(taskRepo, "deleteMany").mockRejectedValue(new DataSourceError("falhou"));
      const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), clock);
      const { result } = await renderHook(() => useTasksViewModel(useCases));
      await waitFor(() => expect(result.current[0].loading).toBe(false));

      await act(async () => result.current[1].requestDeleteTask("t1"));
      await act(async () => result.current[1].confirmDelete());
      expect(result.current[0].totalCount).toBe(0);
      await act(async () => {
        jest.advanceTimersByTime(UNDO_WINDOW_MS);
      });
      await waitFor(() => expect(result.current[0].totalCount).toBe(1));
      await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    } finally {
      jest.useRealTimers();
    }
  });

  it("exibe erro ao falhar o carregamento e limpa ao tentar novamente", async () => {
    const listTasks = jest
      .fn<Promise<ReturnType<typeof createTaskFixture>[]>, []>()
      .mockRejectedValueOnce(new DataSourceError())
      .mockResolvedValueOnce([createTaskFixture({ id: "t1" })]);
    const failingUseCases: ITaskUseCases = {
      listTasks,
      listCategories: jest.fn().mockResolvedValue([]),
      getTask: jest.fn(),
      todayLocal: jest.fn(),
      createTask: jest.fn(),
      updateTask: jest.fn(),
      toggleTaskCompletion: jest.fn(),
      togglePinTasks: jest.fn(),
      deleteTasks: jest.fn(),
    };

    const { result } = await renderHook(() => useTasksViewModel(failingUseCases));

    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));
    await act(async () => {
      await result.current[1].reload();
    });
    expect(result.current[0].errorKey).toBeNull();
    expect(result.current[0].totalCount).toBe(1);

    const categoryFailingUseCases: ITaskUseCases = {
      ...failingUseCases,
      listTasks: jest.fn().mockResolvedValue([]),
      listCategories: jest.fn().mockRejectedValueOnce(new DataSourceError()),
    };
    const { result: catFailResult } = await renderHook(() => useTasksViewModel(categoryFailingUseCases));
    await waitFor(() => expect(catFailResult.current[0].errorKey).toBe("error.load"));
  });

  it("issue #213: carrega as categorias do DataSource e atualiza ao ganhar foco quando uma categoria muda", async () => {
    const taskRepo = new MemoryTaskDataSource([
      createTaskFixture({ id: "t1", title: "Estudar violão", category: "music" }),
    ]);
    const categoryRepo = new MemoryCategoryDataSource(taskRepo);
    const useCases = new TaskUseCases(
      taskRepo,
      new MemoryDailyActivityDataSource(),
      clock,
      undefined,
      undefined,
      categoryRepo,
    );

    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].categories?.find((cat) => cat.id === "music")?.name).toBeUndefined();

    // Renomeia "music" para "Violão" e cria "Física", depois foca a aba Tarefas
    const music = (await categoryRepo.findById("music"))!;
    await categoryRepo.update({ ...music, name: "Violão", icon: "star" }, "violao");
    await categoryRepo.create(createCategoryFixture({ id: "cat-fis", name: "Física", icon: "rocket" }), "fisica");

    await act(async () => {
      focusScreen();
    });

    await waitFor(() =>
      expect(result.current[0].categories?.find((cat) => cat.id === "music")).toMatchObject({
        name: "Violão",
        icon: "star",
      }),
    );
    expect(result.current[0].categories?.some((cat) => cat.id === "cat-fis")).toBe(true);
  });
});

describe("useTasksViewModel (#477, busca)", () => {
  it("filtra pelo título sem diferenciar maiúsculas, junto com o filtro e no grupo de concluídas", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    await act(async () => result.current[1].setQuery(" ESTUDAR PARA PDM "));
    expect(ids(result.current[0].visibleTasks)).toEqual(["b"]);
    expect(result.current[0].completedTasks).toEqual([]);
    // O resumo continua contando todas.
    expect(result.current[0].totalCount).toBe(PROTOTYPE_TASKS.length);

    await act(async () => result.current[1].setQuery("solid"));
    expect(result.current[0].visibleTasks).toEqual([]);
    expect(ids(result.current[0].completedTasks)).toEqual(["d"]);
    await act(async () => result.current[1].selectFilter("pending"));
    expect(result.current[0].visibleTasks).toEqual([]);
    await act(async () => result.current[1].selectFilter("completed"));
    expect(ids(result.current[0].visibleTasks)).toEqual(["d"]);
  });

  it("a concluída nesta visita continua no lugar durante a busca, e Selecionar todas vale só para o resultado", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    await act(async () => result.current[1].setQuery("estudar"));
    await act(async () => result.current[1].toggleCompleted("b"));
    expect(ids(result.current[0].visibleTasks)).toContain("b");

    await act(async () => result.current[1].setQuery("pdm"));
    await act(async () => result.current[1].startSelection("b"));
    expect(result.current[0].allSelected).toBe(true);
  });
});

describe("useTasksViewModel (navegação)", () => {
  it("abre Nova tarefa e a edição pela ViewModel", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    result.current[1].handleCreateTask();
    expect(mockNavigate).toHaveBeenLastCalledWith({ pathname: "/new-task", params: { id: "" } });
    result.current[1].handleEditTask("t1");
    expect(mockNavigate).toHaveBeenLastCalledWith({ pathname: "/new-task", params: { id: "t1" } });
  });

  it("esconde a barra de abas durante a seleção múltipla e a mostra de novo ao sair", async () => {
    const { result } = await renderHook(() => useTasksViewModel(PROTOTYPE_TASKS));
    expect(mockSetOptions).toHaveBeenLastCalledWith({ tabBarStyle: undefined });
    await act(async () => result.current[1].startSelection(PROTOTYPE_TASKS[0].id));
    expect(mockSetOptions).toHaveBeenLastCalledWith({ tabBarStyle: { display: "none" } });
    await act(async () => result.current[1].cancelSelection());
    expect(mockSetOptions).toHaveBeenLastCalledWith({ tabBarStyle: undefined });
  });

  it("recarrega a lista e reconcilia os lembretes quando a aba ganha foco", async () => {
    const useCases: ITaskUseCases = {
      listTasks: jest.fn(async () => []),
      listCategories: jest.fn(async () => []),
      getTask: jest.fn(),
      todayLocal: jest.fn(),
      createTask: jest.fn(),
      updateTask: jest.fn(),
      toggleTaskCompletion: jest.fn(),
      togglePinTasks: jest.fn(),
      deleteTasks: jest.fn(),
      reconcileScheduledReminders: jest.fn(async () => undefined),
    };
    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    const callsBefore = (useCases.listTasks as jest.Mock).mock.calls.length;
    await act(async () => {
      focusScreen();
    });
    expect(useCases.listTasks).toHaveBeenCalledTimes(callsBefore + 1);
    expect(useCases.reconcileScheduledReminders).toHaveBeenCalled();
  });

  it("#407: sem gravação, o foco não relê a lista, mas confere se os lembretes passaram a valer", async () => {
    const useCases: ITaskUseCases = {
      listTasks: jest.fn(async () => []),
      listCategories: jest.fn(async () => []),
      getTask: jest.fn(),
      todayLocal: jest.fn(),
      createTask: jest.fn(),
      updateTask: jest.fn(),
      toggleTaskCompletion: jest.fn(),
      togglePinTasks: jest.fn(),
      deleteTasks: jest.fn(),
      dataVersion: () => 1,
      reconcileRemindersIfPermissionGranted: jest.fn(async () => undefined),
    };
    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await act(async () => {
      focusScreen();
    });
    expect(useCases.reconcileRemindersIfPermissionGranted).toHaveBeenCalled();
  });

  it("#407: uma leitura antiga que termina depois não sobrescreve a lista mais nova", async () => {
    let version = 1;
    let resolveOld: (tasks: ReturnType<typeof createTaskFixture>[]) => void = () => undefined;
    const listTasks = jest
      .fn()
      .mockImplementationOnce(() => new Promise((resolve) => (resolveOld = resolve)))
      .mockResolvedValue([createTaskFixture({ id: "nova", title: "Nova" })]);
    const useCases = {
      listTasks,
      listCategories: jest.fn(async () => []),
      dataVersion: () => version,
    } as unknown as ITaskUseCases;
    const { result } = await renderHook(() => useTasksViewModel(useCases));

    version = 2;
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(ids(result.current[0].visibleTasks)).toEqual(["nova"]));
    await act(async () => resolveOld([createTaskFixture({ id: "velha", title: "Velha" })]));
    expect(ids(result.current[0].visibleTasks)).toEqual(["nova"]);
  });

  it("#407: voltar à aba sem gravações no meio não relê o banco; com gravação, relê", async () => {
    let version = 1;
    const useCases: ITaskUseCases = {
      listTasks: jest.fn(async () => []),
      listCategories: jest.fn(async () => []),
      getTask: jest.fn(),
      todayLocal: jest.fn(),
      createTask: jest.fn(),
      updateTask: jest.fn(),
      toggleTaskCompletion: jest.fn(),
      togglePinTasks: jest.fn(),
      deleteTasks: jest.fn(),
      dataVersion: () => version,
    };
    const { result } = await renderHook(() => useTasksViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    const callsAfterMount = (useCases.listTasks as jest.Mock).mock.calls.length;

    await act(async () => {
      focusScreen();
    });
    expect(useCases.listTasks).toHaveBeenCalledTimes(callsAfterMount);

    version = 2;
    await act(async () => {
      focusScreen();
    });
    expect(useCases.listTasks).toHaveBeenCalledTimes(callsAfterMount + 1);
  });

  it("#282: ao voltar do segundo plano com a aba na frente, relê se um widget gravou", async () => {
    const appState = captureAppState();
    try {
      let version = 1;
      const useCases = {
        listTasks: jest.fn(async () => []),
        listCategories: jest.fn(async () => []),
        dataVersion: () => version,
      } as unknown as ITaskUseCases;
      const { result } = await renderHook(() => useTasksViewModel(useCases));
      await waitFor(() => expect(result.current[0].loading).toBe(false));
      const reads = (useCases.listTasks as jest.Mock).mock.calls.length;

      // Com a aba fora de foco, quem relê é o foco da aba.
      version = 2;
      await act(async () => appState.emit("active"));
      expect(useCases.listTasks).toHaveBeenCalledTimes(reads);

      await act(async () => {
        focusScreen();
      });
      expect(useCases.listTasks).toHaveBeenCalledTimes(reads + 1);

      // Sem gravação nova, voltar ao app não relê.
      await act(async () => appState.emit("active"));
      expect(useCases.listTasks).toHaveBeenCalledTimes(reads + 1);

      // Um widget concluiu uma tarefa com o app em segundo plano.
      version = 3;
      await act(async () => appState.emit("background"));
      expect(useCases.listTasks).toHaveBeenCalledTimes(reads + 1);
      await act(async () => appState.emit("active"));
      expect(useCases.listTasks).toHaveBeenCalledTimes(reads + 2);
    } finally {
      appState.restore();
    }
  });

  it("#282: ao voltar ao app com uma conclusão do widget ainda gravando, espera a gravação e relê", async () => {
    const appState = captureAppState();
    try {
      let version = 1;
      let finishToggle: () => void = () => undefined;
      const useCases = {
        listTasks: jest.fn(async () => []),
        listCategories: jest.fn(async () => []),
        dataVersion: () => version,
        whenTogglesSettled: jest.fn(() => new Promise<void>((resolve) => (finishToggle = resolve))),
      } as unknown as ITaskUseCases;
      const { result } = await renderHook(() => useTasksViewModel(useCases));
      await waitFor(() => expect(result.current[0].loading).toBe(false));
      await act(async () => {
        focusScreen();
      });
      const reads = (useCases.listTasks as jest.Mock).mock.calls.length;

      // O app volta antes de a conclusão do widget gravar: a versão ainda é a da última leitura.
      await act(async () => appState.emit("active"));
      expect(useCases.listTasks).toHaveBeenCalledTimes(reads);

      // A gravação termina e muda a versão: a aba relê.
      await act(async () => {
        version = 2;
        finishToggle();
      });
      expect(useCases.listTasks).toHaveBeenCalledTimes(reads + 1);
    } finally {
      appState.restore();
    }
  });
});

describe("formatTaskDueLabel", () => {
  it("formata data única com faixa de horário no padrão curto do card", () => {
    expect(
      formatTaskDueLabel({
        startDate: "19/10/2026",
        startTime: "08:00",
        endDate: "19/10/2026",
        endTime: "09:00",
      }),
    ).toBe("19/10 · 08:00–09:00");
  });

  it("formata intervalos entre dias diferentes e retorna undefined quando vazio", () => {
    expect(
      formatTaskDueLabel({
        startDate: "19/10/2026",
        startTime: "08:00",
        endDate: "21/10/2026",
        endTime: "18:00",
      }),
    ).toBe("19/10 08:00 – 21/10 18:00");

    expect(formatTaskDueLabel({})).toBeUndefined();
  });
});
