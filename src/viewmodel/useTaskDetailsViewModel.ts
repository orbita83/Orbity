import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Platform } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import { createDefaultCategories, type Category } from "@/model/entities/category";
import type { Task, TaskCategoryId } from "@/model/entities/task";
import type { ITaskUseCases } from "@/usecase/iTaskUseCases";
import { parseDisplayDate, parseMinutes } from "@/model/entities/displayDate";
import { weekdayOf } from "@/model/entities/routine";

/** Uma ponta do "Quando" (ODS 1.4): o dia já separado e, se houver, a hora `hh:mm`. */
export type TaskMoment = {
  /** 0 = domingo. */
  weekday: number;
  day: number;
  /** 1 a 12. */
  month: number;
  year: number;
  time?: string;
};

/** Tarefa como o detalhe a apresenta (protótipo 0.4). */
export type TaskDetails = {
  id: string;
  title: string;
  description?: string;
  start?: TaskMoment;
  end?: TaskMoment;
  /** Minutos entre início e término, quando os dois têm hora e o término vem depois. */
  durationMinutes?: number;
  category?: TaskCategoryId;
  completed: boolean;
};

export type TaskDetailsErrorKey = "error.load" | "error.save";

export type TaskDetailsState = {
  /** `null` quando a tarefa não existe (excluída ou aberta por um link antigo). */
  task: TaskDetails | null;
  categories: readonly Category[];
  loading: boolean;
  errorKey: TaskDetailsErrorKey | null;
};

export type TaskDetailsActions = {
  toggleCompleted: () => void;
  reload: () => Promise<void>;
  /** Volta para a lista de Tarefas. */
  handleBack: () => void;
  /** Abre o formulário de edição da tarefa. */
  handleEdit: () => void;
};

const toMoment = (date?: string, time?: string): TaskMoment | undefined => {
  const parsed = date ? parseDisplayDate(date) : null;
  if (!parsed) return undefined;
  const weekday = weekdayOf(parsed);
  const minutes = time ? parseMinutes(time) : null;
  return { weekday, day: parsed.day, month: parsed.month, year: parsed.year, time: minutes === null ? undefined : time };
};

const toEpochMinutes = (moment: TaskMoment): number | null => {
  const minutes = moment.time ? parseMinutes(moment.time) : null;
  if (minutes === null) return null;
  return Date.UTC(moment.year, moment.month - 1, moment.day) / 60_000 + minutes;
};

/** Minutos entre as duas pontas; só quando ambas têm hora e o término vem depois do início. */
export const durationBetween = (start?: TaskMoment, end?: TaskMoment): number | undefined => {
  if (!start || !end) return undefined;
  const from = toEpochMinutes(start);
  const to = toEpochMinutes(end);
  return from !== null && to !== null && to > from ? to - from : undefined;
};

const toDetails = (task: Task): TaskDetails => {
  const start = toMoment(task.startDate, task.startTime);
  const end = toMoment(task.endDate, task.endTime);
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    start,
    end,
    durationMinutes: durationBetween(start, end),
    category: task.category,
    completed: task.completed,
  };
};

const DEFAULT_FALLBACK_CATEGORIES: readonly Category[] = createDefaultCategories();

/**
 * Estado do Detalhe da tarefa (protótipo 0.4, ODS 1.4). Carrega a tarefa pelo `id` da rota,
 * conclui ou reabre pelo botão do rodapé e leva à edição. A exclusão fica na lista ("•••" ou
 * toque longo), como no protótipo.
 * - `source` texto: id da tarefa; `source` objeto: tarefa de protótipo, só em memória (Storybook).
 */
export const useTaskDetailsViewModel = (
  source?: string | TaskDetails | null,
  taskUseCases?: ITaskUseCases,
): [TaskDetailsState, TaskDetailsActions] => {
  const params = useLocalSearchParams<{ id?: string | string[]; from?: string }>();
  // Aberta pela Início (`from=home`), o voltar leva de volta a ela; senão, a Tarefas.
  const returnTo = params.from === "home" ? "/" : "/tasks";
  const routeId = Array.isArray(params.id) ? params.id[0] : params.id;
  const resolvedSource = source ?? routeId;
  const isPrototypeMode = typeof resolvedSource === "object" && resolvedSource !== null;
  const taskId = isPrototypeMode ? resolvedSource.id : typeof resolvedSource === "string" && resolvedSource !== "" ? resolvedSource : null;
  const useCases = resolveUseCase(taskUseCases, container.useCases.tasks);

  const [task, setTask] = useState<TaskDetails | null>(isPrototypeMode ? resolvedSource : null);
  const [categories, setCategories] = useState<readonly Category[]>(DEFAULT_FALLBACK_CATEGORIES);
  const [loading, setLoading] = useState(!isPrototypeMode && taskId !== null);
  const [errorKey, setErrorKey] = useState<TaskDetailsErrorKey | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    if (isPrototypeMode || taskId === null) {
      setLoading(false);
      return;
    }
    try {
      const [loaded, loadedCategories] = await Promise.all([useCases.getTask(taskId), useCases.listCategories()]);
      if (mounted.current) {
        setTask(toDetails(loaded));
        setCategories(loadedCategories);
        setErrorKey(null);
      }
    } catch {
      if (mounted.current) {
        setTask(null);
        setErrorKey("error.load");
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [isPrototypeMode, taskId, useCases]);

  const handleBack = useCallback(() => {
    router.navigate(returnTo);
  }, [returnTo]);

  // Recarrega ao ganhar foco (para refletir edições) e trata o voltar do Android enquanto a tela está em foco.
  useFocusEffect(
    useCallback(() => {
      void reload();
      if (Platform.OS !== "android") return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        handleBack();
        return true;
      });
      return () => subscription.remove();
    }, [handleBack, reload]),
  );

  const togglingRef = useRef(false);
  const toggleCompleted = useCallback(() => {
    if (!task) return;
    if (isPrototypeMode) {
      setTask({ ...task, completed: !task.completed });
      return;
    }
    // Um toque por vez: com a gravação anterior pendente, a reversão poderia restaurar um estado não salvo.
    if (togglingRef.current) return;
    togglingRef.current = true;
    const previous = task;
    void (async () => {
      setErrorKey(null);
      // Marca na hora (#398); se a gravação falhar, volta ao estado anterior e mostra o erro.
      setTask({ ...previous, completed: !previous.completed });
      try {
        const updated = await useCases.toggleTaskCompletion(previous.id);
        if (mounted.current) setTask(toDetails(updated));
      } catch {
        if (mounted.current) {
          setTask(previous);
          setErrorKey("error.save");
        }
      } finally {
        togglingRef.current = false;
      }
    })();
  }, [isPrototypeMode, task, useCases]);

  const handleEdit = useCallback(() => {
    if (taskId) router.navigate({ pathname: "/new-task", params: { id: taskId } });
  }, [taskId]);

  return [
    { task, categories, loading, errorKey },
    { toggleCompleted, reload, handleBack, handleEdit },
  ];
};
