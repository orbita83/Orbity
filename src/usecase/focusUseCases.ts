import { DEFAULT_FOCUS_DURATION, isFocusDuration } from "@/model/entities/focusDuration";
import {
  FOCUS_CYCLE_NOTIFICATION_ID,
  advanceFocusSessionPhase,
  createInitialFocusSession,
  endFocusSession,
  pauseFocusSession,
  resumeFocusSession,
  type FocusPhase,
  type FocusSession,
  type FocusTarget,
  type FocusTargetKind,
} from "@/model/entities/focusSession";
import { calculateStreak } from "@/model/entities/streak";
import { ValidationError } from "@/model/errors";
import type { IActivityDataSource } from "@/model/datasources/iActivityDataSource";
import type { IDailyActivityDataSource } from "@/model/datasources/iDailyActivityDataSource";
import type { IFocusSessionDataSource } from "@/model/datasources/iFocusSessionDataSource";
import type { IClockService } from "@/model/services/iClockService";
import type {
  INotificationService,
  NotificationPermissionStatus,
  ScheduleNotificationInput,
} from "@/model/services/iNotificationService";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import type { IFocusUseCases } from "@/usecase/iFocusUseCases";

const defaultGenerateId = (): string => {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `focus-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const TARGET_REQUIRED_ERROR = "Selecione uma tarefa ou rotina para iniciar o modo foco.";
const INVALID_DURATION_ERROR = "Escolha uma duração válida entre as opções de 5 a 45 minutos.";
const INVALID_PAUSE_INSTANT_ERROR = "O instante da pausa é inválido.";
const NO_ACTIVE_SESSION_ERROR = "Não há sessão de foco ativa no momento.";
const RESUME_FOCUS_OUTSIDE_ERROR = "Retome o foco pelo app.";

function buildCycleNotification(
  phase: FocusPhase,
  targetTitle: string,
  triggerAt: string,
): ScheduleNotificationInput {
  if (phase === "focus") {
    return Object.freeze({
      id: FOCUS_CYCLE_NOTIFICATION_ID,
      title: "Ciclo de foco concluído",
      body: `Bom trabalho em "${targetTitle}"! Hora de fazer uma pausa.`,
      triggerAt,
      data: Object.freeze({ route: "/focus-session" }),
    });
  }
  return Object.freeze({
    id: FOCUS_CYCLE_NOTIFICATION_ID,
    title: "Pausa concluída",
    body: `Sua pausa terminou. Pronto para retomar "${targetTitle}"?`,
    triggerAt,
    data: Object.freeze({ route: "/focus-session" }),
  });
}

/**
 * Orquestração dos ciclos pomodoro do Modo Foco (RF-0019, RN-0001, EC-0007, EC-0008, issue #217).
 * Todo o cálculo de tempo usa `IClockService`, sem depender de timers em memória.
 */

type StartSessionInput = {
  readonly targetKind: FocusTargetKind;
  readonly targetId: string;
  readonly durationMinutes?: number;
};

export class FocusUseCases implements IFocusUseCases {
  constructor(
    private readonly focusSessions: IFocusSessionDataSource,
    private readonly activities: IActivityDataSource,
    private readonly clock: IClockService,
    private readonly notificationService?: INotificationService,
    private readonly generateId: () => string = defaultGenerateId,
    private readonly dailyActivity?: IDailyActivityDataSource,
    private readonly achievements?: IAchievementUseCases,
  ) {}

  now(): string {
    return this.clock.now();
  }

  async loadSnapshot(): Promise<{
    readonly targets: readonly FocusTarget[];
    readonly activeSession: FocusSession | null;
    readonly lastEndedSession: FocusSession | null;
    readonly streakDays: number;
    readonly nowIso: string;
  }> {
    await this.pendingWrites;
    const nowIso = this.clock.now();
    const today = this.clock.todayLocal();
    const [targets, storedActive, days] = await Promise.all([
      this.activities.listFocusTargets ? this.activities.listFocusTargets() : Promise.resolve([]),
      this.focusSessions.getActive(),
      this.dailyActivity ? this.dailyActivity.listDays() : Promise.resolve([]),
    ]);

    let activeSession = storedActive;
    // Defesa em profundidade (EC-0008): se a atividade vinculada não existir mais, encerra a sessão órfã.
    if (
      activeSession &&
      this.activities.listFocusTargets &&
      !targets.some((item) => item.kind === activeSession!.targetKind && item.id === activeSession!.targetId)
    ) {
      const ended = endFocusSession(activeSession, nowIso);
      await this.focusSessions.save(ended);
      await this.cancelCycleNotification();
      activeSession = null;
    }

    const lastEndedSession = await this.focusSessions.getLatestEnded();
    const streakDays = calculateStreak(days, today).currentDays;
    return Object.freeze({
      targets,
      activeSession,
      lastEndedSession,
      streakDays,
      nowIso,
    });
  }

  startSession(input: StartSessionInput): Promise<FocusSession> {
    return this.trackWrite(this.startSessionNow(input));
  }

  pauseSession(pausedAt?: string): Promise<FocusSession> {
    return this.trackWrite(this.pauseSessionNow(pausedAt));
  }

  resumeSession(options?: { breakOnly?: boolean }): Promise<FocusSession> {
    return this.trackWrite(this.resumeSessionNow(options?.breakOnly ?? false));
  }

  advanceCycle(): Promise<FocusSession> {
    return this.trackWrite(this.advanceCycleNow());
  }

  endSession(): Promise<FocusSession | null> {
    return this.trackWrite(this.endSessionNow());
  }

  private async startSessionNow(input: StartSessionInput): Promise<FocusSession> {
    await this.sideEffects; // efeitos do comando anterior antes deste (#398)
    const duration = input.durationMinutes ?? DEFAULT_FOCUS_DURATION;
    if (!isFocusDuration(duration)) {
      throw new ValidationError(INVALID_DURATION_ERROR, "duration");
    }

    const targetId = input.targetId.trim();
    if (!targetId) {
      throw new ValidationError(TARGET_REQUIRED_ERROR, "target");
    }

    const targets = this.activities.listFocusTargets ? await this.activities.listFocusTargets() : [];
    const target = targets.find((item) => item.kind === input.targetKind && item.id === targetId);
    if (!target) {
      throw new ValidationError(TARGET_REQUIRED_ERROR, "target");
    }

    const nowIso = this.clock.now();
    const existingActive = await this.focusSessions.getActive();
    if (existingActive) {
      await this.focusSessions.save(endFocusSession(existingActive, nowIso));
    }

    const session = createInitialFocusSession({
      id: this.generateId(),
      target,
      focusDurationMinutes: duration,
      nowIso,
    });
    await this.focusSessions.save(session);
    await this.scheduleCycleNotification(session);
    return session;
  }

  /**
   * Efeitos que não precisam segurar a resposta ao toque (notificação do ciclo e conquistas), em fila: rodam
   * na ordem dos comandos, depois que a sessão foi salva (#398). Cada passo já trata as próprias falhas.
   */
  private sideEffects: Promise<void> = Promise.resolve();

  private enqueueSideEffect(job: () => Promise<void>): void {
    this.sideEffects = this.sideEffects.then(job).catch(() => undefined);
  }

  /**
   * Gravações da sessão em andamento. Uma leitura espera todas terminarem: ao sair do app, a pausa da tela
   * do foco e o redesenho dos widgets começam juntos, e o widget mostrava o foco ainda correndo (#282).
   */
  private pendingWrites: Promise<void> = Promise.resolve();

  private trackWrite<T>(command: Promise<T>): Promise<T> {
    this.pendingWrites = Promise.allSettled([this.pendingWrites, command]).then(() => undefined);
    return command;
  }

  /** Espera os efeitos em fila terminarem (testes e quem precisa da notificação já ajustada). */
  whenSideEffectsSettled(): Promise<void> {
    return this.sideEffects;
  }

  private async pauseSessionNow(pausedAt?: string): Promise<FocusSession> {
    if (pausedAt !== undefined && Number.isNaN(Date.parse(pausedAt))) {
      throw new ValidationError(INVALID_PAUSE_INSTANT_ERROR, "at");
    }
    // O instante do toque vem antes da espera da fila: a tela já marcou esse momento (#398).
    const at = pausedAt ?? this.clock.now();
    await this.sideEffects; // efeitos do comando anterior antes deste (#398)
    const active = await this.requireActiveSession();
    if (active.status === "paused") {
      return active;
    }
    const paused = pauseFocusSession(active, at);
    await this.saveTransition(paused);
    this.enqueueSideEffect(() => this.cancelCycleNotification());
    return paused;
  }

  private async resumeSessionNow(breakOnly: boolean): Promise<FocusSession> {
    // O instante do toque vem antes da espera da fila: a tela já marcou esse momento (#398).
    const at = this.clock.now();
    await this.sideEffects; // efeitos do comando anterior antes deste (#398)
    const active = await this.requireActiveSession();
    if (active.status === "running") {
      return active;
    }
    // Conferido aqui, depois da fila: um toque antigo no widget não faz o foco contar fora da tela (#433).
    if (breakOnly && active.phase === "focus") {
      throw new ValidationError(RESUME_FOCUS_OUTSIDE_ERROR);
    }
    const resumed = resumeFocusSession(active, at);
    await this.saveTransition(resumed);
    this.enqueueSideEffect(() => this.scheduleCycleNotification(resumed));
    return resumed;
  }

  private async advanceCycleNow(): Promise<FocusSession> {
    await this.sideEffects; // efeitos do comando anterior antes deste (#398)
    const active = await this.requireActiveSession();
    const advanced = advanceFocusSessionPhase(active, this.clock.now());
    await this.saveTransition(advanced);
    await this.scheduleCycleNotification(advanced);
    return advanced;
  }

  private async endSessionNow(): Promise<FocusSession | null> {
    await this.sideEffects; // efeitos do comando anterior antes deste (#398)
    const active = await this.focusSessions.getActive();
    if (!active) {
      await this.cancelCycleNotification();
      return null;
    }
    const ended = endFocusSession(active, this.clock.now());
    await this.focusSessions.save(ended);
    this.enqueueSideEffect(async () => {
      await this.cancelCycleNotification();
      await this.achievements?.checkAfterAction({ kind: "focus", at: ended.updatedAt });
    });
    return ended;
  }

  async ensureNotificationPermission(): Promise<NotificationPermissionStatus> {
    if (!this.notificationService) {
      return "granted";
    }
    try {
      const current = await this.notificationService.getPermissionStatus();
      if (current === "granted") {
        return "granted";
      }
      if (current === "undetermined") {
        return await this.notificationService.requestPermission(() => {
          this.requestingPermission = true;
        });
      }
      return current;
    } catch {
      return "denied";
    } finally {
      this.requestingPermission = false;
    }
  }

  private requestingPermission = false;

  isRequestingPermission(): boolean {
    return this.requestingPermission;
  }

  onCycleNotificationPress(onPress: () => void): () => void {
    if (!this.notificationService?.onNotificationResponse) {
      return () => undefined;
    }
    return this.notificationService.onNotificationResponse((data) => {
      if (data.route !== "/focus-session") {
        return false;
      }
      onPress();
      return true;
    });
  }

  private async requireActiveSession(): Promise<FocusSession> {
    const active = await this.focusSessions.getActive();
    if (!active) {
      throw new ValidationError(NO_ACTIVE_SESSION_ERROR);
    }
    return active;
  }

  /**
   * Grava uma transição da sessão ativa. Se a sessão foi encerrada entre a leitura e a gravação (EC-0008), a
   * transição não aconteceu: falha como sem sessão ativa, antes de qualquer anúncio ou agendamento (#433).
   */
  private async saveTransition(session: FocusSession): Promise<void> {
    if (!(await this.focusSessions.save(session))) {
      throw new ValidationError(NO_ACTIVE_SESSION_ERROR);
    }
  }

  private async scheduleCycleNotification(session: FocusSession): Promise<void> {
    if (!this.notificationService || session.status !== "running" || !session.cycleEndsAt) {
      return;
    }
    try {
      const permission = await this.ensureNotificationPermission();
      if (permission !== "granted") {
        return;
      }
      await this.notificationService.schedule(
        buildCycleNotification(session.phase, session.targetTitle, session.cycleEndsAt),
      );
    } catch {
      // Falha técnica ou permissão negada nunca impede o cronômetro de foco (RF-0019 CA-06).
    }
  }

  private async cancelCycleNotification(): Promise<void> {
    if (!this.notificationService) {
      return;
    }
    try {
      await this.notificationService.cancel(FOCUS_CYCLE_NOTIFICATION_ID);
    } catch {
      // Ignora falha ao cancelar notificação nativa.
    }
  }
}
