import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import { pendingStarsOf, type AchievementProgress } from "@/model/entities/achievement";
import type { Category } from "@/model/entities/category";
import { currentConstellationProgress } from "@/model/entities/cosmos";
import type { HomeSummary } from "@/model/entities/homeSummary";
import { refreshTodayAgenda, selectTodayAgenda, type TodayAgendaItem } from "@/model/entities/todayAgenda";
import { DayChangedError, SchemaVersionError } from "@/model/errors";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";
import type { IFocusUseCases } from "@/usecase/iFocusUseCases";
import type { IHomeUseCases } from "@/usecase/iHomeUseCases";
import type { IProfileUseCases } from "@/usecase/iProfileUseCases";
import type { IRoutineUseCases } from "@/usecase/iRoutineUseCases";
import type { ITaskUseCases } from "@/usecase/iTaskUseCases";

export type HomeErrorMessageKey = "error.persistence" | "error.schema";

/** Constelação em andamento no Cosmos, para o atalho do saldo (ODS 1.4). */
export type HomeConstellation = {
  readonly name: string;
  readonly lit: number;
  readonly total: number;
  readonly planetName: string;
};

/** Resumo das conquistas para o atalho do troféu: contagem e a próxima meta visível. */
export type HomeAchievements = {
  readonly unlocked: number;
  readonly total: number;
  readonly next: AchievementProgress | null;
  /** Moedas (estrelas) de conquistas alcançadas que ainda não foram coletadas. */
  readonly pendingStars: number;
};

/** Item da lista "Para hoje", com o ícone de categoria já resolvido para a apresentação. */
export type HomeTodayItem = TodayAgendaItem & {
  /** Ícone de categoria (`CATEGORY_ICON_IDS`), quando a tarefa ou a rotina tem categoria. */
  readonly categoryIcon?: string;
};

export type HomeState = {
  status: "loading" | "error" | "ready";
  error: { messageKey: HomeErrorMessageKey; retryable: boolean } | null;
  summary: HomeSummary | null;
  /** Texto "concluídas/total", sempre visível (RN-0007). */
  progressLabel: string;
  /** Nome do estudante para a saudação (`null` enquanto carrega). */
  name: string | null;
  /** Saldo de estrelas do Cosmos (`null` enquanto carrega). */
  balance: number | null;
  constellation: HomeConstellation | null;
  achievements: HomeAchievements | null;
  todayItems: readonly HomeTodayItem[];
  /**
   * Sobe a cada vez que concluir um item rende a estrela de hoje (0: ainda não rendeu nesta visita).
   * A View mostra o aviso e anima o saldo quando o número muda (ODS 1.4, passo 7).
   */
  starCelebration: number;
  /** A aba está em foco; fora dela, as animações contínuas param (as abas continuam montadas). */
  focused: boolean;
  /** Concluir ou desfazer um item de "Para hoje" não foi salvo: a marcação voltou e a tela oferece tentar de novo. */
  toggleFailed: boolean;
};

export type HomeActions = {
  retry: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Conclui ou desfaz um item de "Para hoje" pelos mesmos casos de uso de Tarefas e Rotinas. */
  toggleTodayItem: (item: HomeTodayItem) => Promise<void>;
  /** Repete o último toque de "Para hoje" que não foi salvo. */
  retryToggle: () => Promise<void>;
  handleOpenFocus: () => void;
  handleOpenSettings: () => void;
  handleOpenAchievements: () => void;
  handleOpenCosmos: () => void;
  handleOpenTasks: () => void;
  /** Abre o detalhe da tarefa ou da rotina de uma linha de "Para hoje"; o voltar leva de volta à Início. */
  handleOpenTodayItem: (item: HomeTodayItem) => void;
};

/**
 * Tempo em que o item concluído fica riscado no lugar, à vista e ainda dando para desmarcar, antes de o
 * "Para hoje" ser montado de novo sem precisar sair da tela (#438).
 */
export const AGENDA_SETTLE_MS = 1_500;

const toErrorState = (error: unknown): NonNullable<HomeState["error"]> => {
  if (error instanceof SchemaVersionError) {
    return { messageKey: "error.schema", retryable: false };
  }
  return { messageKey: "error.persistence", retryable: true };
};

/** Primeira constelação ainda incompleta, ou a última quando todas estão completas. */
export function selectCurrentConstellation(lit: readonly string[]): HomeConstellation {
  const { name, lit: litCount, total, worldName } = currentConstellationProgress(lit);
  return { name, lit: litCount, total, planetName: worldName };
}

/**
 * Atalho do troféu: alcançadas sobre o catálogo (as secretas contam) e a próxima meta visível mais perto
 * de acontecer, por ação, nunca por tempo sozinho.
 */
export function summarizeAchievements(all: readonly AchievementProgress[]): HomeAchievements {
  const goals = all
    .filter((item) => !item.unlocked && !item.definition.hidden)
    .sort((a, b) => b.current / b.definition.target - a.current / a.definition.target);
  return {
    unlocked: all.filter((item) => item.unlocked).length,
    total: all.length,
    next: goals[0] ?? null,
    pendingStars: all.reduce((sum, item) => sum + pendingStarsOf(item), 0),
  };
}

const categoryIconOf = (categoryId: string | undefined, categories: readonly Category[]): string | undefined => {
  if (!categoryId) return undefined;
  return categories.find((category) => category.id === categoryId)?.icon ?? categoryId;
};

/**
 * Estado da Tela Inicial (ODS 1.4). Recalcula ao montar, ao ganhar foco e quando o app volta do
 * segundo plano (D17, D21), mas só o que pode ter mudado (#402): ao ganhar foco, só se houve gravação
 * desde a última leitura; ao voltar do segundo plano com outra aba na frente, só marca para reler no
 * próximo foco; depois de um toque em "Para hoje", relê tudo menos o perfil. Um recálculo em segundo plano não volta para "carregando", e uma falha
 * depois de pronto não apaga o que já está na tela. Saldo, conquistas, nome e "Para hoje" são
 * complementares: uma falha deles mantém o resto da tela.
 */
export const useHomeViewModel = (
  homeUseCases?: IHomeUseCases,
  focusUseCases?: IFocusUseCases,
  achievementUseCases?: IAchievementUseCases,
  extras?: {
    tasks?: ITaskUseCases;
    routines?: IRoutineUseCases;
    profile?: IProfileUseCases;
    cosmos?: ICosmosUseCases;
  },
): [HomeState, HomeActions] => {
  const useCases = resolveUseCase(homeUseCases, container.useCases.home);
  // Em testes que injetam só a Home, as partes complementares ficam de fora, como o foco.
  const injectedHome = homeUseCases !== undefined;
  const pick = <T,>(given: T | undefined, fallback: () => T): T | undefined =>
    given ?? (injectedHome ? undefined : fallback());
  const resolvedFocus = pick(focusUseCases, () => container.useCases.focus);
  const resolvedAchievements = pick(achievementUseCases, () => container.useCases.achievements);
  const resolvedTasks = pick(extras?.tasks, () => container.useCases.tasks);
  const resolvedRoutines = pick(extras?.routines, () => container.useCases.routines);
  const resolvedProfile = pick(extras?.profile, () => container.useCases.profile);
  const resolvedCosmos = pick(extras?.cosmos, () => container.useCases.cosmos);

  const [status, setStatus] = useState<HomeState["status"]>("loading");
  const [error, setError] = useState<HomeState["error"]>(null);
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [constellation, setConstellation] = useState<HomeConstellation | null>(null);
  const [achievements, setAchievements] = useState<HomeAchievements | null>(null);
  const [todayItems, setTodayItems] = useState<readonly HomeTodayItem[]>([]);
  const [starCelebration, setStarCelebration] = useState(0);
  const [focused, setFocused] = useState(false);
  const [failedToggle, setFailedToggle] = useState<HomeTodayItem | null>(null);
  const latestSummary = useRef<HomeSummary | null>(null);
  const hasSummary = useRef(false);
  const latestRequest = useRef(0);
  const latestAgenda = useRef(0);
  // A próxima leitura monta o "Para hoje" de novo; sem isso, cada item fica no lugar em que está na tela (#438).
  const rebuildAgenda = useRef(true);
  // Um toque nesta visita manteve os itens no lugar: ao voltar para a aba, a lista é montada de novo.
  const keptAgenda = useRef(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestExtras = useRef(0);
  // O perfil tem a sua própria contagem: uma releitura sem perfil não descarta uma leitura do nome pendente.
  const latestProfile = useRef(0);
  const hasProfile = useRef(false);
  const inFlight = useRef<Promise<void> | null>(null);
  // Itens de "Para hoje" com uma gravação em andamento: um toque novo no mesmo item espera a anterior.
  const pendingToggles = useRef(new Set<string>());
  const mounted = useRef(true);
  const focusedRef = useRef(false);
  // Versão dos dados na última leitura completa; `null` força a próxima releitura (ex.: voltou do segundo plano fora de foco).
  const lastReadVersion = useRef<number | undefined | null>(null);

  const handleOpenFocus = useCallback(() => router.navigate("/focus-session"), []);
  // Configurações sempre volta ao Início; em Conquistas, `from` diz que o voltar leva ao Início.
  const handleOpenSettings = useCallback(() => router.navigate("/settings"), []);
  const handleOpenAchievements = useCallback(
    () => router.navigate({ pathname: "/achievements", params: { from: "home" } }),
    [],
  );
  const handleOpenCosmos = useCallback(() => router.navigate("/cosmos"), []);
  const handleOpenTasks = useCallback(() => router.navigate("/tasks"), []);
  const handleOpenTodayItem = useCallback((item: HomeTodayItem) => {
    const pathname = item.kind === "task" ? "/task-details" : "/routine-details";
    router.navigate({ pathname, params: { id: item.id, from: "home" } });
  }, []);

  // Os setState ficam só nos callbacks da promessa, nunca de forma síncrona no efeito.
  /** Lê o resumo; resolve `false` se a leitura falhou (a próxima volta à aba tenta de novo). */
  const fetchHome = useCallback((): Promise<boolean> => {
    const request = ++latestRequest.current;
    const isCurrent = () => mounted.current && request === latestRequest.current;
    return useCases.loadHome().then(
      (next) => {
        if (!isCurrent()) return true;
        hasSummary.current = true;
        latestSummary.current = next;
        setSummary(next);
        setError(null);
        setStatus("ready");
        return true;
      },
      (caught: unknown) => {
        // Depois de pronto, mantém o valor anterior na tela; a próxima volta ao app tenta de novo.
        if (!isCurrent() || hasSummary.current) return false;
        setError(toErrorState(caught));
        setStatus("error");
        return false;
      },
    );
  }, [useCases]);

  /**
   * Lê o "Para hoje" salvo (rejeita se a leitura falhar). Devolve como montar a lista: do zero (`null`) ou
   * a partir dos itens que estão na tela.
   */
  const readAgenda = useCallback(async () => {
    if (!resolvedTasks || !resolvedRoutines) return () => [];
    const [tasks, routines, categories] = await Promise.all([
      resolvedTasks.listTasks(),
      resolvedRoutines.listRoutines(),
      resolvedTasks.listCategories(),
    ]);
    const today = resolvedTasks.todayLocal();
    return (shown: readonly HomeTodayItem[] | null): readonly HomeTodayItem[] =>
      (shown ? refreshTodayAgenda(shown, tasks, routines, today) : selectTodayAgenda(tasks, routines, today)).map(
        (item) => ({ ...item, categoryIcon: categoryIconOf(item.categoryId, categories) }),
      );
  }, [resolvedRoutines, resolvedTasks]);

  /** Lê o "Para hoje"; resolve `false` se a leitura falhou. */
  const fetchAgenda = useCallback((): Promise<boolean> => {
    if (!resolvedTasks || !resolvedRoutines) return Promise.resolve(true);
    // Só a leitura mais recente vale: uma resposta antiga não desfaz a marcação de um toque novo.
    const request = ++latestAgenda.current;
    return readAgenda().then(
      (build) => {
        if (!mounted.current || request !== latestAgenda.current) return true;
        const rebuild = rebuildAgenda.current;
        rebuildAgenda.current = false;
        keptAgenda.current = !rebuild;
        setTodayItems((current) => build(rebuild ? null : current));
        return true;
      },
      // "Para hoje" é complementar: uma falha mantém a lista anterior (e a próxima volta à aba relê).
      () => false,
    );
  }, [readAgenda, resolvedRoutines, resolvedTasks]);

  /** Lê nome, saldo e conquistas sem bloquear o resumo; resolve `false` se alguma leitura falhou. */
  const fetchExtras = useCallback((options: { profile: boolean } = { profile: true }): Promise<boolean> => {
    const request = ++latestExtras.current;
    const isCurrent = () => mounted.current && request === latestExtras.current;
    // O nome não muda ao concluir um item: a releitura depois de um toque pula o perfil, se ele já foi lido.
    const readProfile = options.profile || !hasProfile.current;
    const profileRequest = readProfile ? ++latestProfile.current : latestProfile.current;
    const profile = readProfile
      ? resolvedProfile?.getProfile().then(
          (loaded) => {
            if (mounted.current && profileRequest === latestProfile.current) {
              hasProfile.current = true;
              setName(loaded.name);
            }
            return true;
          },
          () => false,
        )
      : undefined;
    const cosmos = resolvedCosmos?.load().then(
      (snapshot) => {
        if (!isCurrent()) return true;
        setBalance(snapshot.balance);
        setConstellation(selectCurrentConstellation(snapshot.lit));
        return true;
      },
      () => false,
    );
    const goals = resolvedAchievements?.listAchievements().then(
      (all) => {
        if (isCurrent()) setAchievements(summarizeAchievements(all));
        return true;
      },
      () => false,
    );
    return Promise.all([profile, cosmos, goals]).then((results) => results.every((ok) => ok !== false));
  }, [resolvedAchievements, resolvedCosmos, resolvedProfile]);

  const readVersion = useCallback(() => useCases.dataVersion?.(), [useCases]);

  /** Depois de uma leitura com falha, a versão guardada deixa de valer: a próxima volta à aba relê. */
  const settleRead = useCallback((version: number | undefined, results: readonly boolean[]): void => {
    if (results.some((ok) => !ok) && lastReadVersion.current === version) lastReadVersion.current = null;
  }, []);

  const refreshAll = useCallback((): Promise<void> => {
    // Guarda a versão antes de ler: uma gravação durante a leitura deixa a próxima volta à aba reler.
    const version = readVersion();
    lastReadVersion.current = version;
    rebuildAgenda.current = true;
    void fetchExtras().then((ok) => settleRead(version, [ok]));
    const reading = Promise.all([fetchHome(), fetchAgenda()]).then((results) => settleRead(version, results));
    inFlight.current = reading;
    void reading.then(() => {
      if (inFlight.current === reading) inFlight.current = null;
    });
    return reading;
  }, [fetchAgenda, fetchExtras, fetchHome, readVersion, settleRead]);

  /** Sem versão conhecida, relê sempre; com ela, só se houve gravação desde a última leitura. */
  const isStale = useCallback((): boolean => {
    const version = readVersion();
    return version === undefined || lastReadVersion.current === null || version !== lastReadVersion.current;
  }, [readVersion]);

  /**
   * Depois de um toque em "Para hoje": relê o resumo, a lista (que confirma o estado salvo, com cada
   * item no mesmo lugar, #438), o saldo e as conquistas (o progresso da próxima meta muda); o nome não muda.
   * Se o toque não gravou nada (falhou e a versão não mudou), saldo e conquistas não são relidos.
   */
  const refreshAfterToggle = useCallback(
    (saved: boolean): Promise<void> => {
      const readExtras = saved || isStale();
      const version = readVersion();
      lastReadVersion.current = version;
      if (readExtras) void fetchExtras({ profile: false }).then((ok) => settleRead(version, [ok]));
      return Promise.all([fetchHome(), fetchAgenda()]).then((results) => settleRead(version, results));
    },
    [fetchAgenda, fetchExtras, fetchHome, isStale, readVersion, settleRead],
  );

  useEffect(() => {
    mounted.current = true;
    // O estado inicial já é "carregando".
    void refreshAll();
    const unsubscribeDay = useCases.subscribeDayChange?.(() => {
      void refreshAll();
    });
    const appStateSubscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") return;
      // Com outra aba na frente, a Início não relê agora: fica marcada para reler quando ganhar foco.
      if (focusedRef.current) void refreshAll();
      else lastReadVersion.current = null;
    });
    const unsubscribeNotification = resolvedFocus?.onCycleNotificationPress(() => {
      handleOpenFocus();
    });
    return () => {
      mounted.current = false;
      if (settleTimer.current) clearTimeout(settleTimer.current);
      unsubscribeDay?.();
      appStateSubscription.remove();
      unsubscribeNotification?.();
    };
  }, [handleOpenFocus, refreshAll, resolvedFocus, useCases]);

  // Recalcula ao voltar para a aba se algo foi gravado em Tarefas, Rotinas, Cosmos ou Conquistas.
  // O primeiro foco chega logo depois da montagem: com uma leitura em andamento, não lê tudo de novo.
  // Sem gravação nova, mas com um toque na visita anterior, só o "Para hoje" é montado de novo (#438).
  // Fora de foco, a View para as animações contínuas (as abas continuam montadas).
  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      setFocused(true);
      if (!inFlight.current) {
        if (isStale()) {
          void refreshAll();
        } else {
          if (keptAgenda.current) {
            rebuildAgenda.current = true;
            void fetchAgenda();
          }
          // O fim do ciclo de foco não grava nada: com a sessão correndo, relê só o resumo, para o card
          // do Foco não ficar em "Sessão ativa" depois de o cronômetro chegar a zero (#538).
          const active = latestSummary.current?.focus.activeSession;
          if (active?.status === "running" && !active.cycleCompleted) void fetchHome();
        }
      }
      return () => {
        focusedRef.current = false;
        setFocused(false);
      };
    }, [fetchAgenda, fetchHome, isStale, refreshAll]),
  );

  const retry = useCallback((): Promise<void> => {
    setStatus("loading");
    setError(null);
    return refreshAll();
  }, [refreshAll]);

  /**
   * Depois de um instante com o item riscado no lugar, monta o "Para hoje" de novo: sai da lista o que não
   * conta mais para hoje. Um toque novo recomeça a espera, para a lista não mudar sob o dedo (#438).
   */
  const scheduleAgendaRebuild = useCallback((): void => {
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      settleTimer.current = null;
      // Com uma gravação em andamento, quem termina por último agenda de novo.
      if (!mounted.current || !keptAgenda.current || pendingToggles.current.size > 0) return;
      rebuildAgenda.current = true;
      void fetchAgenda();
    }, AGENDA_SETTLE_MS);
  }, [fetchAgenda]);

  /** Grava a conclusão (ou o desfazer) de um item; quem chama reserva o item em `pendingToggles`. */
  const runToggle = useCallback(
    async (item: HomeTodayItem): Promise<void> => {
      const earnedBefore = latestSummary.current?.stars?.earnedToday ?? false;
      const isItem = (entry: HomeTodayItem) => entry.kind === item.kind && entry.id === item.id;
      // Um toque novo recomeça a espera: cancela o timer e também a remontagem que já começou ou que falhou,
      // senão a releitura deste toque tiraria o item da lista na hora.
      if (settleTimer.current) clearTimeout(settleTimer.current);
      latestAgenda.current += 1;
      rebuildAgenda.current = false;
      setFailedToggle(null);
      // Marca na hora (feedback imediato); a releitura confirma o estado salvo.
      setTodayItems((current) => current.map((entry) => (isItem(entry) ? { ...entry, done: !item.done } : entry)));
      let saved = true;
      try {
        if (item.kind === "task") {
          await resolvedTasks?.toggleTaskCompletion(item.id);
        } else if (item.done) {
          await resolvedRoutines?.reopenOccurrence(item.id, item.occurrenceDate);
        } else {
          await resolvedRoutines?.completeOccurrence(item.id, item.occurrenceDate);
        }
      } catch (caught) {
        saved = false;
        // Volta a marcação na hora, sem depender da releitura (que também pode falhar), e oferece tentar de novo.
        // Se o dia virou, nada foi gravado e não há o que repetir: a releitura mostra o estado de hoje (#505).
        if (mounted.current) {
          setTodayItems((current) => current.map((entry) => (isItem(entry) ? { ...entry, done: item.done } : entry)));
          if (!(caught instanceof DayChangedError)) setFailedToggle(item);
        }
      }
      await refreshAfterToggle(saved);
      // Também depois de uma falha: este toque cancelou a espera de um item concluído antes.
      if (mounted.current) scheduleAgendaRebuild();
      // Só o momento do ganho celebra: reabrir a tela com a estrela já ganha não repete o aviso.
      if (saved && mounted.current && !item.done && !earnedBefore && latestSummary.current?.stars?.earnedToday) {
        setStarCelebration((current) => current + 1);
      }
    },
    [refreshAfterToggle, resolvedRoutines, resolvedTasks, scheduleAgendaRebuild],
  );

  /**
   * Reserva o item do começo ao fim (leitura, gravação e releitura): um toque ou uma nova tentativa no mesmo
   * item, com outra em andamento, é ignorado. Duas gravações fora de ordem deixariam na tela um estado que
   * não foi salvo, e `toggleTaskCompletion` inverte o estado salvo.
   */
  const withItemReserved = useCallback(async (item: HomeTodayItem, run: () => Promise<void>): Promise<void> => {
    const key = `${item.kind}:${item.id}`;
    if (pendingToggles.current.has(key)) return;
    pendingToggles.current.add(key);
    try {
      await run();
    } finally {
      pendingToggles.current.delete(key);
    }
  }, []);

  const toggleTodayItem = useCallback(
    (item: HomeTodayItem): Promise<void> => withItemReserved(item, () => runToggle(item)),
    [runToggle, withItemReserved],
  );

  /**
   * Estado salvo do item pelas mesmas regras do "Para hoje", mas sem o limite de itens: `null` se ele não é
   * mais de hoje (excluído, reagendado para outro dia ou rotina fora do dia).
   */
  const readSavedDone = useCallback(
    async (item: HomeTodayItem): Promise<boolean | null> => {
      if (!resolvedTasks || !resolvedRoutines) return null;
      const [tasks, routines] = await Promise.all([resolvedTasks.listTasks(), resolvedRoutines.listRoutines()]);
      const today = resolvedTasks.todayLocal();
      const found = refreshTodayAgenda([item], tasks, routines, today, Number.POSITIVE_INFINITY).find(
        (entry) => entry.kind === item.kind && entry.id === item.id,
      );
      return found ? found.done : null;
    },
    [resolvedRoutines, resolvedTasks],
  );

  /**
   * Repete a intenção do toque que falhou, não uma inversão às cegas: relê o item pelo id e só grava se ele
   * ainda está como antes. Se já mudou em Tarefas ou Rotinas (ou não existe mais hoje), o aviso some sem
   * gravar nada.
   */
  const retryToggle = useCallback((): Promise<void> => {
    const failed = failedToggle;
    if (!failed) return Promise.resolve();
    return withItemReserved(failed, async () => {
      let saved: boolean | null;
      try {
        saved = await readSavedDone(failed);
      } catch {
        // Sem a leitura não dá para saber o estado salvo: o aviso continua para tentar de novo.
        return;
      }
      if (!mounted.current) return;
      if (saved !== failed.done) {
        setFailedToggle(null);
        await fetchAgenda();
        return;
      }
      await runToggle(failed);
    });
  }, [failedToggle, fetchAgenda, readSavedDone, runToggle, withItemReserved]);

  const progress = summary?.progress;
  return [
    {
      status,
      error,
      summary,
      progressLabel: `${progress?.completed ?? 0}/${progress?.total ?? 0}`,
      name,
      balance,
      constellation,
      achievements,
      todayItems,
      starCelebration,
      focused,
      toggleFailed: failedToggle !== null,
    },
    {
      retry,
      refresh: refreshAll,
      toggleTodayItem,
      retryToggle,
      handleOpenFocus,
      handleOpenSettings,
      handleOpenAchievements,
      handleOpenCosmos,
      handleOpenTasks,
      handleOpenTodayItem,
    },
  ];
};
