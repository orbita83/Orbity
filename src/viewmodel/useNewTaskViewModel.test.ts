import { act, renderHook, waitFor } from "@testing-library/react-native";
import { MemoryCategoryDataSource } from "@/infra/datasources/memoryCategoryDataSource";
import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryTaskDataSource } from "@/infra/datasources/memoryTaskDataSource";
import { createCategoryFixture } from "@/model/__fixtures__/category.fixture";
import { LocalDate } from "@/model/entities/localDate";
import { DataSourceError, ValidationError } from "@/model/errors";
import type { IClockService } from "@/model/services/iClockService";
import type { ITaskUseCases } from "@/usecase/iTaskUseCases";
import { NotificationUseCases } from "@/usecase/notificationUseCases";
import { TaskUseCases } from "@/usecase/taskUseCases";
import {
  DAY_STRIP_DAYS,
  DEFAULT_DURATION,
  OTHER_DATE_DAYS,
  PERIOD_STARTS,
  TITLE_WARNING_MS,
  formatDisplayDateInput,
  formatDisplayTimeInput,
  useNewTaskViewModel,
} from "@/viewmodel/useNewTaskViewModel";
import { FakeNotificationService } from "../../tests/fixtures/fakeNotificationService";

// Navegação do Expo Router isolada.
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

beforeEach(() => {
  mockParams = {};
  mockFocusCallbacks.clear();
});

const fixedClock: IClockService = {
  now: () => "2026-11-15T10:00:00-03:00",
  todayLocal: () => LocalDate.parse("2026-11-15"),
};

const createVmDependencies = () => {
  const taskRepo = new MemoryTaskDataSource();
  const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), fixedClock, () => "task-created");
  return { taskRepo, useCases };
};

describe("useNewTaskViewModel", () => {
  it("sem título, o erro do Use Case aparece no campo e mantém o que foi digitado", async () => {
    const { taskRepo, useCases } = createVmDependencies();
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    await act(async () => result.current[1].setField("description", "Capítulo 3"));
    expect(result.current[0].titleError).toBe(false);

    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].titleError).toBe(true));
    expect(result.current[0].rejectedSubmits).toBe(1);
    expect(result.current[0].formError).toBeNull();
    expect(result.current[0].submitting).toBe(false);
    expect(result.current[0].created).toBe(false);
    expect(result.current[0].fields.description).toBe("Capítulo 3");
    expect(await taskRepo.listAll()).toEqual([]);

    // Digitar no título tira o erro do campo.
    await act(async () => result.current[1].setField("title", "R"));
    expect(result.current[0].titleError).toBe(false);
  });

  describe("aviso de título em branco", () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it("aparece ao tentar criar sem título, some sozinho e volta a cada nova tentativa", async () => {
      const { useCases } = createVmDependencies();
      const { result } = await renderHook(() => useNewTaskViewModel(useCases));
      expect(result.current[0].titleWarning).toBeFalsy();

      await act(async () => result.current[1].submit());
      expect(result.current[0].titleWarning).toBe(true);

      await act(async () => jest.advanceTimersByTime(TITLE_WARNING_MS - 1));
      expect(result.current[0].titleWarning).toBe(true);
      await act(async () => jest.advanceTimersByTime(1));
      expect(result.current[0].titleWarning).toBe(false);

      await act(async () => result.current[1].submit());
      expect(result.current[0].titleWarning).toBe(true);
      expect(result.current[0].rejectedSubmits).toBe(2);
    });

    it("uma nova tentativa recusada reinicia a contagem do aviso", async () => {
      const { useCases } = createVmDependencies();
      const { result } = await renderHook(() => useNewTaskViewModel(useCases));

      await act(async () => result.current[1].submit());
      await act(async () => jest.advanceTimersByTime(TITLE_WARNING_MS - 1000));
      await act(async () => result.current[1].submit());
      await act(async () => jest.advanceTimersByTime(TITLE_WARNING_MS - 1000));
      expect(result.current[0].titleWarning).toBe(true);
      await act(async () => jest.advanceTimersByTime(1000));
      expect(result.current[0].titleWarning).toBe(false);
    });

    it("rejeição de um título que já mudou ou de um formulário limpo não reativa o aviso", async () => {
      let rejectPending: (error: Error) => void = () => undefined;
      const pending = () =>
        new Promise<never>((_, reject) => {
          rejectPending = reject;
        });
      const slowUseCases: ITaskUseCases = {
        listTasks: jest.fn(),
        listCategories: jest.fn().mockResolvedValue([]),
        getTask: jest.fn(),
        todayLocal: fixedClock.todayLocal,
        createTask: jest.fn().mockImplementation(pending),
        updateTask: jest.fn(),
        toggleTaskCompletion: jest.fn(),
        togglePinTasks: jest.fn(),
        deleteTasks: jest.fn(),
      };
      const { result } = await renderHook(() => useNewTaskViewModel(slowUseCases));

      // Envia sem título e preenche o título antes de a resposta chegar.
      await act(async () => result.current[1].submit());
      await act(async () => result.current[1].setField("title", "Revisar"));
      await act(async () => rejectPending(new ValidationError("Título obrigatório.", "title")));
      expect(result.current[0].titleWarning).toBeFalsy();
      expect(result.current[0].titleError).toBe(false);
      expect(result.current[0].rejectedSubmits).toBe(0);
      expect(result.current[0].submitting).toBe(false);

      // Mesmo caso, agora limpando o formulário antes da resposta.
      await act(async () => result.current[1].setField("title", ""));
      await act(async () => result.current[1].submit());
      await act(async () => result.current[1].reset());
      await act(async () => rejectPending(new ValidationError("Título obrigatório.", "title")));
      expect(result.current[0].titleWarning).toBeFalsy();
      expect(result.current[0].titleError).toBe(false);

      // Sem mudar o título, a rejeição vale e o aviso aparece.
      await act(async () => result.current[1].submit());
      await act(async () => rejectPending(new ValidationError("Título obrigatório.", "title")));
      expect(result.current[0].titleWarning).toBe(true);
      expect(result.current[0].titleError).toBe(true);
    });

    it("na edição, o título carregado invalida o envio feito antes do carregamento (rejeição antes ou depois)", async () => {
      type Loaded = Awaited<ReturnType<ITaskUseCases["getTask"]>>;
      let resolveTask: (task: Loaded) => void = () => undefined;
      let rejectUpdate: (error: Error) => void = () => undefined;
      const slowUseCases: ITaskUseCases = {
        listTasks: jest.fn(),
        listCategories: jest.fn().mockResolvedValue([]),
        getTask: jest.fn().mockImplementation(
          () =>
            new Promise<Loaded>((resolve) => {
              resolveTask = resolve;
            }),
        ),
        todayLocal: fixedClock.todayLocal,
        createTask: jest.fn(),
        updateTask: jest.fn().mockImplementation(
          () =>
            new Promise<never>((_, reject) => {
              rejectUpdate = reject;
            }),
        ),
        toggleTaskCompletion: jest.fn(),
        togglePinTasks: jest.fn(),
        deleteTasks: jest.fn(),
      };
      mockParams = { id: "t1" };
      const { result } = await renderHook(() => useNewTaskViewModel(slowUseCases));
      const loaded = { id: "t1", title: "Estudar Cálculo", category: "mathematics" } as Loaded;
      const titleRejection = () => new ValidationError("Título obrigatório.", "title");

      // Envia o título vazio, o `getTask` termina e só depois chega a rejeição.
      await act(async () => result.current[1].submit());
      await act(async () => resolveTask(loaded));
      await waitFor(() => expect(result.current[0].fields.title).toBe("Estudar Cálculo"));
      await act(async () => rejectUpdate(titleRejection()));
      expect(result.current[0].titleWarning).toBeFalsy();
      expect(result.current[0].titleError).toBe(false);

      // A rejeição chega antes do `getTask` terminar: o aviso sai quando o título é carregado.
      const { result: early } = await renderHook(() => useNewTaskViewModel(slowUseCases));
      await act(async () => early.current[1].submit());
      await act(async () => rejectUpdate(titleRejection()));
      expect(early.current[0].titleWarning).toBe(true);
      await act(async () => resolveTask(loaded));
      await waitFor(() => expect(early.current[0].fields.title).toBe("Estudar Cálculo"));
      expect(early.current[0].titleWarning).toBe(false);
      expect(early.current[0].titleError).toBe(false);

      // Um novo envio depois do carregamento, com o título apagado, volta a avisar.
      await act(async () => early.current[1].setField("title", ""));
      await act(async () => early.current[1].submit());
      await act(async () => rejectUpdate(titleRejection()));
      expect(early.current[0].titleWarning).toBe(true);
    });

    it("digitar o título e limpar o formulário tiram o aviso; erro de outro campo não o mostra", async () => {
      const { useCases } = createVmDependencies();
      const { result } = await renderHook(() => useNewTaskViewModel(useCases));

      await act(async () => result.current[1].submit());
      expect(result.current[0].titleWarning).toBe(true);
      await act(async () => result.current[1].setField("title", "R"));
      expect(result.current[0].titleWarning).toBe(false);

      await act(async () => result.current[1].setField("title", ""));
      await act(async () => result.current[1].submit());
      expect(result.current[0].titleWarning).toBe(true);
      await act(async () => result.current[1].reset());
      expect(result.current[0].titleWarning).toBe(false);

      await act(async () => result.current[1].setField("title", "Revisar"));
      await act(async () => result.current[1].setField("startDate", "31/02/2026"));
      await act(async () => result.current[1].submit());
      expect(result.current[0].formError).not.toBeNull();
      expect(result.current[0].titleWarning).toBe(false);
    });
  });

  it("com título e dados válidos, cria e persiste a tarefa, e reset limpa o formulário", async () => {
    const { taskRepo, useCases } = createVmDependencies();
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    await act(async () => result.current[1].setField("title", "Revisar SOLID"));
    await act(async () => result.current[1].setField("startDate", "15/11/2026"));
    await act(async () => result.current[1].setField("startTime", "08:00"));
    await act(async () => result.current[1].openPicker("category"));
    expect(result.current[0].activePicker).toBe("category");

    await act(async () => result.current[1].selectCategory("programming"));
    expect(result.current[0].activePicker).toBeNull();
    expect(result.current[0].fields.category).toBe("programming");

    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));

    const stored = await taskRepo.listAll();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      title: "Revisar SOLID",
      startDate: "15/11/2026",
      startTime: "08:00",
      category: "programming",
    });

    await act(async () => result.current[1].reset());
    expect(result.current[0].created).toBe(false);
    expect(result.current[0].fields.title).toBe("");
    expect(result.current[0].fields.category).toBeUndefined();
  });

  it("data inválida ou falha ao persistir exibe formError e preserva o que foi preenchido", async () => {
    const { useCases } = createVmDependencies();
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    await act(async () => result.current[1].setField("title", "Revisar grafos"));
    await act(async () => result.current[1].setField("startDate", "31/02/2026"));
    await act(async () => result.current[1].submit());

    await waitFor(() => expect(result.current[0].formError).toBeTruthy());
    expect(result.current[0].created).toBe(false);
    expect(result.current[0].fields.title).toBe("Revisar grafos");

    const failingUseCases: ITaskUseCases = {
      listTasks: jest.fn(),
      listCategories: jest.fn().mockResolvedValue([]),
      getTask: jest.fn(),
      todayLocal: fixedClock.todayLocal,
      createTask: jest.fn().mockRejectedValueOnce(new DataSourceError()),
      updateTask: jest.fn(),
      toggleTaskCompletion: jest.fn(),
      togglePinTasks: jest.fn(),
      deleteTasks: jest.fn(),
    };
    const { result: failingResult } = await renderHook(() => useNewTaskViewModel(failingUseCases));
    await act(async () => failingResult.current[1].setField("title", "Estudar"));
    await act(async () => failingResult.current[1].submit());

    await waitFor(() => expect(failingResult.current[0].formError).toBe("Não foi possível salvar a tarefa agora."));
    expect(failingResult.current[0].created).toBe(false);
  });

  it("gera opções de data começando em Hoje e Amanhã conforme a data local", async () => {
    const { useCases } = createVmDependencies();
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    expect(result.current[0].dateOptions.slice(0, 3)).toEqual([
      { id: "clear", label: "Sem data", value: "" },
      { id: "today", label: "Hoje", hint: "15/11/2026", value: "15/11/2026" },
      { id: "tomorrow", label: "Amanhã", hint: "16/11/2026", value: "16/11/2026" },
    ]);
    expect(result.current[0].categoryOptions).toContain("programming");
    expect(result.current[0].timeOptions[1]).toEqual({ id: "00:00", label: "00:00", value: "00:00" });
  });

  it("no modo de edição, carrega os dados da tarefa existente e atualiza ao salvar", async () => {
    const taskRepo = new MemoryTaskDataSource([
      {
        id: "t1",
        title: "Estudar Cálculo",
        description: "Limites",
        startDate: "15/11/2026",
        startTime: "08:00",
        endDate: "15/11/2026",
        endTime: "09:00",
        category: "mathematics",
        completed: false,
        pinned: true,
        createdAt: "2026-11-15T08:00:00-03:00",
        updatedAt: "2026-11-15T08:00:00-03:00",
      },
    ]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), fixedClock);
    mockParams = { id: "t1" };
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    expect(result.current[0].editing).toBe(true);
    await waitFor(() => expect(result.current[0].fields.title).toBe("Estudar Cálculo"));
    expect(result.current[0].fields).toEqual({
      title: "Estudar Cálculo",
      description: "Limites",
      startDate: "15/11/2026",
      startTime: "08:00",
      endDate: "15/11/2026",
      endTime: "09:00",
      category: "mathematics",
    });

    await act(async () => result.current[1].setField("title", "Estudar Cálculo II"));
    await act(async () => result.current[1].setField("description", ""));
    await act(async () => result.current[1].selectCategory(undefined));
    await act(async () => result.current[1].submit());

    await waitFor(() => expect(result.current[0].created).toBe(true));

    const updated = await taskRepo.findById("t1");
    expect(updated).toMatchObject({
      id: "t1",
      title: "Estudar Cálculo II",
      description: undefined,
      category: undefined,
      pinned: true,
    });
  });

  it("formata datas e horários digitados apenas com números ou separadores parciais e cria a tarefa", async () => {
    const { taskRepo, useCases } = createVmDependencies();
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    await act(async () => result.current[1].setField("title", "Praticar redação"));
    await act(async () => result.current[1].setField("startDate", "15112026"));
    await act(async () => result.current[1].setField("startTime", "830"));
    await act(async () => result.current[1].setField("endDate", "5/12/2026"));
    await act(async () => result.current[1].setField("endTime", "8:30"));

    expect(result.current[0].fields.startDate).toBe("15/11/2026");
    expect(result.current[0].fields.startTime).toBe("08:30");
    expect(result.current[0].fields.endDate).toBe("05/12/2026");
    expect(result.current[0].fields.endTime).toBe("08:30");

    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));

    const stored = await taskRepo.listAll();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      title: "Praticar redação",
      startDate: "15/11/2026",
      startTime: "08:30",
      endDate: "05/12/2026",
      endTime: "08:30",
    });
  });

  it("RF-0021 CA-05: exibe aviso acolhedor e não bloqueante quando a permissão de notificações está negada", async () => {
    const taskRepo = new MemoryTaskDataSource();
    const notifications = new FakeNotificationService("denied", "denied");
    const useCases = new TaskUseCases(
      taskRepo,
      new MemoryDailyActivityDataSource(),
      fixedClock,
      () => "t-denied",
      undefined,
      undefined,
      notifications,
    );
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    await act(async () => result.current[1].setField("title", "Revisar Física"));
    await act(async () => result.current[1].setField("startDate", "16/11/2026"));
    await act(async () => result.current[1].setField("startTime", "14:00"));
    await act(async () => result.current[1].submit());

    await waitFor(() => expect(result.current[0].created).toBe(true));
    expect(result.current[0].reminderPermissionNotice).toBe(
      "Tarefa salva! Para receber lembretes no horário agendado, ative as notificações nas configurações do aparelho.",
    );
  });

  describe("issue #293: convite para alarmes exatos", () => {
    const createWithExactStatus = (exactStatus: "granted" | "denied" | "not-required") => {
      const notifications = new FakeNotificationService("granted");
      notifications.exactSchedulingStatus = exactStatus;
      const useCases = new TaskUseCases(
        new MemoryTaskDataSource(),
        new MemoryDailyActivityDataSource(),
        fixedClock,
        () => "t-exact",
        undefined,
        undefined,
        notifications,
      );
      return { notifications, useCases, notificationUseCases: new NotificationUseCases(notifications, fixedClock) };
    };

    const fillAndSubmit = async (
      actions: () => ReturnType<typeof useNewTaskViewModel>[1],
      withTime: boolean,
    ) => {
      await act(async () => actions().setField("title", "Revisar Física"));
      if (withTime) {
        await act(async () => actions().setField("startDate", "16/11/2026"));
        await act(async () => actions().setField("startTime", "14:00"));
      }
      await act(async () => actions().submit());
    };

    it("convida na confirmação quando o lembrete pode atrasar e abre a tela do sistema ao aceitar", async () => {
      const { notifications, useCases, notificationUseCases } = createWithExactStatus("denied");
      mockNavigate.mockClear();
      const { result } = await renderHook(() => useNewTaskViewModel(useCases, notificationUseCases));

      await fillAndSubmit(() => result.current[1], true);

      await waitFor(() => expect(result.current[0].created).toBe(true));
      expect(result.current[0].exactReminderPrompt).toBe(true);
      expect(result.current[0].reminderPermissionNotice).toBeNull();

      await act(async () => result.current[1].allowExactReminders());
      expect(notifications.exactSchedulingSettingsOpened).toBe(1);
      expect(mockNavigate).toHaveBeenCalledWith("/tasks");
      expect(result.current[0].exactReminderPrompt).toBe(false);
    });

    it("não convida quando os alarmes exatos já estão permitidos ou não são exigidos", async () => {
      for (const status of ["granted", "not-required"] as const) {
        const { useCases, notificationUseCases } = createWithExactStatus(status);
        const { result } = await renderHook(() => useNewTaskViewModel(useCases, notificationUseCases));

        await fillAndSubmit(() => result.current[1], true);

        await waitFor(() => expect(result.current[0].created).toBe(true));
        expect(result.current[0].exactReminderPrompt).toBe(false);
      }
    });

    it("não convida numa tarefa sem horário, que não tem lembrete", async () => {
      const { useCases, notificationUseCases } = createWithExactStatus("denied");
      const { result } = await renderHook(() => useNewTaskViewModel(useCases, notificationUseCases));

      await fillAndSubmit(() => result.current[1], false);

      await waitFor(() => expect(result.current[0].created).toBe(true));
      expect(result.current[0].exactReminderPrompt).toBe(false);
    });
  });

  it("issue #213: carrega as categorias do DataSource, permite selecionar uma criada pelo estudante e recarrega ao ganhar foco", async () => {
    const taskRepo = new MemoryTaskDataSource();
    const categoryRepo = new MemoryCategoryDataSource(taskRepo);
    await categoryRepo.create(createCategoryFixture({ id: "cat-fisica", name: "Física", icon: "rocket" }), "fisica");
    await categoryRepo.delete("music", "2026-11-15T10:00:00-03:00");

    const useCases = new TaskUseCases(
      taskRepo,
      new MemoryDailyActivityDataSource(),
      fixedClock,
      () => "t-custom-cat",
      undefined,
      categoryRepo,
    );
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    await waitFor(() => expect(result.current[0].categoryOptions).toContain("cat-fisica"));
    expect(result.current[0].categoryOptions).not.toContain("music");

    await act(async () => result.current[1].setField("title", "Lista de Cinemática"));
    await act(async () => result.current[1].selectCategory("cat-fisica"));
    expect(result.current[0].fields.category).toBe("cat-fisica");

    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));
    expect((await taskRepo.findById("t-custom-cat"))?.category).toBe("cat-fisica");

    // Cria outra categoria e simula ganho de foco na tela
    await categoryRepo.create(createCategoryFixture({ id: "cat-quimica", name: "Química", icon: "science" }), "quimica");
    await act(async () => {
      mockFocusCallbacks.forEach((run) => run());
    });
    await waitFor(() => expect(result.current[0].categoryOptions).toContain("cat-quimica"));
  });
});

describe("useNewTaskViewModel (agenda da Nova tarefa, ODS 1.4)", () => {
  it("monta a faixa de Hoje a +7 e escolhe o dia; Sem data limpa dia e horário", async () => {
    const { useCases } = createVmDependencies();
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    expect(result.current[0].dayStrip).toHaveLength(DAY_STRIP_DAYS);
    expect(result.current[0].dayStrip[0]).toEqual({ value: "15/11/2026", offset: 0, weekday: 0, day: 15, month: 11 });
    expect(result.current[0].selectedDay).toBeNull();
    expect(result.current[0].dateOptions).toHaveLength(OTHER_DATE_DAYS + 1);

    await act(async () => result.current[1].openPicker("startDate"));
    await act(async () => result.current[1].selectDay("16/11/2026"));
    expect(result.current[0].fields.startDate).toBe("16/11/2026");
    expect(result.current[0].selectedDay?.offset).toBe(1);
    expect(result.current[0].activePicker).toBeNull();

    await act(async () => result.current[1].setStartMinutes(PERIOD_STARTS.morning));
    await act(async () => result.current[1].selectDay(""));
    expect(result.current[0].fields).toMatchObject({ startDate: "", startTime: "", endDate: "", endTime: "" });
    expect(result.current[0].startMinutes).toBeNull();
  });

  it("término salvo em outro dia fica como está até mudar o horário, e a mudança é avisada", async () => {
    const taskRepo = new MemoryTaskDataSource([
      {
        id: "t2",
        title: "Maratona de revisão",
        startDate: "15/11/2026",
        startTime: "08:00",
        endDate: "16/11/2026",
        endTime: "09:00",
        completed: false,
        pinned: false,
        createdAt: "2026-11-15T08:00:00-03:00",
        updatedAt: "2026-11-15T08:00:00-03:00",
      },
    ]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), fixedClock);
    mockParams = { id: "t2" };
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));
    await waitFor(() => expect(result.current[0].fields.title).toBe("Maratona de revisão"));

    expect(result.current[0].otherDayEnd).toEqual({ date: "16/11/2026", time: "09:00" });
    expect(result.current[0].durationMinutes).toBeNull();
    expect(result.current[0].endMovedToSameDay).toBe(false);

    // Salvar sem mexer no horário mantém o término no outro dia.
    await act(async () => result.current[1].setField("title", "Maratona de revisão II"));
    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));
    expect(await taskRepo.findById("t2")).toMatchObject({ endDate: "16/11/2026", endTime: "09:00" });
  });

  it("mudar o horário de um término em outro dia passa o término para o mesmo dia e avisa", async () => {
    const taskRepo = new MemoryTaskDataSource([
      {
        id: "t3",
        title: "Maratona de revisão",
        startDate: "15/11/2026",
        startTime: "08:00",
        endDate: "16/11/2026",
        endTime: "09:00",
        completed: false,
        pinned: false,
        createdAt: "2026-11-15T08:00:00-03:00",
        updatedAt: "2026-11-15T08:00:00-03:00",
      },
    ]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), fixedClock);
    mockParams = { id: "t3" };
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));
    await waitFor(() => expect(result.current[0].otherDayEnd).not.toBeNull());

    await act(async () => result.current[1].shiftStart(15));

    expect(result.current[0].fields).toMatchObject({ startTime: "08:15", endDate: "15/11/2026", endTime: "09:15" });
    expect(result.current[0].otherDayEnd).toBeNull();
    expect(result.current[0].endMovedToSameDay).toBe(true);
  });

  it("trocar o dia de uma tarefa que vira a meia-noite mantém o término depois do início", async () => {
    const taskRepo = new MemoryTaskDataSource([
      {
        id: "t4",
        title: "Plantão de estudos",
        startDate: "15/11/2026",
        startTime: "22:00",
        endDate: "16/11/2026",
        endTime: "07:00",
        completed: false,
        pinned: false,
        createdAt: "2026-11-15T08:00:00-03:00",
        updatedAt: "2026-11-15T08:00:00-03:00",
      },
    ]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), fixedClock);
    mockParams = { id: "t4" };
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));
    await waitFor(() => expect(result.current[0].otherDayEnd).not.toBeNull());

    await act(async () => result.current[1].selectDay("17/11/2026"));

    expect(result.current[0].fields).toMatchObject({
      startDate: "17/11/2026",
      startTime: "22:00",
      endDate: "17/11/2026",
      endTime: "23:00",
    });
    expect(result.current[0].endMovedToSameDay).toBe(true);
    await act(async () => result.current[1].submit());
    await waitFor(() => expect(result.current[0].created).toBe(true));
  });

  it("período, − e +, duração e término ficam no mesmo dia e viram os campos de sempre", async () => {
    const { useCases } = createVmDependencies();
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    await act(async () => result.current[1].selectDay("15/11/2026"));
    await act(async () => result.current[1].setStartMinutes(PERIOD_STARTS.morning));
    expect(result.current[0].fields).toMatchObject({ startTime: "08:00", endTime: "09:00", endDate: "15/11/2026" });
    expect(result.current[0].durationMinutes).toBe(DEFAULT_DURATION);

    await act(async () => result.current[1].shiftStart(-15));
    expect(result.current[0].fields).toMatchObject({ startTime: "07:45", endTime: "08:45" });

    await act(async () => result.current[1].setDurationMinutes(120));
    expect(result.current[0].fields.endTime).toBe("09:45");
    expect(result.current[0].durationMinutes).toBe(120);

    await act(async () => result.current[1].setEndMinutes(7 * 60));
    expect(result.current[0].fields.endTime).toBe("08:00");

    await act(async () => result.current[1].setStartMinutes(23 * 60 + 45));
    await act(async () => result.current[1].shiftStart(15));
    expect(result.current[0].fields).toMatchObject({ startTime: "23:45", endTime: "23:59" });

    await act(async () => result.current[1].clearTime());
    expect(result.current[0].fields).toMatchObject({ startDate: "15/11/2026", startTime: "", endTime: "", endDate: "" });
  });

  it("grade de horário: hora, depois quarto de hora, para o início ou o término", async () => {
    const { useCases } = createVmDependencies();
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    await act(async () => result.current[1].selectDay("15/11/2026"));
    await act(async () => result.current[1].openTimePicker("start"));
    expect(result.current[0].timePicker).toEqual({ target: "start", hour: null });
    await act(async () => result.current[1].pickHour(14));
    await act(async () => result.current[1].backToHours());
    expect(result.current[0].timePicker).toEqual({ target: "start", hour: null });
    await act(async () => result.current[1].pickHour(14));
    await act(async () => result.current[1].pickQuarter(30));
    expect(result.current[0].timePicker).toBeNull();
    expect(result.current[0].startMinutes).toBe(14 * 60 + 30);

    await act(async () => result.current[1].openTimePicker("end"));
    await act(async () => result.current[1].pickHour(16));
    await act(async () => result.current[1].pickQuarter(0));
    expect(result.current[0].endMinutes).toBe(16 * 60);
    expect(result.current[0].durationMinutes).toBe(90);

    await act(async () => result.current[1].openTimePicker("start"));
    await act(async () => result.current[1].closeTimePicker());
    expect(result.current[0].timePicker).toBeNull();
  });

  it("a descrição abre pelo botão e já vem aberta quando tem texto", async () => {
    const { useCases } = createVmDependencies();
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    expect(result.current[0].descriptionOpen).toBe(false);
    await act(async () => result.current[1].openDescription());
    expect(result.current[0].descriptionOpen).toBe(true);
    await act(async () => result.current[1].reset());
    expect(result.current[0].descriptionOpen).toBe(false);
    await act(async () => result.current[1].setField("description", "Capítulo 3"));
    expect(result.current[0].descriptionOpen).toBe(true);
  });
});

describe("useNewTaskViewModel (navegação)", () => {
  it("lê o id da tarefa na rota e abre a edição", async () => {
    const taskRepo = new MemoryTaskDataSource([
      {
        id: "t1",
        title: "Estudar Cálculo",
        completed: false,
        pinned: false,
        createdAt: "2026-11-15T08:00:00-03:00",
        updatedAt: "2026-11-15T08:00:00-03:00",
      },
    ]);
    const useCases = new TaskUseCases(taskRepo, new MemoryDailyActivityDataSource(), fixedClock);
    mockParams = { id: "t1" };
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));
    expect(result.current[0].editing).toBe(true);
    await waitFor(() => expect(result.current[0].fields.title).toBe("Estudar Cálculo"));
  });

  it("id de tarefa que não existe mostra o erro de carregamento e mantém o formulário vazio", async () => {
    const { useCases } = createVmDependencies();
    mockParams = { id: "nao-existe" };
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));

    await waitFor(() => expect(result.current[0].formError).toBe("Não foi possível carregar a tarefa agora."));
    expect(result.current[0].fields.title).toBe("");
  });

  it("fechar limpa o formulário, tira o id da rota e volta para Tarefas", async () => {
    const { useCases } = createVmDependencies();
    const { result } = await renderHook(() => useNewTaskViewModel(useCases));
    await act(async () => result.current[1].setField("title", "Ler capítulo 3"));
    await act(async () => result.current[1].handleClose());
    expect(result.current[0].fields.title).toBe("");
    expect(mockSetParams).toHaveBeenCalledWith({ id: "" });
    expect(mockNavigate).toHaveBeenCalledWith("/tasks");
  });
});

describe("máscaras de digitação (tarefas.md, T7)", () => {
  it("formata progressivamente datas digitadas apenas com números ou separadores", () => {
    expect(formatDisplayDateInput("")).toBe("");
    expect(formatDisplayDateInput("16")).toBe("16");
    expect(formatDisplayDateInput("16/")).toBe("16/");
    expect(formatDisplayDateInput("161")).toBe("16/1");
    expect(formatDisplayDateInput("1611")).toBe("16/11");
    expect(formatDisplayDateInput("1611/")).toBe("16/11/");
    expect(formatDisplayDateInput("16112026")).toBe("16/11/2026");
    expect(formatDisplayDateInput("5/")).toBe("05/");
    expect(formatDisplayDateInput("5/3/2026")).toBe("05/03/2026");
    expect(formatDisplayDateInput("16-11-2026")).toBe("16/11/2026");
    expect(formatDisplayDateInput("abc")).toBe("");
  });

  it("formata progressivamente horários digitados com ou sem separador", () => {
    expect(formatDisplayTimeInput("")).toBe("");
    expect(formatDisplayTimeInput("08")).toBe("08");
    expect(formatDisplayTimeInput("08:")).toBe("08:");
    expect(formatDisplayTimeInput("083")).toBe("08:3");
    expect(formatDisplayTimeInput("0830")).toBe("08:30");
    expect(formatDisplayTimeInput("8:")).toBe("08:");
    expect(formatDisplayTimeInput("83")).toBe("08:3");
    expect(formatDisplayTimeInput("830")).toBe("08:30");
    expect(formatDisplayTimeInput("8:30")).toBe("08:30");
    expect(formatDisplayTimeInput("08h30")).toBe("08:30");
    expect(formatDisplayTimeInput("abc")).toBe("");
  });
});
