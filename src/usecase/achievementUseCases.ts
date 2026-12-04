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
import { createAchievementStar } from "@/model/entities/star";
import { calculateStreak } from "@/model/entities/streak";
import type { IAchievementDataSource } from "@/model/datasources/iAchievementDataSource";
import type { IDailyActivityDataSource } from "@/model/datasources/iDailyActivityDataSource";
import type { IFocusSessionDataSource } from "@/model/datasources/iFocusSessionDataSource";
import type { IRoutineDataSource } from "@/model/datasources/iRoutineDataSource";
import type { IStarDataSource } from "@/model/datasources/iStarDataSource";
import type { ITaskDataSource } from "@/model/datasources/iTaskDataSource";
import type { AchievementUnlockedListener, IAchievementEvents } from "@/model/services/iAchievementEvents";
import type { IClockService } from "@/model/services/iClockService";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";

/** Faixas de horário das conquistas secretas de horário (conquistas.md, "Secretas"). */
const NIGHT_END_HOUR = 5;
const EARLY_END_HOUR = 7;

/**
 * Conquistas (RN-0005, issue #216, conquistas.md). Mede as métricas no momento da ação, registra as
 * conquistas atingidas com uma estrela cada e termina sempre: a estrela da conquista só atualiza a
 * métrica `stars` dentro do laço, que tem no máximo o tamanho do catálogo (D6).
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
  ) {}

  async listAchievements(): Promise<AchievementProgress[]> {
    const [metrics, unlocked] = await Promise.all([this.measure(null), this.achievements.listUnlocked()]);
    const byId = new Map(unlocked.map((item) => [item.achievementId, item]));
    return this.catalog.map((definition) => {
      const record = byId.get(definition.id);
      return Object.freeze({
        definition,
        current: record ? definition.target : Math.min(metrics[definition.metric], definition.target),
        unlocked: record !== undefined,
        unlockedDate: record?.unlockedDate ?? null,
      });
    });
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
    // D7: reconcilia a estrela das conquistas já registradas (idempotente pela chave do evento).
    for (const item of registered) {
      await this.stars.awardIfNew(createAchievementStar(item.achievementId, item.unlockedDate, item.unlockedAt));
    }

    const metrics = await this.measure(context);
    const unlockedIds = new Set(registered.map((item) => item.achievementId));
    const today = this.clock.todayLocal();
    const now = this.clock.now();
    const fresh: AchievementDefinition[] = [];

    for (let round = 0; round < this.catalog.length; round += 1) {
      const reached = findNewlyReached(this.catalog, metrics, unlockedIds);
      if (reached.length === 0) break;
      for (const definition of reached) {
        // D7: estrela primeiro, registro depois; uma falha entre os dois é corrigida na próxima verificação.
        await this.stars.awardIfNew(createAchievementStar(definition.id, today, now));
        if (await this.achievements.unlockIfNew({ achievementId: definition.id, unlockedAt: now, unlockedDate: today })) {
          fresh.push(definition);
        }
        unlockedIds.add(definition.id);
      }
      metrics.stars = await this.stars.countAll();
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
