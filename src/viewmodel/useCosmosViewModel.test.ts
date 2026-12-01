import { act, renderHook, waitFor } from "@testing-library/react-native";
import { LocalDate } from "@/model/entities/localDate";
import { createStreakStar } from "@/model/entities/star";
import { DataSourceError, SchemaVersionError } from "@/model/errors";
import type { IStreakUseCases } from "@/usecase/iStreakUseCases";
import { useCosmosViewModel } from "@/viewmodel/useCosmosViewModel";

jest.mock("expo-router", () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import("react")>("react");
    React.useEffect(() => callback(), [callback]);
  },
}));

const stars = ["2026-11-01", "2026-11-02", "2026-11-03"].map((day) =>
  createStreakStar(LocalDate.parse(day), `${day}T10:00:00-03:00`),
);

const useCases = (listStars: IStreakUseCases["listStars"]): IStreakUseCases => ({
  recordActivity: jest.fn(),
  getStreak: jest.fn(),
  listStars,
  getStarCount: jest.fn(),
});

describe("useCosmosViewModel", () => {
  it("carrega as estrelas e fica pronto", async () => {
    const stable = useCases(async () => stars);
    const { result } = await renderHook(() => useCosmosViewModel(stable));

    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    expect(result.current[0].stars).toEqual(stars);
    expect(result.current[0].view).toBe("graph");
  });

  it("fica pronto e vazio quando ainda não há estrelas", async () => {
    const stable = useCases(async () => []);
    const { result } = await renderHook(() => useCosmosViewModel(stable));

    await waitFor(() => expect(result.current[0].status).toBe("ready"));
    expect(result.current[0].stars).toEqual([]);
  });

  it("mostra erro com nova tentativa e se recupera", async () => {
    const listStars = jest.fn().mockRejectedValueOnce(new DataSourceError()).mockResolvedValue(stars);
    const stable = useCases(listStars);
    const { result } = await renderHook(() => useCosmosViewModel(stable));

    await waitFor(() => expect(result.current[0].status).toBe("error"));
    expect(result.current[0].error).toEqual({ retryable: true });
    await act(async () => result.current[1].retry());

    expect(result.current[0].status).toBe("ready");
    expect(result.current[0].error).toBeNull();
  });

  it("não oferece nova tentativa quando o banco é de versão mais nova", async () => {
    const listStars = jest.fn().mockRejectedValue(new SchemaVersionError());
    const stable = useCases(listStars);
    const { result } = await renderHook(() => useCosmosViewModel(stable));

    await waitFor(() => expect(result.current[0].status).toBe("error"));
    expect(result.current[0].error).toEqual({ retryable: false });
  });

  it("seleciona, alterna na mesma estrela e limpa", async () => {
    const stable = useCases(async () => stars);
    const { result } = await renderHook(() => useCosmosViewModel(stable));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    await act(async () => result.current[1].handleSelect(stars[1].id));
    expect(result.current[0].selectedId).toBe(stars[1].id);
    await act(async () => result.current[1].handleSelect(stars[1].id));
    expect(result.current[0].selectedId).toBeNull();
    await act(async () => result.current[1].handleSelect(stars[0].id));
    await act(async () => result.current[1].handleClearSelection());
    expect(result.current[0].selectedId).toBeNull();
  });

  it("abrir pela lista seleciona a estrela e volta para a constelação", async () => {
    const stable = useCases(async () => stars);
    const { result } = await renderHook(() => useCosmosViewModel(stable));
    await waitFor(() => expect(result.current[0].status).toBe("ready"));

    await act(async () => result.current[1].handleChangeView("list"));
    expect(result.current[0].view).toBe("list");
    await act(async () => result.current[1].handleOpenFromList(stars[2].id));

    expect(result.current[0]).toMatchObject({ view: "graph", selectedId: stars[2].id });
  });
});
