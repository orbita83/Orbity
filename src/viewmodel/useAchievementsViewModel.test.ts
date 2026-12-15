import { act, renderHook, waitFor } from "@testing-library/react-native";
import { BackHandler, Platform } from "react-native";
import { ACHIEVEMENT_CATALOG, type AchievementProgress } from "@/model/entities/achievement";
import { LocalDate } from "@/model/entities/localDate";
import { DataSourceError, SchemaVersionError } from "@/model/errors";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";
import { useAchievementsViewModel } from "@/viewmodel/useAchievementsViewModel";

const mockReplace = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import("react")>("react");
    React.useEffect(() => callback(), [callback]);
  },
}));

const byId = (id: string) => ACHIEVEMENT_CATALOG.find((definition) => definition.id === id)!;

const PROGRESS: AchievementProgress[] = ACHIEVEMENT_CATALOG.map((definition) => ({
  definition,
  current: 0,
  unlocked: false,
  unlockedDate: null,
  collected: 0,
}));

const withUnlocked = (...ids: string[]): AchievementProgress[] =>
  PROGRESS.map((item) =>
    ids.includes(item.definition.id)
      ? { ...item, current: item.definition.target, unlocked: true, unlockedDate: LocalDate.parse("2026-12-01") }
      : item,
  );

const fakeUseCases = (list: () => Promise<AchievementProgress[]>): IAchievementUseCases => ({
  listAchievements: jest.fn(list),
  checkAfterAction: jest.fn(),
  syncSilently: jest.fn(),
  getUnlockedCount: jest.fn(),
  subscribeUnlocked: jest.fn(),
  collectStars: jest.fn(async () => 2),
  collectAllStars: jest.fn(async () => 3),
});

describe("useAchievementsViewModel", () => {
  beforeEach(() => {
    mockParams = {};
    mockReplace.mockClear();
  });

  it("D13: esconde as secretas não descobertas e mostra quantas faltam", async () => {
    const useCases = fakeUseCases(async () => withUnlocked("first-task", "night-owl"));
    const { result } = await renderHook(() => useAchievementsViewModel(useCases));

    await waitFor(() => expect(result.current[0].loading).toBe(false));
    const ids = result.current[0].items.map((item) => item.definition.id);
    expect(ids).toContain("night-owl");
    expect(ids).not.toContain("marathon");
    expect(result.current[0].secretsLeft).toBe(4);
  });

  it("FL-0013 3a: a busca ignora acentos e maiúsculas e não revela secretas", async () => {
    const useCases = fakeUseCases(async () => PROGRESS);
    const { result } = await renderHook(() => useAchievementsViewModel(useCases));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].setQuery("SEQUENCIA"));
    expect(result.current[0].items.map((item) => item.definition.id)).toEqual([
      "streak-3",
      "streak-7",
      "streak-14",
      "streak-30",
    ]);

    await act(async () => result.current[1].setQuery(byId("marathon").title));
    expect(result.current[0].items).toEqual([]);
  });

  it("#333: abre e fecha o detalhe de uma conquista", async () => {
    const stable = fakeUseCases(async () => withUnlocked("first-task"));
    const { result } = await renderHook(() => useAchievementsViewModel(stable));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].selected).toBeNull();

    await act(async () => result.current[1].openDetail("first-task"));
    expect(result.current[0].selected?.definition.id).toBe("first-task");

    await act(async () => result.current[1].closeDetail());
    expect(result.current[0].selected).toBeNull();
  });

  it("#333: o toque no toast abre a lista com o detalhe por cima, e fechar mantém o destaque", async () => {
    mockParams = { highlight: "first-task" };
    const stable = fakeUseCases(async () => withUnlocked("first-task"));
    const { result } = await renderHook(() => useAchievementsViewModel(stable));
    await waitFor(() => expect(result.current[0].selected?.definition.id).toBe("first-task"));

    await act(async () => result.current[1].closeDetail());
    expect(result.current[0].selected).toBeNull();
    expect(result.current[0].highlightId).toBe("first-task");
  });

  it("D13: uma secreta não descoberta não abre detalhe", async () => {
    const stable = fakeUseCases(async () => PROGRESS);
    const { result } = await renderHook(() => useAchievementsViewModel(stable));
    await waitFor(() => expect(result.current[0].loading).toBe(false));

    await act(async () => result.current[1].openDetail("marathon"));
    expect(result.current[0].selected).toBeNull();
  });

  it("lê a conquista em destaque vinda do toast", async () => {
    mockParams = { highlight: "first-task" };
    const stable = fakeUseCases(async () => PROGRESS);
    const { result } = await renderHook(() => useAchievementsViewModel(stable));
    await waitFor(() => expect(result.current[0].loading).toBe(false));
    expect(result.current[0].highlightId).toBe("first-task");
  });

  it("traduz as falhas pela subclasse do erro e permite tentar de novo", async () => {
    let attempt = 0;
    const useCases = fakeUseCases(async () => {
      attempt += 1;
      if (attempt === 1) throw new DataSourceError();
      return PROGRESS;
    });
    const { result } = await renderHook(() => useAchievementsViewModel(useCases));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.persistence"));

    await act(async () => result.current[1].reload());
    expect(result.current[0].errorKey).toBeNull();
    expect(result.current[0].items.length).toBeGreaterThan(0);
  });

  it("banco mais novo que o app vira error.schema", async () => {
    const useCases = fakeUseCases(async () => {
      throw new SchemaVersionError();
    });
    const { result } = await renderHook(() => useAchievementsViewModel(useCases));
    await waitFor(() => expect(result.current[0].errorKey).toBe("error.schema"));
  });

  it("volta para Configurações pela ação da tela", async () => {
    const stable = fakeUseCases(async () => PROGRESS);
    const { result } = await renderHook(() => useAchievementsViewModel(stable));
    expect(result.current[0].returnTo).toBe("settings");
    result.current[1].handleReturn();
    expect(mockReplace).toHaveBeenCalledWith("/settings");
  });

  it("aberta pelo troféu do Início, volta para o Início", async () => {
    mockParams = { from: "home" };
    const stable = fakeUseCases(async () => PROGRESS);
    const { result } = await renderHook(() => useAchievementsViewModel(stable));
    expect(result.current[0].returnTo).toBe("home");
    result.current[1].handleReturn();
    expect(mockReplace).toHaveBeenCalledWith("/");
  });

  it("trata o voltar do Android enquanto a tela está aberta e remove o listener ao sair", async () => {
    const stable = fakeUseCases(async () => PROGRESS);
    const original = Platform.OS;
    Object.defineProperty(Platform, "OS", { configurable: true, value: "android" });
    const remove = jest.fn();
    const listener = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove });
    try {
      const view = await renderHook(() => useAchievementsViewModel(stable));
      expect(listener).toHaveBeenCalledWith("hardwareBackPress", expect.any(Function));
      const handler = listener.mock.calls[0][1];
      expect(handler({} as never)).toBe(true);
      expect(mockReplace).toHaveBeenCalledWith("/settings");
      await view.unmount();
      expect(remove).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(Platform, "OS", { configurable: true, value: original });
      listener.mockRestore();
    }
  });

  describe("coleta de estrelas (ODS 1.4)", () => {
    const cosmos = (balance: number): ICosmosUseCases => ({
      load: jest.fn(async () => ({ balance, lit: [], equipped: "default-observatory" })),
      redeemCode: jest.fn(),
      getPreviewUntil: jest.fn(async () => null),
      purchase: jest.fn(),
      equip: jest.fn(),
      subscribeWorldUnlocked: jest.fn(() => () => undefined),
    });

    it("conta as conquistas e as estrelas que faltam coletar e mostra o saldo", async () => {
      const list = withUnlocked("first-task", "tasks-10").map((item) =>
        item.definition.id === "first-task" ? { ...item, collected: 1 } : item,
      );
      const useCases = fakeUseCases(async () => list);
      const store = cosmos(7);
      const { result } = await renderHook(() => useAchievementsViewModel(useCases, store));

      await waitFor(() => expect(result.current[0].balance).toBe(7));
      expect(result.current[0].pendingCount).toBe(1);
      expect(result.current[0].pendingStars).toBe(2);
    });

    it("coletar chama o caso de uso, guarda a coleta para animar e recarrega a lista e o saldo", async () => {
      const useCases = fakeUseCases(async () => withUnlocked("tasks-10"));
      const store = cosmos(9);
      const { result } = await renderHook(() => useAchievementsViewModel(useCases, store));
      await waitFor(() => expect(result.current[0].loading).toBe(false));

      await act(async () => result.current[1].collect("tasks-10"));

      expect(useCases.collectStars).toHaveBeenCalledWith("tasks-10");
      expect(result.current[0].lastCollect).toMatchObject({ target: "tasks-10", amount: 2, balance: 9 });
      expect(result.current[0].collecting).toBeNull();
      expect(store.load).toHaveBeenCalledTimes(2);
    });

    it("Coletar tudo usa a coleta em lote", async () => {
      const useCases = fakeUseCases(async () => withUnlocked("first-task", "tasks-10"));
      const store = cosmos(4);
      const { result } = await renderHook(() => useAchievementsViewModel(useCases, store));
      await waitFor(() => expect(result.current[0].loading).toBe(false));

      await act(async () => result.current[1].collectAll());

      expect(useCases.collectAllStars).toHaveBeenCalledTimes(1);
      expect(result.current[0].lastCollect).toMatchObject({ target: "all", amount: 3 });
    });

    it("sem o saldo novo, a coleta é anunciada só com a quantidade", async () => {
      const useCases = fakeUseCases(async () => withUnlocked("tasks-10"));
      const store = cosmos(9);
      const { result } = await renderHook(() => useAchievementsViewModel(useCases, store));
      await waitFor(() => expect(result.current[0].loading).toBe(false));
      (store.load as jest.Mock).mockRejectedValueOnce(new DataSourceError());

      await act(async () => result.current[1].collect("tasks-10"));

      expect(result.current[0].lastCollect).toMatchObject({ amount: 2, balance: null });
    });

    it("se a coleta funciona e a releitura da lista falha, anuncia a coleta e mostra o erro", async () => {
      let attempt = 0;
      const useCases = fakeUseCases(async () => {
        attempt += 1;
        if (attempt === 2) throw new DataSourceError();
        return withUnlocked("tasks-10");
      });
      const store = cosmos(9);
      const { result } = await renderHook(() => useAchievementsViewModel(useCases, store));
      await waitFor(() => expect(result.current[0].loading).toBe(false));

      await act(async () => result.current[1].collect("tasks-10"));

      expect(result.current[0].lastCollect).toMatchObject({ target: "tasks-10", amount: 2, balance: 9 });
      expect(result.current[0].errorKey).toBe("error.persistence");
    });

    it("se a coleta falha no meio, mostra o erro e relê a lista e o saldo", async () => {
      const useCases = fakeUseCases(async () => withUnlocked("tasks-10"));
      (useCases.collectStars as jest.Mock).mockRejectedValueOnce(new DataSourceError());
      const store = cosmos(9);
      const { result } = await renderHook(() => useAchievementsViewModel(useCases, store));
      await waitFor(() => expect(result.current[0].loading).toBe(false));
      const listCalls = (useCases.listAchievements as jest.Mock).mock.calls.length;

      await act(async () => result.current[1].collect("tasks-10"));

      expect(result.current[0].errorKey).toBe("error.persistence");
      expect(result.current[0].lastCollect).toBeNull();
      await waitFor(() => expect((useCases.listAchievements as jest.Mock).mock.calls.length).toBe(listCalls + 1));
      expect(store.load).toHaveBeenCalledTimes(2);
    });
  });
});
