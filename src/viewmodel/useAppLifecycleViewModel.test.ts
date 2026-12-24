import { act, renderHook } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";
import type { INotificationUseCases } from "@/usecase/iNotificationUseCases";
import type { IRoutineUseCases } from "@/usecase/iRoutineUseCases";
import { NotificationUseCases } from "@/usecase/notificationUseCases";
import { useAppLifecycleViewModel } from "@/viewmodel/useAppLifecycleViewModel";
import { FakeNotificationService } from "../../tests/fixtures/fakeNotificationService";

const mockNavigate = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    navigate: (...args: unknown[]) => mockNavigate(...args),
  },
}));

const createNotificationUseCases = (): jest.Mocked<INotificationUseCases> => ({
  startForegroundPresentation: jest.fn(),
  onTaskReminderPress: jest.fn((_onPress: (taskId?: string) => void) => () => undefined),
  shouldAskForExactReminders: jest.fn(async () => false),
  openExactReminderSettings: jest.fn(async () => undefined),
  refreshExactReminders: jest.fn(async () => undefined),
});

const captureAppState = () => {
  const captured: { listener?: (state: AppStateStatus) => void; remove: jest.Mock } = { remove: jest.fn() };
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
    captured.listener = listener;
    return { remove: captured.remove };
  });
  return captured;
};

describe("useAppLifecycleViewModel", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("issue #269: configura a apresentação dos lembretes em primeiro plano ao montar", async () => {
    const useCases = createNotificationUseCases();

    await renderHook(() => useAppLifecycleViewModel(useCases));

    expect(useCases.startForegroundPresentation).toHaveBeenCalledTimes(1);
  });

  it("não configura de novo nem assina duas vezes quando a raiz renderiza outra vez", async () => {
    const useCases = createNotificationUseCases();

    const { rerender } = await renderHook(() => useAppLifecycleViewModel(useCases));
    await rerender({});
    await rerender({});

    expect(useCases.startForegroundPresentation).toHaveBeenCalledTimes(1);
    expect(useCases.onTaskReminderPress).toHaveBeenCalledTimes(1);
  });

  it("devolve a tupla [state, actions] vazia", async () => {
    const { result } = await renderHook(() => useAppLifecycleViewModel(createNotificationUseCases()));

    expect(result.current).toEqual([{}, {}]);
  });

  it("issue #270: abre Tarefas quando o toque no lembrete abriu o app (início a frio)", async () => {
    const notifications = new FakeNotificationService();
    notifications.setLaunchResponse({ route: "/tasks", taskId: "t-1" });

    await renderHook(() => useAppLifecycleViewModel(new NotificationUseCases(notifications)));

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith("/tasks");
  });

  it("issue #270: abre Tarefas ao tocar no lembrete com o app aberto e ignora avisos de outras rotas", async () => {
    const notifications = new FakeNotificationService();
    await renderHook(() => useAppLifecycleViewModel(new NotificationUseCases(notifications)));

    notifications.emitNotificationResponse({ route: "/focus-session" });
    expect(mockNavigate).not.toHaveBeenCalled();

    notifications.emitNotificationResponse({ route: "/tasks", taskId: "t-1" });
    expect(mockNavigate).toHaveBeenCalledWith("/tasks");
  });

  it("deixa de escutar os toques ao desmontar", async () => {
    const notifications = new FakeNotificationService();
    const { unmount } = await renderHook(() => useAppLifecycleViewModel(new NotificationUseCases(notifications)));

    await unmount();
    notifications.emitNotificationResponse({ route: "/tasks", taskId: "t-1" });

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("issue #293: confere os alarmes exatos ao montar e cada vez que o app volta ao primeiro plano", async () => {
    const appState = captureAppState();
    const useCases = createNotificationUseCases();

    const { unmount } = await renderHook(() => useAppLifecycleViewModel(useCases));
    expect(useCases.refreshExactReminders).toHaveBeenCalledTimes(1);

    await act(async () => {
      appState.listener?.("background");
    });
    expect(useCases.refreshExactReminders).toHaveBeenCalledTimes(1);

    await act(async () => {
      appState.listener?.("active");
    });
    expect(useCases.refreshExactReminders).toHaveBeenCalledTimes(2);

    await unmount();
    expect(appState.remove).toHaveBeenCalledTimes(1);
  });

  it("issue #282: redesenha os widgets ao abrir e quando o app vai para o segundo plano", async () => {
    const listeners: ((state: AppStateStatus) => void)[] = [];
    const remove = jest.fn();
    jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
      listeners.push(listener);
      return { remove };
    });
    const refreshWidgets = jest.fn(async () => undefined);
    const emit = (state: AppStateStatus) => listeners.forEach((listener) => listener(state));

    const { unmount } = await renderHook(() => useAppLifecycleViewModel(createNotificationUseCases(), refreshWidgets));
    expect(refreshWidgets).toHaveBeenCalledTimes(1);

    await act(async () => emit("active"));
    expect(refreshWidgets).toHaveBeenCalledTimes(1);

    await act(async () => emit("background"));
    expect(refreshWidgets).toHaveBeenCalledTimes(2);

    await unmount();
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it("issue #282: ao ir para o segundo plano, redesenha depois dos outros ouvintes do mesmo evento", async () => {
    const listeners: ((state: AppStateStatus) => void)[] = [];
    jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
      listeners.push(listener);
      return { remove: jest.fn() };
    });
    const order: string[] = [];
    const refreshWidgets = jest.fn(async () => {
      order.push("widgets");
    });

    await renderHook(() => useAppLifecycleViewModel(createNotificationUseCases(), refreshWidgets));
    order.length = 0;
    // A tela do Modo Foco se inscreve depois da raiz e pausa o foco ao sair (#433).
    listeners.push((state) => {
      if (state === "background") order.push("pausa do foco");
    });

    // Timers parados, como no Android em segundo plano; as microtarefas continuam rodando.
    jest.useFakeTimers({ doNotFake: ["queueMicrotask"] });
    try {
      await act(async () => {
        listeners.forEach((listener) => listener("background"));
        expect(order).toEqual(["pausa do foco"]);
      });
      // Sem avançar timers: com o app em segundo plano eles param no Android, e o redesenho não pode depender deles.
      expect(order).toEqual(["pausa do foco", "widgets"]);
    } finally {
      jest.useRealTimers();
    }
  });

  it("issue #282: uma falha ao redesenhar os widgets não derruba a raiz", async () => {
    const refreshWidgets = jest.fn(async () => {
      throw new Error("launcher indisponível");
    });

    const { result } = await renderHook(() => useAppLifecycleViewModel(createNotificationUseCases(), refreshWidgets));
    await act(async () => {
      await Promise.resolve();
    });

    expect(refreshWidgets).toHaveBeenCalledTimes(1);
    expect(result.current).toEqual([{}, {}]);
  });

  it("issue #293: reagenda como exato o lembrete futuro quando o estudante permite alarmes exatos", async () => {
    const appState = captureAppState();
    const notifications = new FakeNotificationService();
    notifications.exactSchedulingStatus = "denied";
    await notifications.schedule({
      id: "task-reminder:t-1",
      title: "Hora de estudar",
      body: "Revisar SOLID",
      triggerAt: "2099-01-01T10:00:00-03:00",
      data: { route: "/tasks", taskId: "t-1" },
    });
    const clock = { now: () => "2026-11-29T09:00:00-03:00", todayLocal: jest.fn() };
    const useCases = new NotificationUseCases(notifications, clock);

    await renderHook(() => useAppLifecycleViewModel(useCases));
    await act(async () => {
      await Promise.resolve();
    });
    const afterStart = notifications.scheduleCalls;

    notifications.exactSchedulingStatus = "granted";
    await act(async () => {
      appState.listener?.("active");
      await useCases.refreshExactReminders();
    });

    expect(notifications.scheduleCalls).toBe(afterStart + 1);
    expect(await notifications.listScheduled()).toEqual([
      expect.objectContaining({ id: "task-reminder:t-1", data: { route: "/tasks", taskId: "t-1" } }),
    ]);
  });

  it("#501: abre o detalhe da rotina ao tocar no lembrete dela, também no início a frio", async () => {
    const notifications = new FakeNotificationService();
    notifications.setLaunchResponse({ route: "/routine-details", routineId: "r-1" });
    const routines = { reconcileRoutineReminders: jest.fn(async () => undefined) } as unknown as IRoutineUseCases;

    await renderHook(() => useAppLifecycleViewModel(new NotificationUseCases(notifications), undefined, routines));
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/routine-details", params: { id: "r-1" } });

    notifications.emitNotificationResponse({ route: "/routine-details", routineId: "r-2" });
    expect(mockNavigate).toHaveBeenLastCalledWith({ pathname: "/routine-details", params: { id: "r-2" } });
    expect(mockNavigate).not.toHaveBeenCalledWith("/tasks");
  });

  it("#501: reagenda os lembretes das rotinas ao abrir e ao voltar ao primeiro plano", async () => {
    const appState = captureAppState();
    const reconcileRoutineReminders = jest.fn(async () => undefined);
    const routines = { reconcileRoutineReminders } as unknown as IRoutineUseCases;

    await renderHook(() => useAppLifecycleViewModel(createNotificationUseCases(), undefined, routines));
    expect(reconcileRoutineReminders).toHaveBeenCalledTimes(1);

    await act(async () => appState.listener?.("active"));
    expect(reconcileRoutineReminders).toHaveBeenCalledTimes(2);
  });
});
