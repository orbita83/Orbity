import { MemoryCosmosDataSource } from "@/infra/datasources/memoryCosmosDataSource";
import { constellations } from "@/model/entities/cosmos";
import { LocalDate } from "@/model/entities/localDate";
import { COSMOS_PREVIEW_CODE, COSMOS_PREVIEW_MINUTES, normalizeCode } from "@/model/entities/cosmosPreview";
import { ValidationError } from "@/model/errors";
import type { IClockService } from "@/model/services/iClockService";
import { CosmosUseCases } from "@/usecase/cosmosUseCases";

const START = Date.parse("2026-12-14T15:00:00-03:00");
const MINUTE = 60_000;

const setup = (balance = 0) => {
  let now = START;
  const clock: IClockService = {
    now: () => new Date(now).toISOString(),
    todayLocal: () => LocalDate.parse("2026-12-14"),
  };
  const store = new MemoryCosmosDataSource(balance);
  const cosmos = new CosmosUseCases(store, undefined, clock);
  return { cosmos, store, advance: (minutes: number) => (now += minutes * MINUTE) };
};

const allStars = constellations.flatMap((group) => group.stars.map((star) => star.id));

describe("código que libera os astros para visualização", () => {
  it("recusa um código desconhecido e não libera nada", async () => {
    const { cosmos } = setup();
    await expect(cosmos.redeemCode("ASTROS")).rejects.toThrow(ValidationError);
    await expect(cosmos.redeemCode("")).rejects.toThrow("Código não reconhecido");
    expect(await cosmos.getPreviewUntil()).toBeNull();
    expect((await cosmos.load()).lit).toEqual([]);
  });

  it("aceita o código sem diferenciar maiúsculas, espaços e hífens", async () => {
    expect(normalizeCode("  orbity astros ")).toBe(normalizeCode(COSMOS_PREVIEW_CODE));
    for (const typed of [COSMOS_PREVIEW_CODE, "orbity-astros", " Orbity Astros ", "ORBITYASTROS"]) {
      const { cosmos } = setup();
      await expect(cosmos.redeemCode(typed)).resolves.toEqual({
        previewUntil: new Date(START + COSMOS_PREVIEW_MINUTES * MINUTE).toISOString(),
      });
    }
  });

  it("acende todas as estrelas só na visualização, sem tocar no saldo nem nas compras", async () => {
    const { cosmos, store } = setup(7);
    await cosmos.redeemCode(COSMOS_PREVIEW_CODE);

    const snapshot = await cosmos.load();
    expect(snapshot.lit).toEqual(allStars);
    expect(snapshot.balance).toBe(7);
    // Nada foi gravado: a fonte de dados continua sem nenhuma estrela acesa.
    expect((await store.load()).lit).toEqual([]);
  });

  it("permite equipar qualquer astro durante a visualização", async () => {
    const { cosmos } = setup();
    await cosmos.redeemCode(COSMOS_PREVIEW_CODE);
    for (const world of ["world-cassiopeia", "world-taurus", "world-sagittarius", "world-carina"]) {
      await cosmos.equip(world);
      expect((await cosmos.load()).equipped).toBe(world);
    }
  });

  it("acaba em 40 minutos: as estrelas voltam ao real e o astro bloqueado volta ao Observatório", async () => {
    const { cosmos, store, advance } = setup();
    await cosmos.redeemCode(COSMOS_PREVIEW_CODE);
    await cosmos.equip("world-sagittarius");

    advance(COSMOS_PREVIEW_MINUTES - 1);
    expect((await cosmos.load()).equipped).toBe("world-sagittarius");

    advance(1);
    expect(await cosmos.getPreviewUntil()).toBeNull();
    expect(await cosmos.load()).toMatchObject({ lit: [], equipped: "default-observatory" });
    expect((await store.load()).equipped).toBe("default-observatory");
    await expect(cosmos.equip("world-sagittarius")).rejects.toThrow(ValidationError);
  });

  it("mantém um astro conquistado de verdade depois que a visualização acaba", async () => {
    const { cosmos, advance } = setup(30);
    for (const id of ["lyra-1", "lyra-2", "lyra-3", "lyra-4", "lyra-5"]) await cosmos.purchase(id);
    await cosmos.equip("world-lyra");
    await cosmos.redeemCode(COSMOS_PREVIEW_CODE);

    advance(COSMOS_PREVIEW_MINUTES + 1);
    expect((await cosmos.load()).equipped).toBe("world-lyra");
  });

  it("aplicar o código de novo recomeça os 40 minutos", async () => {
    const { cosmos, advance } = setup();
    await cosmos.redeemCode(COSMOS_PREVIEW_CODE);
    advance(30);
    const renewed = await cosmos.redeemCode(COSMOS_PREVIEW_CODE);
    expect(Date.parse(renewed.previewUntil)).toBe(START + (30 + COSMOS_PREVIEW_MINUTES) * MINUTE);
    advance(COSMOS_PREVIEW_MINUTES - 1);
    expect(await cosmos.getPreviewUntil()).toBe(renewed.previewUntil);
  });
});
