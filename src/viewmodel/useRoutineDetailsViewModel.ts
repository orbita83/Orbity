import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Keyboard, Platform } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import { createDefaultCategories, type Category } from "@/model/entities/category";
import type { NextActiveDay, RoutineIcon, RoutineWeekDay, RoutineDetails as RoutineDetailsEntity } from "@/model/entities/routine";
import { DayChangedError, ValidationError } from "@/model/errors";
import type { IRoutineUseCases } from "@/usecase/iRoutineUseCases";
import { INACTIVE_NOTICE_MS, requestRoutineDeletion, type InactiveRoutineNotice } from "./useRoutinesViewModel";

export type RoutineTaskItem = { id: string; title: string; done: boolean };

/** Rotina como o detalhe a apresenta (view data preparada pela ViewModel). */
export type RoutineDetails = {
  id: string;
  title: string;
  description?: string;
  icon: RoutineIcon;
  days: number[];
  /** Horário já formatado, como "07:00–07:45". Sem requisito de horário ainda, fica vazio (rotinas.md). */
  timeLabel?: string;
  tasks: RoutineTaskItem[];
  /** Hoje é um dos dias da rotina; fora deles, a conclusão fica bloqueada (R6). */
  activeToday: boolean;
  /** Ocorrência de hoje concluída (RF-0011). Não depende de todas as tarefas estarem marcadas (R3). */
  doneToday: boolean;
  /** Próximo retorno da rotina após a data de hoje (issue #210). */
  nextActiveDay?: NextActiveDay;
  /** Dias da semana atual (segunda a domingo) com o estado de conclusão (#498). */
  week?: readonly RoutineWeekDay[];
  /** Dia ("aaaa-mm-dd") da ocorrência mostrada; as ações da ocorrência valem para ele (#505). */
  occurrenceDate?: string;
};

export type RoutineDetailsErrorKey = "error.load" | "error.save";

export type RoutineDetailsState = {
  /** `null` quando a rotina não existe (ex.: aberta por um link antigo ou excluída). */
  routine: RoutineDetails | null;
  completedCount: number;
  doneToday: boolean;
  /** Semana atual (segunda a domingo) com os dias concluídos da rotina (#498). */
  week: readonly RoutineWeekDay[];
  /** Todas as tarefas da rotina ativa de hoje foram marcadas, mas a ocorrência ainda está pendente (#494). */
  suggestCompleteRoutine: boolean;
  confirmDeleteVisible: boolean;
  /** Aviso exibido quando o estudante toca num controle da rotina fora do dia dela (issue #344). */
  inactiveNotice: InactiveRoutineNotice | null;
  /** Texto da tarefa nova; `null` com o campo fechado (#504). */
  taskDraft: string | null;
  /** Nome da última tarefa adicionada, para o aviso junto do campo. */
  addedTaskTitle: string | null;
  /** Muda a cada tarefa adicionada: duas com o mesmo nome também são anunciadas uma a uma. */
  addedTaskCount: number;
  /** Categorias salvas no DataSource para resolver o ícone da rotina (issue #213). */
  categories?: readonly Category[];
  /** Teclado aberto: o rodapé com concluir/desfazer sai da tela até ele fechar (#583). */
  keyboardVisible: boolean;
  loading: boolean;
  errorKey: RoutineDetailsErrorKey | null;
};

export type RoutineDetailsActions = {
  toggleTask: (id: string) => void;
  moveTaskUp: (index: number) => void;
  completeAll: () => void;
  undoAll: () => void;
  /** Abre o campo de tarefa nova no próprio detalhe (#504). */
  openTaskDraft: () => void;
  setTaskDraft: (text: string) => void;
  /** Grava a tarefa no fim da rotina e deixa o campo pronto para a próxima; numa falha, mantém o texto. */
  submitTaskDraft: () => void;
  closeTaskDraft: () => void;
  dismissInactiveNotice: () => void;
  requestDelete: () => void;
  cancelDelete: () => void;
  reload: () => Promise<void>;
  /** Volta para a lista de Rotinas. */
  handleBack: () => void;
  /** Abre a edição da rotina. */
  handleEdit: (id: string) => void;
  /** Depois de confirmar a exclusão, volta para a lista, que exclui e oferece "Desfazer". */
  handleDeleted: (id: string) => void;
};

const toDetails = (entity: RoutineDetailsEntity): RoutineDetails => ({
  id: entity.routine.id,
  title: entity.routine.title,
  description: entity.routine.description,
  icon: entity.routine.icon,
  days: [...entity.routine.days],
  tasks: entity.tasks.map(({ task, checkedToday }) => ({ id: task.id, title: task.title, done: checkedToday })),
  activeToday: entity.activeToday,
  doneToday: entity.doneToday,
  ...(entity.nextActiveDay ? { nextActiveDay: entity.nextActiveDay } : {}),
  week: entity.week,
  occurrenceDate: entity.occurrenceDate,
});

const swapUp = <T,>(items: T[], index: number): T[] => {
  if (index <= 0 || index >= items.length) return items;
  const next = [...items];
  [next[index - 1], next[index]] = [next[index], next[index - 1]];
  return next;
};

/**
 * Campo de tarefa nova, ligado à rotina em que foi aberto: ao abrir outra rotina, ele não aparece nela.
 * `opening` identifica cada abertura: um envio que termina depois não limpa o texto de um campo reaberto.
 */
type TaskDraft = { routineId: string; opening: number; text: string; addedTitle: string | null; addedCount: number };

const DEFAULT_FALLBACK_CATEGORIES: readonly Category[] = createDefaultCategories();

/**
 * Estado do detalhe da rotina (protótipo 3.2 e 3.3, padrão F8 e RF-0011).
 * - `source` texto: id da rotina, carregado pelo `IRoutineUseCases`.
 * - `source` objeto: rotina de protótipo, só em memória (Storybook e testes de apresentação).
 * - sem `source`: usa o `id` da rota (`/routine-details?id=...`); sem ele, a rotina fica indisponível.
 */
export const useRoutineDetailsViewModel = (
  source?: string | RoutineDetails | null,
  routineUseCases?: IRoutineUseCases,
): [RoutineDetailsState, RoutineDetailsActions] => {
  const params = useLocalSearchParams<{ id?: string | string[]; from?: string }>();
  // Aberta pela Início (`from=home`), o voltar leva de volta a ela; senão, a Rotinas.
  const returnTo = params.from === "home" ? "/" : "/routines";
  const routeId = Array.isArray(params.id) ? params.id[0] : params.id;
  const resolvedSource = source ?? routeId;
  const isPrototypeMode = typeof resolvedSource === "object" && resolvedSource !== null;
  const routineId = typeof resolvedSource === "string" && resolvedSource !== "" ? resolvedSource : null;
  const useCases = resolveUseCase(routineUseCases, container.useCases.routines);

  const [routine, setRoutine] = useState<RoutineDetails | null>(isPrototypeMode ? resolvedSource : null);
  const [categories, setCategories] = useState<readonly Category[]>(DEFAULT_FALLBACK_CATEGORIES);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);
  const [inactiveNotice, setInactiveNotice] = useState<InactiveRoutineNotice | null>(null);
  const [loading, setLoading] = useState(routineId !== null);
  const [errorKey, setErrorKey] = useState<RoutineDetailsErrorKey | null>(null);
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
  const currentDraft = draft !== null && draft.routineId === routine?.id ? draft : null;
  const savingTask = useRef(false);
  const draftOpening = useRef(0);
  const shownRoutine = useRef(routineId);
  const pendingActions = useRef(0);
  // Uma tarefa foi gravada, mas a resposta chegou depois de outra leitura: a lista na tela pode estar sem ela.
  const rereadNeeded = useRef(false);
  const mounted = useRef(true);
  const latestRequest = useRef(0);
  const latestAction = useRef(0);
  const latestLoad = useRef<Promise<RoutineDetails | null>>(Promise.resolve(null));

  // A tela continua montada entre uma rotina e outra: ao trocar o `id` da rota, volta ao carregamento
  // antes de desenhar, sem dados, erro, aviso ou confirmação da rotina anterior (#468).
  const [shownRoutineId, setShownRoutineId] = useState(routineId);
  if (shownRoutineId !== routineId) {
    setShownRoutineId(routineId);
    setRoutine(isPrototypeMode ? resolvedSource : null);
    setErrorKey(null);
    setInactiveNotice(null);
    setConfirmDeleteVisible(false);
    setLoading(routineId !== null);
  }

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // O rodapé fixo subiria junto com o teclado e ficaria sobre ele enquanto o estudante digita (#583).
  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hidden = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  const showInactiveNotice = useCallback((target: Pick<RoutineDetails, "days" | "nextActiveDay">) => {
    setInactiveNotice((current) => ({
      days: target.days,
      ...(target.nextActiveDay ? { nextActiveDay: target.nextActiveDay } : {}),
      nonce: (current?.nonce ?? 0) + 1,
    }));
  }, []);

  const dismissInactiveNotice = useCallback(() => setInactiveNotice(null), []);

  useEffect(() => {
    if (!inactiveNotice) return;
    const timer = setTimeout(() => setInactiveNotice(null), INACTIVE_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [inactiveNotice]);

  /** Aplica a resposta mais nova do caso de uso; uma falha vira aviso sem apagar a tela. */
  const track = useCallback(
    (
      promise: Promise<RoutineDetailsEntity | null>,
      failure: RoutineDetailsErrorKey,
      deferValidationError = false,
    ): Promise<{ outcome: "ok" | "validation" | "dayChanged" | "error"; request: number }> => {
      const request = ++latestRequest.current;
      const isCurrent = () => mounted.current && request === latestRequest.current;
      return promise.then(
        (loaded) => {
          if (isCurrent()) {
            setRoutine(loaded ? toDetails(loaded) : null);
            setErrorKey(null);
            setLoading(false);
          }
          return { outcome: "ok" as const, request };
        },
        (error: unknown) => {
          const isValidation = error instanceof ValidationError && deferValidationError;
          // O dia virou: nada foi gravado e não há falha a mostrar; quem chamou relê o estado de hoje (#505).
          const dayChanged = error instanceof DayChangedError;
          if (isCurrent()) {
            if (!isValidation && !dayChanged) {
              setErrorKey(failure);
            }
            setLoading(false);
          }
          const outcome = dayChanged ? ("dayChanged" as const) : isValidation ? ("validation" as const) : ("error" as const);
          return { outcome, request };
        },
      );
    },
    [],
  );

  const loadRoutineDetails = useCallback(
    (id: string): Promise<RoutineDetails | null> => {
      const request = ++latestRequest.current;
      const promise: Promise<RoutineDetails | null> = useCases.getRoutine(id).then(
        (loaded): RoutineDetails | null | Promise<RoutineDetails | null> => {
          const details = loaded ? toDetails(loaded) : null;
          if (!mounted.current) return null;
          if (request !== latestRequest.current) {
            return latestLoad.current === promise ? null : latestLoad.current;
          }
          setRoutine(details);
          setErrorKey(null);
          setLoading(false);
          return details;
        },
        (): null | Promise<RoutineDetails | null> => {
          if (!mounted.current) return null;
          if (request !== latestRequest.current) {
            return latestLoad.current === promise ? null : latestLoad.current;
          }
          setErrorKey("error.load");
          setLoading(false);
          return null;
        },
      );
      latestLoad.current = promise;
      return promise;
    },
    [useCases],
  );

  const reload = useCallback(async (): Promise<void> => {
    if (routineId === null) return;
    useCases.listCategories().then(
      (loaded) => {
        if (mounted.current) {
          setCategories(loaded);
        }
      },
      () => {
        if (mounted.current) {
          setErrorKey("error.load");
        }
      },
    );
    await loadRoutineDetails(routineId);
  }, [loadRoutineDetails, routineId, useCases]);

  useEffect(() => {
    // Invalida a recuperação de uma ação da rotina anterior, que traria os dados dela para esta tela (#468).
    latestAction.current += 1;
    shownRoutine.current = routineId;
    rereadNeeded.current = false;
  }, [routineId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (isPrototypeMode || routineId === null || !useCases.subscribeDayChange) return;
    return useCases.subscribeDayChange(() => {
      void reload();
    });
  }, [isPrototypeMode, reload, routineId, useCases]);

  /** Mostra o resultado na hora e confirma pelo caso de uso; em falha, recarrega o estado verdadeiro. */
  const act = useCallback(
    (
      update: (current: RoutineDetails) => RoutineDetails,
      call: (id: string) => Promise<RoutineDetailsEntity>,
      checkInactiveOnValidationError = false,
      rereadIfSuperseded = false,
    ): Promise<boolean> => {
      if (!routine) return Promise.resolve(false);
      setRoutine(update(routine));
      if (isPrototypeMode) return Promise.resolve(true);
      const id = routine.id;
      const actionId = ++latestAction.current;
      pendingActions.current += 1;
      return track(call(id), "error.save", checkInactiveOnValidationError).then(({ outcome, request }) => {
        const isCurrentAction = () => mounted.current && actionId === latestAction.current;
        pendingActions.current -= 1;
        if (rereadIfSuperseded && outcome === "ok" && shownRoutine.current === id && request !== latestRequest.current) {
          rereadNeeded.current = true;
        }
        // Relê só depois da última ação pendente, para não desfazer na tela o que ainda está sendo gravado.
        if (outcome === "ok" && rereadNeeded.current && pendingActions.current === 0 && mounted.current) {
          rereadNeeded.current = false;
          void loadRoutineDetails(id);
        }
        if (outcome === "ok") return true;
        if (!isCurrentAction()) return false;
        // Depois de uma falha, recarrega o estado salvo; recargas por foco/dia aproveitam `latestLoad`,
        // mas qualquer nova ação invalida esta recuperação.
        void loadRoutineDetails(id).then((details) => {
          if (!isCurrentAction()) return;
          // Sem dados, a releitura falhou e já publicou `error.load`, que oferece a nova tentativa (#503), ou a
          // rotina deixou de existir. Em nenhum dos casos a falha ao salvar sobrescreve o aviso.
          if (!details) return;
          // Depois da virada do dia, a releitura mostra o estado de hoje, sem aviso de falha; se a rotina não é do
          // novo dia, avisa quando ela volta, como na recusa por dia inativo (#505, #344).
          if ((outcome === "validation" || outcome === "dayChanged") && !details.activeToday) {
            setErrorKey(null);
            showInactiveNotice(details);
          } else if (outcome !== "dayChanged") {
            setErrorKey("error.save");
          }
        });
        return false;
      });
    },
    [isPrototypeMode, loadRoutineDetails, routine, showInactiveNotice, track],
  );

  const toggleTask = useCallback(
    (id: string) => {
      if (!routine) return;
      if (!routine.activeToday) {
        showInactiveNotice(routine);
        return;
      }
      void act(
        (current) => ({ ...current, tasks: current.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)) }),
        (routineKey) => useCases.toggleRoutineTask(routineKey, id, routine.occurrenceDate),
        true,
      );
    },
    [act, routine, showInactiveNotice, useCases],
  );

  const moveTaskUp = useCallback(
    (index: number) => {
      void act(
        (current) => ({ ...current, tasks: swapUp(current.tasks, index) }),
        (routineKey) => useCases.moveRoutineTaskUp(routineKey, index),
      );
    },
    [act, useCases],
  );

  const openTaskDraft = useCallback(() => {
    if (routine) setDraft({ routineId: routine.id, opening: ++draftOpening.current, text: "", addedTitle: null, addedCount: 0 });
  }, [routine]);

  const setTaskDraft = useCallback((text: string) => {
    setDraft((current) => (current ? { ...current, text } : current));
  }, []);

  const closeTaskDraft = useCallback(() => setDraft(null), []);

  const submitTaskDraft = useCallback(() => {
    const title = currentDraft?.text.trim() ?? "";
    // Um toque repetido enquanto grava não cria a tarefa duas vezes.
    if (!currentDraft || title === "" || savingTask.current) return;
    const submitted = currentDraft;
    savingTask.current = true;
    void act(
      // Só o protótipo mostra a tarefa na hora; no app, ela aparece quando o caso de uso confirma.
      (current) =>
        isPrototypeMode
          ? { ...current, tasks: [...current.tasks, { id: `new-${current.tasks.length + 1}`, title, done: false }] }
          : current,
      (routineKey) => useCases.addRoutineTask(routineKey, title),
      false,
      true,
    ).then((added) => {
      savingTask.current = false;
      if (!added) return;
      // O que foi digitado enquanto gravava, ou num campo reaberto, continua nele.
      setDraft((current) => {
        if (current?.routineId !== submitted.routineId) return current;
        const untouched = current.opening === submitted.opening && current.text === submitted.text;
        return { ...current, text: untouched ? "" : current.text, addedTitle: title, addedCount: current.addedCount + 1 };
      });
    });
  }, [act, currentDraft, isPrototypeMode, useCases]);

  const completeAll = useCallback(() => {
    if (!routine) return;
    if (!routine.activeToday) {
      showInactiveNotice(routine);
      return;
    }
    void act(
      (current) => ({
        ...current,
        doneToday: true,
        tasks: current.tasks.map((task) => ({ ...task, done: true })),
        week: current.week?.map((day) => (day.isToday ? { ...day, completed: true } : day)),
      }),
      (routineKey) => useCases.completeOccurrence(routineKey, routine.occurrenceDate),
      true,
    );
  }, [act, routine, showInactiveNotice, useCases]);

  const undoAll = useCallback(() => {
    if (!routine) return;
    if (!routine.activeToday) {
      showInactiveNotice(routine);
      return;
    }
    void act(
      (current) => ({
        ...current,
        doneToday: false,
        tasks: current.tasks.map((task) => ({ ...task, done: false })),
        week: current.week?.map((day) => (day.isToday ? { ...day, completed: false } : day)),
      }),
      (routineKey) => useCases.reopenOccurrence(routineKey, routine.occurrenceDate),
      true,
    );
  }, [act, routine, showInactiveNotice, useCases]);

  // Recarrega ao ganhar foco: a ocorrência de hoje pode ter mudado pela lista, e a rotina pela edição.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const handleBack = useCallback(() => {
    router.navigate(returnTo);
  }, [returnTo]);

  // No Android, o botão voltar fecha a confirmação de exclusão, depois o campo de tarefa nova, ou volta para a tela de origem.
  const draftOpen = currentDraft !== null;
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        if (confirmDeleteVisible) {
          setConfirmDeleteVisible(false);
          return true;
        }
        if (draftOpen) {
          setDraft(null);
          return true;
        }
        handleBack();
        return true;
      });
      return () => subscription.remove();
    }, [confirmDeleteVisible, draftOpen, handleBack]),
  );

  const handleEdit = useCallback((id: string) => {
    // Leva a origem junto: ao fechar a edição, o detalhe ainda volta para a Início quando veio de lá.
    router.navigate({ pathname: "/new-routine", params: params.from === "home" ? { id, from: "home" } : { id } });
  }, [params.from]);

  const handleDeleted = useCallback((id: string) => {
    requestRoutineDeletion(id);
    router.navigate("/routines");
  }, []);

  const completedCount = routine?.tasks.filter((task) => task.done).length ?? 0;
  const doneToday = routine?.doneToday ?? false;
  const suggestCompleteRoutine = Boolean(
    routine && routine.activeToday && !doneToday && routine.tasks.length > 0 && completedCount === routine.tasks.length,
  );

  return [
    {
      routine,
      completedCount,
      doneToday,
      week: routine?.week ?? [],
      suggestCompleteRoutine,
      confirmDeleteVisible,
      inactiveNotice,
      taskDraft: currentDraft?.text ?? null,
      addedTaskTitle: currentDraft?.addedTitle ?? null,
      addedTaskCount: currentDraft?.addedCount ?? 0,
      categories,
      keyboardVisible,
      loading,
      errorKey,
    },
    {
      toggleTask,
      moveTaskUp,
      completeAll,
      undoAll,
      openTaskDraft,
      setTaskDraft,
      submitTaskDraft,
      closeTaskDraft,
      dismissInactiveNotice,
      requestDelete: useCallback(() => setConfirmDeleteVisible(true), []),
      cancelDelete: useCallback(() => setConfirmDeleteVisible(false), []),
      reload,
      handleBack,
      handleEdit,
      handleDeleted,
    },
  ];
};
