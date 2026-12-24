import { act, renderHook, waitFor } from "@testing-library/react-native";
import { BackHandler, Platform } from "react-native";
import { MemoryCategoryDataSource } from "@/infra/datasources/memoryCategoryDataSource";
import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryRoutineDataSource } from "@/infra/datasources/memoryRoutineDataSource";
import { MemoryTaskDataSource } from "@/infra/datasources/memoryTaskDataSource";
import { createCategoryFixture } from "@/model/__fixtures__/category.fixture";
import { LocalDate } from "@/model/entities/localDate";
import { DataSourceError } from "@/model/errors";
import type { IClockService } from "@/model/services/iClockService";
import type { IRoutineUseCases } from "@/usecase/iRoutineUseCases";
import { RoutineUseCases } from "@/usecase/routineUseCases";
import { useNewRoutineViewModel } from "@/viewmodel/useNewRoutineViewModel";

// Navegação do Expo Router isolada.
import { FakeNotificationService } from "../../tests/fixtures/fakeNotificationService";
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
const focusScreen = () => mockFocusCallbacks.forEach((run) => run());

beforeEach(() => {
  mockParams = {};
  mockFocusCallbacks.clear();
});

/** Segunda-feira: a rotina de Seg a Sex é de hoje. */
const monday: IClockService = {
  now: () => "2026-11-16T08:00:00-03:00",
  todayLocal: () => LocalDate.parse("2026-11-16"),
};

/** Caso de uso real sobre DataSources em memória (Fake), sem banco e sem o container. */
const createUseCases = () => {
  const tasks = new MemoryTaskDataSource();
  const routines = new MemoryRoutineDataSource(tasks);
  const dailyActivity = new MemoryDailyActivityDataSource();
  let seq = 0;
  const useCases = new RoutineUseCases(routines, tasks, dailyActivity, monday, () => `id-${++seq}`);
  return { useCases, dailyActivity };
};

describe("useNewRoutineViewModel", () => {
  it("ODS 1.4: atalho troca os dias, sugestão não repete passo e a descrição abre pelo botão", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));

    await act(async () => result.current[1].setDays([6, 0]));
    expect(result.current[0].days).toEqual([0, 6]);
    await act(async () => result.current[1].setDays([1, 2, 3, 4, 5]));
    expect(result.current[0].days).toEqual([1, 2, 3, 4, 5]);

    await act(async () => result.current[1].addSuggestedTask("Fazer exercícios"));
    await act(async () => result.current[1].addSuggestedTask("Fazer exercícios"));
    expect(result.current[0].tasks).toEqual(["Fazer exercícios"]);

    expect(result.current[0].descriptionOpen).toBe(false);
    await act(async () => result.current[1].openDescription());
    expect(result.current[0].descriptionOpen).toBe(true);
    await act(async () => result.current[1].reset());
    expect(result.current[0].descriptionOpen).toBe(false);
    await act(async () => result.current[1].setDescription("Cap. 2"));
    expect(result.current[0].descriptionOpen).toBe(true);
  });

  it("RF-0007 e RF-0012: exige nome e pelo menos um dia sem chamar o caso de uso nem perder o que foi digitado", async () => {
    const { useCases } = createUseCases();
    const create = jest.spyOn(useCases, "createRoutine");
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].setDescription("Estudos diários"));
    await act(async () => result.current[1].submit());

    expect(result.current[0].nameError).toBe(true);
    expect(result.current[0].rejectedSubmits).toBe(1);
    expect(result.current[0].daysError).toBe(true);
    expect(result.current[0].description).toBe("Estudos diários");
    expect(create).not.toHaveBeenCalled();
  });

  it("cria a rotina com as tarefas na ordem escolhida", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].setName("Matemática"));
    await act(async () => result.current[1].toggleDay(3));
    await act(async () => result.current[1].toggleDay(1));
    expect(result.current[0].days).toEqual([1, 3]);
    for (const title of ["Revisar", "Resolver", "   "]) {
      await act(async () => result.current[1].setDraft(title));
      await act(async () => result.current[1].addTask());
    }
    await act(async () => result.current[1].moveTaskUp(1));
    expect(result.current[0].tasks).toEqual(["Resolver", "Revisar"]);

    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));
    const details = await useCases.getRoutine("id-1");
    expect(details?.routine.days).toEqual([1, 3]);
    expect(details?.tasks.map((item) => item.task.title)).toEqual(["Resolver", "Revisar"]);
  });

  it("#501: escolhe o horário na grade (hora e depois minutos) e salva com a rotina", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].setName("Inglês"));
    await act(async () => result.current[1].toggleDay(1));
    expect(result.current[0].startTime).toBeNull();

    await act(async () => result.current[1].openTimePicker());
    expect(result.current[0].timePicker).toEqual({ hour: null });
    await act(async () => result.current[1].pickHour(7));
    await act(async () => result.current[1].backToHours());
    expect(result.current[0].timePicker).toEqual({ hour: null });
    await act(async () => result.current[1].pickHour(7));
    await act(async () => result.current[1].pickQuarter(30));
    expect(result.current[0].timePicker).toBeNull();
    expect(result.current[0].startTime).toBe("07:30");

    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));
    expect((await useCases.getRoutine("id-1"))?.routine.startTime).toBe("07:30");
  });

  it("#501: o primeiro horário liga o lembrete, trocar o horário mantém a escolha e Sem horário desliga", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    expect(result.current[0].reminder).toBe(false);
    await act(async () => result.current[1].toggleReminder());
    expect(result.current[0].reminder).toBe(false);

    await act(async () => result.current[1].openTimePicker());
    await act(async () => result.current[1].pickHour(19));
    await act(async () => result.current[1].pickQuarter(0));
    expect(result.current[0].reminder).toBe(true);

    await act(async () => result.current[1].toggleReminder());
    await act(async () => result.current[1].openTimePicker());
    await act(async () => result.current[1].pickHour(20));
    await act(async () => result.current[1].pickQuarter(15));
    expect(result.current[0].reminder).toBe(false);

    await act(async () => result.current[1].toggleReminder());
    await act(async () => result.current[1].clearTime());
    expect(result.current[0].reminder).toBe(false);
  });

  it("#501: salva com lembrete mesmo sem permissão e o aviso de sucesso explica como ativar", async () => {
    const tasks = new MemoryTaskDataSource();
    const routines = new MemoryRoutineDataSource(tasks);
    const notifications = new FakeNotificationService("undetermined", "denied");
    const useCases = new RoutineUseCases(
      routines,
      tasks,
      new MemoryDailyActivityDataSource(),
      monday,
      () => "r-1",
      undefined,
      undefined,
      undefined,
      undefined,
      notifications,
    );
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].setName("Inglês"));
    await act(async () => result.current[1].toggleDay(1));
    await act(async () => result.current[1].openTimePicker());
    await act(async () => result.current[1].pickHour(19));
    await act(async () => result.current[1].pickQuarter(0));
    await act(async () => result.current[1].submit());

    await waitFor(() => expect(result.current[0].created).toBe(true));
    expect(result.current[0].reminderPermissionNotice).toBe(
      "Rotina salva! Para receber o lembrete no horário dela, ative as notificações nas configurações do aparelho.",
    );
    expect((await useCases.getRoutine("r-1"))?.routine).toMatchObject({ startTime: "19:00", reminder: true });
    expect(await notifications.listScheduled()).toEqual([]);
  });

  it("#501: com a permissão concedida no salvar, agenda o lembrete e não mostra aviso", async () => {
    const tasks = new MemoryTaskDataSource();
    const routines = new MemoryRoutineDataSource(tasks);
    const notifications = new FakeNotificationService("undetermined", "granted");
    const useCases = new RoutineUseCases(
      routines,
      tasks,
      new MemoryDailyActivityDataSource(),
      monday,
      () => "r-1",
      undefined,
      undefined,
      undefined,
      undefined,
      notifications,
    );
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].setName("Inglês"));
    await act(async () => result.current[1].toggleDay(1));
    await act(async () => result.current[1].openTimePicker());
    await act(async () => result.current[1].pickHour(19));
    await act(async () => result.current[1].pickQuarter(0));
    await act(async () => result.current[1].submit());

    await waitFor(() => expect(result.current[0].created).toBe(true));
    expect(result.current[0].reminderPermissionNotice).toBeNull();
    await waitFor(async () =>
      expect((await notifications.listScheduled()).map((item) => item.id)).toEqual(["routine-reminder:r-1:2026-11-16"]),
    );
  });

  it("#501: fechar a grade não muda o horário", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].openTimePicker());
    await act(async () => result.current[1].pickHour(9));
    await act(async () => result.current[1].closeTimePicker());
    expect(result.current[0].timePicker).toBeNull();
    expect(result.current[0].startTime).toBeNull();
  });

  it("falha ao salvar mostra o aviso e preserva o formulário", async () => {
    const failing = {
      listCategories: () => Promise.resolve([]),
      createRoutine: () => Promise.reject(new DataSourceError()),
    } as unknown as IRoutineUseCases;
    const { result } = await renderHook(() => useNewRoutineViewModel(failing));
    await act(async () => result.current[1].setName("Matemática"));
    await act(async () => result.current[1].toggleDay(1));
    await act(async () => result.current[1].submit());

    await waitFor(() => expect(result.current[0].formError).toBe("Não foi possível salvar a rotina agora. Tente de novo."));
    expect(result.current[0].name).toBe("Matemática");
    expect(result.current[0].submitting).toBe(false);
    expect(result.current[0].created).toBe(false);
  });

  it("o ícone começa em Geral e pode ser trocado", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    expect(result.current[0].icon).toBe("general");
    await act(async () => result.current[1].setIcon("science"));
    expect(result.current[0].icon).toBe("science");
  });

  it("issue #213: carrega as categorias do DataSource para o seletor de ícone e atualiza ao ganhar foco", async () => {
    const tasks = new MemoryTaskDataSource();
    const routines = new MemoryRoutineDataSource(tasks);
    const categories = new MemoryCategoryDataSource(tasks, routines);
    await categories.create(createCategoryFixture({ id: "cat-fis", name: "Física", icon: "rocket" }), "fisica");
    const useCases = new RoutineUseCases(
      routines,
      tasks,
      new MemoryDailyActivityDataSource(),
      monday,
      () => "r-1",
      undefined,
      undefined,
      categories,
    );

    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await waitFor(() => expect(result.current[0].categories?.some((cat) => cat.id === "cat-fis")).toBe(true));

    await act(async () => result.current[1].setName("Estudos de Física"));
    await act(async () => result.current[1].setIcon("cat-fis"));
    await act(async () => result.current[1].toggleDay(1));
    await act(async () => result.current[1].submit());

    await waitFor(() => expect(result.current[0].created).toBe(true));
    expect((await useCases.getRoutine("r-1"))?.routine.icon).toBe("cat-fis");
  });
});

describe("useNewRoutineViewModel (edição, #137)", () => {
  const createMath = async (useCases: RoutineUseCases) => {
    const routine = await useCases.createRoutine({
      title: "Matemática",
      icon: "mathematics",
      description: "Diária",
      days: [1, 3],
      tasks: ["Revisar", "Resolver"],
    });
    return routine.id;
  };

  it("RF-0009 CA-02: abre com as informações atuais da rotina", async () => {
    const { useCases } = createUseCases();
    const id = await createMath(useCases);
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, id));

    expect(result.current[0].editing).toBe(true);
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0]).toMatchObject({
      name: "Matemática",
      icon: "mathematics",
      description: "Diária",
      days: [1, 3],
      tasks: ["Revisar", "Resolver"],
    });
    // Sem alterações, sai sem perguntar.
    expect(result.current[1].requestLeave()).toBe(true);
  });

  it("RF-0009 CA-03 a CA-06: salva mantendo as tarefas existentes e a marcação delas", async () => {
    const { useCases } = createUseCases();
    const id = await createMath(useCases);
    const [revisar] = (await useCases.getRoutine(id))!.tasks;
    await useCases.toggleRoutineTask(id, revisar.task.id);
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, id));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].setName("Cálculo"));
    await act(async () => result.current[1].removeTask(1));
    await act(async () => result.current[1].setDraft("Anotar"));
    await act(async () => result.current[1].addTask());
    await act(async () => result.current[1].moveTaskUp(1));
    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));

    const details = (await useCases.getRoutine(id))!;
    expect(details.routine.title).toBe("Cálculo");
    expect(details.tasks.map(({ task, checkedToday }) => [task.title, checkedToday])).toEqual([
      ["Anotar", false],
      ["Revisar", true],
    ]);
    expect(details.tasks[1].task.id).toBe(revisar.task.id);
  });

  it("#501: a edição abre com o horário, e Sem horário o tira ao salvar", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Inglês", days: [1], startTime: "18:15", tasks: [] });
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, routine.id));
    await waitFor(() => expect(result.current[0].startTime).toBe("18:15"));
    expect(result.current[1].requestLeave()).toBe(true);

    await act(async () => result.current[1].clearTime());
    expect(result.current[0].startTime).toBeNull();
    let canLeave = true;
    await act(async () => {
      canLeave = result.current[1].requestLeave();
    });
    expect(canLeave).toBe(false);
    await act(async () => result.current[1].cancelLeave());
    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));
    expect((await useCases.getRoutine(routine.id))?.routine).not.toHaveProperty("startTime");
  });

  it("#515: salvar a edição não apaga a tarefa adicionada no detalhe depois de o formulário abrir", async () => {
    const { useCases } = createUseCases();
    const id = await createMath(useCases);
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, id));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await useCases.addRoutineTask(id, "Adicionada no detalhe");

    await act(async () => result.current[1].setName("Cálculo"));
    await act(async () => result.current[1].removeTask(0));
    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));

    const details = (await useCases.getRoutine(id))!;
    const titles = details.tasks.map(({ task }) => task.title);
    expect(titles).toContain("Adicionada no detalhe");
    expect(titles[titles.length - 1]).toBe("Adicionada no detalhe");
    expect(titles).toHaveLength(details.tasks.length);
  });

  it("sair com alterações pede confirmação, e continuar editando mantém o que foi digitado", async () => {
    const { useCases } = createUseCases();
    const id = await createMath(useCases);
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, id));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await act(async () => result.current[1].toggleDay(5));

    let canLeave = true;
    await act(async () => {
      canLeave = result.current[1].requestLeave();
    });
    expect(canLeave).toBe(false);
    expect(result.current[0].discardVisible).toBe(true);

    await act(async () => result.current[1].cancelLeave());
    expect(result.current[0].discardVisible).toBe(false);
    expect(result.current[0].days).toEqual([1, 3, 5]);
  });

  it("rotina que não existe mais: avisa e não deixa salvar", async () => {
    const { useCases } = createUseCases();
    const update = jest.spyOn(useCases, "updateRoutine");
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, "nada"));

    await waitFor(() => expect(result.current[0].formError).toBe("Esta rotina não está mais na sua lista."));
    await act(async () => result.current[1].submit());
    expect(update).not.toHaveBeenCalled();
  });

  it("a criação não pergunta ao sair, mesmo com algo digitado", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].setName("Inglês"));
    expect(result.current[1].requestLeave()).toBe(true);
  });
});

describe("useNewRoutineViewModel (navegação)", () => {
  it("lê o id da rota e abre a edição", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    mockParams = { id: routine.id };
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    expect(result.current[0].editing).toBe(true);
    await waitFor(() => expect(result.current[0].name).toBe("Matemática"));
  });

  it("sair da criação limpa o formulário e volta para a lista", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].setName("Inglês"));
    await act(async () => result.current[1].handleLeave());
    expect(result.current[0].name).toBe("");
    expect(mockSetParams).toHaveBeenCalledWith({ id: "", from: "" });
    expect(mockNavigate).toHaveBeenCalledWith("/routines");
  });

  it("sair da edição volta para o detalhe da rotina", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, routine.id));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await act(async () => result.current[1].handleLeave());
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/routine-details", params: { id: routine.id } });
  });

  it("#461: com a edição aberta pela lista, fechar volta para a lista e Ver rotina abre o detalhe", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    mockParams = { id: routine.id, from: "routines" };
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].handleLeave());
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenLastCalledWith("/routines");

    await act(async () => result.current[1].handleFinish());
    expect(mockNavigate).toHaveBeenLastCalledWith({ pathname: "/routine-details", params: { id: routine.id } });
  });

  it("#461: na criação, o botão do aviso volta para a lista", async () => {
    const { useCases } = createUseCases();
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].handleFinish());
    expect(mockNavigate).toHaveBeenLastCalledWith("/routines");
  });

  it("#402: com a edição aberta a partir da Início, volta para o detalhe com a mesma origem", async () => {
    mockParams = { from: "home" };
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, routine.id));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    await act(async () => result.current[1].handleLeave());
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/routine-details", params: { id: routine.id, from: "home" } });
  });

  it("#466: no Android, hardwareBackPress na edição com alterações abre Descartar alterações? e fecha ao pressionar de novo", async () => {
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, "OS", { configurable: true, value: "android" });
    const remove = jest.fn();
    const addSpy = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove });
    mockNavigate.mockClear();

    try {
      const { useCases } = createUseCases();
      const routine = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: [] });
      const { result } = await renderHook(() => useNewRoutineViewModel(useCases, routine.id));
      await waitFor(() => expect(result.current[0].loading).toBe(false));

      await act(async () => {
        focusScreen();
      });
      await waitFor(() => expect(result.current[0].loading).toBe(false));

      expect(addSpy).toHaveBeenCalledWith("hardwareBackPress", expect.any(Function));
      const handler = addSpy.mock.calls[addSpy.mock.calls.length - 1][1];

      await act(async () => result.current[1].setName("Matemática alterada"));
      await act(async () => {
        expect(handler({} as never)).toBe(true);
      });
      expect(result.current[0].discardVisible).toBe(true);
      expect(mockNavigate).not.toHaveBeenCalled();

      await act(async () => {
        expect(handler({} as never)).toBe(true);
      });
      expect(result.current[0].discardVisible).toBe(false);
    } finally {
      Object.defineProperty(Platform, "OS", { configurable: true, value: originalOs });
      addSpy.mockRestore();
    }
  });

  it("#466: reabrir a edição no mesmo id recarrega os dados salvos em vez de manter rascunho não salvo", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: ["Revisar"] });
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, routine.id));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].name).toBe("Matemática");

    await act(async () => result.current[1].setName("Não salvo"));
    expect(result.current[0].name).toBe("Não salvo");

    await act(async () => {
      focusScreen();
    });
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].name).toBe("Matemática");
  });

  it("#479: ao refocar a edição, loading volta a true enquanto getRoutine está pendente e retorna a false com os dados atualizados", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: ["Revisar"] });
    const originalDetails = (await useCases.getRoutine(routine.id))!;

    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, routine.id));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].name).toBe("Matemática");

    let resolveSecondLoad!: (value: typeof originalDetails) => void;
    const pendingSecondLoad = new Promise<typeof originalDetails>((resolve) => {
      resolveSecondLoad = resolve;
    });
    const getRoutineSpy = jest.spyOn(useCases, "getRoutine").mockReturnValueOnce(pendingSecondLoad);

    await act(async () => {
      focusScreen();
    });

    expect(getRoutineSpy).toHaveBeenCalledTimes(1);
    expect(result.current[0].loading).toBe(true);

    await act(async () => {
      resolveSecondLoad({
        ...originalDetails,
        routine: { ...originalDetails.routine, title: "Matemática atualizada" },
      });
      await pendingSecondLoad;
    });

    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].name).toBe("Matemática atualizada");
    getRoutineSpy.mockRestore();
  });

  const createRoutineUseCasesDouble = (overrides: Partial<IRoutineUseCases> = {}) =>
    ({
      listCategories: jest.fn().mockResolvedValue([]),
      createRoutine: jest.fn().mockResolvedValue({} as never),
      updateRoutine: jest.fn().mockResolvedValue({} as never),
      getRoutine: jest.fn().mockResolvedValue(null),
      ...overrides,
    }) as unknown as IRoutineUseCases;

  it("#465: ao criar com texto em draft sem chamar addTask, inclui o passo no fim de tasks", async () => {
    const createRoutine = jest.fn().mockResolvedValue({ id: "r-1" });
    const useCases = createRoutineUseCasesDouble({ createRoutine });
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].setName("Matemática"));
    await act(async () => result.current[1].toggleDay(1));
    await act(async () => result.current[1].setDraft("Revisar"));
    await act(async () => result.current[1].addTask());
    await act(async () => result.current[1].setDraft("  Resolver lista  "));

    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));

    expect(createRoutine).toHaveBeenCalledTimes(1);
    expect(createRoutine).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Matemática",
        days: [1],
        tasks: ["Revisar", "Resolver lista"],
      }),
    );
    expect(result.current[0].tasks).toEqual(["Revisar", "Resolver lista"]);
    expect(result.current[0].draft).toBe("");
    expect(result.current[0].created).toBe(true);
  });

  it("#465: ao editar com texto em draft sem chamar addTask, inclui o passo no fim de tasks", async () => {
    const getRoutine = jest.fn().mockResolvedValue({
      routine: {
        id: "r-1",
        title: "Matemática",
        icon: "general",
        days: [1],
        createdAt: "2026-11-16T08:00:00-03:00",
        updatedAt: "2026-11-16T08:00:00-03:00",
      },
      tasks: [{ task: { id: "t-1", title: "Revisar" }, checkedToday: false }],
    });
    const updateRoutine = jest.fn().mockResolvedValue({});
    const useCases = createRoutineUseCasesDouble({ getRoutine, updateRoutine });
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, "r-1"));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].setDraft("Praticar"));
    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));

    expect(updateRoutine).toHaveBeenCalledTimes(1);
    expect(updateRoutine).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "r-1",
        title: "Matemática",
        days: [1],
        tasks: [{ id: "t-1", title: "Revisar" }, { title: "Praticar" }],
      }),
    );
    expect(result.current[0].tasks).toEqual(["Revisar", "Praticar"]);
    expect(result.current[0].draft).toBe("");
    expect(result.current[0].created).toBe(true);
  });

  it("#465: ignora draft só com espaços ao salvar", async () => {
    const createRoutine = jest.fn().mockResolvedValue({ id: "r-1" });
    const useCases = createRoutineUseCasesDouble({ createRoutine });
    const { result } = await renderHook(() => useNewRoutineViewModel(useCases));
    await act(async () => result.current[1].setName("Matemática"));
    await act(async () => result.current[1].toggleDay(1));
    await act(async () => result.current[1].setDraft("Revisar"));
    await act(async () => result.current[1].addTask());
    await act(async () => result.current[1].setDraft("   "));

    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));

    expect(createRoutine).toHaveBeenCalledTimes(1);
    expect(createRoutine).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Matemática",
        days: [1],
        tasks: ["Revisar"],
      }),
    );
    expect(result.current[0].tasks).toEqual(["Revisar"]);
    expect(result.current[0].created).toBe(true);
  });
});

describe("useNewRoutineViewModel (#495, renomear passo no lugar)", () => {
  it("renomeia passo existente preservando id, posição e marcação de hoje", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Matemática", days: [1], tasks: ["Revisar", "Praticar", "Anotar"] });
    const initialDetails = await useCases.getRoutine(routine.id);
    const secondTaskId = initialDetails!.tasks[1].task.id;
    await useCases.toggleRoutineTask(routine.id, secondTaskId);

    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, routine.id));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].renameTask(1, "  Resolver lista 2  "));
    expect(result.current[0].tasks).toEqual(["Revisar", "Resolver lista 2", "Anotar"]);

    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));

    const updated = await useCases.getRoutine(routine.id);
    expect(updated!.tasks.map((item) => ({ id: item.task.id, title: item.task.title, checkedToday: item.checkedToday }))).toEqual([
      { id: initialDetails!.tasks[0].task.id, title: "Revisar", checkedToday: false },
      { id: secondTaskId, title: "Resolver lista 2", checkedToday: true },
      { id: initialDetails!.tasks[2].task.id, title: "Anotar", checkedToday: false },
    ]);
  });

  it("ignora texto vazio ou só espaços ao renomear e aplica renomeação pendente ao salvar", async () => {
    const { useCases } = createUseCases();
    const routine = await useCases.createRoutine({ title: "Física", days: [1], tasks: ["Ler capítulo"] });
    const initialDetails = await useCases.getRoutine(routine.id);
    const taskId = initialDetails!.tasks[0].task.id;

    const { result } = await renderHook(() => useNewRoutineViewModel(useCases, routine.id));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].renameTask(0, "   "));
    expect(result.current[0].tasks).toEqual(["Ler capítulo"]);

    await act(async () => result.current[1].submit({ index: 0, title: "  Ler resumo  " }));
    await waitFor(() => expect(result.current[0].created).toBe(true));

    const updated = await useCases.getRoutine(routine.id);
    expect(updated!.tasks).toHaveLength(1);
    expect(updated!.tasks[0].task.id).toBe(taskId);
    expect(updated!.tasks[0].task.title).toBe("Ler resumo");
  });
});
