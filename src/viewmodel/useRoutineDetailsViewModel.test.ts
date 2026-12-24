import { act, renderHook, waitFor } from "@testing-library/react-native";
import { BackHandler, Keyboard, Platform } from "react-native";
import { MemoryCategoryDataSource } from "@/infra/datasources/memoryCategoryDataSource";
import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryRoutineDataSource } from "@/infra/datasources/memoryRoutineDataSource";
import { MemoryTaskDataSource } from "@/infra/datasources/memoryTaskDataSource";
import { createCategoryFixture } from "@/model/__fixtures__/category.fixture";
import { LocalDate } from "@/model/entities/localDate";
import { DataSourceError, DayChangedError, RoutineTaskAddedError, RoutineTaskRemovalError, ValidationError } from "@/model/errors";
import type { IClockService } from "@/model/services/iClockService";
import { RoutineUseCases } from "@/usecase/routineUseCases";
import { PROTOTYPE_ROUTINE_DETAILS } from "@/view/__fixtures__/routines.fixture";
import { useRoutineDetailsViewModel } from "@/viewmodel/useRoutineDetailsViewModel";
import { UNDO_WINDOW_MS } from "@/viewmodel/undoWindow";
import { INACTIVE_NOTICE_MS } from "@/viewmodel/useRoutinesViewModel";
import { FakeDayChangeService } from "../../tests/fixtures/fakeDayChangeService";

// Navegação do Expo Router isolada: o foco é disparado pelo teste com `focusScreen()`.
const mockNavigate = jest.fn();
const mockSetParams = jest.fn();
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
}));
const mockRequestRoutineDeletion = jest.fn();
jest.mock("@/viewmodel/useRoutinesViewModel", () => ({
  ...jest.requireActual<typeof import("@/viewmodel/useRoutinesViewModel")>("@/viewmodel/useRoutinesViewModel"),
  requestRoutineDeletion: (...args: unknown[]) => mockRequestRoutineDeletion(...args),
}));
const focusScreen = () => mockFocusCallbacks.forEach((run) => run());

beforeEach(() => {
  mockParams = {};
  mockFocusCallbacks.clear();
});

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

describe("useRoutineDetailsViewModel (protótipo)", () => {
  it("F8: concluir tudo e desmarcar todos", async () => {
    const { result } = await renderHook(() => useRoutineDetailsViewModel(PROTOTYPE_ROUTINE_DETAILS));
    expect(result.current[0].completedCount).toBe(1);
    await act(async () => result.current[1].completeAll());
    expect(result.current[0].doneToday).toBe(true);
    expect(result.current[0].completedCount).toBe(3);
    await act(async () => result.current[1].undoAll());
    expect(result.current[0].doneToday).toBe(false);
    expect(result.current[0].completedCount).toBe(0);
  });

  it("concluir item a item não conclui a rotina (R3) e reordenar funciona", async () => {
    const { result } = await renderHook(() => useRoutineDetailsViewModel(PROTOTYPE_ROUTINE_DETAILS));
    await act(async () => result.current[1].toggleTask("b"));
    await act(async () => result.current[1].toggleTask("c"));
    expect(result.current[0].completedCount).toBe(3);
    expect(result.current[0].doneToday).toBe(false);
    await act(async () => result.current[1].moveTaskUp(2));
    expect(result.current[0].routine?.tasks.map((task) => task.id)).toEqual(["a", "c", "b"]);
  });

  it("pede confirmação antes de excluir", async () => {
    const { result } = await renderHook(() => useRoutineDetailsViewModel(PROTOTYPE_ROUTINE_DETAILS));
    await act(async () => result.current[1].requestDelete());
    expect(result.current[0].confirmDeleteVisible).toBe(true);
    await act(async () => result.current[1].cancelDelete());
    expect(result.current[0].confirmDeleteVisible).toBe(false);
  });

  it("sem rotina, fica indisponível", async () => {
    const { result } = await renderHook(() => useRoutineDetailsViewModel());
    expect(result.current[0].routine).toBeNull();
    expect(result.current[0].doneToday).toBe(false);
    expect(result.current[0].loading).toBe(false);
  });
});

describe("useRoutineDetailsViewModel (caso de uso)", () => {
  it("carrega pelo id, conclui, desmarca uma tarefa sem reabrir (R3) e desmarca todos (R4)", async () => {
    const { useCases, dailyActivity } = createUseCases();
    await useCases.createRoutine({ title: "Matemática", days: [1, 2, 3, 4, 5], tasks: ["Revisar", "Resolver"] });
    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine?.title).toBe("Matemática"));

    await act(async () => result.current[1].completeAll());
    await waitFor(async () => expect((await useCases.getRoutine("id-1"))?.doneToday).toBe(true));
    expect((await dailyActivity.listDays()).map(String)).toEqual(["2026-11-16"]);

    await act(async () => result.current[1].toggleTask("id-2"));
    await waitFor(() => expect(result.current[0].completedCount).toBe(1));
    expect(result.current[0].doneToday).toBe(true);

    await act(async () => result.current[1].undoAll());
    await waitFor(() => expect(result.current[0].doneToday).toBe(false));
    expect(result.current[0].completedCount).toBe(0);
    expect((await dailyActivity.listDays()).map(String)).toEqual(["2026-11-16"]);
  });

  it("id inexistente mostra a rotina indisponível", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useRoutineDetailsViewModel("nada", useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].routine).toBeNull();
  });

  it("falha ao salvar vira aviso e a tela volta ao que ficou salvo", async () => {
    const { useCases } = createUseCases();
    await useCases.createRoutine({ title: "Matemática", days: [1], tasks: ["Revisar"] });
    jest.spyOn(useCases, "completeOccurrence").mockRejectedValue(new DataSourceError());
    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine).not.toBeNull());

    await act(async () => result.current[1].completeAll());
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    await waitFor(() => expect(result.current[0].doneToday).toBe(false));
  });

  it("#503: se a releitura depois da falha ao salvar também falhar, mantém error.load e a nova tentativa", async () => {
    const { useCases } = createUseCases();
    await useCases.createRoutine({ title: "Matemática", days: [1], tasks: ["Revisar"] });
    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine).not.toBeNull());
    jest.spyOn(useCases, "toggleRoutineTask").mockRejectedValue(new DataSourceError());
    const getRoutine = jest.spyOn(useCases, "getRoutine").mockRejectedValue(new DataSourceError());

    await act(async () => result.current[1].toggleTask("id-2"));
    await waitFor(() => expect(getRoutine).toHaveBeenCalled());
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));

    // A nova tentativa relê o estado salvo e limpa o aviso.
    getRoutine.mockRestore();
    await act(async () => result.current[1].reload?.());
    await waitFor(() => expect(result.current[0].errorKey).toBeNull());
    expect(result.current[0].completedCount).toBe(0);
  });

  it("#468: ao abrir outra rotina, mostra o carregamento e nada da anterior até ela chegar", async () => {
    const { useCases } = createUseCases();
    await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const second = await useCases.createRoutine({ title: "Inglês", days: [2], tasks: [] });
    const { result, rerender } = await renderHook(({ id }: { id: string }) => useRoutineDetailsViewModel(id, useCases), {
      initialProps: { id: second.id },
    });
    await waitFor(() => expect(result.current[0].routine?.title).toBe("Inglês"));
    // Terça: fora do dia, o toque deixa um aviso; a confirmação de exclusão também fica aberta.
    await act(async () => result.current[1].completeAll());
    await act(async () => result.current[1].requestDelete());
    expect(result.current[0].inactiveNotice).not.toBeNull();

    const read = useCases.getRoutine.bind(useCases);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    jest.spyOn(useCases, "getRoutine").mockImplementation((id) => gate.then(() => read(id)));
    await rerender({ id: "id-1" });
    expect(result.current[0]).toMatchObject({
      routine: null,
      loading: true,
      errorKey: null,
      inactiveNotice: null,
      confirmDeleteVisible: false,
    });

    await act(async () => release());
    await waitFor(() => expect(result.current[0].routine?.title).toBe("Matemática"));
    expect(result.current[0].loading).toBe(false);
  });

  it("#468: a falha de uma ação da rotina anterior não traz os dados dela para a nova", async () => {
    const { useCases } = createUseCases();
    const first = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const second = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: [] });
    let fail: () => void = () => undefined;
    jest.spyOn(useCases, "completeOccurrence").mockReturnValue(
      new Promise((_resolve, reject) => {
        fail = () => reject(new DataSourceError());
      }),
    );
    const { result, rerender } = await renderHook(({ id }: { id: string }) => useRoutineDetailsViewModel(id, useCases), {
      initialProps: { id: first.id },
    });
    await waitFor(() => expect(result.current[0].routine?.title).toBe("Matemática"));
    await act(async () => result.current[1].completeAll());

    await rerender({ id: second.id });
    await waitFor(() => expect(result.current[0].routine?.title).toBe("Inglês"));
    await act(async () => fail());
    expect(result.current[0].routine?.title).toBe("Inglês");
    expect(result.current[0].errorKey).toBeNull();
  });

  it("issue #210: detalhe aberto na virada do dia desmarca as tarefas e atualiza o estado de hoje (R2)", async () => {
    const { useCases, dayChange, setDay } = createUseCases("2026-11-16"); // segunda
    await useCases.createRoutine({ title: "Matemática", days: [1, 2], tasks: ["Revisar", "Resolver"] });
    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine?.title).toBe("Matemática"));

    await act(async () => result.current[1].completeAll());
    await waitFor(() => expect(result.current[0].doneToday).toBe(true));
    expect(result.current[0].completedCount).toBe(2);

    // Virada para terça (2026-11-17) com o detalhe aberto: recomeça pendente com tarefas desmarcadas.
    setDay("2026-11-17");
    await act(async () => {
      dayChange.emitDayChange(LocalDate.parse("2026-11-17"));
    });

    await waitFor(() => expect(result.current[0].doneToday).toBe(false));
    expect(result.current[0].completedCount).toBe(0);
    expect(result.current[0].routine?.tasks.every((task) => !task.done)).toBe(true);
  });

  it("issue #213: carrega as categorias do DataSource no detalhe da rotina", async () => {
    const tasks = new MemoryTaskDataSource();
    const routines = new MemoryRoutineDataSource(tasks);
    const categories = new MemoryCategoryDataSource(tasks, routines);
    await categories.create(createCategoryFixture({ id: "cat-fis", name: "Física", icon: "rocket" }), "fisica");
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
    await useCases.createRoutine({ title: "Física", icon: "cat-fis", days: [1], tasks: [] });

    const { result } = await renderHook(() => useRoutineDetailsViewModel("r-1", useCases));
    await waitFor(() => expect(result.current[0].routine?.icon).toBe("cat-fis"));
    await waitFor(() => expect(result.current[0].categories?.some((cat) => cat.id === "cat-fis")).toBe(true));
  });
});

describe("useRoutineDetailsViewModel (navegação)", () => {
  it("carrega a rotina pelo id da rota", async () => {
    const { useCases } = createUseCases();
    await useCases.createRoutine({ title: "Matemática", days: [1, 2, 3, 4, 5], tasks: ["Revisar"] });
    mockParams = { id: "id-1" };
    const { result } = await renderHook(() => useRoutineDetailsViewModel(undefined, useCases));
    await waitFor(() => expect(result.current[0].routine?.title).toBe("Matemática"));
  });

  it("#402: aberta pela Início, o voltar leva de volta à Início", async () => {
    mockParams = { from: "home" };
    const { result } = await renderHook(() => useRoutineDetailsViewModel(PROTOTYPE_ROUTINE_DETAILS));
    result.current[1].handleBack();
    expect(mockNavigate).toHaveBeenLastCalledWith("/");
    // A edição leva a origem junto, para o detalhe ainda voltar à Início depois.
    result.current[1].handleEdit("r1");
    expect(mockNavigate).toHaveBeenLastCalledWith({ pathname: "/new-routine", params: { id: "r1", from: "home" } });
  });

  it("volta para a lista, abre a edição e devolve a exclusão para a lista", async () => {
    const { result } = await renderHook(() => useRoutineDetailsViewModel(PROTOTYPE_ROUTINE_DETAILS));
    result.current[1].handleBack();
    expect(mockNavigate).toHaveBeenLastCalledWith("/routines");
    result.current[1].handleEdit("r1");
    expect(mockNavigate).toHaveBeenLastCalledWith({ pathname: "/new-routine", params: { id: "r1" } });
    result.current[1].handleDeleted("r1");
    expect(mockNavigate).toHaveBeenLastCalledWith("/routines");
    expect(mockRequestRoutineDeletion).toHaveBeenCalledWith("r1");
  });

  it("recarrega quando a tela ganha foco", async () => {
    const { useCases } = createUseCases();
    await useCases.createRoutine({ title: "Matemática", days: [1, 2, 3, 4, 5], tasks: ["Revisar"] });
    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine?.doneToday).toBe(false));
    await useCases.completeOccurrence("id-1");
    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].routine?.doneToday).toBe(true));
  });

  it("issue #344: toggleTask, completeAll e undoAll fora do dia exibem aviso temporário sem alterar a rotina", async () => {
    jest.useFakeTimers();
    try {
      const inactiveRoutine = {
        ...PROTOTYPE_ROUTINE_DETAILS,
        activeToday: false,
        days: [5],
        nextActiveDay: { date: LocalDate.parse("2026-11-20"), weekday: 5 as const, daysAhead: 4 as const },
      };
      const { result } = await renderHook(() => useRoutineDetailsViewModel(inactiveRoutine));

      await act(async () => result.current[1].toggleTask("b"));
      expect(result.current[0].completedCount).toBe(1);
      expect(result.current[0].inactiveNotice).toMatchObject({ days: [5], nonce: 1 });

      await act(async () => result.current[1].completeAll());
      expect(result.current[0].doneToday).toBe(false);
      expect(result.current[0].inactiveNotice?.nonce).toBe(2);

      await act(async () => result.current[1].undoAll());
      expect(result.current[0].inactiveNotice?.nonce).toBe(3);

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
    await useCases.createRoutine({ title: "Matemática", days: [1, 3], tasks: ["Revisar"] });

    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine).not.toBeNull());

    // O dia vira para quinta (2026-11-19): o caso de uso lança ValidationError e o detalhe recarrega como inativo.
    setDay("2026-11-19");
    await act(async () => result.current[1].completeAll());
    await waitFor(() => expect(result.current[0].inactiveNotice).not.toBeNull());
    expect(result.current[0].inactiveNotice?.nextActiveDay?.weekday).toBe(1);
    expect(result.current[0].errorKey).toBeNull();
  });

  it("#505: marcar uma tarefa depois da virada, antes da releitura, não grava no dia novo e mostra o estado de hoje", async () => {
    const { useCases, setDay } = createUseCases("2026-11-16"); // segunda
    await useCases.createRoutine({ title: "Matemática", days: [0, 1, 2, 3, 4, 5, 6], tasks: ["Revisar"] });
    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine).not.toBeNull());
    const toggle = jest.spyOn(useCases, "toggleRoutineTask");

    setDay("2026-11-17");
    await act(async () => result.current[1].toggleTask("id-2"));
    expect(toggle).toHaveBeenCalledWith("id-1", "id-2", "2026-11-16");
    await expect(toggle.mock.results[0].value).rejects.toBeInstanceOf(DayChangedError);
    await waitFor(() => expect(result.current[0].routine?.occurrenceDate).toBe("2026-11-17"));
    expect(result.current[0].routine?.tasks[0].done).toBe(false);
    expect(result.current[0].errorKey).toBeNull();
    expect(result.current[0].inactiveNotice).toBeNull();
    expect((await useCases.getRoutine("id-1"))!.completedTaskCount).toBe(0);
  });

  it("issue #344: ValidationError com rotina ainda ativa (tarefa não encontrada) mantém error.save sem aviso de dia inativo", async () => {
    const { useCases } = createUseCases("2026-11-16");
    await useCases.createRoutine({ title: "Matemática", days: [1], tasks: ["Revisar"] });
    jest.spyOn(useCases, "toggleRoutineTask").mockRejectedValue(new ValidationError("Tarefa não encontrada nesta rotina."));

    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine).not.toBeNull());

    await act(async () => result.current[1].toggleTask("id-2"));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(result.current[0].inactiveNotice).toBeNull();
  });

  it("issue #344: recuperação antiga de ValidationError não sobrescreve sucesso mais recente", async () => {
    const { useCases } = createUseCases("2026-11-16");
    await useCases.createRoutine({ title: "Matemática", days: [1], tasks: ["Revisar"] });
    const initialDetails = await useCases.getRoutine("id-1");

    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine).not.toBeNull());

    let resolveStaleGet: ((value: typeof initialDetails) => void) | undefined;
    jest.spyOn(useCases, "toggleRoutineTask").mockRejectedValueOnce(new ValidationError("Tarefa não encontrada nesta rotina."));
    jest.spyOn(useCases, "getRoutine").mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveStaleGet = resolve;
        }),
    );

    // 1. Primeira ação falha e deixa a recuperação `getRoutine` pendente.
    await act(async () => result.current[1].toggleTask("id-2"));
    await waitFor(() => expect(resolveStaleGet).toBeDefined());

    // 2. Uma ação mais nova (`completeAll`) conclui com sucesso antes de a recuperação antiga voltar.
    await act(async () => result.current[1].completeAll());
    await waitFor(() => expect(result.current[0].doneToday).toBe(true));
    expect(result.current[0].errorKey).toBeNull();

    // 3. A recuperação antiga termina, mas não pode restabelecer `error.save` nem sobrescrever `doneToday`.
    await act(async () => {
      resolveStaleGet?.(initialDetails);
    });
    expect(result.current[0].doneToday).toBe(true);
    expect(result.current[0].errorKey).toBeNull();
    expect(result.current[0].inactiveNotice).toBeNull();
  });

  it("issue #344: preserva o aviso quando uma recarga por foco substitui a recuperação de ValidationError", async () => {
    const { useCases, setDay } = createUseCases("2026-11-16"); // segunda
    await useCases.createRoutine({ title: "Matemática", days: [1, 3], tasks: ["Revisar"] });

    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine).not.toBeNull());

    setDay("2026-11-19"); // quinta: rotina fica fora do dia
    const thursdayDetails = await useCases.getRoutine("id-1");
    let resolveFirstGet: ((value: typeof thursdayDetails) => void) | undefined;
    jest.spyOn(useCases, "getRoutine").mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirstGet = resolve;
        }),
    );

    // 1. completeAll recebe ValidationError e inicia a recuperação (pendente).
    await act(async () => result.current[1].completeAll());
    await waitFor(() => expect(resolveFirstGet).toBeDefined());

    // 2. Uma recarga concorrente (ex.: foco ou virada do dia) conclui antes.
    await act(async () => {
      await result.current[1].reload();
    });

    // 3. A recuperação antiga resolve e usa o resultado vigente para exibir `inactiveNotice`.
    await act(async () => {
      resolveFirstGet?.(thursdayDetails);
    });

    await waitFor(() => expect(result.current[0].inactiveNotice).not.toBeNull());
    expect(result.current[0].inactiveNotice?.nextActiveDay?.weekday).toBe(1);
    expect(result.current[0].errorKey).toBeNull();
  });

  it("issue #344: preserva a classificação de ValidationError mesmo se reload() iniciar antes da rejeição", async () => {
    const { useCases, setDay } = createUseCases("2026-11-16"); // segunda
    await useCases.createRoutine({ title: "Matemática", days: [1, 3], tasks: ["Revisar"] });

    const { result } = await renderHook(() => useRoutineDetailsViewModel("id-1", useCases));
    await waitFor(() => expect(result.current[0].routine).not.toBeNull());

    setDay("2026-11-19"); // quinta: rotina fica fora do dia
    let rejectComplete: ((error: Error) => void) | undefined;
    jest.spyOn(useCases, "completeOccurrence").mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectComplete = reject;
        }),
    );

    // 1. completeAll fica pendente.
    await act(async () => result.current[1].completeAll());
    await waitFor(() => expect(rejectComplete).toBeDefined());

    // 2. reload() inicia e incrementa latestRequest antes de completeAll rejeitar.
    await act(async () => {
      await result.current[1].reload();
    });

    // 3. completeAll rejeita com ValidationError: deve mostrar inactiveNotice, não error.save.
    await act(async () => {
      rejectComplete?.(new ValidationError("Esta rotina não é de hoje."));
    });

    await waitFor(() => expect(result.current[0].inactiveNotice).not.toBeNull());
    expect(result.current[0].inactiveNotice?.nextActiveDay?.weekday).toBe(1);
    expect(result.current[0].errorKey).toBeNull();
  });

  it("#466: no Android, hardwareBackPress fecha confirmação de exclusão aberta ou volta pela handleBack", async () => {
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, "OS", { configurable: true, value: "android" });
    const remove = jest.fn();
    const addSpy = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove });
    mockNavigate.mockClear();

    try {
      const { result } = await renderHook(() => useRoutineDetailsViewModel(PROTOTYPE_ROUTINE_DETAILS));
      await act(async () => {
        focusScreen();
      });

      await act(async () => result.current[1].requestDelete());
      expect(result.current[0].confirmDeleteVisible).toBe(true);
      await act(async () => {
        focusScreen();
      });

      const handlerWhenConfirmOpen = addSpy.mock.calls[addSpy.mock.calls.length - 1][1];
      await act(async () => {
        expect(handlerWhenConfirmOpen({} as never)).toBe(true);
      });
      expect(result.current[0].confirmDeleteVisible).toBe(false);
      expect(mockNavigate).not.toHaveBeenCalled();

      await act(async () => {
        focusScreen();
      });
      const handlerWhenClosed = addSpy.mock.calls[addSpy.mock.calls.length - 1][1];
      await act(async () => {
        expect(handlerWhenClosed({} as never)).toBe(true);
      });
      expect(mockNavigate).toHaveBeenCalledWith("/routines");
    } finally {
      Object.defineProperty(Platform, "OS", { configurable: true, value: originalOs });
      addSpy.mockRestore();
    }
  });
});

describe("useRoutineDetailsViewModel (#501, horário)", () => {
  it("mostra o horário da rotina e nada sem horário", async () => {
    const { useCases } = createUseCases();
    const timed = await useCases.createRoutine({ title: "Inglês", days: [1], startTime: "07:30", tasks: [] });
    const untimed = await useCases.createRoutine({ title: "Música", days: [1], tasks: [] });
    const view = await renderHook(({ id }: { id: string }) => useRoutineDetailsViewModel(id, useCases), {
      initialProps: { id: timed.id },
    });
    await waitFor(() => expect(view.result.current[0].routine?.timeLabel).toBe("07:30"));
    await view.rerender({ id: untimed.id });
    await waitFor(() => expect(view.result.current[0].routine?.id).toBe(untimed.id));
    expect(view.result.current[0].routine).not.toHaveProperty("timeLabel");
  });
});

describe("useRoutineDetailsViewModel (#504, adicionar tarefa)", () => {
  const setup = async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], tasks: ["Ler"] });
    const view = await renderHook(({ id }: { id: string }) => useRoutineDetailsViewModel(id, useCases), {
      initialProps: { id: routine.id },
    });
    await waitFor(() => expect(view.result.current[0].loading).toBe(false));
    const titles = () => view.result.current[0].routine?.tasks.map((task) => task.title);
    return { useCases, routine, titles, ...view };
  };

  it("grava no fim da rotina, avisa e deixa o campo pronto para a próxima, sem navegar", async () => {
    mockNavigate.mockClear();
    const { useCases, routine, titles, result } = await setup();
    expect(result.current[0].taskDraft).toBeNull();
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft(" Ouvir um podcast "));
    await act(async () => result.current[1].submitTaskDraft());

    await waitFor(() => expect(titles()).toEqual(["Ler", "Ouvir um podcast"]));
    expect(result.current[0].taskDraft).toBe("");
    expect(result.current[0].addedTaskTitle).toBe("Ouvir um podcast");
    expect((await useCases.getRoutine(routine.id))!.tasks).toHaveLength(2);
    expect(mockNavigate).not.toHaveBeenCalled();

    await act(async () => result.current[1].closeTaskDraft());
    expect(result.current[0].taskDraft).toBeNull();
  });

  it("texto vazio não grava, e um toque repetido não cria a tarefa duas vezes", async () => {
    const { useCases, titles, result } = await setup();
    const add = jest.spyOn(useCases, "addRoutineTask");
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("   "));
    await act(async () => result.current[1].submitTaskDraft());
    expect(add).not.toHaveBeenCalled();

    await act(async () => result.current[1].setTaskDraft("Escrever"));
    await act(async () => {
      result.current[1].submitTaskDraft();
      result.current[1].submitTaskDraft();
    });
    await waitFor(() => expect(titles()).toEqual(["Ler", "Escrever"]));
    expect(add).toHaveBeenCalledTimes(1);
  });

  it("numa falha, mostra o erro e mantém o texto; a nova tentativa grava", async () => {
    const { useCases, titles, result } = await setup();
    jest.spyOn(useCases, "addRoutineTask").mockRejectedValueOnce(new DataSourceError());
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("Escrever"));
    await act(async () => result.current[1].submitTaskDraft());
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(result.current[0].taskDraft).toBe("Escrever");
    expect(result.current[0].addedTaskTitle).toBeNull();

    await act(async () => result.current[1].submitTaskDraft());
    await waitFor(() => expect(titles()).toEqual(["Ler", "Escrever"]));
    expect(result.current[0].errorKey).toBeNull();
  });

  /** A inclusão grava, mas a leitura seguinte falha (#515). */
  const addThenFailRead = (useCases: RoutineUseCases) => {
    const add = useCases.addRoutineTask.bind(useCases);
    jest.spyOn(useCases, "addRoutineTask").mockImplementationOnce(async (...args) => {
      await add(...args);
      throw new RoutineTaskAddedError();
    });
  };

  it("#515: gravou e a leitura seguinte falhou: lê de novo, limpa o campo e não duplica num novo toque", async () => {
    const { useCases, routine, titles, result } = await setup();
    addThenFailRead(useCases);
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("Escrever"));
    await act(async () => result.current[1].submitTaskDraft());

    await waitFor(() => expect(titles()).toEqual(["Ler", "Escrever"]));
    expect(result.current[0].taskDraft).toBe("");
    expect(result.current[0].addedTaskTitle).toBe("Escrever");
    expect(result.current[0].errorKey).toBeNull();
    await act(async () => result.current[1].submitTaskDraft());
    expect((await useCases.getRoutine(routine.id))!.tasks).toHaveLength(2);
  });

  it("#515: se a nova leitura também falhar, o campo é limpo e a tela oferece tentar novamente", async () => {
    const { useCases, routine, titles, result } = await setup();
    addThenFailRead(useCases);
    jest.spyOn(useCases, "getRoutine").mockRejectedValueOnce(new DataSourceError()).mockRejectedValueOnce(new DataSourceError());
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("Escrever"));
    await act(async () => result.current[1].submitTaskDraft());

    await waitFor(() => expect(result.current[0].errorKey).toBe("error.load"));
    expect(result.current[0].taskDraft).toBe("");
    await act(async () => result.current[1].submitTaskDraft());
    expect((await useCases.getRoutine(routine.id))!.tasks).toHaveLength(2);
    await act(async () => result.current[1].reload());
    expect(titles()).toEqual(["Ler", "Escrever"]);
  });

  it("#515: a inclusão numa rotina aberta depois de outra relê só a rotina aberta", async () => {
    const { useCases, routine, result, rerender } = await setup();
    const other = await useCases.createRoutine({ title: "Música", days: [1], tasks: ["Tocar"] });
    const toggle = useCases.toggleRoutineTask.bind(useCases);
    let releaseFirst: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (releaseFirst = resolve));
    jest.spyOn(useCases, "toggleRoutineTask").mockImplementationOnce(async (...args) => {
      await gate;
      return toggle(...args);
    });
    const first = (await useCases.getRoutine(routine.id))!.tasks[0].task.id;
    await act(async () => result.current[1].toggleTask(first));

    await rerender({ id: other.id });
    await waitFor(() => expect(result.current[0].routine?.id).toBe(other.id));
    const releaseSecond = holdAdd(useCases);
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("Afinar"));
    await act(async () => result.current[1].submitTaskDraft());
    await act(async () => result.current[1].reload());
    await act(async () => releaseSecond());
    await act(async () => releaseFirst());

    await waitFor(() =>
      expect(result.current[0].routine?.tasks.map((task) => task.title)).toEqual(["Tocar", "Afinar"]),
    );
    expect(result.current[0].routine?.id).toBe(other.id);
  });

  it("duas tarefas com o mesmo nome geram duas confirmações distintas", async () => {
    const { titles, result } = await setup();
    await act(async () => result.current[1].openTaskDraft());
    for (const count of [1, 2]) {
      await act(async () => result.current[1].setTaskDraft("Revisar"));
      await act(async () => result.current[1].submitTaskDraft());
      await waitFor(() => expect(result.current[0].addedTaskCount).toBe(count));
      expect(result.current[0].addedTaskTitle).toBe("Revisar");
    }
    expect(titles()).toEqual(["Ler", "Revisar", "Revisar"]);
  });

  /** Segura a resposta da inclusão, que só é gravada quando o teste chama a função devolvida. */
  const holdAdd = (useCases: RoutineUseCases) => {
    const add = useCases.addRoutineTask.bind(useCases);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    jest.spyOn(useCases, "addRoutineTask").mockImplementationOnce(async (...args) => {
      await gate;
      return add(...args);
    });
    return () => release();
  };

  it("fechar e reabrir o campo durante a gravação não apaga o texto novo", async () => {
    const { useCases, titles, result } = await setup();
    const release = holdAdd(useCases);
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("Escrever"));
    await act(async () => result.current[1].submitTaskDraft());
    await act(async () => result.current[1].closeTaskDraft());
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("Escrever"));
    await act(async () => release());

    await waitFor(() => expect(titles()).toEqual(["Ler", "Escrever"]));
    expect(result.current[0].taskDraft).toBe("Escrever");
  });

  it("uma releitura durante a gravação não deixa a tarefa confirmada fora da lista", async () => {
    const { useCases, titles, result } = await setup();
    const release = holdAdd(useCases);
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("Escrever"));
    await act(async () => result.current[1].submitTaskDraft());
    await act(async () => result.current[1].reload());
    expect(titles()).toEqual(["Ler"]);
    await act(async () => release());

    await waitFor(() => expect(result.current[0].addedTaskTitle).toBe("Escrever"));
    await waitFor(() => expect(titles()).toEqual(["Ler", "Escrever"]));
  });

  it("marcar uma tarefa durante a gravação mantém a marcação e mostra a tarefa nova", async () => {
    const { useCases, routine, titles, result } = await setup();
    const release = holdAdd(useCases);
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("Escrever"));
    await act(async () => result.current[1].submitTaskDraft());
    const first = (await useCases.getRoutine(routine.id))!.tasks[0].task.id;
    await act(async () => result.current[1].toggleTask(first));
    await act(async () => release());

    await waitFor(() => expect(titles()).toEqual(["Ler", "Escrever"]));
    expect(result.current[0].routine?.tasks.map((task) => task.done)).toEqual([true, false]);
  });

  it("se outra rotina foi aberta durante a gravação, a tela continua na nova", async () => {
    const { useCases, result, rerender } = await setup();
    const other = await useCases.createRoutine({ title: "Música", days: [1], tasks: [] });
    const release = holdAdd(useCases);
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("Escrever"));
    await act(async () => result.current[1].submitTaskDraft());
    await rerender({ id: other.id });
    await waitFor(() => expect(result.current[0].routine?.id).toBe(other.id));
    await act(async () => release());
    expect(result.current[0].routine?.id).toBe(other.id);
  });

  it("o campo é da rotina em que foi aberto: ao abrir outra, ele não aparece", async () => {
    const { useCases, result, rerender } = await setup();
    const other = await useCases.createRoutine({ title: "Música", days: [1], tasks: [] });
    await act(async () => result.current[1].openTaskDraft());
    await act(async () => result.current[1].setTaskDraft("Escrever"));
    await rerender({ id: other.id });
    await waitFor(() => expect(result.current[0].routine?.id).toBe(other.id));
    expect(result.current[0].taskDraft).toBeNull();
  });

  it("no Android, o voltar fecha o campo antes de sair da tela", async () => {
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, "OS", { configurable: true, value: "android" });
    const addSpy = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove: jest.fn() });
    mockNavigate.mockClear();
    try {
      const { result } = await setup();
      await act(async () => result.current[1].openTaskDraft());
      await act(async () => focusScreen());
      const handler = addSpy.mock.calls[addSpy.mock.calls.length - 1][1];
      await act(async () => {
        expect(handler({} as never)).toBe(true);
      });
      expect(result.current[0].taskDraft).toBeNull();
      expect(mockNavigate).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(Platform, "OS", { configurable: true, value: originalOs });
      addSpy.mockRestore();
    }
  });
});

describe("useRoutineDetailsViewModel (#584, tirar uma tarefa)", () => {
  const setup = async (tasks = ["Revisar", "Resolver", "Anotar"]) => {
    const { useCases, dailyActivity } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1, 2, 3, 4, 5], tasks });
    const view = await renderHook(() => useRoutineDetailsViewModel(routine.id, useCases));
    await waitFor(() => expect(view.result.current[0].loading).toBe(false));
    const titles = () => view.result.current[0].routine?.tasks.map((task) => task.title);
    const idOf = (title: string) => view.result.current[0].routine!.tasks.find((task) => task.title === title)!.id;
    return { useCases, dailyActivity, routine, titles, idOf, ...view };
  };

  afterEach(() => {
    jest.useRealTimers();
  });

  it("tira só a tarefa escolhida, mantém as outras marcadas e avisa com Desfazer", async () => {
    const { useCases, routine, titles, idOf, result } = await setup();
    await act(async () => result.current[1].toggleTask(idOf("Revisar")));
    await waitFor(() => expect(result.current[0].completedCount).toBe(1));

    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].removedTaskNotice).toMatchObject({ title: "Resolver", emptied: false }));
    expect(titles()).toEqual(["Revisar", "Anotar"]);
    expect(result.current[0].completedCount).toBe(1);
    expect((await useCases.getRoutine(routine.id))!.tasks.map(({ task }) => task.title)).toEqual(["Revisar", "Anotar"]);
  });

  it("Desfazer devolve a tarefa à mesma posição, com a marcação de hoje", async () => {
    const { useCases, routine, titles, idOf, result } = await setup();
    await act(async () => result.current[1].toggleTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].completedCount).toBe(1));
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].removedTaskNotice).not.toBeNull());

    await act(async () => result.current[1].undoRemoveTask());
    await waitFor(() => expect(result.current[0].removedTaskNotice).toBeNull());
    await waitFor(() => expect(titles()).toEqual(["Revisar", "Resolver", "Anotar"]));
    expect(result.current[0].completedCount).toBe(1);
    const saved = (await useCases.getRoutine(routine.id))!;
    expect(saved.tasks.map(({ task, checkedToday }) => [task.title, checkedToday])).toEqual([
      ["Revisar", false],
      ["Resolver", true],
      ["Anotar", false],
    ]);
  });

  it("todas as que ficaram estão marcadas: sugere concluir, sem concluir nem mexer na sequência", async () => {
    const { dailyActivity, idOf, result } = await setup();
    await act(async () => result.current[1].toggleTask(idOf("Revisar")));
    await act(async () => result.current[1].toggleTask(idOf("Anotar")));
    await waitFor(() => expect(result.current[0].completedCount).toBe(2));
    expect(result.current[0].suggestCompleteRoutine).toBe(false);

    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].suggestCompleteRoutine).toBe(true));
    expect(result.current[0].doneToday).toBe(false);
    expect(await dailyActivity.listDays()).toEqual([]);
  });

  it("a última tarefa sai com aviso próprio, e a rotina continua sem tarefas", async () => {
    const { useCases, routine, idOf, result } = await setup(["Ler"]);
    await act(async () => result.current[1].removeTask(idOf("Ler")));
    await waitFor(() => expect(result.current[0].removedTaskNotice).toMatchObject({ title: "Ler", emptied: true }));
    expect(result.current[0].routine?.tasks).toEqual([]);
    expect(await useCases.getRoutine(routine.id)).not.toBeNull();
  });

  it("numa falha, mostra o erro, sem Desfazer, e a tarefa continua na lista", async () => {
    const { useCases, titles, idOf, result } = await setup();
    jest.spyOn(useCases, "removeRoutineTask").mockRejectedValueOnce(new DataSourceError());
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    await waitFor(() => expect(titles()).toEqual(["Revisar", "Resolver", "Anotar"]));
    expect(result.current[0].removedTaskNotice).toBeNull();
  });

  it("se a tarefa saiu e não voltou sozinha, o erro aparece com o Desfazer, que devolve a tarefa", async () => {
    const { useCases, titles, idOf, result } = await setup();
    const original = useCases.removeRoutineTask.bind(useCases);
    jest.spyOn(useCases, "removeRoutineTask").mockImplementationOnce(async (routineId, taskId) => {
      const { removed } = await original(routineId, taskId);
      throw new RoutineTaskRemovalError(removed);
    });
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    await waitFor(() => expect(result.current[0].removedTaskNotice?.title).toBe("Resolver"));
    await waitFor(() => expect(titles()).toEqual(["Revisar", "Anotar"]));

    await act(async () => result.current[1].undoRemoveTask());
    await waitFor(() => expect(titles()).toEqual(["Revisar", "Resolver", "Anotar"]));
  });

  it("o aviso some depois da janela do Desfazer, e o Desfazer deixa de valer", async () => {
    jest.useFakeTimers();
    const { titles, idOf, result } = await setup();
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].removedTaskNotice).not.toBeNull());
    await act(async () => jest.advanceTimersByTime(UNDO_WINDOW_MS));
    expect(result.current[0].removedTaskNotice).toBeNull();
    await act(async () => result.current[1].undoRemoveTask());
    expect(titles()).toEqual(["Revisar", "Anotar"]);
  });

  it("uma releitura durante a remoção não deixa a tarefa removida na lista", async () => {
    const { useCases, idOf, titles, result } = await setup();
    const original = useCases.removeRoutineTask.bind(useCases);
    let release: () => void = () => undefined;
    jest.spyOn(useCases, "removeRoutineTask").mockImplementationOnce(async (routineId, taskId) => {
      // A releitura por foco lê a lista antes da remoção e responde depois dela.
      await new Promise<void>((resolve) => (release = resolve));
      return original(routineId, taskId);
    });
    const getRoutine = useCases.getRoutine.bind(useCases);
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    const stale = await getRoutine(result.current[0].routine!.id);
    jest.spyOn(useCases, "getRoutine").mockResolvedValueOnce(stale);
    await act(async () => focusScreen());
    await act(async () => release());
    await waitFor(() => expect(titles()).toEqual(["Revisar", "Anotar"]));
  });

  it("se o Desfazer falhar, o aviso continua e uma nova tentativa devolve a tarefa; toques repetidos gravam uma vez", async () => {
    const { useCases, titles, idOf, result } = await setup();
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].removedTaskNotice).not.toBeNull());
    const restore = jest.spyOn(useCases, "restoreRoutineTask").mockRejectedValueOnce(new DataSourceError());

    await act(async () => {
      result.current[1].undoRemoveTask();
      result.current[1].undoRemoveTask();
    });
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(restore).toHaveBeenCalledTimes(1);
    expect(titles()).toEqual(["Revisar", "Anotar"]);
    expect(result.current[0].removedTaskNotice?.title).toBe("Resolver");

    await act(async () => result.current[1].undoRemoveTask());
    await waitFor(() => expect(titles()).toEqual(["Revisar", "Resolver", "Anotar"]));
    expect(result.current[0].removedTaskNotice).toBeNull();
    expect(restore).toHaveBeenCalledTimes(2);
  });

  it("depois de Desmarcar todos, o Desfazer devolve a tarefa desmarcada (R4)", async () => {
    const { useCases, routine, titles, idOf, result } = await setup();
    await act(async () => result.current[1].completeAll());
    await waitFor(() => expect(result.current[0].doneToday).toBe(true));
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].removedTaskNotice).not.toBeNull());
    await act(async () => result.current[1].undoAll());
    await waitFor(() => expect(result.current[0].doneToday).toBe(false));

    await act(async () => result.current[1].undoRemoveTask());
    await waitFor(() => expect(titles()).toEqual(["Revisar", "Resolver", "Anotar"]));
    const saved = (await useCases.getRoutine(routine.id))!;
    expect(saved.tasks.filter(({ checkedToday }) => checkedToday)).toEqual([]);
    expect(result.current[0].completedCount).toBe(0);
  });

  it("enquanto uma tarefa sai, reordenar espera na fila e vale depois da remoção", async () => {
    const { useCases, idOf, titles, result } = await setup();
    let release: () => void = () => undefined;
    const original = useCases.removeRoutineTask.bind(useCases);
    jest.spyOn(useCases, "removeRoutineTask").mockImplementationOnce(async (routineId, taskId) => {
      await new Promise<void>((resolve) => (release = resolve));
      return original(routineId, taskId);
    });
    const move = jest.spyOn(useCases, "moveRoutineTaskUp");
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    // Na tela, "Anotar" já é a segunda: subir ela vale para a lista sem "Resolver", depois que a remoção grava.
    await act(async () => result.current[1].moveTaskUp(1));
    expect(move).not.toHaveBeenCalled();
    await act(async () => release());
    await waitFor(() => expect(move).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(titles()).toEqual(["Anotar", "Revisar"]));
    const saved = (await useCases.getRoutine(result.current[0].routine!.id))!.tasks.map(({ task }) => task.title);
    expect(saved).toEqual(["Anotar", "Revisar"]);
  });

  it("o prazo não apaga o Desfazer que está gravando; numa falha, abre uma janela nova", async () => {
    jest.useFakeTimers();
    const { useCases, titles, idOf, result } = await setup();
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].removedTaskNotice).not.toBeNull());
    let fail: (error: Error) => void = () => undefined;
    jest
      .spyOn(useCases, "restoreRoutineTask")
      .mockImplementationOnce(() => new Promise((_resolve, reject) => (fail = reject)));

    await act(async () => jest.advanceTimersByTime(UNDO_WINDOW_MS - 100));
    await act(async () => result.current[1].undoRemoveTask());
    await act(async () => jest.advanceTimersByTime(200));
    expect(result.current[0].removedTaskNotice?.title).toBe("Resolver");

    await act(async () => fail(new DataSourceError()));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    expect(result.current[0].removedTaskNotice?.title).toBe("Resolver");
    await act(async () => jest.advanceTimersByTime(UNDO_WINDOW_MS - 100));
    expect(result.current[0].removedTaskNotice).not.toBeNull();

    await act(async () => result.current[1].undoRemoveTask());
    await waitFor(() => expect(titles()).toEqual(["Revisar", "Resolver", "Anotar"]));
    expect(result.current[0].removedTaskNotice).toBeNull();
  });

  it("Desfazer tocado durante uma reordenação espera ela terminar e devolve a tarefa no lugar certo", async () => {
    const { useCases, routine, titles, idOf, result } = await setup();
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].removedTaskNotice).not.toBeNull());
    let release: () => void = () => undefined;
    const move = useCases.moveRoutineTaskUp.bind(useCases);
    jest.spyOn(useCases, "moveRoutineTaskUp").mockImplementationOnce(async (routineId, index) => {
      await new Promise<void>((resolve) => (release = resolve));
      return move(routineId, index);
    });
    const restore = jest.spyOn(useCases, "restoreRoutineTask");
    await act(async () => result.current[1].moveTaskUp(1));
    await act(async () => result.current[1].undoRemoveTask());
    expect(restore).not.toHaveBeenCalled();

    await act(async () => release());
    await waitFor(() => expect(result.current[0].removedTaskNotice).toBeNull());
    const saved = (await useCases.getRoutine(routine.id))!.tasks.map(({ task }) => [task.title, task.position]);
    expect(saved).toEqual([
      ["Anotar", 0],
      ["Resolver", 1],
      ["Revisar", 2],
    ]);
    await waitFor(() => expect(titles()).toEqual(["Anotar", "Resolver", "Revisar"]));
  });

  it("Desmarcar todos tocado com o Desfazer gravando também desmarca a tarefa devolvida (R4)", async () => {
    const { useCases, routine, titles, idOf, result } = await setup();
    await act(async () => result.current[1].completeAll());
    await waitFor(() => expect(result.current[0].doneToday).toBe(true));
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].removedTaskNotice).not.toBeNull());
    await act(async () => {
      result.current[1].undoRemoveTask();
      result.current[1].undoAll();
    });
    await waitFor(() => expect(titles()).toEqual(["Revisar", "Resolver", "Anotar"]));
    await waitFor(() => expect(result.current[0].doneToday).toBe(false));
    const saved = (await useCases.getRoutine(routine.id))!;
    expect(saved.tasks.filter(({ checkedToday }) => checkedToday)).toEqual([]);
  });

  it("se Desmarcar todos falhar, o Desfazer ainda devolve a tarefa marcada", async () => {
    const { useCases, routine, titles, idOf, result } = await setup();
    await act(async () => result.current[1].completeAll());
    await waitFor(() => expect(result.current[0].doneToday).toBe(true));
    await act(async () => result.current[1].removeTask(idOf("Resolver")));
    await waitFor(() => expect(result.current[0].removedTaskNotice).not.toBeNull());
    jest.spyOn(useCases, "reopenOccurrence").mockRejectedValueOnce(new DataSourceError());
    await act(async () => result.current[1].undoAll());
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.save"));
    await waitFor(() => expect(result.current[0].doneToday).toBe(true));

    await act(async () => result.current[1].undoRemoveTask());
    await waitFor(() => expect(titles()).toEqual(["Revisar", "Resolver", "Anotar"]));
    const saved = (await useCases.getRoutine(routine.id))!;
    expect(saved.tasks.map(({ checkedToday }) => checkedToday)).toEqual([true, true, true]);
  });

  it("no protótipo, tira e devolve só na tela", async () => {
    const { result } = await renderHook(() => useRoutineDetailsViewModel(PROTOTYPE_ROUTINE_DETAILS));
    const [first] = PROTOTYPE_ROUTINE_DETAILS.tasks;
    await act(async () => result.current[1].removeTask(first.id));
    expect(result.current[0].routine?.tasks.some((task) => task.id === first.id)).toBe(false);
    expect(result.current[0].removedTaskNotice?.title).toBe(first.title);
    await act(async () => result.current[1].undoRemoveTask());
    expect(result.current[0].routine?.tasks[0].id).toBe(first.id);
  });
});

describe("useRoutineDetailsViewModel (#494, sugestão de concluir rotina)", () => {
  it("sugere concluir ao marcar a última tarefa sem concluir automaticamente (R3) e some ao desmarcar ou concluir", async () => {
    const { useCases, dailyActivity } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: ["Ler", "Praticar"] });
    const { result } = await renderHook(() => useRoutineDetailsViewModel(routine.id, useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    expect(result.current[0].suggestCompleteRoutine).toBe(false);
    const [first, second] = result.current[0].routine!.tasks;

    await act(async () => result.current[1].toggleTask(first.id));
    await waitFor(() => expect(result.current[0].completedCount).toBe(1));
    expect(result.current[0].suggestCompleteRoutine).toBe(false);

    await act(async () => result.current[1].toggleTask(second.id));
    await waitFor(() => expect(result.current[0].completedCount).toBe(2));
    expect(result.current[0].suggestCompleteRoutine).toBe(true);
    // R3: marcar todas as tarefas não conclui a rotina nem registra o dia na sequência.
    expect(result.current[0].doneToday).toBe(false);
    expect(await dailyActivity.listDays()).toEqual([]);

    // Desmarcar uma tarefa oculta a sugestão.
    await act(async () => result.current[1].toggleTask(first.id));
    await waitFor(() => expect(result.current[0].completedCount).toBe(1));
    expect(result.current[0].suggestCompleteRoutine).toBe(false);

    // Marcar novamente reexibe a sugestão; concluir a rotina oculta a sugestão e registra o dia.
    await act(async () => result.current[1].toggleTask(first.id));
    await waitFor(() => expect(result.current[0].suggestCompleteRoutine).toBe(true));

    await act(async () => result.current[1].completeAll());
    await waitFor(() => expect(result.current[0].doneToday).toBe(true));
    expect(result.current[0].suggestCompleteRoutine).toBe(false);
    expect((await dailyActivity.listDays()).map(String)).toEqual(["2026-11-16"]);
  });

  it("não sugere concluir para rotina sem tarefas ou fora do dia", async () => {
    const { result: emptyResult } = await renderHook(() =>
      useRoutineDetailsViewModel({ ...PROTOTYPE_ROUTINE_DETAILS, tasks: [], activeToday: true, doneToday: false }),
    );
    expect(emptyResult.current[0].suggestCompleteRoutine).toBe(false);

    const { result: inactiveResult } = await renderHook(() =>
      useRoutineDetailsViewModel({
        ...PROTOTYPE_ROUTINE_DETAILS,
        tasks: PROTOTYPE_ROUTINE_DETAILS.tasks.map((task) => ({ ...task, done: true })),
        activeToday: false,
        doneToday: false,
      }),
    );
    expect(inactiveResult.current[0].suggestCompleteRoutine).toBe(false);
  });

  it("#498: expõe week e atualiza otimisticamente o dia de hoje em completeAll e undoAll", async () => {
    const { useCases, setDay } = createUseCases("2026-11-16"); // segunda
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1, 2, 3, 4, 5], tasks: ["Ler"] });
    await useCases.completeOccurrence(routine.id);

    setDay("2026-11-18"); // quarta
    const originalComplete = useCases.completeOccurrence.bind(useCases);
    const originalReopen = useCases.reopenOccurrence.bind(useCases);
    let releaseComplete: (() => void) | undefined;
    let releaseReopen: (() => void) | undefined;
    jest.spyOn(useCases, "completeOccurrence").mockImplementationOnce(
      (id) =>
        new Promise((resolve, reject) => {
          releaseComplete = () => {
            originalComplete(id).then(resolve, reject);
          };
        }),
    );
    jest.spyOn(useCases, "reopenOccurrence").mockImplementationOnce(
      (id) =>
        new Promise((resolve, reject) => {
          releaseReopen = () => {
            originalReopen(id).then(resolve, reject);
          };
        }),
    );

    const { result } = await renderHook(() => useRoutineDetailsViewModel(routine.id, useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    expect(result.current[0].week).toHaveLength(7);
    expect(result.current[0].week[0].completed).toBe(true);
    expect(result.current[0].week[2].isToday).toBe(true);
    expect(result.current[0].week[2].completed).toBe(false);

    // Atualização otimista antes de `completeOccurrence` resolver.
    await act(async () => result.current[1].completeAll());
    expect(releaseComplete).toBeDefined();
    expect(result.current[0].doneToday).toBe(true);
    expect(result.current[0].week[2].completed).toBe(true);

    await act(async () => {
      releaseComplete?.();
    });
    await waitFor(() => expect(result.current[0].doneToday).toBe(true));
    expect(result.current[0].week[2].completed).toBe(true);

    // Atualização otimista antes de `reopenOccurrence` resolver.
    await act(async () => result.current[1].undoAll());
    expect(releaseReopen).toBeDefined();
    expect(result.current[0].doneToday).toBe(false);
    expect(result.current[0].week[2].completed).toBe(false);

    await act(async () => {
      releaseReopen?.();
    });
    await waitFor(() => expect(result.current[0].doneToday).toBe(false));
    expect(result.current[0].week[2].completed).toBe(false);
  });
});

describe("useRoutineDetailsViewModel (#583, teclado)", () => {
  it("indica o teclado aberto entre keyboardDidShow e keyboardDidHide e remove os ouvintes ao desmontar", async () => {
    const listeners = new Map<string, () => void>();
    const remove = jest.fn();
    const addSpy = jest.spyOn(Keyboard, "addListener").mockImplementation(((event: string, listener: () => void) => {
      listeners.set(event, listener);
      return { remove };
    }) as unknown as typeof Keyboard.addListener);
    try {
      const { result, unmount } = await renderHook(() => useRoutineDetailsViewModel(PROTOTYPE_ROUTINE_DETAILS));
      expect(result.current[0].keyboardVisible).toBe(false);

      await act(() => listeners.get("keyboardDidShow")?.());
      expect(result.current[0].keyboardVisible).toBe(true);

      await act(() => listeners.get("keyboardDidHide")?.());
      expect(result.current[0].keyboardVisible).toBe(false);

      await unmount();
      expect(remove).toHaveBeenCalledTimes(2);
    } finally {
      addSpy.mockRestore();
    }
  });
});
