import { act, renderHook, waitFor } from "@testing-library/react-native";
import { BackHandler, Platform } from "react-native";
import { createDefaultCategories } from "@/model/entities/category";
import type { Task } from "@/model/entities/task";
import type { ITaskUseCases } from "@/usecase/iTaskUseCases";
import { durationBetween, useTaskDetailsViewModel } from "@/viewmodel/useTaskDetailsViewModel";

// Navegação do Expo Router isolada: o foco roda uma vez ao montar.
const mockNavigate = jest.fn();
let mockParams: Record<string, string | undefined> = {};
jest.mock("expo-router", () => ({
  router: { navigate: (...args: unknown[]) => mockNavigate(...args) },
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import("react")>("react");
    React.useEffect(() => callback(), [callback]);
  },
  useLocalSearchParams: () => mockParams,
}));

const baseTask: Task = {
  id: "t1",
  title: "Estudar para IHC",
  description: "Capítulo 3",
  startDate: "20/10/2026",
  startTime: "14:00",
  endDate: "20/10/2026",
  endTime: "15:00",
  category: "programming",
  completed: false,
  pinned: false,
  createdAt: "2026-10-19T10:00:00-03:00",
  updatedAt: "2026-10-19T10:00:00-03:00",
};

const createUseCases = (task: Task | null) => {
  let current = task;
  return {
    getTask: jest.fn(async () => {
      if (!current) throw new Error("não encontrada");
      return current;
    }),
    listCategories: jest.fn(async () => createDefaultCategories()),
    toggleTaskCompletion: jest.fn(async () => {
      current = { ...(current as Task), completed: !(current as Task).completed };
      return current;
    }),
  } as unknown as ITaskUseCases;
};

beforeEach(() => {
  mockParams = {};
  mockNavigate.mockClear();
});

describe("useTaskDetailsViewModel (protótipo 2.4)", () => {
  it("carrega a tarefa pelo id da rota, com início, término e duração", async () => {
    mockParams = { id: "t1" };
    const useCases = createUseCases(baseTask);
    const { result } = await renderHook(() => useTaskDetailsViewModel(undefined, useCases));

    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].task).toMatchObject({
      id: "t1",
      title: "Estudar para IHC",
      start: { weekday: 2, day: 20, month: 10, year: 2026, time: "14:00" },
      end: { weekday: 2, day: 20, month: 10, year: 2026, time: "15:00" },
      durationMinutes: 60,
      category: "programming",
      completed: false,
    });
  });

  it("marca na hora ao concluir e volta ao estado anterior se a gravação falhar (#398)", async () => {
    const useCases = createUseCases(baseTask);
    let reject: ((error: Error) => void) | null = null;
    (useCases.toggleTaskCompletion as jest.Mock).mockImplementationOnce(
      () => new Promise((_, rejectPromise) => (reject = rejectPromise)),
    );
    const { result } = await renderHook(() => useTaskDetailsViewModel("t1", useCases));
    await waitFor(() => expect(result.current[0].task).not.toBeNull());

    await act(async () => result.current[1].toggleCompleted());
    expect(result.current[0].task?.completed).toBe(true);
    // Um segundo toque com a gravação pendente é ignorado.
    await act(async () => result.current[1].toggleCompleted());
    expect(useCases.toggleTaskCompletion).toHaveBeenCalledTimes(1);

    await act(async () => reject?.(new Error("falhou")));
    await waitFor(() => expect(result.current[0].task?.completed).toBe(false));
    expect(result.current[0].errorKey).toBe("error.save");
  });

  it("conclui e reabre a tarefa pelo botão do rodapé", async () => {
    const useCases = createUseCases(baseTask);
    const { result } = await renderHook(() => useTaskDetailsViewModel("t1", useCases));
    await waitFor(() => expect(result.current[0].task).not.toBeNull());

    await act(async () => result.current[1].toggleCompleted());
    await waitFor(() => expect(result.current[0].task?.completed).toBe(true));
    expect(useCases.toggleTaskCompletion).toHaveBeenCalledWith("t1");
  });

  it("sem a tarefa, mostra o aviso de não encontrada", async () => {
    const useCases = createUseCases(null);
    const { result } = await renderHook(() => useTaskDetailsViewModel("sumiu", useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].task).toBeNull();
    expect(result.current[0].errorKey).toBe("error.load");
  });

  it("volta para Tarefas e abre a edição da tarefa", async () => {
    const useCases = createUseCases(baseTask);
    const { result } = await renderHook(() => useTaskDetailsViewModel("t1", useCases));
    await waitFor(() => expect(result.current[0].task).not.toBeNull());

    result.current[1].handleEdit();
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/new-task", params: { id: "t1" } });
    result.current[1].handleBack();
    expect(mockNavigate).toHaveBeenCalledWith("/tasks");
  });

  it("#402: aberta pela Início, o voltar leva de volta à Início", async () => {
    mockParams = { from: "home" };
    try {
      const useCases = createUseCases(baseTask);
      const { result } = await renderHook(() => useTaskDetailsViewModel("t1", useCases));
      await waitFor(() => expect(result.current[0].task).not.toBeNull());

      result.current[1].handleBack();
      expect(mockNavigate).toHaveBeenLastCalledWith("/");
    } finally {
      mockParams = {};
    }
  });

  it("no Android, o botão voltar do aparelho volta para Tarefas e remove o listener ao sair", async () => {
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, "OS", { configurable: true, value: "android" });
    const remove = jest.fn();
    const addSpy = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove });

    try {
      const useCases = createUseCases(baseTask);
      const { result, unmount } = await renderHook(() => useTaskDetailsViewModel("t1", useCases));
      await waitFor(() => expect(result.current[0].task).not.toBeNull());

      expect(addSpy).toHaveBeenCalledWith("hardwareBackPress", expect.any(Function));
      const handler = addSpy.mock.calls[0][1];
      expect(handler({} as never)).toBe(true);
      expect(mockNavigate).toHaveBeenCalledWith("/tasks");

      await act(async () => unmount());
      expect(remove).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(Platform, "OS", { configurable: true, value: originalOs });
      addSpy.mockRestore();
    }
  });

  it("sem hora ou com término antes do início, não calcula a duração", async () => {
    const useCases = createUseCases({ ...baseTask, startTime: undefined, endDate: undefined, endTime: undefined });
    const { result } = await renderHook(() => useTaskDetailsViewModel("t1", useCases));
    await waitFor(() => expect(result.current[0].task).not.toBeNull());

    expect(result.current[0].task?.start).toEqual({ weekday: 2, day: 20, month: 10, year: 2026, time: undefined });
    expect(result.current[0].task?.end).toBeUndefined();
    expect(result.current[0].task?.durationMinutes).toBeUndefined();
    const day = { weekday: 2, day: 20, month: 10, year: 2026 };
    expect(durationBetween({ ...day, time: "15:00" }, { ...day, time: "14:00" })).toBeUndefined();
    expect(durationBetween({ ...day, time: "23:30" }, { ...day, day: 21, weekday: 3, time: "00:15" })).toBe(45);
  });
});
