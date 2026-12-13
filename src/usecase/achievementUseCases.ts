import {
  ACHIEVEMENT_CATALOG,
  countComebacks,
  emptyAchievementMetrics,
  findNewlyReached,
  localHourOf,
  type AchievementActionContext,
  type AchievementDefinition,
  type AchievementMetric,
  type AchievementProgress,
} from "@/model/entities/achievement";
import { isStandaloneTask } from "@/model/entities/task";
import { countCollectedAchievementStars, createAchievementStar } from "@/model/entities/star";
import { calculateStreak } from "@/model/entities/streak";
import type { IAchievementDataSource } from "@/model/datasources/iAchievementDataSource";
import type { IDailyActivityDataSource } from "@/model/datasources/iDailyActivityDataSource";
import type { IFocusSessionDataSource } from "@/model/datasources/iFocusSessionDataSource";
import type { IRoutineDataSource } from "@/model/datasources/iRoutineDataSource";
import type { IStarDataSource } from "@/model/datasources/iStarDataSource";
import type { ITaskDataSource } from "@/model/datasources/iTaskDataSource";
import type { AchievementUnlockedListener, IAchievementEvents } from "@/model/services/iAchievementEvents";
import type { IClockService } from "@/model/services/iClockService";
import type { ISoundService } from "@/model/services/iSoundService";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";

/** Faixas de horário das conquistas secretas de horário (conquistas.md, "Secretas"). */
const NIGHT_END_HOUR = 5;
const EARLY_END_HOUR = 7;

/**
 * Conquistas (RN-0005, issue #216, conquistas.md). Mede as métricas no momento da ação e registra as
 * conquistas atingidas. As estrelas de cada conquista (`definition.reward`) não entram sozinhas: o
 * estudante as coleta pelo botão Coletar (ODS 1.4), uma estrela por unidade da recompensa, idempotente
 * pela chave de cada unidade. Quem já tinha a estrela automática da versão anterior mantém essa estrela
 * como a primeira unidade e coleta só o restante.
 */
export class AchievementUseCases implements IAchievementUseCases {
  constructor(
    private readonly achievements: IAchievementDataSource,
    private readonly stars: IStarDataSource,
    private readonly tasks: ITaskDataSource,
    private readonly routines: IRoutineDataSource,
    private readonly focusSessions: IFocusSessionDataSource,
    private readonly dailyActivity: IDailyActivityDataSource,
    private readonly clock: IClockService,
    private readonly events: IAchievementEvents,
    private readonly catalog: readonly AchievementDefinition[] = ACHIEVEMENT_CATALOG,
    private readonly sound?: ISoundService,
  ) {}

  async listAchievements(): Promise<AchievementProgress[]> {
    const [metrics, unlocked, starList] = await Promise.all([
      this.measure(null),
      this.achievements.listUnlocked(),
      this.stars.listAll(),
    ]);
    const byId = new Map(unlocked.map((item) => [item.achievementId, item]));
    return this.catalog.map((definition) => {
      const record = byId.get(definition.id);
      return Object.freeze({
        definition,
        current: record ? definition.target : Math.min(metrics[definition.metric], definition.target),
        unlocked: record !== undefined,
        unlockedDate: record?.unlockedDate ?? null,
        collected: record ? countCollectedAchievementStars(starList, definition.id, definition.reward) : 0,
      });
    });
  }

  async collectStars(achievementId: string): Promise<number> {
    return this.collect([achievementId]);
  }

  async collectAllStars(): Promise<number> {
    const unlocked = await this.achievements.listUnlocked();
    return this.collect(unlocked.map((item) => item.achievementId));
  }

  /**
   * Credita as unidades que faltam de cada conquista desbloqueada e devolve quantas estrelas entraram
   * agora. Tocar duas vezes não credita em dobro (chave por unidade). Com estrelas novas, toca o som.
   */
  private async collect(achievementIds: readonly string[]): Promise<number> {
    const unlocked = await this.achievements.listUnlocked();
    const unlockedIds = new Set(unlocked.map((item) => item.achievementId));
    const today = this.clock.todayLocal();
    const now = this.clock.now();
    let credited = 0;
    for (const id of achievementIds) {
      const definition = this.catalog.find((item) => item.id === id);
      if (!definition || !unlockedIds.has(id)) continue;
      for (let unit = 1; unit <= definition.reward; unit += 1) {
        if (await this.stars.awardIfNew(createAchievementStar(id, today, now, unit))) credited += 1;
      }
    }
    if (credited > 0) {
      await this.sound?.play("coin");
      // As conquistas de estrelas (Primeira constelação, Céu estrelado) podem ter sido atingidas agora.
      await this.checkAfterAction({ kind: "activity", at: now });
    }
    return credited;
  }

  async checkAfterAction(context: AchievementActionContext): Promise<AchievementDefinition[]> {
    let unlocked: AchievementDefinition[];
    try {
      unlocked = await this.unlockReached(context);
    } catch {
      // D9: uma falha aqui não desfaz a ação do estudante. A próxima verificação tenta de novo e
      // reconcilia as estrelas (D7).
      return [];
    }
    this.events.publish(unlocked);
    if (unlocked.length > 0) {
      // Um som por lote. Sem esperar: o áudio não atrasa a ação do estudante, e `play` nunca lança.
      void this.sound?.play("achievement");
    }
    return unlocked;
  }

  async syncSilently(): Promise<void> {
    await this.unlockReached(null);
  }

  async getUnlockedCount(): Promise<number> {
    return (await this.achievements.listUnlocked()).length;
  }

  subscribeUnlocked(listener: AchievementUnlockedListener): () => void {
    return this.events.subscribe(listener);
  }

  private async unlockReached(context: AchievementActionContext | null): Promise<AchievementDefinition[]> {
    const registered = await this.achievements.listUnlocked();
    const metrics = await this.measure(context);
    const unlockedIds = new Set(registered.map((item) => item.achievementId));
    const today = this.clock.todayLocal();
    const now = this.clock.now();
    // As estrelas das conquistas entram só na coleta, então uma passada pelo catálogo basta.
    const fresh: AchievementDefinition[] = [];
    for (const definition of findNewlyReached(this.catalog, metrics, unlockedIds)) {
      if (await this.achievements.unlockIfNew({ achievementId: definition.id, unlockedAt: now, unlockedDate: today })) {
        fresh.push(definition);
      }
      unlockedIds.add(definition.id);
    }
    return fresh;
  }

  private async measure(context: AchievementActionContext | null): Promise<Record<AchievementMetric, number>> {
    const today = this.clock.todayLocal();
    const [tasks, completedRoutines, focusStats, starCount, days] = await Promise.all([
      this.tasks.listAll(),
      this.routines.countCompletedOccurrences(),
      this.focusSessions.getCompletionStats(),
      this.stars.countAll(),
      this.dailyActivity.listDays(),
    ]);

    const metrics = emptyAchievementMetrics();
    metrics.completedTasks = tasks.filter((task) => isStandaloneTask(task) && task.completed).length;
    metrics.completedRoutines = completedRoutines;
    metrics.focusSessions = focusStats.completedSessions;
    metrics.maxFocusCycles = focusStats.maxFocusCycles;
    metrics.stars = starCount;
    metrics.currentStreak = calculateStreak(days, today).currentDays;
    metrics.comebacks = countComebacks(days, today);

    if (context?.kind === "task") {
      metrics.tasksCompletedToday = await this.achievements.incrementTaskCompletions(today);
      const hour = localHourOf(context.at);
      if (hour !== null && hour < NIGHT_END_HOUR) metrics.nightCompletions = 1;
      else if (hour !== null && hour < EARLY_END_HOUR) metrics.earlyCompletions = 1;
    } else {
      metrics.tasksCompletedToday = await this.achievements.getTaskCompletions(today);
    }
    return metrics;
  }
}
