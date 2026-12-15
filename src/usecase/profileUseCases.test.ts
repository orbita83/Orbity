import { MemoryDailyActivityDataSource } from "@/infra/datasources/memoryDailyActivityDataSource";
import { MemoryFocusSessionDataSource } from "@/infra/datasources/memoryFocusSessionDataSource";
import { createFocusSessionFixture } from "@/model/__fixtures__/focusSession.fixture";
import { ACHIEVEMENT_CATALOG } from "@/model/entities/achievement";
import type { Category } from "@/model/entities/category";
import { LocalDate } from "@/model/entities/localDate";
import type { StudentIdentity } from "@/model/entities/studentProfile";
import { DataSourceError, DomainError, ValidationError } from "@/model/errors";
import type { ICategoryDataSource } from "@/model/datasources/iCategoryDataSource";
import type { ICosmosDataSource } from "@/model/datasources/iCosmosDataSource";
import type { IDailyActivityDataSource } from "@/model/datasources/iDailyActivityDataSource";
import type { IProfileDataSource } from "@/model/datasources/iProfileDataSource";
import type { IClockService } from "@/model/services/iClockService";
import { ProfileUseCases } from "./profileUseCases";

const fixedClock: IClockService = {
  now: () => "2026-11-14T10:00:00-03:00",
  todayLocal: () => LocalDate.parse("2026-11-14"),
};

/** Resumo sem Cosmos nem categorias: o caso de uso funciona só com o perfil e o registro diário. */
const EMPTY_SUMMARY = { achievementsTotal: ACHIEVEMENT_CATALOG.length, litStars: 0, categoriesCount: 0, cosmos: null };

describe("ProfileUseCases", () => {
  let fakeDataSource: IProfileDataSource;
  let dailyActivity: IDailyActivityDataSource;
  let currentIdentity: StudentIdentity;

  const createUseCases = () => new ProfileUseCases(fakeDataSource, dailyActivity, fixedClock);

  beforeEach(() => {
    currentIdentity = { id: "student-1", name: "Alex Silva" };
    dailyActivity = new MemoryDailyActivityDataSource();
    fakeDataSource = {
      getProfile: jest.fn(async () => ({ ...currentIdentity })),
      updateName: jest.fn(async (name: string) => {
        currentIdentity = { ...currentIdentity, name };
        return { ...currentIdentity };
      }),
    };
  });

  describe("getProfile", () => {
    it("deve retornar a identificação guardada com as métricas zeradas quando não há atividade", async () => {
      // Act
      const profile = await createUseCases().getProfile();

      // Assert
      expect(profile).toEqual({ id: "student-1", name: "Alex Silva", streakDays: 0, achievementsCount: 0, studyMinutes: 0, ...EMPTY_SUMMARY });
      expect(fakeDataSource.getProfile).toHaveBeenCalledTimes(1);
    });

    it("deve propagar erro de domínio caso o DataSource falhe", async () => {
      // Arrange
      fakeDataSource.getProfile = jest.fn(async () => {
        throw new DataSourceError("Falha na consulta do perfil.");
      });
      const useCases = createUseCases();

      // Act & Assert
      await expect(useCases.getProfile()).rejects.toThrow(DomainError);
      await expect(useCases.getProfile()).rejects.toThrow("Falha na consulta do perfil.");
    });

    it("deve propagar erro de domínio caso o registro diário falhe", async () => {
      // Arrange
      dailyActivity.listDays = jest.fn(async () => {
        throw new DataSourceError("Falha ao ler o registro diário.");
      });

      // Act & Assert
      await expect(createUseCases().getProfile()).rejects.toThrow("Falha ao ler o registro diário.");
    });
  });

  describe("métricas calculadas (issue #249)", () => {
    const recordDays = async (...days: string[]) => {
      for (const day of days) {
        await dailyActivity.recordDay(LocalDate.parse(day), `${day}T10:00:00-03:00`);
      }
    };

    it("deve calcular a sequência a partir do registro diário, contando os dias consecutivos até hoje", async () => {
      // Arrange
      await recordDays("2026-11-12", "2026-11-13", "2026-11-14");

      // Act & Assert
      expect((await createUseCases().getProfile()).streakDays).toBe(3);
    });

    it("deve manter a sequência viva quando o último dia ativo foi ontem", async () => {
      // Arrange
      await recordDays("2026-11-12", "2026-11-13");

      // Act & Assert
      expect((await createUseCases().getProfile()).streakDays).toBe(2);
    });

    it("deve zerar a sequência quando o último dia ativo foi anteontem ou antes", async () => {
      // Arrange
      await recordDays("2026-11-10", "2026-11-11", "2026-11-12");

      // Act & Assert
      expect((await createUseCases().getProfile()).streakDays).toBe(0);
    });

    it("deve ignorar métricas que o DataSource devolva por engano", async () => {
      // Arrange
      fakeDataSource.getProfile = jest.fn(async () => ({
        id: "student-1",
        name: "Alex Silva",
        streakDays: 12,
        achievementsCount: 5,
        studyMinutes: 42,
      }));

      // Act & Assert
      expect(await createUseCases().getProfile()).toEqual({
        id: "student-1",
        name: "Alex Silva",
        streakDays: 0,
        achievementsCount: 0,
        studyMinutes: 0,
        ...EMPTY_SUMMARY,
      });
    });

    it("devolve só a identificação depois de salvar o nome, sem recalcular as métricas", async () => {
      // Arrange
      await recordDays("2026-11-14");

      // Act
      const updated = await createUseCases().updateName("Ana");

      // Assert
      expect(updated).toEqual({ id: "student-1", name: "Ana" });
    });
  });

  describe("resumo da jornada (issue #379)", () => {
    const cosmosWith = (lit: string[], equipped: string): ICosmosDataSource => ({
      load: jest.fn(async () => ({ balance: 0, lit, equipped })),
      getPreviewUntil: jest.fn(async () => null),
      setPreviewUntil: jest.fn(),
      purchase: jest.fn(),
      equip: jest.fn(),
    });
    const categoriesWith = (count: number): ICategoryDataSource =>
      ({ listAll: jest.fn(async () => Array.from({ length: count }, (_, index) => ({ id: `c${index}` }) as Category)) }) as unknown as ICategoryDataSource;

    it("deve resumir o Cosmos: planeta equipado, constelação em andamento e estrelas acesas", async () => {
      // Arrange
      const cosmos = cosmosWith(["lyra-1", "lyra-2", "lyra-3"], "default-observatory");
      const useCases = new ProfileUseCases(fakeDataSource, dailyActivity, fixedClock, undefined, cosmos, categoriesWith(6));

      // Act
      const profile = await useCases.getProfile();

      // Assert
      expect(profile.litStars).toBe(3);
      expect(profile.categoriesCount).toBe(6);
      expect(profile.cosmos).toEqual({
        worldName: "Observatório de Índigo",
        constellationName: "Lyra",
        constellationLit: 3,
        constellationTotal: 5,
      });
    });

    it("deve seguir para a próxima constelação e mostrar o planeta equipado depois de completar uma", async () => {
      // Arrange
      const lyra = ["lyra-1", "lyra-2", "lyra-3", "lyra-4", "lyra-5"];
      const useCases = new ProfileUseCases(fakeDataSource, dailyActivity, fixedClock, undefined, cosmosWith([...lyra, "cyg-1"], "world-lyra"));

      // Act
      const { cosmos, litStars } = await useCases.getProfile();

      // Assert
      expect(litStars).toBe(6);
      expect(cosmos).toEqual({ worldName: "Cristais de Lyra", constellationName: "Cygnus", constellationLit: 1, constellationTotal: 5 });
    });

    it("deve voltar ao planeta inicial quando o planeta equipado é desconhecido", async () => {
      // Arrange
      const useCases = new ProfileUseCases(fakeDataSource, dailyActivity, fixedClock, undefined, cosmosWith([], "planeta-removido"));

      // Act & Assert
      expect((await useCases.getProfile()).cosmos?.worldName).toBe("Observatório de Índigo");
    });

    it("deve informar o tamanho do catálogo de conquistas para o \"X de N\"", async () => {
      // Act & Assert
      expect((await createUseCases().getProfile()).achievementsTotal).toBe(ACHIEVEMENT_CATALOG.length);
    });

    it("deve propagar a falha do Cosmos, como as demais fontes do perfil", async () => {
      // Arrange
      const cosmos = cosmosWith([], "default-observatory");
      cosmos.load = jest.fn(async () => {
        throw new DataSourceError("Falha ao ler o Cosmos.");
      });
      const useCases = new ProfileUseCases(fakeDataSource, dailyActivity, fixedClock, undefined, cosmos);

      // Act & Assert
      await expect(useCases.getProfile()).rejects.toThrow("Falha ao ler o Cosmos.");
    });

    it("salva o nome mesmo quando uma fonte das métricas falha", async () => {
      // Arrange
      const categories = categoriesWith(1);
      categories.listAll = jest.fn(async () => {
        throw new DataSourceError("Falha ao ler as categorias.");
      });
      const cosmos = cosmosWith([], "earth");
      cosmos.load = jest.fn(async () => {
        throw new DataSourceError("Falha ao ler o Cosmos.");
      });
      const useCases = new ProfileUseCases(fakeDataSource, dailyActivity, fixedClock, undefined, cosmos, categories);

      // Act
      const updated = await useCases.updateName("Ana");

      // Assert
      expect(updated).toEqual({ id: "student-1", name: "Ana" });
      expect(fakeDataSource.updateName).toHaveBeenCalledWith("Ana");
    });
  });

  describe("tempo de estudo (issue #540)", () => {
    const MINUTE_MS = 60_000;
    const ended = (id: string, minutes: number) =>
      createFocusSessionFixture({
        id,
        status: "ended",
        cycleEndsAt: null,
        accumulatedFocusMs: minutes * MINUTE_MS,
        endedAt: "2026-11-13T20:00:00-03:00",
      });

    it("deve somar os minutos focados das sessões encerradas e da ativa até agora", async () => {
      // Arrange: 25 + 15 min encerrados e 10 min do ciclo em andamento (relógio às 10:00).
      const focusSessions = new MemoryFocusSessionDataSource([
        ended("s-1", 25),
        ended("s-2", 15),
        createFocusSessionFixture({
          id: "s-active",
          status: "running",
          phase: "focus",
          accumulatedFocusMs: 0,
          cycleStartedAt: "2026-11-14T09:50:00-03:00",
          cycleEndsAt: "2026-11-14T10:05:00-03:00",
        }),
      ]);
      const useCases = new ProfileUseCases(fakeDataSource, dailyActivity, fixedClock, undefined, undefined, undefined, focusSessions);

      // Act & Assert
      expect((await useCases.getProfile()).studyMinutes).toBe(50);
    });

    it("deve contar só minutos inteiros, sem arredondar para cima", async () => {
      // Arrange
      const focusSessions = new MemoryFocusSessionDataSource([
        createFocusSessionFixture({ id: "s-1", status: "ended", cycleEndsAt: null, accumulatedFocusMs: 59_999 }),
      ]);
      const useCases = new ProfileUseCases(fakeDataSource, dailyActivity, fixedClock, undefined, undefined, undefined, focusSessions);

      // Act & Assert
      expect((await useCases.getProfile()).studyMinutes).toBe(0);
    });
  });

  describe("updateName", () => {
    it("deve atualizar o nome com sucesso e aplicar o trim nos espaços em branco", async () => {
      // Act
      const updated = await createUseCases().updateName("  Maria Clara Oliveira  ");

      // Assert
      expect(updated.name).toBe("Maria Clara Oliveira");
      expect(fakeDataSource.updateName).toHaveBeenCalledWith("Maria Clara Oliveira");
    });

    it("deve rejeitar nome vazio com ValidationError", async () => {
      // Arrange
      const useCases = createUseCases();

      // Act & Assert
      await expect(useCases.updateName("")).rejects.toThrow(ValidationError);
      await expect(useCases.updateName("")).rejects.toThrow("O nome é obrigatório.");
      expect(fakeDataSource.updateName).not.toHaveBeenCalled();
    });

    it("deve rejeitar nome contendo apenas espaços em branco", async () => {
      // Arrange
      const useCases = createUseCases();

      // Act & Assert
      await expect(useCases.updateName("   \t \n  ")).rejects.toThrow(ValidationError);
      await expect(useCases.updateName("   \t \n  ")).rejects.toThrow("O nome é obrigatório.");
      expect(fakeDataSource.updateName).not.toHaveBeenCalled();
    });

    it("deve rejeitar nome que ultrapasse o limite de 60 caracteres", async () => {
      // Arrange
      const useCases = createUseCases();
      const nameWith61Chars = "A".repeat(61);

      // Act & Assert
      await expect(useCases.updateName(nameWith61Chars)).rejects.toThrow(ValidationError);
      await expect(useCases.updateName(nameWith61Chars)).rejects.toThrow(
        "O nome deve ter no máximo 60 caracteres.",
      );
      expect(fakeDataSource.updateName).not.toHaveBeenCalled();
    });

    it("deve aceitar nome exatamente no limite de 60 caracteres", async () => {
      // Arrange
      const nameWith60Chars = "A".repeat(60);

      // Act
      const updated = await createUseCases().updateName(nameWith60Chars);

      // Assert
      expect(updated.name).toBe(nameWith60Chars);
      expect(fakeDataSource.updateName).toHaveBeenCalledWith(nameWith60Chars);
    });
  });
});
