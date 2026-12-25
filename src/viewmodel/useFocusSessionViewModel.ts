import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, BackHandler, Platform } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import {
  DEFAULT_FOCUS_DURATION,
  FOCUS_DURATIONS,
  focusStarsPerBlock,
  type FocusDuration,
} from "@/model/entities/focusDuration";
import {
  CYCLES_BEFORE_LONG_BREAK,
  LONG_BREAK_MINUTES,
  SHORT_BREAK_MINUTES,
  advanceFocusSessionPhase,
  computePhaseProgress,
  computePlanetFocusStage,
  computeRemainingMs,
  computeTotalFocusedMinutes,
  createInitialFocusSession,
  endFocusSession,
  isCycleCompleted,
  pauseFocusSession,
  resumeFocusSession,
  shouldPauseOnLeave,
  type FocusPhase,
  type FocusSession,
  type FocusSessionStatus,
  type FocusTarget,
  type FocusTargetKind,
  type PlanetFocusStage,
} from "@/model/entities/focusSession";
import { ValidationError } from "@/model/errors";
import type { IFocusScreenUseCases } from "@/usecase/iFocusScreenUseCases";
import type { IFocusUseCases } from "@/usecase/iFocusUseCases";

export {
  CYCLES_BEFORE_LONG_BREAK,
  DEFAULT_FOCUS_DURATION,
  FOCUS_DURATIONS,
  LONG_BREAK_MINUTES,
  SHORT_BREAK_MINUTES,
  type FocusDuration,
  type FocusPhase,
  type FocusSession,
  type FocusSessionStatus,
  type FocusTarget,
  type FocusTargetKind,
  type PlanetFocusStage,
};

export type FocusErrorKey = "error.load" | "error.action";
export type FocusNoticeKey = "notice.permission";

export type FocusAnnouncementPayload =
  | {
      readonly kind: "started";
      readonly phase: FocusPhase;
      readonly minutes: number;
      readonly targetTitle: string;
    }
  | {
      readonly kind: "paused";
      readonly remainingMinutes: number;
    }
  | {
      readonly kind: "resumed";
      readonly phase: FocusPhase;
      readonly remainingMinutes: number;
    }
  | {
      readonly kind: "one-minute-left";
      readonly phase: FocusPhase;
    }
  | {
      readonly kind: "cycle-completed";
      readonly phase: FocusPhase;
    }
  | {
      readonly kind: "ended";
      readonly focusedMinutes: number;
    };

export type FocusAnnouncement = FocusAnnouncementPayload & {
  readonly seq: number;
};

export type FocusPrototypeSeed = {
  readonly prototype: true;
  readonly targets?: readonly FocusTarget[];
  readonly activeSession?: FocusSession | null;
  readonly lastEndedSession?: FocusSession | null;
  readonly streakDays?: number;
  readonly nowIso?: string;
  readonly selectedDuration?: FocusDuration;
  readonly permissionNotice?: boolean;
  /** Mostra o aviso de tela acesa indisponível (histórias). */
  readonly keepAwakeNotice?: boolean;
};

export type FocusSessionState = {
  readonly loading: boolean;
  readonly submitting: boolean;
  readonly errorKey: FocusErrorKey | null;
  readonly validationError: string | null;
  readonly permissionNoticeKey: FocusNoticeKey | null;
  /** O sistema não confirmou a tela acesa durante o estudo: o cronômetro segue normalmente (#335). */
  readonly keepAwakeNoticeVisible: boolean;
  readonly targets: readonly FocusTarget[];
  readonly selectedTarget: FocusTarget | null;
  readonly selectedDuration: FocusDuration;
  /** Estrelas do Cosmos por bloco completo da duração escolhida (RF-0017). */
  readonly starsPerBlock: number;
  readonly activeSession: FocusSession | null;
  readonly lastEndedSession: FocusSession | null;
  readonly lastEndedFocusedMinutes: number | null;
  readonly streakDays: number;
  readonly remainingMs: number;
  readonly timerLabel: string;
  readonly cycleCompleted: boolean;
  readonly phaseProgress: number;
  readonly planetFocusStage: PlanetFocusStage;
  readonly currentCycleInSet: number;
  readonly totalFocusedMinutes: number;
  readonly confirmEndVisible: boolean;
  /** Aviso de que sair da tela pausa o foco em andamento (RF-0019 CA-08). */
  readonly confirmLeaveVisible: boolean;
  readonly announcement: FocusAnnouncement | null;
  /** Tela em foco e app em primeiro plano: fora disso, o planeta 3D pausa sem desmontar (#610, #397). */
  readonly screenVisible?: boolean;
};

export type FocusSessionActions = {
  readonly reload: () => Promise<void>;
  readonly selectTarget: (target: FocusTarget) => void;
  readonly selectDuration: (duration: FocusDuration) => void;
  readonly start: () => Promise<void>;
  readonly pause: () => Promise<void>;
  readonly resume: () => Promise<void>;
  readonly advanceCycle: () => Promise<void>;
  readonly requestEnd: () => void;
  readonly cancelEnd: () => void;
  readonly confirmEnd: () => Promise<void>;
  readonly dismissPermissionNotice: () => void;
  readonly dismissKeepAwakeNotice: () => void;
  /** Volta ao Início; com foco em andamento, pede confirmação antes. */
  readonly handleBack: () => void;
  readonly cancelLeave: () => void;
  readonly confirmLeave: () => Promise<void>;
};

const ONE_MINUTE_MS = 60_000;
const TICK_INTERVAL_MS = 1_000;
const PROTOTYPE_DEFAULT_NOW = "2026-11-25T14:00:00-03:00";

/** Saída que ainda deve uma pausa, com o instante dela; `permissionRequest` marca o pedido de permissão do sistema,
 * que também tira o app do primeiro plano sem ser uma saída do estudante. */
type OwedLeave = { readonly at: string; readonly permissionRequest: boolean };

/** Gera um consumidor de tela acesa por montagem da tela (ADR-0005). */
let keepAwakeOwnerSeq = 0;
const nextKeepAwakeOwnerId = (): string => `focus-screen-${++keepAwakeOwnerSeq}`;

function isPrototypeSeed(
  source: IFocusUseCases | FocusPrototypeSeed | undefined,
): source is FocusPrototypeSeed {
  return Boolean(source && "prototype" in source && source.prototype === true);
}

/** Formata milissegundos restantes como `MM:SS` arredondando segundos parciais para cima. */
export function formatTimerMmSs(remainingMs: number): string {
  const safeMs = Math.max(0, remainingMs);
  const totalSeconds = safeMs === 0 ? 0 : Math.ceil(safeMs / 1_000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function cycleMinutes(phase: FocusPhase, focusDurationMinutes: FocusDuration): number {
  if (phase === "short-break") return SHORT_BREAK_MINUTES;
  if (phase === "long-break") return LONG_BREAK_MINUTES;
  return focusDurationMinutes;
}

function computeCycleInSet(session: FocusSession | null): number {
  if (!session) return 1;
  if (session.phase === "focus") {
    return (session.completedFocusCycles % CYCLES_BEFORE_LONG_BREAK) + 1;
  }
  const completedInSet = session.completedFocusCycles % CYCLES_BEFORE_LONG_BREAK;
  return completedInSet === 0 ? CYCLES_BEFORE_LONG_BREAK : completedInSet;
}

/**
 * Estado e ações do cronômetro pomodoro do Modo Foco (RF-0019, RN-0001, RN-0006, EC-0007, issue #217).
 * O tick de 1 segundo apenas relê `useCases.now()` para recalcular o tempo restante por `cycleEndsAt`,
 * garantindo precisão mesmo após segundo plano, bloqueio de tela ou reabertura do app.
 *
 * Sair da tela ou do app pausa o foco em andamento (RF-0019 CA-08): o voltar pede confirmação antes, e as
 * saídas que não dá para interromper (segundo plano, toque numa notificação) pausam direto.
 *
 * Também mantém a tela acesa durante o estudo ativo e visível (ADR-0005, #335): acompanha o foco da
 * rota e o `AppState`, só pede a tela acesa depois de confirmar a sessão atual e libera ao perder a
 * visibilidade ou ao desmontar. `screenSource` substitui o caso de uso em testes.
 */
export const useFocusSessionViewModel = (
  source?: IFocusUseCases | FocusPrototypeSeed,
  screenSource?: IFocusScreenUseCases,
): [FocusSessionState, FocusSessionActions] => {
  const prototypeMode = isPrototypeSeed(source);
  const injectedUseCases = prototypeMode ? undefined : source;
  const useCases = resolveUseCase(injectedUseCases, container.useCases.focus);
  const screenUseCases = resolveUseCase(screenSource, container.useCases.focusScreen);

  const [loading, setLoading] = useState<boolean>(() => !prototypeMode);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorKey, setErrorKey] = useState<FocusErrorKey | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [permissionNoticeKey, setPermissionNoticeKey] = useState<FocusNoticeKey | null>(() =>
    prototypeMode && source.permissionNotice ? "notice.permission" : null,
  );
  const [targets, setTargets] = useState<readonly FocusTarget[]>(() =>
    prototypeMode && source.targets ? [...source.targets] : [],
  );
  const [selectedTarget, setSelectedTarget] = useState<FocusTarget | null>(() =>
    prototypeMode && source.targets && source.targets.length > 0 ? source.targets[0] : null,
  );
  const [selectedDuration, setSelectedDuration] = useState<FocusDuration>(() =>
    prototypeMode && source.selectedDuration ? source.selectedDuration : DEFAULT_FOCUS_DURATION,
  );
  const [activeSession, setActiveSession] = useState<FocusSession | null>(() =>
    prototypeMode ? (source.activeSession ?? null) : null,
  );
  const [lastEndedSession, setLastEndedSession] = useState<FocusSession | null>(() =>
    prototypeMode ? (source.lastEndedSession ?? null) : null,
  );
  const [streakDays, setStreakDays] = useState<number>(() =>
    prototypeMode ? (source.streakDays ?? 0) : 0,
  );
  const [nowIso, setNowIso] = useState<string>(() =>
    prototypeMode ? (source.nowIso ?? PROTOTYPE_DEFAULT_NOW) : useCases.now(),
  );
  const [confirmEndVisible, setConfirmEndVisible] = useState<boolean>(false);
  const [confirmLeaveVisible, setConfirmLeaveVisible] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<FocusAnnouncement | null>(null);
  const [keepAwakeOwnerId] = useState<string>(nextKeepAwakeOwnerId);
  const [keepAwakeIssue, setKeepAwakeIssue] = useState<boolean>(() =>
    prototypeMode ? Boolean(source.keepAwakeNotice) : false,
  );
  const [keepAwakeNoticeDismissed, setKeepAwakeNoticeDismissed] = useState<boolean>(false);
  /** A recarga depois de um comando falhou: a sessão segue na tela, mas a tela acesa ficou sem confirmação. */
  const [reconfirmFailed, setReconfirmFailed] = useState<boolean>(false);
  const [screenFocused, setScreenFocused] = useState<boolean>(false);
  const [appActive, setAppActive] = useState<boolean>(() => AppState.currentState === "active");
  /** Muda a cada perda de visibilidade; só um carregamento iniciado depois dela confirma a sessão. */
  const [visibilityEpoch, setVisibilityEpoch] = useState<number>(0);
  const [confirmedEpoch, setConfirmedEpoch] = useState<number>(-1);

  const mountedRef = useRef<boolean>(true);
  const latestRequestRef = useRef<number>(0);
  const announcementSeqRef = useRef<number>(0);
  const announcedOneMinuteCycleRef = useRef<string | null>(null);
  const announcedCompletedCycleRef = useRef<string | null>(null);
  const visibilityEpochRef = useRef<number>(0);
  const appActiveRef = useRef<boolean>(appActive);
  const screenFocusedRef = useRef<boolean>(false);
  const keepAwakeSyncRef = useRef<number>(0);
  const activeSessionRef = useRef<FocusSession | null>(activeSession);
  /** Saídas já ocorridas (nunca o estado inicial), para pausar também o comando que terminar depois delas. */
  const awayRef = useRef<{ app: boolean; route: boolean }>({ app: false, route: false });
  /** Pausa devida por uma saída, com o instante dela. Voltar ao app não a apaga se há um comando em andamento. */
  const pendingLeaveRef = useRef<OwedLeave | null>(null);
  /** Pausa de saída que não foi salva: é tentada de novo na volta, com o instante original. */
  const failedLeaveRef = useRef<OwedLeave | null>(null);
  /** Voltar tocado durante um comando: decide depois que ele terminar, com a sessão já confirmada. */
  const deferredBackRef = useRef<"ask" | "confirmed" | null>(null);
  const submittingRef = useRef<boolean>(false);
  /** Pausa de saída que está sendo gravada: uma nova saída durante ela continua valendo o instante da primeira. */
  const savingLeaveRef = useRef<OwedLeave | null>(null);
  const loadingRef = useRef<boolean>(loading);
  /** Muda a cada perda de foco da rota: uma saída confirmada só navega se ainda for a mesma visita. */
  const routeVisitRef = useRef<number>(0);
  /** Antes do primeiro snapshot não se sabe se há foco em andamento: a pausa devida espera por ele. */
  const [sessionLoaded, setSessionLoaded] = useState<boolean>(prototypeMode);
  const sessionLoadedRef = useRef<boolean>(prototypeMode);
  /** Sempre a versão mais recente, para os listeners de saída não serem recriados a cada tick. */
  const pauseOnLeaveRef = useRef<() => void>(() => undefined);

  const nowIsoRef = useRef<string>(nowIso);
  useEffect(() => {
    activeSessionRef.current = activeSession;
    nowIsoRef.current = nowIso;
    submittingRef.current = submitting;
    sessionLoadedRef.current = sessionLoaded;
    loadingRef.current = loading;
  }, [activeSession, loading, nowIso, sessionLoaded, submitting]);

  const emitAnnouncement = useCallback(
    (payload: FocusAnnouncementPayload): void => {
      const seq = ++announcementSeqRef.current;
      setAnnouncement({ ...payload, seq });
    },
    [],
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /**
   * Descarta as recargas ainda em andamento depois de uma ação que muda a sessão: o snapshot delas
   * foi lido antes da mudança e não pode substituir a sessão nem confirmá-la para a tela acesa.
   * Também revoga a confirmação anterior, que valia para a sessão de antes do comando: só a recarga
   * pós-comando ou a recarga de retorno confirmam de novo.
   */
  const invalidatePendingLoads = useCallback((): void => {
    latestRequestRef.current += 1;
    setConfirmedEpoch(-1);
  }, []);

  // Estável: lê a sessão pela ref, para o tick e as recargas não recriarem o listener do voltar.
  const handleBack = useCallback(() => {
    // Durante um comando ou o primeiro carregamento ainda não se sabe se há foco a pausar: decide depois.
    if (submittingRef.current || loadingRef.current) {
      deferredBackRef.current = "ask";
      return;
    }
    if (shouldPauseOnLeave(activeSessionRef.current, prototypeMode ? nowIsoRef.current : useCases.now())) {
      setConfirmLeaveVisible(true);
      return;
    }
    router.navigate("/");
  }, [prototypeMode, useCases]);

  const loadSnapshot = useCallback(async (options: { readonly afterCommand?: boolean; readonly keepError?: boolean } = {}): Promise<void> => {
    if (prototypeMode) {
      return;
    }
    const request = ++latestRequestRef.current;
    const epoch = visibilityEpochRef.current;
    const isCurrent = () => mountedRef.current && request === latestRequestRef.current;
    try {
      const snapshot = await useCases.loadSnapshot();
      if (!isCurrent()) return;
      // Um carregamento iniciado antes da última saída da tela não confirma a sessão para a tela acesa.
      if (epoch === visibilityEpochRef.current) {
        setConfirmedEpoch(epoch);
      }
      setTargets(snapshot.targets);
      setActiveSession(snapshot.activeSession);
      setSessionLoaded(true);
      setLastEndedSession(snapshot.lastEndedSession);
      setStreakDays(snapshot.streakDays);
      setNowIso(snapshot.nowIso);
      setSelectedTarget((current) => {
        if (current && snapshot.targets.some((t) => t.kind === current.kind && t.id === current.id)) {
          return current;
        }
        return snapshot.targets[0] ?? null;
      });
      // A recarga que reconcilia uma gravação que falhou mantém o aviso da ação até um novo toque.
      if (!options.keepError) setErrorKey(null);
      setLoading(false);
      // Só apaga o aviso que veio da recarga; o que veio do serviço de tela acesa segue o serviço.
      setReconfirmFailed(false);
    } catch {
      if (!isCurrent()) return;
      if (options.afterCommand) {
        // A sessão já gravada continua na tela, sem erro de carregamento. A tela acesa fica sem nova
        // confirmação: o aviso explica, e a recarga de retorno (foco ou primeiro plano) recupera.
        setReconfirmFailed(true);
        setKeepAwakeNoticeDismissed(false);
        return;
      }
      setErrorKey("error.load");
      setLoading(false);
    }
  }, [prototypeMode, useCases]);

  const reload = useCallback((): Promise<void> => loadSnapshot(), [loadSnapshot]);

  /**
   * Recarga depois de um comando que mudou a sessão. Só acontece com o app ativo e a tela em foco:
   * fora disso, quem reconcilia e confirma a sessão é a recarga de retorno (foco da rota ou `AppState`),
   * para a tela acesa não ativar antes dela (ADR-0005).
   */
  const reloadAfterCommand = useCallback((options: { readonly keepError?: boolean } = {}): void => {
    if (appActiveRef.current && screenFocusedRef.current) {
      void loadSnapshot({ afterCommand: true, keepError: options.keepError });
    }
  }, [loadSnapshot]);

  // Recarrega ao ganhar foco.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  // Intercepta o botão voltar do Android.
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        if (confirmEndVisible) {
          setConfirmEndVisible(false);
          return true;
        }
        if (confirmLeaveVisible) {
          setConfirmLeaveVisible(false);
          return true;
        }
        handleBack();
        return true;
      });
      return () => subscription.remove();
    }, [confirmEndVisible, confirmLeaveVisible, handleBack]),
  );

  const loseVisibility = useCallback((): void => {
    visibilityEpochRef.current += 1;
    setVisibilityEpoch(visibilityEpochRef.current);
  }, []);

  const registerLeave = useCallback((): void => {
    deferredBackRef.current = null;
    // Fica a saída mais antiga ainda não paga, para guardar o tempo do instante certo.
    pendingLeaveRef.current ??= failedLeaveRef.current ?? savingLeaveRef.current ?? {
      at: useCases.now(),
      permissionRequest: useCases.isRequestingPermission?.() ?? false,
    };
    failedLeaveRef.current = null;
    pauseOnLeaveRef.current();
  }, [useCases]);

  const registerReturn = useCallback((): void => {
    if (failedLeaveRef.current) {
      pendingLeaveRef.current = failedLeaveRef.current;
      failedLeaveRef.current = null;
      pauseOnLeaveRef.current();
      return;
    }
    if (awayRef.current.app || awayRef.current.route) return;
    const settled = sessionLoadedRef.current && !submittingRef.current;
    if (settled || pendingLeaveRef.current?.permissionRequest) {
      pendingLeaveRef.current = null;
    }
  }, []);

  // Foco da rota para a tela acesa (ADR-0005) e para pausar ao sair. Callback estável: recriar listeners
  // não troca o consumidor nem conta como saída.
  useFocusEffect(
    useCallback(() => {
      awayRef.current.route = false;
      registerReturn();
      screenFocusedRef.current = true;
      setScreenFocused(true);
      return () => {
        screenFocusedRef.current = false;
        routeVisitRef.current += 1;
        loseVisibility();
        setScreenFocused(false);
        awayRef.current.route = true;
        registerLeave();
      };
    }, [loseVisibility, registerLeave, registerReturn]),
  );

  // Primeiro plano do app para a tela acesa (ADR-0005) e para pausar ao sair.
  useEffect(() => {
    if (prototypeMode) return;
    const subscription = AppState.addEventListener("change", (nextState) => {
      const active = nextState === "active";
      if (appActiveRef.current && !active) {
        loseVisibility();
      }
      appActiveRef.current = active;
      setAppActive(active);
      if (active) {
        awayRef.current.app = false;
        registerReturn();
      } else if (nextState === "background") {
        awayRef.current.app = true;
        registerLeave();
      }
    });
    return () => subscription.remove();
  }, [loseVisibility, prototypeMode, registerLeave, registerReturn]);

  // Recalcula imediatamente ao retornar do segundo plano ou desbloqueio de tela (RF-0019 CA-05).
  useEffect(() => {
    if (prototypeMode) return;
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void reload();
      }
    });
    return () => subscription.remove();
  }, [prototypeMode, reload]);

  const remainingMs = activeSession ? computeRemainingMs(activeSession, nowIso) : selectedDuration * ONE_MINUTE_MS;
  const cycleCompleted = activeSession ? isCycleCompleted(activeSession, nowIso) : false;

  const sessionConfirmed = confirmedEpoch === visibilityEpoch && errorKey !== "error.load";

  // Tela acesa (ADR-0005): reavalia nas transições de visibilidade, de sessão e no fim do ciclo,
  // nunca a cada tick. Só o resultado do pedido mais recente atualiza o aviso.
  useEffect(() => {
    if (prototypeMode) return;
    const request = ++keepAwakeSyncRef.current;
    void screenUseCases
      .syncKeepAwake({
        ownerId: keepAwakeOwnerId,
        session: activeSession,
        visibility: { appActive, screenFocused, sessionConfirmed },
      })
      .then((result) => {
        if (!mountedRef.current || request !== keepAwakeSyncRef.current) return;
        setKeepAwakeIssue(result.keepAwake && !result.available);
      });
  }, [
    activeSession,
    appActive,
    cycleCompleted,
    keepAwakeOwnerId,
    prototypeMode,
    screenFocused,
    screenUseCases,
    sessionConfirmed,
  ]);

  // Liberação incondicional do consumidor ao desmontar (ADR-0005).
  useEffect(() => {
    if (prototypeMode) return;
    return () => {
      keepAwakeSyncRef.current += 1;
      void screenUseCases.releaseKeepAwake(keepAwakeOwnerId);
    };
  }, [keepAwakeOwnerId, prototypeMode, screenUseCases]);

  // Tick visual de 1s apenas relendo o relógio injetado; para assim que o ciclo chega a 00:00.
  useEffect(() => {
    if (prototypeMode || !activeSession || activeSession.status !== "running" || cycleCompleted) {
      return;
    }
    const timer = setInterval(() => {
      if (mountedRef.current) {
        setNowIso(useCases.now());
      }
    }, TICK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [activeSession, cycleCompleted, prototypeMode, useCases]);

  // Anúncios acessíveis discretos nos marcos de 1 minuto restante e fim do ciclo (nunca a cada segundo).
  useEffect(() => {
    if (!activeSession || activeSession.status !== "running") {
      return;
    }
    const cycleKey = `${activeSession.id}:${activeSession.cycleStartedAt}`;
    if (remainingMs === 0 && announcedCompletedCycleRef.current !== cycleKey) {
      announcedCompletedCycleRef.current = cycleKey;
      emitAnnouncement({ kind: "cycle-completed", phase: activeSession.phase });
      return;
    }
    if (
      activeSession.cycleDurationMs > ONE_MINUTE_MS &&
      remainingMs > 0 &&
      remainingMs <= ONE_MINUTE_MS &&
      announcedOneMinuteCycleRef.current !== cycleKey
    ) {
      announcedOneMinuteCycleRef.current = cycleKey;
      emitAnnouncement({ kind: "one-minute-left", phase: activeSession.phase });
    }
  }, [activeSession, emitAnnouncement, remainingMs]);

  const selectTarget = useCallback((target: FocusTarget) => {
    setSelectedTarget(target);
    setValidationError(null);
  }, []);

  const selectDuration = useCallback((duration: FocusDuration) => {
    setSelectedDuration(duration);
    setValidationError(null);
  }, []);

  const dismissPermissionNotice = useCallback(() => {
    setPermissionNoticeKey(null);
  }, []);

  const dismissKeepAwakeNotice = useCallback(() => {
    setKeepAwakeNoticeDismissed(true);
  }, []);

  const start = useCallback(async (): Promise<void> => {
    if (submitting) return;
    setValidationError(null);
    setErrorKey(null);

    if (prototypeMode) {
      if (!selectedTarget) return;
      const created = createInitialFocusSession({
        id: `proto-${Date.now()}`,
        target: selectedTarget,
        focusDurationMinutes: selectedDuration,
        nowIso,
      });
      setActiveSession(created);
      emitAnnouncement({
        kind: "started",
        phase: created.phase,
        minutes: selectedDuration,
        targetTitle: created.targetTitle,
      });
      return;
    }

    setSubmitting(true);
    try {
      const created = await useCases.startSession({
        targetKind: selectedTarget?.kind ?? "standalone-task",
        targetId: selectedTarget?.id ?? "",
        durationMinutes: selectedDuration,
      });
      const permission = await useCases.ensureNotificationPermission();
      if (!mountedRef.current) return;
      invalidatePendingLoads();
      reloadAfterCommand();
      setNowIso(useCases.now());
      setActiveSession(created);
      setPermissionNoticeKey(permission === "granted" ? null : "notice.permission");
      setSubmitting(false);
      emitAnnouncement({
        kind: "started",
        phase: created.phase,
        minutes: created.focusDurationMinutes,
        targetTitle: created.targetTitle,
      });
    } catch (caught: unknown) {
      if (!mountedRef.current) return;
      setSubmitting(false);
      if (caught instanceof ValidationError) {
        setValidationError(caught.message);
      } else {
        setErrorKey("error.action");
      }
    }
  }, [emitAnnouncement, invalidatePendingLoads, nowIso, prototypeMode, reloadAfterCommand, selectedDuration, selectedTarget, submitting, useCases]);

  /** Pausa e informa se a sessão ficou pausada (`false` se há outro comando em andamento ou se a gravação falhou). `at` é o instante da saída. */
  const pauseActive = useCallback(async (at?: string): Promise<boolean> => {
    if (submitting || !activeSession) return false;
    if (prototypeMode) {
      const paused = pauseFocusSession(activeSession, nowIso);
      setActiveSession(paused);
      emitAnnouncement({
        kind: "paused",
        remainingMinutes: Math.max(1, Math.ceil(computeRemainingMs(paused, nowIso) / ONE_MINUTE_MS)),
      });
      return true;
    }
    // Já na chamada, sem esperar o próximo render: um voltar adiado também espera esta pausa.
    submittingRef.current = true;
    setSubmitting(true);
    setErrorKey(null);
    // O cronômetro muda na hora (#398); a gravação confirma a sessão e, se falhar, volta ao estado anterior.
    const previous = activeSession;
    // Antes da marcação otimista: uma recarga já em andamento não a desfaz, e a confirmação da sessão de
    // antes não vale para a tela acesa enquanto a gravação não termina (ADR-0005).
    invalidatePendingLoads();
    const tappedAt = at ?? useCases.now();
    setNowIso(tappedAt);
    setActiveSession(pauseFocusSession(previous, tappedAt));
    try {
      const paused = await useCases.pauseSession(at);
      if (!mountedRef.current) return true;
      invalidatePendingLoads();
      reloadAfterCommand();
      const currentNow = useCases.now();
      setNowIso(currentNow);
      setActiveSession(paused);
      setSubmitting(false);
      emitAnnouncement({
        kind: "paused",
        remainingMinutes: Math.max(1, Math.ceil(computeRemainingMs(paused, currentNow) / ONE_MINUTE_MS)),
      });
      return true;
    } catch {
      if (!mountedRef.current) return false;
      // A pausa devida por uma saída falhou: o voltar adiado não sai da tela, para o erro ser visto.
      if (at !== undefined) deferredBackRef.current = null;
      setActiveSession(previous);
      setSubmitting(false);
      setErrorKey("error.action");
      // A confirmação foi revogada no toque: a recarga reconcilia a sessão salva e confirma de novo,
      // sem apagar o aviso de falha.
      reloadAfterCommand({ keepError: true });
      return false;
    }
  }, [activeSession, emitAnnouncement, invalidatePendingLoads, nowIso, prototypeMode, reloadAfterCommand, submitting, useCases]);

  const pause = useCallback(async (): Promise<void> => {
    await pauseActive();
  }, [pauseActive]);

  const cancelLeave = useCallback(() => {
    setConfirmLeaveVisible(false);
  }, []);

  const confirmLeave = useCallback(async (): Promise<void> => {
    setConfirmLeaveVisible(false);
    if (submitting) {
      deferredBackRef.current = "confirmed";
      return;
    }
    const now = prototypeMode ? nowIso : useCases.now();
    const visit = routeVisitRef.current;
    if (shouldPauseOnLeave(activeSession, now) && !(await pauseActive())) {
      return; // A pausa não foi salva: fica na tela, com o aviso da falha.
    }
    if (visit !== routeVisitRef.current) return; // Outra navegação aconteceu enquanto a pausa era salva.
    deferredBackRef.current = null;
    router.navigate("/");
  }, [activeSession, nowIso, pauseActive, prototypeMode, submitting, useCases]);

  useEffect(() => {
    pauseOnLeaveRef.current = () => {
      const leave = pendingLeaveRef.current;
      if (prototypeMode || submitting || !leave) return;
      const away = () => awayRef.current.app || awayRef.current.route;
      if (!shouldPauseOnLeave(activeSession, leave.at)) {
        // Fora da tela ou antes do primeiro snapshot, a pausa continua devida: uma recarga ainda pode trazer
        // um foco em andamento.
        if (sessionLoaded && !away()) pendingLeaveRef.current = null;
        return;
      }
      // Uma tentativa por saída: sem isso, uma falha persistente repetiria a gravação sem parar.
      pendingLeaveRef.current = null;
      setConfirmLeaveVisible(false);
      savingLeaveRef.current = leave;
      void pauseActive(leave.at).then((paused) => {
        if (savingLeaveRef.current === leave) savingLeaveRef.current = null;
        // Na tela, o erro já está visível e o estudante decide; fora dela, tenta de novo na volta.
        if (!paused && away()) failedLeaveRef.current = leave;
      });
    };
  }, [activeSession, pauseActive, prototypeMode, sessionLoaded, submitting]);

  // Um comando ou uma recarga que termina depois da saída também deixa o foco pausado.
  useEffect(() => {
    if (!submitting) pauseOnLeaveRef.current();
  }, [activeSession, sessionLoaded, submitting]);

  // Conclui o voltar que esperava um comando: só sai com a sessão salva.
  useEffect(() => {
    const deferred = deferredBackRef.current;
    // `submittingRef` já indica a pausa devida que começou neste mesmo commit: o voltar espera por ela.
    if (loading || submitting || submittingRef.current || !deferred) return;
    deferredBackRef.current = null;
    if (deferred === "confirmed") void confirmLeave();
    else handleBack();
  }, [confirmLeave, handleBack, loading, submitting]);

  const resume = useCallback(async (): Promise<void> => {
    if (submitting || !activeSession) return;
    if (prototypeMode) {
      const resumed = resumeFocusSession(activeSession, nowIso);
      setActiveSession(resumed);
      emitAnnouncement({
        kind: "resumed",
        phase: resumed.phase,
        remainingMinutes: Math.max(1, Math.ceil(computeRemainingMs(resumed, nowIso) / ONE_MINUTE_MS)),
      });
      return;
    }
    setSubmitting(true);
    setErrorKey(null);
    // O cronômetro muda na hora (#398); a gravação confirma a sessão e, se falhar, volta ao estado anterior.
    const previous = activeSession;
    // Antes da marcação otimista: uma recarga já em andamento não a desfaz, e a confirmação da sessão de
    // antes não vale para a tela acesa enquanto a gravação não termina (ADR-0005).
    invalidatePendingLoads();
    const tappedAt = useCases.now();
    setNowIso(tappedAt);
    setActiveSession(resumeFocusSession(previous, tappedAt));
    try {
      const resumed = await useCases.resumeSession();
      if (!mountedRef.current) return;
      invalidatePendingLoads();
      reloadAfterCommand();
      const currentNow = useCases.now();
      setNowIso(currentNow);
      setActiveSession(resumed);
      setSubmitting(false);
      emitAnnouncement({
        kind: "resumed",
        phase: resumed.phase,
        remainingMinutes: Math.max(1, Math.ceil(computeRemainingMs(resumed, currentNow) / ONE_MINUTE_MS)),
      });
    } catch {
      if (!mountedRef.current) return;
      setActiveSession(previous);
      setSubmitting(false);
      setErrorKey("error.action");
      // A confirmação foi revogada no toque: a recarga reconcilia a sessão salva e confirma de novo,
      // sem apagar o aviso de falha.
      reloadAfterCommand({ keepError: true });
    }
  }, [activeSession, emitAnnouncement, invalidatePendingLoads, nowIso, prototypeMode, reloadAfterCommand, submitting, useCases]);

  const advanceCycle = useCallback(async (): Promise<void> => {
    if (submitting || !activeSession) return;
    if (prototypeMode) {
      const advanced = advanceFocusSessionPhase(activeSession, nowIso);
      setActiveSession(advanced);
      emitAnnouncement({
        kind: "started",
        phase: advanced.phase,
        minutes: cycleMinutes(advanced.phase, advanced.focusDurationMinutes),
        targetTitle: advanced.targetTitle,
      });
      return;
    }
    setSubmitting(true);
    setErrorKey(null);
    try {
      const advanced = await useCases.advanceCycle();
      if (!mountedRef.current) return;
      invalidatePendingLoads();
      reloadAfterCommand();
      setNowIso(useCases.now());
      setActiveSession(advanced);
      setSubmitting(false);
      emitAnnouncement({
        kind: "started",
        phase: advanced.phase,
        minutes: cycleMinutes(advanced.phase, advanced.focusDurationMinutes),
        targetTitle: advanced.targetTitle,
      });
    } catch {
      if (!mountedRef.current) return;
      setSubmitting(false);
      setErrorKey("error.action");
      // A sessão pode ter sido encerrada durante a gravação (EC-0008): relê a que está salva, sem apagar o aviso.
      reloadAfterCommand({ keepError: true });
    }
  }, [activeSession, emitAnnouncement, invalidatePendingLoads, nowIso, prototypeMode, reloadAfterCommand, submitting, useCases]);

  const requestEnd = useCallback(() => {
    if (submitting) return;
    setConfirmEndVisible(true);
  }, [submitting]);

  const cancelEnd = useCallback(() => {
    setConfirmEndVisible(false);
  }, []);

  const confirmEnd = useCallback(async (): Promise<void> => {
    if (submitting) return;
    setConfirmEndVisible(false);

    if (prototypeMode) {
      if (!activeSession) return;
      const ended = endFocusSession(activeSession, nowIso);
      setActiveSession(null);
      setLastEndedSession(ended);
      emitAnnouncement({
        kind: "ended",
        focusedMinutes: computeTotalFocusedMinutes(ended, nowIso),
      });
      return;
    }

    setSubmitting(true);
    setErrorKey(null);
    try {
      const ended = await useCases.endSession();
      if (!mountedRef.current) return;
      invalidatePendingLoads();
      const currentNow = useCases.now();
      setNowIso(currentNow);
      setActiveSession(null);
      if (ended) {
        setLastEndedSession(ended);
        emitAnnouncement({
          kind: "ended",
          focusedMinutes: computeTotalFocusedMinutes(ended, ended.endedAt ?? currentNow),
        });
      }
      setSubmitting(false);
    } catch {
      if (!mountedRef.current) return;
      setSubmitting(false);
      setErrorKey("error.action");
    }
  }, [activeSession, emitAnnouncement, invalidatePendingLoads, nowIso, prototypeMode, submitting, useCases]);

  const phaseProgress = activeSession ? computePhaseProgress(activeSession, nowIso) : 0;
  const planetFocusStage = computePlanetFocusStage(activeSession, nowIso);
  const totalFocusedMinutes = activeSession ? computeTotalFocusedMinutes(activeSession, nowIso) : 0;
  const lastEndedFocusedMinutes =
    lastEndedSession && lastEndedSession.endedAt
      ? computeTotalFocusedMinutes(lastEndedSession, lastEndedSession.endedAt)
      : null;

  return [
    {
      loading,
      submitting,
      errorKey,
      validationError,
      permissionNoticeKey,
      keepAwakeNoticeVisible:
        (keepAwakeIssue ||
          (reconfirmFailed && activeSession?.status === "running" && activeSession.phase === "focus")) &&
        !keepAwakeNoticeDismissed,
      targets,
      selectedTarget,
      selectedDuration,
      starsPerBlock: focusStarsPerBlock(selectedDuration),
      activeSession,
      lastEndedSession,
      lastEndedFocusedMinutes,
      streakDays,
      remainingMs,
      timerLabel: formatTimerMmSs(remainingMs),
      cycleCompleted,
      phaseProgress,
      planetFocusStage,
      currentCycleInSet: computeCycleInSet(activeSession),
      totalFocusedMinutes,
      confirmEndVisible,
      confirmLeaveVisible,
      announcement,
      screenVisible: screenFocused && appActive,
    },
    {
      reload,
      selectTarget,
      selectDuration,
      start,
      pause,
      resume,
      advanceCycle,
      requestEnd,
      cancelEnd,
      confirmEnd,
      dismissPermissionNotice,
      dismissKeepAwakeNotice,
      handleBack,
      cancelLeave,
      confirmLeave,
    },
  ];
};
