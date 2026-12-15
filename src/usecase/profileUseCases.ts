import { ACHIEVEMENT_CATALOG } from "@/model/entities/achievement";
import { currentConstellationProgress, equippedWorldName } from "@/model/entities/cosmos";
import { computeTotalFocusedMs } from "@/model/entities/focusSession";
import { calculateStreak } from "@/model/entities/streak";
import type { ProfileCosmos, StudentIdentity, StudentProfile } from "@/model/entities/studentProfile";
import { ValidationError } from "@/model/errors";
import type { IAchievementDataSource } from "@/model/datasources/iAchievementDataSource";
import type { ICategoryDataSource } from "@/model/datasources/iCategoryDataSource";
import type { ICosmosDataSource } from "@/model/datasources/iCosmosDataSource";
import type { IDailyActivityDataSource } from "@/model/datasources/iDailyActivityDataSource";
import type { IFocusSessionDataSource } from "@/model/datasources/iFocusSessionDataSource";
import type { IProfileDataSource } from "@/model/datasources/iProfileDataSource";
import type { IClockService } from "@/model/services/iClockService";
import type { IProfileUseCases } from "@/usecase/iProfileUseCases";

const MS_PER_MINUTE = 60_000;

/**
 * Orquestrador das regras de negócio do perfil do estudante.
 *
 * As métricas são calculadas a cada consulta, nunca guardadas no perfil:
 * - a sequência vem do registro diário, com a mesma regra da Tela Inicial (`calculateStreak`);
 * - conquistas vêm do registro de conquistas alcançadas (#216);
 * - o tempo de estudo soma os minutos focados no Modo Foco: sessões encerradas e a ativa até agora (#540);
 * - o Cosmos (planeta equipado, constelação em andamento e estrelas acesas) e a contagem de
 *   categorias dão o resumo da jornada no Perfil (#379).
 *
 * Depende direto dos contratos do domínio, não de outros casos de uso (ARCHITECTURE.md §3.1).
 */
export class ProfileUseCases implements IProfileUseCases {
  private static readonly MAX_NAME_LENGTH = 60;

  constructor(
    private readonly profileDataSource: IProfileDataSource,
    private readonly dailyActivity: IDailyActivityDataSource,
    private readonly clock: IClockService,
    private readonly achievements?: IAchievementDataSource,
    private readonly cosmos?: ICosmosDataSource,
    private readonly categories?: ICategoryDataSource,
    private readonly focusSessions?: IFocusSessionDataSource,
  ) { }

  async getProfile(): Promise<StudentProfile> {
    const { id, name } = await this.profileDataSource.getProfile();
    return { id, name, ...(await this.loadMetrics()) };
  }

  async updateName(name: string): Promise<StudentIdentity> {
    const normalizedName = name.trim();

    if (!normalizedName) {
      throw new ValidationError("O nome é obrigatório.");
    }

    if (normalizedName.length > ProfileUseCases.MAX_NAME_LENGTH) {
      throw new ValidationError("O nome deve ter no máximo 60 caracteres.");
    }

    // Só a identificação: as métricas não mudam com o nome, e a falha de uma fonte delas (Cosmos,
    // categorias) não deve impedir a gravação nem informar erro com o nome já salvo.
    const { id, name: savedName } = await this.profileDataSource.updateName(normalizedName);
    return { id, name: savedName };
  }

  private async loadMetrics(): Promise<Omit<StudentProfile, keyof StudentIdentity>> {
    const [days, unlocked, snapshot, categories, endedFocusedMs, activeFocus] = await Promise.all([
      this.dailyActivity.listDays(),
      this.achievements?.listUnlocked(),
      this.cosmos?.load(),
      this.categories?.listAll(),
      this.focusSessions?.getEndedFocusedMs(),
      this.focusSessions?.getActive(),
    ]);
    const activeFocusedMs = activeFocus ? computeTotalFocusedMs(activeFocus, this.clock.now()) : 0;
    const streak = calculateStreak(days, this.clock.todayLocal());
    return {
      streakDays: streak.currentDays,
      achievementsCount: unlocked?.length ?? 0,
      achievementsTotal: ACHIEVEMENT_CATALOG.length,
      studyMinutes: Math.floor(((endedFocusedMs ?? 0) + activeFocusedMs) / MS_PER_MINUTE),
      litStars: snapshot?.lit.length ?? 0,
      categoriesCount: categories?.length ?? 0,
      cosmos: snapshot ? toProfileCosmos(snapshot.lit, snapshot.equipped) : null,
    };
  }
}

const toProfileCosmos = (lit: readonly string[], equipped: string): ProfileCosmos => {
  const constellation = currentConstellationProgress(lit);
  return {
    worldName: equippedWorldName(equipped),
    constellationName: constellation.name,
    constellationLit: constellation.lit,
    constellationTotal: constellation.total,
  };
};
