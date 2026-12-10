import { createFocusSessionFixture } from "@/model/__fixtures__/focusSession.fixture";
import {
  advanceFocusSessionPhase,
  endFocusSession,
  pauseFocusSession,
  type FocusSession,
} from "@/model/entities/focusSession";
import { LocalDate } from "@/model/entities/localDate";
import { KeepAwakeServiceError } from "@/model/errors";
import type { IClockService } from "@/model/services/iClockService";
import type { IKeepAwakeService } from "@/model/services/iKeepAwakeService";
import { FocusScreenUseCases } from "@/usecase/focusScreenUseCases";
import type { IFocusScreenUseCases } from "@/usecase/iFocusScreenUseCases";

type FocusScreenVisibility = Parameters<IFocusScreenUseCases["syncKeepAwake"]>[0]["visibility"];

const START = "2026-11-25T14:00:00-03:00";
const visible: FocusScreenVisibility = { appActive: true, screenFocused: true, sessionConfirmed: true };

const createHarness = () => {
  let nowIso = START;
  const clock: IClockService = {
    now: () => nowIso,
    todayLocal: () => LocalDate.parse(nowIso.slice(0, 10)),
  };
  const setActive = jest.fn<Promise<void>, [string, boolean]>().mockResolvedValue(undefined);
  const keepAwake: IKeepAwakeService = { setActive };
  return {
    useCases: new FocusScreenUseCases(keepAwake, clock),
    setActive,
    setNow: (next: string) => {
      nowIso = next;
    },
  };
};

describe("FocusScreenUseCases.syncKeepAwake (ADR-0005, #335)", () => {
  it("mantém a tela acesa no estudo em execução, visível e com tempo restante", async () => {
    const { useCases, setActive } = createHarness();

    const result = await useCases.syncKeepAwake({
      ownerId: "owner-1",
      session: createFocusSessionFixture(),
      visibility: visible,
    });

    expect(result).toEqual({ keepAwake: true, available: true });
    expect(setActive).toHaveBeenCalledWith("owner-1", true);
  });

  const running = createFocusSessionFixture();
  const cases: [string, FocusSession | null, FocusScreenVisibility][] = [
    ["sem sessão (seleção inicial)", null, visible],
    ["sessão pausada", pauseFocusSession(running, "2026-11-25T14:05:00-03:00"), visible],
    ["sessão encerrada", endFocusSession(running, "2026-11-25T14:05:00-03:00"), visible],
    ["pausa curta do pomodoro", advanceFocusSessionPhase(running, "2026-11-25T14:15:00-03:00"), visible],
    [
      "pausa longa do pomodoro",
      advanceFocusSessionPhase(
        createFocusSessionFixture({ completedFocusCycles: 3 }),
        "2026-11-25T14:15:00-03:00",
      ),
      visible,
    ],
    ["rota sem foco", running, { ...visible, screenFocused: false }],
    ["app fora do primeiro plano", running, { ...visible, appActive: false }],
    ["sessão ainda não confirmada após o retorno", running, { ...visible, sessionConfirmed: false }],
  ];

  it.each(cases)("libera a tela: %s", async (_label, session, visibility) => {
    const { useCases, setActive } = createHarness();
    const result = await useCases.syncKeepAwake({ ownerId: "owner-1", session, visibility });

    expect(result).toEqual({ keepAwake: false, available: true });
    expect(setActive).toHaveBeenCalledWith("owner-1", false);
  });

  it("pausa longa calculada pelo domínio é mesmo fase de pausa", () => {
    const longBreak = advanceFocusSessionPhase(
      createFocusSessionFixture({ completedFocusCycles: 3 }),
      "2026-11-25T14:15:00-03:00",
    );
    expect(longBreak.phase).toBe("long-break");
  });

  it("usa o relógio atual: libera quando o ciclo já terminou, mesmo sem novo tick da tela", async () => {
    const { useCases, setActive, setNow } = createHarness();
    setNow("2026-11-25T14:15:00-03:00");

    const result = await useCases.syncKeepAwake({
      ownerId: "owner-1",
      session: createFocusSessionFixture(),
      visibility: visible,
    });

    expect(result).toEqual({ keepAwake: false, available: true });
    expect(setActive).toHaveBeenCalledWith("owner-1", false);
  });

  it("converte falha do serviço em indisponibilidade, sem rejeitar", async () => {
    const { useCases, setActive } = createHarness();
    setActive.mockRejectedValueOnce(new KeepAwakeServiceError());

    await expect(
      useCases.syncKeepAwake({ ownerId: "owner-1", session: createFocusSessionFixture(), visibility: visible }),
    ).resolves.toEqual({ keepAwake: true, available: false });
  });

  it("também absorve falhas inesperadas do serviço", async () => {
    const { useCases, setActive } = createHarness();
    setActive.mockRejectedValueOnce(new Error("inesperado"));

    await expect(
      useCases.syncKeepAwake({ ownerId: "owner-1", session: null, visibility: visible }),
    ).resolves.toEqual({ keepAwake: false, available: false });
  });

  it("não altera a sessão recebida", async () => {
    const { useCases, setActive } = createHarness();
    setActive.mockRejectedValueOnce(new KeepAwakeServiceError());
    const session = createFocusSessionFixture();
    const before = { ...session };

    await useCases.syncKeepAwake({ ownerId: "owner-1", session, visibility: visible });

    expect(session).toEqual(before);
  });
});

describe("FocusScreenUseCases.releaseKeepAwake", () => {
  it("libera a tela do consumidor sem condições", async () => {
    const { useCases, setActive } = createHarness();

    await expect(useCases.releaseKeepAwake("owner-1")).resolves.toEqual({ keepAwake: false, available: true });
    expect(setActive).toHaveBeenCalledWith("owner-1", false);
  });

  it("não rejeita quando a liberação falha", async () => {
    const { useCases, setActive } = createHarness();
    setActive.mockRejectedValueOnce(new KeepAwakeServiceError());

    await expect(useCases.releaseKeepAwake("owner-1")).resolves.toEqual({ keepAwake: false, available: false });
  });
});
