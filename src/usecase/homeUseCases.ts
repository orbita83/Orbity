import { DEFAULT_FOCUS_DURATION, FOCUS_DURATIONS } from "@/model/entities/focusDuration";
import { computeTotalFocusedMinutes, isCycleCompleted } from "@/model/entities/focusSession";
import type { HomeSummary } from "@/model/entities/homeSummary";
import { createProgress } from "@/model/entities/progress";
import { buildStreakWeek, calculateStreak } from "@/model/entities/streak";
import type { IActivityDataSource } from "@/model/datasources/iActivityDataSource";
import type { IDailyActivityDataSource } from "@/model/datasources/iDailyActivityDataSource";
import type { IDataVersionDataSource } from "@/model/datasources/iDataVersionDataSource";
import type { IFocusSessionDataSource } from "@/model/datasources/iFocusSessionDataSource";
import type { IStarDataSource } from "@/model/datasources/iStarDataSource";
import type { IClockService } from "@/model/services/iClockService";
import type { DayChangeListener, IDayChangeService } from "@/model/services/iDayChangeService";
import type { IHomeUseCases } from "@/usecase/iHomeUseCases";

/** Depende direto dos contratos do domínio, não de outros casos de uso (ARCHITECTURE.md §3.1). */
export class HomeUseCases implements IHomeUseCases {
  constructor(
    private readonly dailyActivity: IDailyActivityDataSource,
    private readonly activities: IActivityDataSource,
    private readonly clock: IClockService,
    private readonly dayChangeService?: IDayChangeService,
    private readonly stars?: IStarDataSource,
    private readonly focusSessions?: IFocusSessionDataSource,
    private readonly versionSource?: IDataVersionDataSource,
  ) {}

  dataVersion(): number | undefined {
    return this.versionSource?.current();
  }

  subscribeDayChange(listener: DayChangeListener): () => void {
    return this.dayChangeService ? this.dayChangeService.subscribe(listener) : () => undefined;
  }

  async loadHome(): Promise<HomeSummary> {
    const today = this.clock.todayLocal();
    const [days, counts, hasFocusTargets, starList, activeSession, lastEnded] = await Promise.all([
      this.dailyActivity.listDays(),
      this.activities.getProgressCounts(today),
      this.activities.hasFocusTargets(),
      this.stars?.listAll(),
      this.focusSessions?.getActive(),
      this.focusSessions?.getLatestEnded(),
    ]);
    const streak = calculateStreak(days, today);
    const starsSummary = starList
      ? {
          total: starList.length,
          earnedToday: starList.some((star) => star.sourceType === "streak" && star.earnedDate.equals(today)),
        }
      : {
          total: days.length,
          earnedToday: days.some((day) => day.equals(today)),
        };

    const focusExtras = this.focusSessions
      ? {
          activeSession:
            activeSession && activeSession.status !== "ended"
              ? {
                  id: activeSession.id,
                  targetTitle: activeSession.targetTitle,
                  phase: activeSession.phase,
                  status: activeSession.status,
                  cycleCompleted: isCycleCompleted(activeSession, this.clock.now()),
                }
              : null,
          lastSession:
            lastEnded && lastEnded.endedAt
              ? {
                  targetTitle: lastEnded.targetTitle,
                  focusedMinutes: computeTotalFocusedMinutes(lastEnded, lastEnded.endedAt),
                  completedCycles: lastEnded.completedFocusCycles,
                  endedAt: lastEnded.endedAt,
                }
              : null,
        }
      : {};

    return {
      streak,
      progress: createProgress(counts.completed, counts.total),
      focus: {
        canStart: hasFocusTargets,
        reason: hasFocusTargets ? null : "no-targets",
        durations: FOCUS_DURATIONS,
        defaultDuration: DEFAULT_FOCUS_DURATION,
        ...focusExtras,
      },
      stars: starsSummary,
      week: buildStreakWeek(days, today),
      localNow: this.clock.now(),
    };
  }
}
