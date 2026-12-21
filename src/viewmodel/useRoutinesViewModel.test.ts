import { act, renderHook, waitFor } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";
import { MemoryCategoryDataSource } from "@/infra/datasources/memoryCategoryDataSource";
import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryRoutineDataSource } from "@/infra/datasources/memoryRoutineDataSource";
import { MemoryTaskDataSource } from "@/infra/datasources/memoryTaskDataSource";
import { createCategoryFixture } from "@/model/__fixtures__/category.fixture";
import { LocalDate } from "@/model/entities/localDate";
import type { Routine, RoutineOverview } from "@/model/entities/routine";
import { DataSourceError, DayChangedError, ValidationError } from "@/model/errors";
import type { IClockService } from "@/model/services/iClockService";
import type { IRoutineUseCases } from "@/usecase/iRoutineUseCases";
import { RoutineUseCases } from "@/usecase/routineUseCases";
import { PROTOTYPE_INACTIVE_ROUTINE, PROTOTYPE_ROUTINES } from "@/view/__fixtures__/routines.fixture";
import { UNDO_WINDOW_MS } from "@/viewmodel/undoWindow";
import { INACTIVE_NOTICE_MS, requestRoutineDeletion, useRoutinesViewModel } from "@/viewmodel/useRoutinesViewModel";
import { FakeDayChangeService } from "../../tests/fixtures/fakeDayChangeService";

// Navegação do Expo Router isolada: o foco é disparado pelo teste com `focusScreen()`.
const mockNavigate = jest.fn();
const mockSetOptions = jest.fn();
const mockNavigation = { setOptions: mockSetOptions };
let mockParams: Record<string, string | undefined> = {};
const mockFocusCallbacks = new Set<() => void>();
const mockBlurCallbacks = new Set<() => void>();
jest.mock("expo-router", () => ({
  useNavigation: () => mockNavigation,
  router: {
    navigate: (...args: unknown[]) => mockNavigate(...args),
  },
  // Registra o efeito de foco enquanto o hook está montado; `focusScreen()` simula a tela ganhando foco, e
  // `blurScreen()` roda a limpeza devolvida pelo último foco, como ao sair da aba.
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import("react")>("react");
    const latest = React.useRef(callback);
    latest.current = callback;
    React.useEffect(() => {
      let cleanup: void | (() => void);
      const run = () => {
        cleanup = latest.current();
      };
      const blur = () => {
        if (cleanup) cleanup();
        cleanup = undefined;
      };
      mockFocusCallbacks.add(run);
      mockBlurCallbacks.add(blur);
      return () => {
        mockFocusCallbacks.delete(run);
        mockBlurCallbacks.delete(blur);
      };
    }, []);
  },
  useLocalSearchParams: () => mockParams,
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
const blurScreen = () => mockBlurCallbacks.forEach((run) => run());

beforeEach(() => {
  mockParams = {};
  requestRoutineDeletion(null);
  mockFocusCallbacks.clear();
  mockBlurCallbacks.clear();
});

const ids = (items: { id: string }[]) => items.map((item) => item.id);

/** Segunda-feira: a rotina de Seg a Sex é de hoje. */
const createClock = (initial = "2026-11-16") => {
  let current = initial;
  const clock: IClockService = {
    now: () => `${current}T08:00:00-03:00`,
    todayLocal: () => LocalDate.parse(current),
  };
  return { clock, setDay: (next: string) => (current = next) };
};

/** Caso de uso real sobre DataSources em memória (Fake), sem banco e sem o container. */
const createUseCases = (initialDay = "2026-11-16") => {
  const tasks = new MemoryTaskDataSource();
  const routines = new MemoryRoutineDataSource(tasks);
  const dailyActivity = new MemoryDailyActivityDataSource();
  const dayChange = new FakeDayChangeService();
  const { clock, setDay } = createClock(initialDay);
  let seq = 0;
  const useCases = new RoutineUseCases(routines, tasks, dailyActivity, clock, () => `id-${++seq}`, dayChange);
  return { useCases, dailyActivity, dayChange, setDay };
};

describe("useRoutinesViewModel (protótipo)", () => {
  it("começa vazia quando a lista é vazia", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel([]));
    expect(result.current[0].visibleRoutines).toEqual([]);
    expect(result.current[0].loading).toBe(false);
  });

  it("busca pelo nome sem diferenciar maiúsculas", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(PROTOTYPE_ROUTINES));
    await act(async () => result.current[1].setQuery("ING"));
    expect(ids(result.current[0].visibleRoutines)).toEqual(["ing"]);
  });

  it("RF-0011: concluir e desmarcar a rotina do dia", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(PROTOTYPE_ROUTINES));
    expect(result.current[0].doneTodayCount).toBe(1);
    await act(async () => result.current[1].toggleDoneToday("ing"));
    expect(result.current[0].doneTodayCount).toBe(2);
  });

  it("#438: concluir e desmarcar não mudam a rotina de lugar", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(PROTOTYPE_ROUTINES));
    const order = ids(result.current[0].visibleRoutines);
    for (const id of ["leitura", "ing", "ing"]) {
      await act(async () => result.current[1].toggleDoneToday(id));
      expect(ids(result.current[0].visibleRoutines)).toEqual(order);
    }
  });

  it("R6: o resumo conta só as rotinas de hoje, e a de outro dia não conclui", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel([...PROTOTYPE_ROUTINES, PROTOTYPE_INACTIVE_ROUTINE]));
    expect(result.current[0].totalCount).toBe(3);
    await act(async () => result.current[1].toggleDoneToday("fds"));
    expect(result.current[0].otherDaysRoutines.find((routine) => routine.id === "fds")?.doneToday).toBe(false);
  });

  it("3.4: excluir mostra o aviso e desfazer devolve a rotina ao mesmo lugar", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(PROTOTYPE_ROUTINES));
    await act(async () => result.current[1].deleteRoutine("ing"));
    expect(result.current[0].totalCount).toBe(2);
    expect(result.current[0].lastDeleted?.title).toBe("Inglês");

    await act(async () => result.current[1].undoDelete());
    expect(ids(result.current[0].visibleRoutines)).toEqual(["ing", "leitura"]);
    expect(result.current[0].lastDeleted).toBeNull();
  });

  it("o aviso de exclusão some sozinho", async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useRoutinesViewModel(PROTOTYPE_ROUTINES));
    await act(async () => result.current[1].deleteRoutine("mat"));
    await act(async () => jest.advanceTimersByTime(UNDO_WINDOW_MS));
    expect(result.current[0].lastDeleted).toBeNull();
    jest.useRealTimers();
  });
});

describe("useRoutinesViewModel (caso de uso)", () => {
  it("RF-0008: carrega as rotinas e conclui pelo caso de uso, registrando o dia", async () => {
    const { useCases, dailyActivity } = createUseCases();
    await useCases.createRoutine({ title: "Matemática", days: [1, 2, 3, 4, 5], tasks: ["Revisar"] });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].visibleRoutines).toEqual([
      {
        id: "id-1",
        title: "Matemática",
        icon: "general",
        days: [1, 2, 3, 4, 5],
        taskCount: 1,
        completedTaskCount: 0,
        activeToday: true,
        doneToday: false,
        pinned: false,
        nextActiveDay: {
          date: LocalDate.parse("2026-11-17"),
          weekday: 2,
          daysAhead: 1,
        },
        occurrenceDate: "2026-11-16",
      },
    ]);

    await act(async () => result.current[1].toggleDoneToday("id-1"));
    await waitFor(() => expect(result.current[0].doneTodayCount).toBe(1));
    expect(result.current[0].visibleRoutines[0].completedTaskCount).toBe(1);
    expect((await dailyActivity.listDays()).map(String)).toEqual(["2026-11-16"]);
  });

  it("#492: expõe completedTaskCount vindo do caso de uso para cada rotina da lista", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Física", days: [1, 2, 3, 4, 5], tasks: ["Ler", "Praticar", "Revisar"] });
    const details = await useCases.getRoutine(routine.id);
    await useCases.toggleRoutineTask(routine.id, details!.tasks[0].task.id);

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].visibleRoutines[0]).toMatchObject({
      id: routine.id,
      taskCount: 3,
      completedTaskCount: 1,
      activeToday: true,
      doneToday: false,
    });
  });

  it("issue #210: com a tela Rotinas aberta na virada do dia, lista, resumo e estado de cada rotina atualizam sozinhos", async () => {
    const { useCases, dayChange, setDay } = createUseCases("2026-11-16"); // segunda
    await useCases.createRoutine({ title: "Matemática", days: [1, 2], tasks: ["Revisar"] });
    await useCases.createRoutine({ title: "Inglês", days: [1, 3], tasks: ["Ler"] });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    // Na segunda, as duas são de hoje; o estudante conclui ambas.
    await act(async () => result.current[1].toggleDoneToday("id-1"));
    await act(async () => result.current[1].toggleDoneToday("id-3"));
    await waitFor(() => expect(result.current[0].doneTodayCount).toBe(2));
    expect(result.current[0].totalCount).toBe(2);

    // Virada para terça (2026-11-17) sem trocar de aba: Matemática volta como pendente e Inglês fica fora do dia.
    setDay("2026-11-17");
    await act(async () => {
      dayChange.emitDayChange(LocalDate.parse("2026-11-17"));
    });

    await waitFor(() => expect(result.current[0].totalCount).toBe(1));
    expect(result.current[0].doneTodayCount).toBe(0);
    expect(result.current[0].visibleRoutines).toEqual([
      expect.objectContaining({ id: "id-1", activeToday: true, doneToday: false }),
    ]);
    expect(result.current[0].otherDaysRoutines).toEqual([
      expect.objectContaining({ id: "id-3", activeToday: false, doneToday: false }),
    ]);
  });

  it("R7: excluir e desfazer passam pelo caso de uso", async () => {
    const { useCases } = createUseCases();
    await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(1));

    await act(async () => result.current[1].deleteRoutine("id-1"));
    await waitFor(async () => expect(await useCases.listRoutines()).toEqual([]));

    await act(async () => result.current[1].undoDelete());
    await waitFor(async () => expect(await useCases.listRoutines()).toHaveLength(1));
    expect(ids(result.current[0].visibleRoutines)).toEqual(["id-1"]);
  });

  it("falha ao carregar vira aviso, sem quebrar a tela", async () => {
    const failing = {
      listRoutines: () => Promise.reject(new DataSourceError()),
      listCategories: () => Promise.resolve([]),
    } as unknown as IRoutineUseCases;
    const { result } = await renderHook(() => useRoutinesViewModel(failing));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));
    expect(result.current[0].loading).toBe(false);

    const failingCategories = {
      listRoutines: () => Promise.resolve([]),
      listCategories: () => Promise.reject(new DataSourceError()),
    } as unknown as IRoutineUseCases;
    const { result: catResult } = await renderHook(() => useRoutinesViewModel(failingCategories));
    await waitFor(() => expect(catResult.current[0].errorKey).toBe("error.load"));
  });

  it("issue #213: carrega as categorias do DataSource e atualiza ao ganhar foco", async () => {
    const tasks = new MemoryTaskDataSource();
    const routines = new MemoryRoutineDataSource(tasks);
    const categories = new MemoryCategoryDataSource(tasks, routines);
    const { clock } = createClock();
    const useCases = new RoutineUseCases(
      routines,
      tasks,
      new MemoryDailyActivityDataSource(),
      clock,
      () => "r-1",
      undefined,
      undefined,
      categories,
    );

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].categories).toHaveLength(6);

    await categories.create(createCategoryFixture({ id: "cat-fis", name: "Física", icon: "rocket" }), "fisica");
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].categories?.some((cat) => cat.id === "cat-fis")).toBe(true));
  });
});

describe("useRoutinesViewModel (navegação)", () => {
  it("abre Nova rotina e o detalhe pela ViewModel", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(PROTOTYPE_ROUTINES));
    result.current[1].handleCreateRoutine();
    expect(mockNavigate).toHaveBeenLastCalledWith("/new-routine");
    result.current[1].handleOpenRoutine(PROTOTYPE_ROUTINES[0].id);
    expect(mockNavigate).toHaveBeenLastCalledWith({ pathname: "/routine-details", params: { id: PROTOTYPE_ROUTINES[0].id, from: "routines" } });
  });

  it("conclui a exclusão confirmada no detalhe uma única vez", async () => {
    const target = PROTOTYPE_ROUTINES[1];
    requestRoutineDeletion(target.id);
    const { result } = await renderHook(() => useRoutinesViewModel(PROTOTYPE_ROUTINES));
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].lastDeleted?.id).toBe(target.id));
    expect(ids(result.current[0].visibleRoutines)).not.toContain(target.id);

    // O pedido já foi atendido: desfazer e voltar à aba não exclui de novo.
    await act(async () => result.current[1].undoDelete());
    await act(async () => focusScreen());
    expect(ids(result.current[0].visibleRoutines)).toContain(target.id);
  });

  it("ignora um link externo com ?deleted= (#475)", async () => {
    mockParams = { deleted: PROTOTYPE_ROUTINES[1].id };
    const { result } = await renderHook(() => useRoutinesViewModel(PROTOTYPE_ROUTINES));
    await act(async () => focusScreen());
    expect(result.current[0].lastDeleted).toBeNull();
    expect(ids(result.current[0].visibleRoutines)).toContain(PROTOTYPE_ROUTINES[1].id);
  });

  describe("exclusão vinda do detalhe com a aba ainda não visitada (#463)", () => {
    it("espera a primeira leitura, exclui e oferece Desfazer", async () => {
      const { useCases } = createUseCases();
      const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
      const listed = await useCases.listRoutines();
      let finishReading: () => void = () => undefined;
      const reading = new Promise<typeof listed>((resolve) => {
        finishReading = () => resolve(listed);
      });
      const list = jest.spyOn(useCases, "listRoutines").mockReturnValue(reading);

      requestRoutineDeletion(routine.id);
      const { result } = await renderHook(() => useRoutinesViewModel(useCases));
      await act(async () => focusScreen());
      expect(result.current[0].loading).toBe(true);
      expect(result.current[0].lastDeleted).toBeNull();

      await act(async () => finishReading());
      list.mockRestore();
      // O efeito de foco roda de novo quando a lista chega.
      await act(async () => focusScreen());

      await waitFor(() => expect(result.current[0].lastDeleted?.id).toBe(routine.id));
      await waitFor(async () => expect(await useCases.listRoutines()).toHaveLength(0));

      await act(async () => result.current[1].undoDelete());
      await waitFor(async () => expect(await useCases.listRoutines()).toHaveLength(1));
    });

    it("se a leitura falhar, guarda o pedido e exclui quando a lista volta a ser lida", async () => {
      const { useCases } = createUseCases();
      const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
      const list = jest.spyOn(useCases, "listRoutines").mockRejectedValue(new DataSourceError());

      requestRoutineDeletion(routine.id);
      const { result } = await renderHook(() => useRoutinesViewModel(useCases));
      await act(async () => focusScreen());
      await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));
      await act(async () => focusScreen());
      expect(result.current[0].lastDeleted).toBeNull();

      list.mockRestore();
      await act(async () => result.current[1].reload());
      await act(async () => focusScreen());
      await waitFor(() => expect(result.current[0].lastDeleted?.id).toBe(routine.id));
      await waitFor(async () => expect(await useCases.listRoutines()).toHaveLength(0));
    });
  });

  it("recarrega a lista quando a aba ganha foco", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].visibleRoutines.map((routine) => routine.title)).toEqual(["Inglês"]));
  });
});

describe("useRoutinesViewModel (ODS 1.3, seleção e menu)", () => {
  it("3.5: seleciona, marca todas e exclui várias rotinas de uma vez, escondendo a barra de abas", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel([...PROTOTYPE_ROUTINES]));

    await act(async () => result.current[1].toggleCompletedGroup());
    await act(async () => result.current[1].startSelection("mat"));
    expect(result.current[0].selectionMode).toBe(true);
    expect(mockSetOptions).toHaveBeenLastCalledWith({ tabBarStyle: { display: "none" } });

    await act(async () => result.current[1].toggleSelectAll());
    expect(result.current[0].selectedIds).toHaveLength(PROTOTYPE_ROUTINES.length);

    await act(async () => result.current[1].requestDelete());
    expect(result.current[0].pendingDelete?.ids).toHaveLength(PROTOTYPE_ROUTINES.length);
    expect(result.current[0].pendingDelete?.taskCount).toBe(PROTOTYPE_ROUTINES.reduce((sum, routine) => sum + routine.taskCount, 0));

    await act(async () => result.current[1].confirmDelete());
    expect(result.current[0].routineCount).toBe(0);
    expect(result.current[0].selectionMode).toBe(false);
  });

  it("cancelar a exclusão sai da seleção, sem rotina marcada", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel([...PROTOTYPE_ROUTINES]));

    await act(async () => result.current[1].startSelection("mat"));
    await act(async () => result.current[1].requestDelete());
    expect(result.current[0].pendingDelete?.ids).toEqual(["mat"]);

    await act(async () => result.current[1].cancelDelete());
    expect(result.current[0].pendingDelete).toBeNull();
    expect(result.current[0].selectionMode).toBe(false);
    expect(result.current[0].selectedIds).toEqual([]);
    expect(result.current[0].routineCount).toBe(PROTOTYPE_ROUTINES.length);
  });

  it("\"•••\" → Excluir uma rotina mantém o Desfazer", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel([...PROTOTYPE_ROUTINES]));

    await act(async () => result.current[1].requestDelete(["ing"]));
    expect(result.current[0].pendingDelete).toMatchObject({ ids: ["ing"], title: "Inglês", taskCount: 2 });
    await act(async () => result.current[1].confirmDelete());
    expect(result.current[0].lastDeleted?.id).toBe("ing");
  });

  it("\"•••\" → Editar abre o formulário da rotina", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel([...PROTOTYPE_ROUTINES]));
    result.current[1].handleEditRoutine("mat");
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/new-routine", params: { id: "mat", from: "routines" } });
  });

  it("issue #344: tocar numa rotina fora do dia exibe aviso temporário sem concluir", async () => {
    jest.useFakeTimers();
    try {
      const { result } = await renderHook(() => useRoutinesViewModel([PROTOTYPE_INACTIVE_ROUTINE]));

      await act(async () => result.current[1].toggleDoneToday(PROTOTYPE_INACTIVE_ROUTINE.id));
      expect(result.current[0].otherDaysRoutines[0].doneToday).toBe(false);
      expect(result.current[0].inactiveNotice).toMatchObject({
        days: PROTOTYPE_INACTIVE_ROUTINE.days,
        nonce: 1,
      });

      await act(async () => {
        jest.advanceTimersByTime(INACTIVE_NOTICE_MS);
      });
      expect(result.current[0].inactiveNotice).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it("issue #344: ValidationError na virada do dia recarrega e mostra aviso com o próximo retorno atualizado", async () => {
    const { useCases, setDay } = createUseCases("2026-11-16"); // segunda
    await useCases.createRoutine({ title: "Matemática", days: [1, 3], tasks: [] }); // seg e qua

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    // O dia vira para quinta (2026-11-19) antes de o app recarregar: o próximo dia agora é segunda (weekday 1), não quarta.
    setDay("2026-11-19");
    await act(async () => result.current[1].toggleDoneToday("id-1"));
    await waitFor(() => expect(result.current[0].inactiveNotice).not.toBeNull());
    expect(result.current[0].inactiveNotice?.nextActiveDay?.weekday).toBe(1);
    expect(result.current[0].errorKey).toBeNull();
  });

  it("#505: tocar depois da virada, antes da releitura, não grava no dia novo e mostra o estado de hoje", async () => {
    const { useCases, setDay } = createUseCases("2026-11-16"); // segunda
    await useCases.createRoutine({ title: "Matemática", days: [0, 1, 2, 3, 4, 5, 6], tasks: [] });
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await act(async () => result.current[1].toggleDoneToday("id-1"));
    await waitFor(() => expect(result.current[0].doneTodayCount).toBe(1));
    const reopen = jest.spyOn(useCases, "reopenOccurrence");

    // A lista ainda mostra segunda (concluída) quando já é terça: o toque pede "reabrir" a ocorrência de segunda.
    setDay("2026-11-17");
    await act(async () => result.current[1].toggleDoneToday("id-1"));
    expect(reopen).toHaveBeenCalledWith("id-1", "2026-11-16");
    await expect(reopen.mock.results[0].value).rejects.toBeInstanceOf(DayChangedError);
    await waitFor(() => expect(result.current[0].visibleRoutines[0]?.occurrenceDate).toBe("2026-11-17"));
    expect(result.current[0].visibleRoutines[0].doneToday).toBe(false);
    expect(result.current[0].errorKey).toBeNull();
    expect(result.current[0].inactiveNotice).toBeNull();

    // A conclusão de segunda continua salva.
    setDay("2026-11-16");
    expect((await useCases.listRoutines())[0].doneToday).toBe(true);
  });

  it("issue #344: ValidationError sem dia inativo (rotina não encontrada) mantém error.save sem aviso falso", async () => {
    const { useCases } = createUseCases("2026-11-16");
    await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    jest.spyOn(useCases, "completeOccurrence").mockRejectedValue(new ValidationError("Rotina não encontrada."));

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].toggleDoneToday("id-1"));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(result.current[0].inactiveNotice).toBeNull();
  });

  it("issue #344: só conta os 5 s do aviso de rotina inativa depois que o Desfazer sai da tela", async () => {
    jest.useFakeTimers();
    try {
      const { result } = await renderHook(() => useRoutinesViewModel([...PROTOTYPE_ROUTINES, PROTOTYPE_INACTIVE_ROUTINE]));

      await act(async () => result.current[1].deleteRoutine("mat"));
      expect(result.current[0].lastDeleted?.id).toBe("mat");

      await act(async () => {
        jest.advanceTimersByTime(500);
      });
      await act(async () => result.current[1].toggleDoneToday(PROTOTYPE_INACTIVE_ROUTINE.id));
      expect(result.current[0].inactiveNotice).not.toBeNull();

      // Passam mais 5 s enquanto "Desfazer" ainda ocupa o Snackbar: o aviso não pode expirar escondido.
      await act(async () => {
        jest.advanceTimersByTime(INACTIVE_NOTICE_MS);
      });
      expect(result.current[0].lastDeleted?.id).toBe("mat");
      expect(result.current[0].inactiveNotice).not.toBeNull();

      // Quando "Desfazer" termina, o aviso de inativa passa a aparecer e conta 5 s inteiros.
      await act(async () => {
        jest.advanceTimersByTime(UNDO_WINDOW_MS - 500 - INACTIVE_NOTICE_MS);
      });
      expect(result.current[0].lastDeleted).toBeNull();
      expect(result.current[0].inactiveNotice).not.toBeNull();

      await act(async () => {
        jest.advanceTimersByTime(INACTIVE_NOTICE_MS - 1);
      });
      expect(result.current[0].inactiveNotice).not.toBeNull();

      await act(async () => {
        jest.advanceTimersByTime(1);
      });
      expect(result.current[0].inactiveNotice).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it("issue #344: preserva o aviso quando outra recarga concorrente substitui a recuperação de ValidationError", async () => {
    const { useCases, setDay } = createUseCases("2026-11-16"); // segunda
    await useCases.createRoutine({ title: "Matemática", days: [1, 3], tasks: [] });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    setDay("2026-11-19"); // quinta: rotina fica fora do dia
    const thursdayList = await useCases.listRoutines();
    let resolveFirstReload: ((value: typeof thursdayList) => void) | undefined;
    jest.spyOn(useCases, "listRoutines").mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirstReload = resolve;
        }),
    );

    // Dispara toggle na rotina agora inativa -> ValidationError -> inicia 1ª recarga (pendente).
    await act(async () => result.current[1].toggleDoneToday("id-1"));
    await waitFor(() => expect(resolveFirstReload).toBeDefined());

    // Uma 2ª recarga concorrente conclui antes, tornando a 1ª obsoleta.
    await act(async () => {
      await result.current[1].reload();
    });

    // Quando a 1ª recarga enfim resolve, ela aproveita a recarga vigente e mantém o aviso.
    await act(async () => {
      resolveFirstReload?.(thursdayList);
    });

    await waitFor(() => expect(result.current[0].inactiveNotice).not.toBeNull());
    expect(result.current[0].inactiveNotice?.nextActiveDay?.weekday).toBe(1);
    expect(result.current[0].errorKey).toBeNull();
  });

  it("issue #344: excluir uma rotina invalida recuperação pendente e não enfileira aviso dela", async () => {
    const { useCases, setDay } = createUseCases("2026-11-16");
    await useCases.createRoutine({ title: "Matemática", days: [1, 3], tasks: [] });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    setDay("2026-11-19");
    const thursdayList = await useCases.listRoutines();
    let resolveStaleReload: ((value: typeof thursdayList) => void) | undefined;
    jest.spyOn(useCases, "listRoutines").mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveStaleReload = resolve;
        }),
    );

    await act(async () => result.current[1].toggleDoneToday("id-1"));
    await waitFor(() => expect(resolveStaleReload).toBeDefined());

    await act(async () => result.current[1].deleteRoutine("id-1"));
    await act(async () => {
      resolveStaleReload?.(thursdayList);
    });

    expect(result.current[0].lastDeleted?.id).toBe("id-1");
    expect(result.current[0].inactiveNotice).toBeNull();
  });

  it("issue #344: se a recarga de recuperação após ValidationError falhar, oferece reler a lista", async () => {
    const { useCases, setDay } = createUseCases("2026-11-16");
    await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    setDay("2026-11-19");
    jest.spyOn(useCases, "listRoutines").mockRejectedValueOnce(new DataSourceError());

    await act(async () => result.current[1].toggleDoneToday("id-1"));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));
    expect(result.current[0].inactiveNotice).toBeNull();
  });

  it("issue #344: falha ao concluir uma rotina não é suprimida por ação simultânea em outra rotina", async () => {
    const { useCases } = createUseCases("2026-11-16");
    await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    let rejectFirst: ((error: Error) => void) | undefined;
    const originalComplete = useCases.completeOccurrence.bind(useCases);
    jest.spyOn(useCases, "completeOccurrence").mockImplementation((id) => {
      if (id === "id-1" && !rejectFirst) {
        return new Promise((_resolve, reject) => {
          rejectFirst = reject;
        });
      }
      return originalComplete(id);
    });

    // 1. Concluir rotina 1 fica pendente; rotina 2 é concluída em paralelo.
    await act(async () => result.current[1].toggleDoneToday("id-1"));
    await waitFor(() => expect(rejectFirst).toBeDefined());
    await act(async () => result.current[1].toggleDoneToday("id-2"));

    // 2. Rotina 1 falha: deve mostrar error.save e reverter a conclusão otimista de id-1.
    await act(async () => {
      rejectFirst?.(new DataSourceError());
    });

    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    await waitFor(() =>
      expect(result.current[0].visibleRoutines.find((r) => r.id === "id-1")?.doneToday).toBe(false),
    );
  });

  it("#464: exclusão em lote exibe aviso com contagem e undoDelete restaura todas na ordem original", async () => {
    const { useCases } = createUseCases();
    const r1 = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const r2 = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const r3 = await useCases.createRoutine({ title: "Física", days: [1], tasks: [] });
    const restoreSpy = jest.spyOn(useCases, "restoreRoutine");

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(3));
    const initialOrder = result.current[0].visibleRoutines.map((r) => r.id);

    await act(async () => result.current[1].startSelection(r1.id));
    await act(async () => result.current[1].toggleSelected(r3.id));
    await act(async () => result.current[1].requestDelete());
    await act(async () => result.current[1].confirmDelete());

    expect(result.current[0].deletedRoutinesNotice).toEqual({ count: 2, title: undefined });
    expect(result.current[0].visibleRoutines.map((r) => r.id)).toEqual([r2.id]);

    await act(async () => result.current[1].undoDelete());
    await waitFor(() => expect(result.current[0].lastDeleted).toBeNull());
    expect(result.current[0].deletedRoutinesNotice).toBeNull();
    expect(result.current[0].visibleRoutines.map((r) => r.id)).toEqual(initialOrder);
    expect(restoreSpy).toHaveBeenCalledTimes(2);
    expect(restoreSpy).toHaveBeenCalledWith(r1.id);
    expect(restoreSpy).toHaveBeenCalledWith(r3.id);
  });

  it("#481: falha parcial na restauração em lote mantém em lastDeleted apenas a rotina que falhou e permite nova tentativa", async () => {
    const { useCases } = createUseCases();
    const r1 = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const r2 = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const r3 = await useCases.createRoutine({ title: "Física", days: [1], tasks: [] });
    const originalRestore = useCases.restoreRoutine.bind(useCases);
    let failR3 = true;
    const restoreSpy = jest.spyOn(useCases, "restoreRoutine").mockImplementation(async (id) => {
      if (id === r3.id && failR3) {
        throw new DataSourceError();
      }
      return originalRestore(id);
    });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(3));

    await act(async () => result.current[1].startSelection(r1.id));
    await act(async () => result.current[1].toggleSelected(r3.id));
    await act(async () => result.current[1].requestDelete());
    await act(async () => result.current[1].confirmDelete());
    await waitFor(() => expect(result.current[0].visibleRoutines.map((r) => r.id)).toEqual([r2.id]));

    await act(async () => result.current[1].undoDelete());
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    await waitFor(() => expect(result.current[0].visibleRoutines.map((r) => r.id)).toEqual([r1.id, r2.id]));
    expect(result.current[0].lastDeleted?.id).toBe(r3.id);
    expect(result.current[0].deletedRoutinesNotice).toEqual({ count: 1, title: r3.title });

    failR3 = false;
    await act(async () => result.current[1].undoDelete());
    await waitFor(() => expect(result.current[0].lastDeleted).toBeNull());
    await waitFor(() => expect(result.current[0].visibleRoutines.map((r) => r.id)).toEqual([r1.id, r2.id, r3.id]));
    expect(restoreSpy).toHaveBeenCalledTimes(3);
  });

  it("#481: falha na restauração de rotina única mantém lastDeleted para nova tentativa", async () => {
    const { useCases } = createUseCases();
    const r1 = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const restoreSpy = jest.spyOn(useCases, "restoreRoutine").mockRejectedValueOnce(new DataSourceError());

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(1));

    await act(async () => result.current[1].deleteRoutine(r1.id));
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(0));
    expect(result.current[0].lastDeleted?.id).toBe(r1.id);

    await act(async () => result.current[1].undoDelete());
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(0));
    expect(result.current[0].lastDeleted?.id).toBe(r1.id);

    await act(async () => result.current[1].undoDelete());
    await waitFor(() => expect(result.current[0].lastDeleted).toBeNull());
    await waitFor(() => expect(result.current[0].visibleRoutines.map((r) => r.id)).toEqual([r1.id]));
    expect(restoreSpy).toHaveBeenCalledTimes(2);
  });

  it("#481: excluir outra rotina (inclusive mesmo ID) durante undoDelete em lote preserva o novo lastDeleted", async () => {
    const { useCases } = createUseCases();
    const r1 = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const r2 = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const r3 = await useCases.createRoutine({ title: "Física", days: [1], tasks: [] });

    let resolveRestoreR1: (() => void) | undefined;
    const originalRestore = useCases.restoreRoutine.bind(useCases);
    jest.spyOn(useCases, "restoreRoutine").mockImplementation(async (id) => {
      if (id === r1.id && !resolveRestoreR1) {
        await new Promise<void>((resolve) => {
          resolveRestoreR1 = resolve;
        });
      }
      return originalRestore(id);
    });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(3));

    await act(async () => result.current[1].startSelection(r1.id));
    await act(async () => result.current[1].toggleSelected(r2.id));
    await act(async () => result.current[1].requestDelete());
    await act(async () => result.current[1].confirmDelete());
    await waitFor(() => expect(result.current[0].visibleRoutines.map((r) => r.id)).toEqual([r3.id]));

    await act(async () => result.current[1].undoDelete());
    await waitFor(() => expect(resolveRestoreR1).toBeDefined());

    // Enquanto r1 e r2 estão restaurando, usuário exclui novamente r1 (mesmo ID)
    await act(async () => result.current[1].deleteRoutine(r1.id));
    expect(result.current[0].lastDeleted?.id).toBe(r1.id);

    await act(async () => {
      resolveRestoreR1?.();
    });
    await waitFor(() => expect(result.current[0].lastDeleted?.id).toBe(r1.id));
    expect(result.current[0].deletedRoutinesNotice).toEqual({ count: 1, title: r1.title });
  });
});

describe("useRoutinesViewModel (#467, lista como a de Tarefas)", () => {
  const ALL = [...PROTOTYPE_ROUTINES, PROTOTYPE_INACTIVE_ROUTINE];

  it("em Todos, separa hoje, outros dias e concluídas; os filtros valem só para hoje", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(ALL));
    expect(ids(result.current[0].visibleRoutines)).toEqual(["ing", "leitura"]);
    expect(ids(result.current[0].otherDaysRoutines)).toEqual(["fds"]);
    expect(ids(result.current[0].completedRoutines)).toEqual(["mat"]);
    expect(result.current[0].routineCount).toBe(4);

    await act(async () => result.current[1].selectFilter("completed"));
    expect(ids(result.current[0].visibleRoutines)).toEqual(["mat"]);
    expect(result.current[0].otherDaysRoutines).toEqual([]);
    expect(result.current[0].completedRoutines).toEqual([]);

    await act(async () => result.current[1].selectFilter("pending"));
    expect(ids(result.current[0].visibleRoutines)).toEqual(["ing", "leitura"]);
    await act(async () => result.current[1].setQuery("ing"));
    expect(ids(result.current[0].visibleRoutines)).toEqual(["ing"]);
  });

  it("a busca vale também para outros dias e para as concluídas", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(ALL));
    await act(async () => result.current[1].setQuery("mat"));
    expect(result.current[0].visibleRoutines).toEqual([]);
    expect(result.current[0].otherDaysRoutines).toEqual([]);
    expect(ids(result.current[0].completedRoutines)).toEqual(["mat"]);
  });

  it("a concluída nesta visita fica no lugar e vai para o grupo ao trocar de filtro", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(ALL));
    await act(async () => result.current[1].toggleDoneToday("ing"));
    expect(ids(result.current[0].visibleRoutines)).toEqual(["ing", "leitura"]);
    expect(result.current[0].visibleRoutines[0].doneToday).toBe(true);

    await act(async () => result.current[1].selectFilter("pending"));
    await act(async () => result.current[1].selectFilter("all"));
    expect(ids(result.current[0].visibleRoutines)).toEqual(["leitura"]);
    expect(ids(result.current[0].completedRoutines)).toEqual(["mat", "ing"]);
  });

  it("se reabrir uma concluída falhar, ela volta para o grupo", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    await useCases.completeOccurrence(routine.id);
    jest.spyOn(useCases, "reopenOccurrence").mockRejectedValue(new DataSourceError());
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(ids(result.current[0].completedRoutines)).toEqual([routine.id]));

    await act(async () => result.current[1].toggleDoneToday(routine.id));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(ids(result.current[0].completedRoutines)).toEqual([routine.id]);
    expect(result.current[0].visibleRoutines).toEqual([]);
  });

  it("uma reabertura antiga que falha depois não tira do lugar a conclusão mais nova", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    await useCases.completeOccurrence(routine.id);
    let failReopen: (error: Error) => void = () => undefined;
    jest.spyOn(useCases, "reopenOccurrence").mockImplementation(() => new Promise((_, reject) => (failReopen = reject)));
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(ids(result.current[0].completedRoutines)).toEqual([routine.id]));

    await act(async () => result.current[1].toggleDoneToday(routine.id));
    await act(async () => result.current[1].toggleDoneToday(routine.id));
    expect(ids(result.current[0].visibleRoutines)).toEqual([routine.id]);
    await act(async () => failReopen(new DataSourceError()));

    expect(ids(result.current[0].visibleRoutines)).toEqual([routine.id]);
    expect(result.current[0].visibleRoutines[0].doneToday).toBe(true);
    expect(result.current[0].completedRoutines).toEqual([]);
    expect(result.current[0].errorKey).toBeNull();
  });

  it("se a conclusão foi gravada e um passo seguinte falhou, a rotina continua riscada no lugar", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const complete = useCases.completeOccurrence.bind(useCases);
    jest.spyOn(useCases, "completeOccurrence").mockImplementation(async (id) => {
      await complete(id);
      throw new DataSourceError();
    });
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].toggleDoneToday(routine.id));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(result.current[0].visibleRoutines).toMatchObject([{ id: routine.id, doneToday: true }]);
    expect(result.current[0].completedRoutines).toEqual([]);
  });

  it("se a releitura depois da falha também falhar, a tela oferece tentar novamente", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    jest.spyOn(useCases, "completeOccurrence").mockRejectedValue(new DataSourceError());
    jest.spyOn(useCases, "listRoutines").mockRejectedValueOnce(new DataSourceError());

    await act(async () => result.current[1].toggleDoneToday(routine.id));
    expect(result.current[0].errorKey).toBe("error.load");
    await act(async () => result.current[1].reload());
    expect(result.current[0].errorKey).toBeNull();
    expect(result.current[0].visibleRoutines).toMatchObject([{ id: routine.id, doneToday: false }]);
  });

  it("#503: durante Tentar novamente, a releitura fica em andamento e o erro continua até o resultado", async () => {
    const { useCases } = createUseCases();
    const list = jest.spyOn(useCases, "listRoutines").mockRejectedValueOnce(new DataSourceError());
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));
    expect(result.current[0].reloading).toBe(false);

    let finish: (routines: Awaited<ReturnType<typeof useCases.listRoutines>>) => void = () => undefined;
    list.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    let retry: Promise<void> = Promise.resolve();
    await act(async () => {
      retry = result.current[1].reload();
    });
    expect(result.current[0].reloading).toBe(true);
    expect(result.current[0].errorKey).toBe("error.load");

    await act(async () => {
      finish([]);
      await retry;
    });
    expect(result.current[0].reloading).toBe(false);
    expect(result.current[0].errorKey).toBeNull();
  });

  it("tocar no filtro já escolhido não tira a concluída do lugar", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(ALL));
    await act(async () => result.current[1].toggleDoneToday("ing"));
    await act(async () => result.current[1].selectFilter("all"));
    expect(ids(result.current[0].visibleRoutines)).toEqual(["ing", "leitura"]);
    expect(ids(result.current[0].completedRoutines)).toEqual(["mat"]);
  });

  it("ao sair da aba, a concluída vai para o grupo sem nova leitura", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    useCases.dataVersion = () => "1";
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await act(async () => focusScreen());
    await act(async () => result.current[1].toggleDoneToday(routine.id));
    expect(ids(result.current[0].visibleRoutines)).toEqual([routine.id]);
    const list = jest.spyOn(useCases, "listRoutines");

    await act(async () => blurScreen());
    await act(async () => focusScreen());
    expect(result.current[0].visibleRoutines).toEqual([]);
    expect(ids(result.current[0].completedRoutines)).toEqual([routine.id]);
    expect(list).not.toHaveBeenCalled();
  });

  it("recolher Concluídas tira da seleção só as rotinas que ficam escondidas", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(ALL));
    await act(async () => result.current[1].toggleCompletedGroup());
    await act(async () => result.current[1].startSelection("ing"));
    await act(async () => result.current[1].toggleSelectAll());
    expect(result.current[0].selectedIds).toEqual(["ing", "leitura", "fds", "mat"]);

    await act(async () => result.current[1].toggleCompletedGroup());
    expect(result.current[0].selectedIds).toEqual(["ing", "leitura", "fds"]);
    await act(async () => result.current[1].requestDelete());
    expect(result.current[0].pendingDelete?.ids).toEqual(["ing", "leitura", "fds"]);
  });

  it("#511: se a reabertura falhar com o grupo recolhido, a rotina sai da seleção ao voltar para ele", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const other = await useCases.createRoutine({ title: "Leitura", days: [1], tasks: [] });
    await useCases.completeOccurrence(routine.id);
    let failReopen: (error: Error) => void = () => undefined;
    jest.spyOn(useCases, "reopenOccurrence").mockImplementation(() => new Promise((_, reject) => (failReopen = reject)));
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(ids(result.current[0].completedRoutines)).toEqual([routine.id]));

    await act(async () => result.current[1].toggleCompletedGroup());
    await act(async () => result.current[1].toggleDoneToday(routine.id));
    await act(async () => result.current[1].toggleCompletedGroup());
    await act(async () => result.current[1].startSelection(routine.id));
    await act(async () => result.current[1].toggleSelected(other.id));
    expect(result.current[0].selectedIds).toEqual([routine.id, other.id]);

    await act(async () => failReopen(new DataSourceError()));
    await waitFor(() => expect(ids(result.current[0].completedRoutines)).toEqual([routine.id]));
    expect(result.current[0].selectedIds).toEqual([other.id]);
    expect(result.current[0].selectionMode).toBe(true);
    await act(async () => result.current[1].requestDelete());
    expect(result.current[0].pendingDelete?.ids).toEqual([other.id]);
  });

  it("#511: na virada do dia, a rotina que deixa de ser de hoje sai da seleção em Pendentes", async () => {
    const { useCases, dayChange, setDay } = createUseCases();
    const mondayOnly = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const everyDay = await useCases.createRoutine({ title: "Leitura", days: [0, 1, 2, 3, 4, 5, 6], tasks: [] });
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await act(async () => result.current[1].selectFilter("pending"));
    await act(async () => result.current[1].startSelection(mondayOnly.id));
    await act(async () => result.current[1].toggleSelected(everyDay.id));

    setDay("2026-11-17");
    await act(async () => dayChange.emitDayChange(LocalDate.parse("2026-11-17")));
    await waitFor(() => expect(ids(result.current[0].visibleRoutines)).toEqual([everyDay.id]));
    expect(result.current[0].selectedIds).toEqual([everyDay.id]);
  });

  it("#511: a confirmação aberta perde a rotina que sai da vista e fecha se não sobrar nenhuma", async () => {
    const { useCases, dayChange, setDay } = createUseCases();
    const mondayOnly = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await act(async () => result.current[1].selectFilter("pending"));
    await act(async () => result.current[1].startSelection(mondayOnly.id));
    await act(async () => result.current[1].requestDelete());
    expect(result.current[0].pendingDelete?.ids).toEqual([mondayOnly.id]);

    setDay("2026-11-17");
    await act(async () => dayChange.emitDayChange(LocalDate.parse("2026-11-17")));
    await waitFor(() => expect(result.current[0].visibleRoutines).toEqual([]));
    expect(result.current[0].pendingDelete).toBeNull();
    expect(result.current[0].selectedIds).toEqual([]);
  });

  it("#511: se a reabertura e a releitura falharem, a rotina continua riscada no lugar depois de Tentar novamente", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await act(async () => result.current[1].toggleDoneToday(routine.id));
    await waitFor(() => expect(result.current[0].visibleRoutines).toMatchObject([{ id: routine.id, doneToday: true }]));

    jest.spyOn(useCases, "reopenOccurrence").mockRejectedValueOnce(new DataSourceError());
    jest.spyOn(useCases, "listRoutines").mockRejectedValueOnce(new DataSourceError());
    await act(async () => result.current[1].toggleDoneToday(routine.id));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));

    await act(async () => result.current[1].reload());
    expect(result.current[0].errorKey).toBeNull();
    expect(result.current[0].visibleRoutines).toMatchObject([{ id: routine.id, doneToday: true }]);
    expect(result.current[0].completedRoutines).toEqual([]);
  });

  it("Selecionar todas inclui outros dias e, com o grupo aberto, as concluídas", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(ALL));
    await act(async () => result.current[1].startSelection("ing"));
    await act(async () => result.current[1].toggleSelectAll());
    expect(result.current[0].selectedIds).toEqual(["ing", "leitura", "fds"]);
    expect(result.current[0].allSelected).toBe(true);
    await act(async () => result.current[1].toggleCompletedGroup());
    expect(result.current[0].allSelected).toBe(false);
    await act(async () => result.current[1].toggleSelectAll());
    expect(result.current[0].selectedIds).toEqual(["ing", "leitura", "fds", "mat"]);
  });

  it("voltar à aba só relê quando houve gravação, mudou o dia ou a leitura falhou", async () => {
    const { useCases, dayChange } = createUseCases();
    let version = 1;
    useCases.dataVersion = () => String(version);
    const list = jest.spyOn(useCases, "listRoutines");
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    const reads = list.mock.calls.length;

    await act(async () => focusScreen());
    expect(list).toHaveBeenCalledTimes(reads);
    version = 2;
    await act(async () => focusScreen());
    expect(list).toHaveBeenCalledTimes(reads + 1);
    await act(async () => dayChange.emitDayChange(LocalDate.parse("2026-11-17")));
    expect(list).toHaveBeenCalledTimes(reads + 2);

    list.mockRejectedValueOnce(new DataSourceError());
    await act(async () => result.current[1].reload());
    expect(result.current[0].errorKey).toBe("error.load");
    await act(async () => focusScreen());
    expect(result.current[0].errorKey).toBeNull();
  });

  it("#282: ao voltar do segundo plano com a aba na frente, relê se um widget gravou", async () => {
    const appState = captureAppState();
    try {
      const { useCases } = createUseCases();
      let version = 1;
      useCases.dataVersion = () => String(version);
      const list = jest.spyOn(useCases, "listRoutines");
      const { result } = await renderHook(() => useRoutinesViewModel(useCases));
      await waitFor(() => expect(result.current[0].loading).toBe(false));
      const reads = list.mock.calls.length;

      // Com a aba fora de foco, quem relê é o foco da aba.
      version = 2;
      await act(async () => appState.emit("active"));
      expect(list).toHaveBeenCalledTimes(reads);

      await act(async () => focusScreen());
      expect(list).toHaveBeenCalledTimes(reads + 1);

      // Sem gravação nova, voltar ao app não relê.
      await act(async () => appState.emit("active"));
      expect(list).toHaveBeenCalledTimes(reads + 1);

      // Algo foi gravado com o app em segundo plano.
      version = 3;
      await act(async () => appState.emit("active"));
      expect(list).toHaveBeenCalledTimes(reads + 2);
    } finally {
      appState.restore();
    }
  });

  it("o aviso de falha ao salvar sai ao voltar para a aba, mesmo sem gravação nova", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    useCases.dataVersion = () => "1";
    jest.spyOn(useCases, "completeOccurrence").mockRejectedValue(new DataSourceError());
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].toggleDoneToday(routine.id));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    await act(async () => focusScreen());
    await waitFor(() => expect(result.current[0].errorKey).toBeNull());
  });

  it("#497: ordena fixadas primeiro dentro de cada grupo, preservando a ordem relativa", async () => {
    const routines = [
      { ...PROTOTYPE_ROUTINES[1], id: "p1", title: "Pendente 1", activeToday: true, doneToday: false, pinned: false },
      { ...PROTOTYPE_ROUTINES[2], id: "p2", title: "Pendente 2", activeToday: true, doneToday: false, pinned: true },
      { ...PROTOTYPE_ROUTINES[1], id: "p3", title: "Pendente 3", activeToday: true, doneToday: false, pinned: true },
      { ...PROTOTYPE_INACTIVE_ROUTINE, id: "o1", title: "Outro 1", activeToday: false, doneToday: false, pinned: false },
      { ...PROTOTYPE_INACTIVE_ROUTINE, id: "o2", title: "Outro 2", activeToday: false, doneToday: false, pinned: true },
      { ...PROTOTYPE_ROUTINES[0], id: "c1", title: "Concluída 1", activeToday: true, doneToday: true, pinned: false },
      { ...PROTOTYPE_ROUTINES[0], id: "c2", title: "Concluída 2", activeToday: true, doneToday: true, pinned: true },
    ];
    const { result } = await renderHook(() => useRoutinesViewModel(routines));

    expect(ids(result.current[0].visibleRoutines)).toEqual(["p2", "p3", "p1"]);
    expect(ids(result.current[0].otherDaysRoutines)).toEqual(["o2", "o1"]);
    expect(ids(result.current[0].completedRoutines)).toEqual(["c2", "c1"]);

    await act(async () => result.current[1].selectFilter("completed"));
    expect(ids(result.current[0].visibleRoutines)).toEqual(["c2", "c1"]);
  });

  it("#497: togglePinned e togglePinSelected persistem via useCases, atualizam allSelectedPinned e tratam falha", async () => {
    const { useCases } = createUseCases();
    const first = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const second = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    expect(ids(result.current[0].visibleRoutines)).toEqual([first.id, second.id]);

    // Fixar a segunda move para o topo do grupo.
    await act(async () => result.current[1].togglePinned(second.id));
    await waitFor(() => expect(ids(result.current[0].visibleRoutines)).toEqual([second.id, first.id]));
    expect((await useCases.getRoutine(second.id))?.routine.pinned).toBe(true);

    // Seleção mista: allSelectedPinned é false; togglePinSelected fixa todas e encerra seleção.
    await act(async () => result.current[1].startSelection(first.id));
    await act(async () => result.current[1].toggleSelected(second.id));
    expect(result.current[0].allSelectedPinned).toBe(false);
    await act(async () => result.current[1].togglePinSelected());
    await waitFor(() => expect(result.current[0].visibleRoutines.every((item) => item.pinned)).toBe(true));
    expect(result.current[0].selectionMode).toBe(false);

    // Todas fixadas selecionadas: allSelectedPinned é true; togglePinSelected desafixa todas.
    await act(async () => result.current[1].startSelection(first.id));
    await act(async () => result.current[1].toggleSelected(second.id));
    expect(result.current[0].allSelectedPinned).toBe(true);
    await act(async () => result.current[1].togglePinSelected());
    await waitFor(() => expect(result.current[0].visibleRoutines.every((item) => !item.pinned)).toBe(true));

    // Falha ao salvar mostra error.save e recarrega o estado verdadeiro.
    jest.spyOn(useCases, "setPinned").mockRejectedValueOnce(new DataSourceError());
    await act(async () => result.current[1].togglePinned(second.id));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(result.current[0].visibleRoutines.find((item) => item.id === second.id)?.pinned).toBe(false);
  });

  it("#497: fixar uma rotina com reabertura pendente não descarta erro nem reconciliação da reabertura", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    await useCases.completeOccurrence(routine.id);

    let rejectReopen: ((error: Error) => void) | undefined;
    jest.spyOn(useCases, "reopenOccurrence").mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectReopen = reject;
        }),
    );

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(ids(result.current[0].completedRoutines)).toEqual([routine.id]));

    // Inicia reabertura (fica pendente) e fixa a mesma rotina enquanto a reabertura ainda não respondeu.
    await act(async () => result.current[1].toggleDoneToday(routine.id));
    await waitFor(() => expect(rejectReopen).toBeDefined());
    expect(ids(result.current[0].visibleRoutines)).toEqual([routine.id]);

    await act(async () => result.current[1].togglePinned(routine.id));
    await waitFor(() => expect((result.current[0].visibleRoutines[0] ?? result.current[0].completedRoutines[0])?.pinned).toBe(true));

    // A reabertura falha: o erro e a volta ao grupo Concluídas não podem ser descartados pela ação de fixar.
    await act(async () => {
      rejectReopen?.(new DataSourceError());
    });
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(result.current[0].visibleRoutines).toEqual([]);
    expect(ids(result.current[0].completedRoutines)).toEqual([routine.id]);
    expect(result.current[0].completedRoutines[0].pinned).toBe(true);
  });

  it("#497: togglePinSelected aguarda todas as gravações do lote antes de reconciliar falha parcial", async () => {
    const { useCases } = createUseCases();
    const first = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const second = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const originalSetPinned = useCases.setPinned.bind(useCases);

    let finishSecond: (() => void) | undefined;
    jest.spyOn(useCases, "setPinned").mockImplementation((id, pinned) => {
      if (id === first.id) {
        return Promise.reject(new DataSourceError());
      }
      return new Promise((resolve, reject) => {
        finishSecond = () => {
          originalSetPinned(id, pinned).then(resolve, reject);
        };
      });
    });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(2));

    await act(async () => result.current[1].startSelection(first.id));
    await act(async () => result.current[1].toggleSelected(second.id));
    await act(async () => result.current[1].togglePinSelected());
    await waitFor(() => expect(finishSecond).toBeDefined());

    // Enquanto a 2ª gravação ainda está em andamento, a reconciliação da falha da 1ª não disparou antes da hora.
    expect(result.current[0].errorKey).toBeNull();

    await act(async () => {
      finishSecond?.();
    });
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(result.current[0].visibleRoutines.find((item) => item.id === first.id)?.pinned).toBe(false);
    expect(result.current[0].visibleRoutines.find((item) => item.id === second.id)?.pinned).toBe(true);
  });

  it("#497: exclusão posterior invalida rejeição obsoleta no lote de fixação", async () => {
    const { useCases } = createUseCases();
    const first = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const second = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    const originalSetPinned = useCases.setPinned.bind(useCases);

    let finishSecond: (() => void) | undefined;
    jest.spyOn(useCases, "setPinned").mockImplementation((id, pinned) => {
      if (id === first.id) {
        return Promise.reject(new DataSourceError());
      }
      return new Promise((resolve, reject) => {
        finishSecond = () => {
          originalSetPinned(id, pinned).then(resolve, reject);
        };
      });
    });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(2));

    await act(async () => result.current[1].startSelection(first.id));
    await act(async () => result.current[1].toggleSelected(second.id));
    await act(async () => result.current[1].togglePinSelected());
    await waitFor(() => expect(finishSecond).toBeDefined());

    // O estudante exclui as duas rotinas antes da 2ª gravação terminar.
    await act(async () => result.current[1].requestDelete([first.id, second.id]));
    await act(async () => result.current[1].confirmDelete());
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(0));

    await act(async () => {
      finishSecond?.();
      await Promise.resolve();
    });
    expect(result.current[0].errorKey).toBeNull();
  });

  it("#497: exclusão de um alvo no lote mantém o erro do outro alvo ainda vigente", async () => {
    const { useCases } = createUseCases();
    const first = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const second = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });

    let rejectSecond: ((error: Error) => void) | undefined;
    jest.spyOn(useCases, "setPinned").mockImplementation((id) => {
      if (id === first.id) {
        return Promise.reject(new DataSourceError());
      }
      return new Promise((_resolve, reject) => {
        rejectSecond = reject;
      });
    });

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].visibleRoutines).toHaveLength(2));

    await act(async () => result.current[1].startSelection(first.id));
    await act(async () => result.current[1].toggleSelected(second.id));
    await act(async () => result.current[1].togglePinSelected());
    await waitFor(() => expect(rejectSecond).toBeDefined());

    // Apenas a 1ª rotina é excluída; a 2ª continua vigente e sua falha deve aparecer.
    await act(async () => result.current[1].deleteRoutine(first.id));
    await waitFor(() => expect(ids(result.current[0].visibleRoutines)).toEqual([second.id]));

    await act(async () => {
      rejectSecond?.(new DataSourceError());
    });
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(result.current[0].visibleRoutines.find((item) => item.id === second.id)?.pinned).toBe(false);
  });

  it("#496: duplicateRoutine cria cópia pendente no caso de uso e atualiza a lista", async () => {
    const { useCases } = createUseCases();
    const original = await useCases.createRoutine({
      title: "Matemática",
      description: "Treino diário",
      icon: "mathematics",
      days: [1, 2, 3, 4, 5],
      tasks: ["Revisar", "Resolver"],
    });
    await useCases.completeOccurrence(original.id);

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].duplicateRoutine(original.id));
    await waitFor(() => expect(result.current[0].duplicatedNotice).toBe("Matemática (cópia)"));
    expect(result.current[0].visibleRoutines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: "Matemática (cópia)",
          icon: "mathematics",
          days: [1, 2, 3, 4, 5],
          taskCount: 2,
          doneToday: false,
        }),
      ]),
    );
  });

  it("#496: duplicar com filtro Concluídas ativo define duplicatedNotice sem trocar o filtro e limpa ao dispensar ou excluir", async () => {
    const { useCases } = createUseCases();
    const original = await useCases.createRoutine({
      title: "Matemática",
      icon: "mathematics",
      days: [1, 2, 3, 4, 5],
      tasks: ["Revisar"],
    });
    await useCases.completeOccurrence(original.id);

    const { result } = await renderHook(() => useRoutinesViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].selectFilter("completed"));
    expect(result.current[0].filter).toBe("completed");

    await act(async () => result.current[1].duplicateRoutine(original.id));
    await waitFor(() => expect(result.current[0].duplicatedNotice).toBe("Matemática (cópia)"));
    expect(result.current[0].filter).toBe("completed");
    expect(result.current[0].inactiveNotice).toBeNull();

    await act(async () => result.current[1].dismissDuplicatedNotice());
    expect(result.current[0].duplicatedNotice).toBeNull();

    await act(async () => result.current[1].duplicateRoutine(original.id));
    await waitFor(() => expect(result.current[0].duplicatedNotice).toBe("Matemática (cópia)"));

    await act(async () => result.current[1].deleteRoutine(original.id));
    expect(result.current[0].duplicatedNotice).toBeNull();
    expect(result.current[0].lastDeleted?.id).toBe(original.id);
  });

  it("#496: em modo protótipo, duplicateRoutine duplica em memória com doneToday falso e define duplicatedNotice", async () => {
    const { result } = await renderHook(() => useRoutinesViewModel(PROTOTYPE_ROUTINES));
    await act(async () => result.current[1].selectFilter("completed"));
    await act(async () => result.current[1].duplicateRoutine("mat"));
    expect(result.current[0].filter).toBe("completed");
    expect(result.current[0].duplicatedNotice).toBe("Matemática (cópia)");

    await act(async () => result.current[1].selectFilter("all"));
    expect(result.current[0].visibleRoutines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: "Matemática (cópia)",
          taskCount: 3,
          doneToday: false,
        }),
      ]),
    );
  });

  it("#496: duplicar a mesma rotina duas vezes seguidas reinicia o prazo completo do aviso, inclusive no filtro Concluídas", async () => {
    jest.useFakeTimers();
    try {
      const original: Routine = {
        id: "routine-1",
        title: "Matemática",
        icon: "mathematics",
        days: [1, 2, 3, 4, 5],
        pinned: false,
        createdAt: "2026-11-16T08:00:00-03:00",
        updatedAt: "2026-11-16T08:00:00-03:00",
      };
      const items: RoutineOverview[] = [
        {
          routine: original,
          taskCount: 1,
          completedTaskCount: 1,
          activeToday: true,
          doneToday: true,
          occurrenceDate: "2026-11-16",
        },
      ];
      let copyCount = 0;
      const unexpected = async (): Promise<never> => {
        throw new Error("Unexpected IRoutineUseCases call");
      };
      const useCases: IRoutineUseCases = {
        listRoutines: async () => [...items],
        listCategories: async () => [],
        duplicateRoutine: async () => {
          copyCount += 1;
          const copy: Routine = {
            ...original,
            id: `routine-copy-${copyCount}`,
            title: "Matemática (cópia)",
          };
          items.push({
            routine: copy,
            taskCount: 1,
            completedTaskCount: 0,
            activeToday: true,
            doneToday: false,
            occurrenceDate: "2026-11-16",
          });
          return copy;
        },
        getRoutine: unexpected,
        createRoutine: unexpected,
        updateRoutine: unexpected,
        deleteRoutine: unexpected,
        restoreRoutine: unexpected,
        completeOccurrence: unexpected,
        reopenOccurrence: unexpected,
        toggleRoutineTask: unexpected,
        addRoutineTask: unexpected,
        moveRoutineTaskUp: unexpected,
        removeRoutineTask: unexpected,
        restoreRoutineTask: unexpected,
        setPinned: unexpected,
      };

      const { result } = await renderHook(() => useRoutinesViewModel(useCases));
      await act(async () => {
        await Promise.resolve();
      });
      expect(result.current[0].loading).toBe(false);

      await act(async () => result.current[1].selectFilter("completed"));
      expect(result.current[0].filter).toBe("completed");

      await act(async () => result.current[1].duplicateRoutine(original.id));
      expect(result.current[0].duplicatedNotice).toBe("Matemática (cópia)");

      // Avança quase todo o prazo do 1º aviso sem dispensá-lo e duplica a mesma rotina novamente.
      await act(async () => {
        jest.advanceTimersByTime(INACTIVE_NOTICE_MS - 100);
      });
      expect(result.current[0].duplicatedNotice).toBe("Matemática (cópia)");

      await act(async () => result.current[1].duplicateRoutine(original.id));
      expect(result.current[0].duplicatedNotice).toBe("Matemática (cópia)");
      expect(result.current[0].filter).toBe("completed");

      // Passando os 100 ms restantes do 1º prazo (e quase todo o 2º), o aviso continua visível.
      await act(async () => {
        jest.advanceTimersByTime(INACTIVE_NOTICE_MS - 1);
      });
      expect(result.current[0].duplicatedNotice).toBe("Matemática (cópia)");

      // Ao completar o prazo cheio da 2ª duplicação, o aviso expira.
      await act(async () => {
        jest.advanceTimersByTime(1);
      });
      expect(result.current[0].duplicatedNotice).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });
});
