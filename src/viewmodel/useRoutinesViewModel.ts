import { router, useFocusEffect, useNavigation } from "expo-router";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AppState, BackHandler } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import { createDefaultCategories, type Category } from "@/model/entities/category";
import { ROUTINE_ICONS, type NextActiveDay, type RoutineIcon, type RoutineOverview } from "@/model/entities/routine";
import { DayChangedError, ValidationError } from "@/model/errors";
import type { IRoutineUseCases } from "@/usecase/iRoutineUseCases";
import { UNDO_WINDOW_MS } from "./undoWindow";

export { ROUTINE_ICONS, type RoutineIcon };


/** Tempo (ms) em que o aviso de rotina fora do dia permanece visível para leitura confortável (issue #344). */
export const INACTIVE_NOTICE_MS = 5000;

/** Dados do aviso exibido ao tocar num controle de rotina fora do dia. */
export type InactiveRoutineNotice = {
  days: number[];
  nextActiveDay?: NextActiveDay;
  /** Incrementado a cada toque para reiniciar o temporizador de leitura. */
  nonce: number;
};

export type RoutinesErrorKey = "error.load" | "error.save";

/** Filtros da lista, como em Tarefas. Pendentes e Concluídas valem para as rotinas de hoje (#467). */
export type RoutineFilter = "all" | "pending" | "completed";

/** Rotina como a lista a apresenta (view data preparada pela ViewModel). */
export type RoutineListItem = {
  id: string;
  title: string;
  icon: RoutineIcon;
  /** Dias da semana ativos, 0 = domingo (RF-0012). */
  days: number[];
  taskCount: number;
  /** Quantas tarefas da rotina foram marcadas na ocorrência de hoje (#492). */
  completedTaskCount: number;
  /** Hoje é um dos dias da rotina; fora deles, a conclusão fica bloqueada (rotinas.md, R6). */
  activeToday: boolean;
  /** Ocorrência de hoje concluída (RF-0011). */
  doneToday: boolean;
  /** Rotina fixada no topo do grupo dela na lista (#497). */
  pinned: boolean;
  /** Horário da rotina, "hh:mm" (#501). */
  startTime?: string;
  /** Próximo dia em que a rotina volta (issue #210). */
  nextActiveDay?: NextActiveDay;
  /** Dia ("aaaa-mm-dd") da ocorrência mostrada; concluir e reabrir valem para ele (#505). */
  occurrenceDate?: string;
};

export type DeletedRoutinesNotice = { count: number; title?: string };

export type RoutinesState = {
  /**
   * Rotinas de hoje no filtro e na busca atuais. Em "Todos", só as pendentes e as concluídas nesta visita;
   * as demais concluídas ficam no grupo (#467).
   */
  visibleRoutines: RoutineListItem[];
  /** Rotinas que não são de hoje, sob "Outros dias"; vazio nos filtros Pendentes e Concluídas. */
  otherDaysRoutines: RoutineListItem[];
  /** Grupo "Concluídas (N)" no fim de "Todos"; vazio nos outros filtros. */
  completedRoutines: RoutineListItem[];
  /** O grupo de concluídas está aberto (começa fechado). */
  completedExpanded: boolean;
  filter: RoutineFilter;
  /** Todas as rotinas, de qualquer dia e sem filtro: distingue a lista vazia de um filtro sem resultado. */
  routineCount: number;
  /** Rotinas de hoje: base do resumo "X de Y concluídas" (R6). */
  totalCount: number;
  doneTodayCount: number;
  query: string;
  /** Última rotina excluída, enquanto o aviso com "Desfazer" está na tela. */
  lastDeleted: RoutineListItem | null;
  /** Aviso de exclusão (1 ou várias rotinas) enquanto "Desfazer" está na tela (#464). */
  deletedRoutinesNotice: DeletedRoutinesNotice | null;
  /** Aviso exibido quando o estudante toca num controle de rotina fora do dia (issue #344). */
  inactiveNotice: InactiveRoutineNotice | null;
  /** Título da rotina recém-duplicada, enquanto o aviso de confirmação está na tela (#496). */
  duplicatedNotice: string | null;
  /** Categorias salvas no DataSource para resolver o ícone de cada rotina (issue #213). */
  categories?: readonly Category[];
  loading: boolean;
  /** Releitura pedida por "Tentar novamente" em andamento: o botão anuncia `busy` e o cartão fica até o resultado (#503). */
  reloading: boolean;
  errorKey: RoutinesErrorKey | null;
  /** Seleção múltipla aberta pelo toque longo (protótipo 3.5). */
  selectionMode: boolean;
  selectedIds: string[];
  /** Verdadeiro quando todas as rotinas selecionadas já estão fixadas: "Fixar" vira "Desafixar" (#497). */
  allSelectedPinned: boolean;
  /** Verdadeiro quando todas as rotinas visíveis estão selecionadas: "Selecionar todas" vira "Limpar". */
  allSelected: boolean;
  /** Rotinas que a confirmação vai excluir, com o total de tarefas que saem junto; `null` sem confirmação aberta. */
  pendingDelete: {
    ids: string[];
    title: string;
    taskCount: number;
    /** Rotinas que a folha de confirmação lista (ODS 1.4), na ordem da lista. */
    items: { id: string; title: string; icon: RoutineIcon; taskCount: number }[];
  } | null;
};

export type RoutinesActions = {
  setQuery: (query: string) => void;
  selectFilter: (filter: RoutineFilter) => void;
  /** Abre ou fecha o grupo "Concluídas (N)" de "Todos". */
  toggleCompletedGroup: () => void;
  toggleDoneToday: (id: string) => void;
  /** "•••" → Fixar ou Desafixar uma rotina (#497). */
  togglePinned: (id: string) => void;
  /** Seleção múltipla → Fixar ou Desafixar as rotinas selecionadas (#497). */
  togglePinSelected: () => void;
  /** "•••" → Duplicar: cria uma cópia da rotina sem levar marcações nem conclusão de hoje (#496). */
  duplicateRoutine: (id: string) => void;
  deleteRoutine: (id: string) => void;
  undoDelete: () => void;
  dismissDeleted: () => void;
  dismissInactiveNotice: () => void;
  dismissDuplicatedNotice: () => void;
  reload: () => Promise<void>;
  startSelection: (id: string) => void;
  toggleSelected: (id: string) => void;
  cancelSelection: () => void;
  /** "Selecionar todas" marca todas as visíveis; "Limpar", com todas marcadas, desmarca todas (ODS 1.4). */
  toggleSelectAll: () => void;
  /** "•••" → Excluir uma rotina, ou Excluir (n) na seleção: abre a confirmação. */
  requestDelete: (ids?: readonly string[]) => void;
  cancelDelete: () => void;
  confirmDelete: () => void;
  /** "•••" → Editar: abre o formulário da rotina. */
  handleEditRoutine: (id: string) => void;
  /** Abre o formulário de Nova rotina. */
  handleCreateRoutine: () => void;
  /** Abre o detalhe da rotina. */
  handleOpenRoutine: (id: string) => void;
};

const toListItem = ({
  routine,
  taskCount,
  completedTaskCount,
  activeToday,
  doneToday,
  nextActiveDay,
  occurrenceDate,
}: RoutineOverview): RoutineListItem => ({
  id: routine.id,
  title: routine.title,
  icon: routine.icon,
  days: [...routine.days],
  taskCount,
  completedTaskCount,
  activeToday,
  doneToday,
  pinned: routine.pinned,
  ...(routine.startTime ? { startTime: routine.startTime } : {}),
  ...(nextActiveDay ? { nextActiveDay } : {}),
  occurrenceDate,
});

/** Fixadas primeiro dentro de cada grupo, preservando a ordem relativa de cada parte (#497). */
const sortByPinned = (items: readonly RoutineListItem[]): RoutineListItem[] =>
  [...items].sort((a, b) => Number(b.pinned) - Number(a.pinned));

const DEFAULT_FALLBACK_CATEGORIES: readonly Category[] = createDefaultCategories();

/** Exclusão confirmada no detalhe, à espera da lista. Fica em memória para um link externo não conseguir pedi-la (#475). */
let pendingDeletionId: string | null = null;

/** O detalhe registra aqui a exclusão que o estudante confirmou; a lista a conclui ao ganhar foco. */
export const requestRoutineDeletion = (id: string | null): void => {
  pendingDeletionId = id;
};

/**
 * Estado da lista de Rotinas: busca, filtros, conclusão do dia e exclusão com desfazer, pelo `IRoutineUseCases`.
 * Com um array, funciona só em memória (histórias do Storybook e testes de apresentação).
 * Cuida também da navegação: recarrega ao ganhar foco, conclui a exclusão confirmada no detalhe
 * (`requestRoutineDeletion`, com "Desfazer" do protótipo 3.4) e abre o detalhe e a Nova rotina.
 */
export const useRoutinesViewModel = (
  source?: IRoutineUseCases | readonly RoutineListItem[],
): [RoutinesState, RoutinesActions] => {
  const isPrototypeMode = Array.isArray(source);
  const injectedUseCases = isPrototypeMode ? undefined : (source as IRoutineUseCases | undefined);
  const useCases = resolveUseCase(injectedUseCases, container.useCases.routines);

  const [routines, setRoutines] = useState<RoutineListItem[]>(() => (isPrototypeMode ? [...source] : []));
  const [categories, setCategories] = useState<readonly Category[]>(DEFAULT_FALLBACK_CATEGORIES);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<RoutineFilter>("all");
  const [completedExpanded, setCompletedExpanded] = useState(false);
  // Concluídas nesta visita: ficam no lugar, riscadas, até sair da aba ou trocar de filtro (como em Tarefas, #406).
  const [justCompletedIds, setJustCompletedIds] = useState<readonly string[]>([]);
  const [lastDeleted, setLastDeleted] = useState<{ item: RoutineListItem; index: number }[] | null>(null);
  const [inactiveNotice, setInactiveNotice] = useState<InactiveRoutineNotice | null>(null);
  const [duplicatedNoticeState, setDuplicatedNoticeState] = useState<{ id: number; title: string } | null>(null);
  const duplicatedNoticeSeqRef = useRef(0);
  const [loading, setLoading] = useState(!isPrototypeMode);
  const [errorKey, setErrorKey] = useState<RoutinesErrorKey | null>(null);
  const [reloading, setReloading] = useState(false);
  const latestReload = useRef(0);
  const [selectedIds, setSelectedIds] = useState<string[] | null>(null);
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null);
  const mounted = useRef(true);
  const latestRequest = useRef(0);
  // Versão dos dados na última leitura: voltar à aba sem gravações no meio não relê o banco (#467).
  const lastReadVersion = useRef<string | undefined>(undefined);
  /** A aba está na frente: só ela relê ao voltar do segundo plano (#282). */
  const focusedRef = useRef(false);
  // Muda ao sair da aba ou trocar de filtro: uma falha que responde depois não mexe na nova visita.
  const visit = useRef(0);
  const latestActionByRoutine = useRef<Map<string, number>>(new Map());
  const latestLoad = useRef<Promise<RoutineListItem[] | null>>(Promise.resolve(null));

  const bumpRoutineAction = useCallback((id: string): number => {
    const next = (latestActionByRoutine.current.get(id) ?? 0) + 1;
    latestActionByRoutine.current.set(id, next);
    return next;
  }, []);

  const isCurrentRoutineAction = useCallback(
    (id: string | undefined, actionId: number | undefined): boolean =>
      id === undefined || actionId === undefined || latestActionByRoutine.current.get(id) === actionId,
    [],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Os setState ficam só nos callbacks da promessa; a resposta mais nova vence.
  // Se outra recarga substituir esta, devolve o resultado da recarga vigente em vez de `null`.
  const loadRoutines = useCallback((): Promise<RoutineListItem[] | null> => {
    if (isPrototypeMode) return Promise.resolve(null);
    const request = ++latestRequest.current;
    lastReadVersion.current = useCases.dataVersion?.();
    const promise = Promise.all([
      useCases.listRoutines(),
      useCases.listCategories(),
    ]).then(
      ([loaded, loadedCategories]) => {
        const items = loaded.map(toListItem);
        if (!mounted.current) return null;
        if (request !== latestRequest.current) return latestLoad.current;
        setRoutines(items);
        setCategories(loadedCategories);
        setErrorKey(null);
        setLoading(false);
        return items;
      },
      () => {
        if (!mounted.current) return null;
        if (request !== latestRequest.current) return latestLoad.current;
        lastReadVersion.current = undefined;
        setErrorKey("error.load");
        setLoading(false);
        return null;
      },
    );
    latestLoad.current = promise;
    return promise;
  }, [isPrototypeMode, useCases]);

  const reload = useCallback(async (): Promise<void> => {
    const request = ++latestReload.current;
    setReloading(true);
    try {
      await loadRoutines();
    } finally {
      if (mounted.current && request === latestReload.current) setReloading(false);
    }
  }, [loadRoutines]);

  // A primeira leitura não é uma nova tentativa: não liga `reloading`.
  useEffect(() => {
    void loadRoutines();
  }, [loadRoutines]);

  useEffect(() => {
    if (isPrototypeMode || !useCases.subscribeDayChange) return;
    return useCases.subscribeDayChange(() => {
      void reload();
    });
  }, [isPrototypeMode, reload, useCases]);

  const showInactiveNotice = useCallback((target: Pick<RoutineListItem, "days" | "nextActiveDay">) => {
    setInactiveNotice((current) => ({
      days: target.days,
      ...(target.nextActiveDay ? { nextActiveDay: target.nextActiveDay } : {}),
      nonce: (current?.nonce ?? 0) + 1,
    }));
  }, []);

  /**
   * Roda uma ação do caso de uso; em falha, mostra o aviso e recarrega o estado verdadeiro. Se a releitura também
   * falhar, fica o erro de leitura, que oferece "Tentar novamente". `reconcile` recebe a
   * lista relida (ou `null`, se a releitura falhar), só quando a ação que falhou ainda é a mais nova da rotina.
   */
  const runAction = useCallback(
    <T,>(
      action: () => Promise<T>,
      targetRoutineId?: string,
      checkInactiveOnValidationError = false,
      reconcile?: (reloaded: readonly RoutineListItem[] | null) => void,
      onSuccess?: (result: T) => void,
    ) => {
      const actionId = targetRoutineId ? bumpRoutineAction(targetRoutineId) : undefined;
      void action().then(
        async (result) => {
          await reload();
          if (!mounted.current || !isCurrentRoutineAction(targetRoutineId, actionId)) return;
          onSuccess?.(result);
        },
        (error: unknown) => {
          if (!mounted.current || !isCurrentRoutineAction(targetRoutineId, actionId)) return;
          // O dia virou antes da releitura: nada foi gravado. A lista mostra o estado de hoje, sem aviso de falha;
          // se a rotina não é do novo dia, avisa quando ela volta, como na recusa por dia inativo (#505, #344).
          if (error instanceof DayChangedError) {
            return loadRoutines().then((reloaded) => {
              if (!mounted.current || !isCurrentRoutineAction(targetRoutineId, actionId)) return;
              reconcile?.(reloaded);
              const updated = reloaded?.find((routine) => routine.id === targetRoutineId);
              if (checkInactiveOnValidationError && updated && !updated.activeToday) showInactiveNotice(updated);
            });
          }
          if (error instanceof ValidationError && targetRoutineId && checkInactiveOnValidationError) {
            return loadRoutines().then((reloaded) => {
              if (!mounted.current || !isCurrentRoutineAction(targetRoutineId, actionId)) return;
              reconcile?.(reloaded);
              if (!reloaded) return;
              const updated = reloaded.find((routine) => routine.id === targetRoutineId);
              if (updated && !updated.activeToday) {
                showInactiveNotice(updated);
                return;
              }
              setErrorKey("error.save");
            });
          }
          setErrorKey("error.save");
          return loadRoutines().then((reloaded) => {
            if (!mounted.current || !isCurrentRoutineAction(targetRoutineId, actionId)) return;
            reconcile?.(reloaded);
            if (!reloaded) return;
            setErrorKey("error.save");
            // O aviso sai ao voltar para a aba: sem versão lida, a lista é relida mesmo sem gravação nova.
            lastReadVersion.current = undefined;
          });
        },
      );
    },
    [bumpRoutineAction, isCurrentRoutineAction, loadRoutines, reload, showInactiveNotice],
  );

  // Hoje primeiro, depois os outros dias e, no fim, as concluídas; dentro de cada grupo, fixadas primeiro (#467, #497).
  const { visibleRoutines, otherDaysRoutines, completedRoutines } = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("pt-BR");
    const found = term === "" ? routines : routines.filter((routine) => routine.title.toLocaleLowerCase("pt-BR").includes(term));
    const today = found.filter((routine) => routine.activeToday);
    if (filter !== "all") {
      const done = filter === "completed";
      return {
        visibleRoutines: sortByPinned(today.filter((routine) => routine.doneToday === done)),
        otherDaysRoutines: [],
        completedRoutines: [],
      };
    }
    const inPlace = (routine: RoutineListItem) => !routine.doneToday || justCompletedIds.includes(routine.id);
    return {
      visibleRoutines: sortByPinned(today.filter(inPlace)),
      otherDaysRoutines: sortByPinned(found.filter((routine) => !routine.activeToday)),
      completedRoutines: sortByPinned(today.filter((routine) => !inPlace(routine))),
    };
  }, [filter, justCompletedIds, query, routines]);

  const endVisit = useCallback(() => {
    visit.current += 1;
    setJustCompletedIds([]);
  }, []);
  const selectFilter = useCallback(
    (next: RoutineFilter) => {
      // Tocar no filtro já escolhido não encerra a visita.
      if (next === filter) return;
      endVisit();
      setFilter(next);
    },
    [endVisit, filter],
  );
  const toggleCompletedGroup = useCallback(() => {
    setCompletedExpanded(!completedExpanded);
    if (!completedExpanded) return;
    // Ao recolher, as concluídas saem da seleção: nada fica marcado para excluir sem estar à vista.
    const hidden = new Set(completedRoutines.map((routine) => routine.id));
    setSelectedIds((current) => current && current.filter((id) => !hidden.has(id)));
  }, [completedExpanded, completedRoutines]);
  const rememberCompletion = useCallback((id: string, completed: boolean) => {
    setJustCompletedIds((current) => {
      const others = current.filter((item) => item !== id);
      return completed ? [...others, id] : others;
    });
  }, []);

  const toggleDoneToday = useCallback(
    (id: string) => {
      const target = routines.find((routine) => routine.id === id);
      if (!target) return;
      if (!target.activeToday) {
        showInactiveNotice(target);
        return;
      }
      // Resposta imediata na tela; o caso de uso confirma em seguida.
      setRoutines((current) =>
        current.map((routine) =>
          routine.id === id
            ? {
                ...routine,
                doneToday: !routine.doneToday,
                completedTaskCount: !routine.doneToday ? routine.taskCount : 0,
              }
            : routine,
        ),
      );
      const wasJustCompleted = justCompletedIds.includes(id);
      rememberCompletion(id, !target.doneToday);
      if (isPrototypeMode) return;
      const startedIn = visit.current;
      runAction(
        () =>
          target.doneToday
            ? useCases.reopenOccurrence(id, target.occurrenceDate)
            : useCases.completeOccurrence(id, target.occurrenceDate),
        id,
        true,
        (reloaded) => {
          if (startedIn !== visit.current) return;
          const saved = reloaded?.find((routine) => routine.id === id);
          if (reloaded && !saved) return;
          // Vale o que ficou gravado: uma conclusão salva continua no lugar, mesmo que um passo seguinte falhe, e
          // uma concluída cuja reabertura falhou volta ao grupo em que estava. Se a releitura também falhou, o
          // estado gravado só chega com "Tentar novamente": guarda o lugar que ela teria se a releitura funcionasse,
          // e uma rotina que acabar pendente fica no lugar de qualquer forma (#511).
          rememberCompletion(id, (saved?.doneToday ?? true) && (!target.doneToday || wasJustCompleted));
        },
      );
    },
    [isPrototypeMode, justCompletedIds, rememberCompletion, routines, runAction, showInactiveNotice, useCases],
  );

  const togglePinned = useCallback(
    (id: string) => {
      const target = routines.find((routine) => routine.id === id);
      if (!target) return;
      const nextPinned = !target.pinned;
      setRoutines((current) =>
        current.map((routine) => (routine.id === id ? { ...routine, pinned: nextPinned } : routine)),
      );
      if (isPrototypeMode) return;
      runAction(() => useCases.setPinned(id, nextPinned), `pin:${id}`);
    },
    [isPrototypeMode, routines, runAction, useCases],
  );

  const duplicateRoutine = useCallback(
    (id: string) => {
      const target = routines.find((routine) => routine.id === id);
      if (!target) return;
      if (isPrototypeMode) {
        const copy: RoutineListItem = {
          ...target,
          id: `${target.id}-copy-${Date.now()}`,
          title: `${target.title} (cópia)`,
          doneToday: false,
          pinned: false,
        };
        setRoutines((current) => [...current, copy]);
        setInactiveNotice(null);
        setDuplicatedNoticeState({ id: ++duplicatedNoticeSeqRef.current, title: copy.title });
        return;
      }
      runAction(
        () => useCases.duplicateRoutine(id),
        id,
        false,
        undefined,
        (created) => {
          setInactiveNotice(null);
          setDuplicatedNoticeState({ id: ++duplicatedNoticeSeqRef.current, title: created.title });
        },
      );
    },
    [isPrototypeMode, routines, runAction, useCases],
  );

  const deleteRoutine = useCallback(
    (id: string) => {
      const index = routines.findIndex((routine) => routine.id === id);
      if (index < 0) return;
      bumpRoutineAction(id);
      bumpRoutineAction(`pin:${id}`);
      setInactiveNotice(null);
      setDuplicatedNoticeState(null);
      setLastDeleted([{ item: routines[index], index }]);
      setRoutines(routines.filter((routine) => routine.id !== id));
      if (isPrototypeMode) return;
      runAction(() => useCases.deleteRoutine(id), id);
    },
    [bumpRoutineAction, isPrototypeMode, routines, runAction, useCases],
  );

  const undoDelete = useCallback(() => {
    if (!lastDeleted || lastDeleted.length === 0) return;
    const entries = [...lastDeleted].sort((a, b) => a.index - b.index);
    setRoutines((current) => {
      const next = [...current];
      for (const entry of entries) {
        if (!next.some((existing) => existing.id === entry.item.id)) {
          next.splice(Math.min(entry.index, next.length), 0, entry.item);
        }
      }
      return next;
    });
    if (isPrototypeMode) {
      setLastDeleted(null);
      return;
    }
    if (entries.length === 1) {
      const target = entries[0];
      runAction(async () => {
        await useCases.restoreRoutine(target.item.id);
        if (!mounted.current) return;
        setLastDeleted((current) => {
          if (!current) return null;
          const remaining = current.filter((entry) => entry !== target);
          return remaining.length > 0 ? remaining : null;
        });
      }, target.item.id);
      return;
    }
    for (const entry of entries) bumpRoutineAction(entry.item.id);
    runAction(async () => {
      const results = await Promise.allSettled(entries.map((entry) => useCases.restoreRoutine(entry.item.id)));
      const succeededEntries = new Set(entries.filter((_, index) => results[index]?.status === "fulfilled"));
      if (mounted.current) {
        setLastDeleted((current) => {
          if (!current) return null;
          const remaining = current.filter((entry) => !succeededEntries.has(entry));
          return remaining.length > 0 ? remaining : null;
        });
      }
      const firstRejected = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
      if (firstRejected) {
        throw firstRejected.reason;
      }
    });
  }, [bumpRoutineAction, isPrototypeMode, lastDeleted, runAction, useCases]);

  const dismissDeleted = useCallback(() => setLastDeleted(null), []);
  const dismissInactiveNotice = useCallback(() => setInactiveNotice(null), []);
  const dismissDuplicatedNotice = useCallback(() => setDuplicatedNoticeState(null), []);

  // O aviso com "Desfazer" fica na tela por um tempo e some sozinho (snackbar.md).
  useEffect(() => {
    if (!lastDeleted) return;
    const timer = setTimeout(() => setLastDeleted(null), UNDO_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [lastDeleted]);

  // O aviso de rotina fora do dia só conta seu prazo quando pode ser exibido (sem competir com "Desfazer").
  useEffect(() => {
    if (!inactiveNotice || lastDeleted) return;
    const timer = setTimeout(() => setInactiveNotice(null), INACTIVE_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [inactiveNotice, lastDeleted]);

  // O aviso de rotina duplicada só conta seu prazo quando pode ser exibido (sem competir com "Desfazer" ou fora do dia).
  useEffect(() => {
    if (!duplicatedNoticeState || lastDeleted || inactiveNotice) return;
    const timer = setTimeout(() => setDuplicatedNoticeState(null), INACTIVE_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [duplicatedNoticeState, inactiveNotice, lastDeleted]);

  // Recarrega ao voltar para a aba, para refletir o que mudou no detalhe ou em Nova rotina. Sem gravações desde
  // a última leitura e no mesmo dia, a lista já está em dia (#467).
  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      const version = useCases.dataVersion?.();
      if (version === undefined || version !== lastReadVersion.current) void reload();
      // Ao sair da aba, as concluídas desta visita vão para o grupo "Concluídas".
      return () => {
        focusedRef.current = false;
        endVisit();
      };
    }, [endVisit, reload, useCases]),
  );

  // Uma ação num widget da tela inicial (#282) grava com o app em segundo plano. Ao voltar ao app com a aba
  // na frente, relê se houve gravação; com outra aba na frente, quem relê é o foco desta aba.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active" || !focusedRef.current) return;
      const version = useCases.dataVersion?.();
      if (version === undefined || version !== lastReadVersion.current) void reload();
    });
    return () => subscription.remove();
  }, [reload, useCases]);

  // A exclusão confirmada no detalhe chega por `requestRoutineDeletion`: ao ganhar foco, exclui e mostra
  // o aviso com "Desfazer". Com a aba ainda não visitada, a lista não foi lida: o pedido espera a leitura
  // (ou a próxima, se ela falhar) em vez de se perder (#463).
  const listUnread = loading || errorKey === "error.load";
  useFocusEffect(
    useCallback(() => {
      const id = pendingDeletionId;
      if (id === null) return;
      if (listUnread && !routines.some((routine) => routine.id === id)) return;
      requestRoutineDeletion(null);
      deleteRoutine(id);
    }, [deleteRoutine, listUnread, routines]),
  );

  const selectionMode = selectedIds !== null;
  const startSelection = useCallback((id: string) => setSelectedIds([id]), []);
  const toggleSelected = useCallback((id: string) => {
    setSelectedIds((current) => {
      const ids = current ?? [];
      return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
    });
  }, []);
  const cancelSelection = useCallback(() => {
    setSelectedIds(null);
    setDeleteIds(null);
  }, []);
  // Selecionar todas vale para o que está à vista: com o grupo aberto, as concluídas entram.
  const selectableRoutines = useMemo(
    () => [...visibleRoutines, ...otherDaysRoutines, ...(completedExpanded ? completedRoutines : [])],
    [completedExpanded, completedRoutines, otherDaysRoutines, visibleRoutines],
  );
  // A seleção contém só o que está à vista: uma rotina que sai da lista (falha ao reabrir, virada do dia, releitura)
  // sai também da seleção e da confirmação aberta, para nada ser excluído sem aparecer (#511). O ajuste é feito
  // durante a renderização, quando a lista à vista muda, em vez de num efeito.
  const [selectionCheckedFor, setSelectionCheckedFor] = useState(selectableRoutines);
  if (selectionCheckedFor !== selectableRoutines) {
    setSelectionCheckedFor(selectableRoutines);
    const visible = new Set(selectableRoutines.map((routine) => routine.id));
    const hidden = (current: string[] | null) => current !== null && current.some((id) => !visible.has(id));
    if (hidden(selectedIds)) setSelectedIds((selectedIds ?? []).filter((id) => visible.has(id)));
    if (hidden(deleteIds)) {
      const next = (deleteIds ?? []).filter((id) => visible.has(id));
      setDeleteIds(next.length > 0 ? next : null);
    }
  }
  const allSelected = useMemo(
    () => selectableRoutines.length > 0 && selectableRoutines.every((routine) => (selectedIds ?? []).includes(routine.id)),
    [selectedIds, selectableRoutines],
  );
  const allSelectedPinned = useMemo(() => {
    if (!selectedIds || selectedIds.length === 0) return false;
    const selectedSet = new Set(selectedIds);
    const selectedItems = routines.filter((routine) => selectedSet.has(routine.id));
    return selectedItems.length > 0 && selectedItems.every((routine) => routine.pinned);
  }, [routines, selectedIds]);
  const toggleSelectAll = useCallback(
    () => setSelectedIds(allSelected ? [] : selectableRoutines.map((routine) => routine.id)),
    [allSelected, selectableRoutines],
  );
  const togglePinSelected = useCallback(() => {
    const ids = selectedIds ?? [];
    setSelectedIds(null);
    if (ids.length === 0) return;
    const selectedSet = new Set(ids);
    const targets = routines.filter((routine) => selectedSet.has(routine.id));
    if (targets.length === 0) return;
    const nextPinned = !targets.every((routine) => routine.pinned);
    setRoutines((current) =>
      current.map((routine) => (selectedSet.has(routine.id) ? { ...routine, pinned: nextPinned } : routine)),
    );
    if (isPrototypeMode) return;
    if (targets.length === 1) {
      runAction(() => useCases.setPinned(targets[0].id, nextPinned), `pin:${targets[0].id}`);
      return;
    }
    const pinVersions = targets.map((target) => {
      const key = `pin:${target.id}`;
      return { target, key, actionId: bumpRoutineAction(key) };
    });
    void Promise.allSettled(
      pinVersions.map(({ target }) => useCases.setPinned(target.id, nextPinned)),
    ).then(async (results) => {
      if (!mounted.current) return;
      const activeRejections = pinVersions.filter(
        ({ key, actionId }, index) =>
          results[index]?.status === "rejected" && isCurrentRoutineAction(key, actionId),
      );
      const hasActiveTarget = () =>
        pinVersions.some(({ key, actionId }) => isCurrentRoutineAction(key, actionId));
      const hasActiveRejection = () =>
        activeRejections.some(({ key, actionId }) => isCurrentRoutineAction(key, actionId));

      if (activeRejections.length === 0) {
        if (hasActiveTarget()) {
          await reload();
        }
        return;
      }

      setErrorKey("error.save");
      const reloaded = await loadRoutines();
      if (!mounted.current || !hasActiveRejection()) return;
      if (!reloaded) return;
      setErrorKey("error.save");
      lastReadVersion.current = undefined;
    });
  }, [bumpRoutineAction, isCurrentRoutineAction, isPrototypeMode, loadRoutines, reload, routines, runAction, selectedIds, useCases]);

  const requestDelete = useCallback(
    (ids?: readonly string[]) => {
      const targets = [...(ids ?? selectedIds ?? [])];
      if (targets.length > 0) setDeleteIds(targets);
    },
    [selectedIds],
  );
  // Cancelar a exclusão (Cancelar, véu ou voltar) também sai da seleção: nada fica marcado.
  const cancelDelete = useCallback(() => {
    setDeleteIds(null);
    setSelectedIds(null);
  }, []);
  const confirmDelete = useCallback(() => {
    const ids = deleteIds ?? [];
    setDeleteIds(null);
    setSelectedIds(null);
    if (ids.length === 0) return;
    if (ids.length === 1) {
      // Uma rotina: mantém o "Desfazer" do protótipo 3.4.
      deleteRoutine(ids[0]);
      return;
    }
    const deletedEntries = routines
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => ids.includes(item.id));
    if (deletedEntries.length === 0) return;
    setInactiveNotice(null);
    setDuplicatedNoticeState(null);
    setLastDeleted(deletedEntries);
    for (const id of ids) {
      bumpRoutineAction(id);
      bumpRoutineAction(`pin:${id}`);
    }
    setRoutines((current) => current.filter((routine) => !ids.includes(routine.id)));
    if (isPrototypeMode) return;
    runAction(() => Promise.all(ids.map((id) => useCases.deleteRoutine(id))));
  }, [bumpRoutineAction, deleteIds, deleteRoutine, isPrototypeMode, routines, runAction, useCases]);

  const pendingDelete = useMemo(() => {
    if (!deleteIds) return null;
    const targets = routines.filter((routine) => deleteIds.includes(routine.id));
    return {
      ids: deleteIds,
      title: targets.length === 1 ? targets[0].title : "",
      taskCount: targets.reduce((sum, routine) => sum + routine.taskCount, 0),
      items: targets.map(({ id, title, icon, taskCount }) => ({ id, title, icon, taskCount })),
    };
  }, [deleteIds, routines]);

  // A barra de abas some durante a seleção, para dar lugar à barra de ações (como em Tarefas).
  const navigation = useNavigation();
  useLayoutEffect(() => {
    navigation.setOptions({ tabBarStyle: selectionMode ? { display: "none" } : undefined });
  }, [navigation, selectionMode]);

  // No Android, o voltar do sistema sai da seleção antes de sair da tela.
  useEffect(() => {
    if (!selectionMode) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      cancelSelection();
      return true;
    });
    return () => subscription.remove();
  }, [cancelSelection, selectionMode]);

  const handleEditRoutine = useCallback((id: string) => {
    // `from` faz o formulário voltar para a lista ao fechar (#461).
    router.navigate({ pathname: "/new-routine", params: { id, from: "routines" } });
  }, []);

  const handleCreateRoutine = useCallback(() => {
    router.navigate("/new-routine");
  }, []);

  const handleOpenRoutine = useCallback((id: string) => {
    router.navigate({ pathname: "/routine-details", params: { id, from: "routines" } });
  }, []);

  const deletedRoutinesNotice = useMemo<DeletedRoutinesNotice | null>(() => {
    if (!lastDeleted || lastDeleted.length === 0) return null;
    return {
      count: lastDeleted.length,
      title: lastDeleted.length === 1 ? lastDeleted[0].item.title : undefined,
    };
  }, [lastDeleted]);

  const today = routines.filter((routine) => routine.activeToday);
  return [
    {
      visibleRoutines,
      otherDaysRoutines,
      completedRoutines,
      completedExpanded,
      filter,
      routineCount: routines.length,
      totalCount: today.length,
      doneTodayCount: today.filter((routine) => routine.doneToday).length,
      query,
      lastDeleted: lastDeleted?.[0]?.item ?? null,
      deletedRoutinesNotice,
      inactiveNotice,
      duplicatedNotice: duplicatedNoticeState?.title ?? null,
      categories,
      loading,
      reloading,
      errorKey,
      selectionMode,
      selectedIds: selectedIds ?? [],
      allSelectedPinned,
      allSelected,
      pendingDelete,
    },
    {
      setQuery,
      selectFilter,
      toggleCompletedGroup,
      toggleDoneToday,
      togglePinned,
      togglePinSelected,
      duplicateRoutine,
      deleteRoutine,
      undoDelete,
      dismissDeleted,
      dismissInactiveNotice,
      dismissDuplicatedNotice,
      reload,
      startSelection,
      toggleSelected,
      cancelSelection,
      toggleSelectAll,
      requestDelete,
      cancelDelete,
      confirmDelete,
      handleEditRoutine,
      handleCreateRoutine,
      handleOpenRoutine,
    },
  ];
};
