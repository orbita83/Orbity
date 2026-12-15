import { router, useFocusEffect, useNavigation } from "expo-router";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AppState, BackHandler } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import { createDefaultCategories, type Category } from "@/model/entities/category";
import {
  type Task,
  type TaskCategoryId,
  type TaskFilter as DomainTaskFilter,
  filterAndSortTasks,
} from "@/model/entities/task";
import { DomainError } from "@/model/errors";
import type { ITaskUseCases } from "@/usecase/iTaskUseCases";

/** Tarefa como a lista a apresenta (view data preparada pela ViewModel). */
export type TaskListItem = {
  id: string;
  title: string;
  /** Prazo já formatado, no padrão "19/10 · 08:00–09:00". */
  dueLabel?: string;
  /** Categoria de estudo; a view decide rótulo e ícone (issue #159). */
  category?: TaskCategoryId;
  completed: boolean;
  pinned: boolean;
  /** Início (`dd/mm/aaaa` e `hh:mm`) e última mudança: ordenam a lista (#405). */
  startDate?: string;
  startTime?: string;
  updatedAt?: string;
};

export type TaskFilter = DomainTaskFilter;

export type DeletedTasksNotice = { count: number; title?: string };

export type TasksState = {
  /**
   * Tarefas da lista principal do filtro atual: fixadas primeiro, pendentes por data e horário, concluídas no
   * fim (#405). Em "Todos", só as pendentes e as concluídas nesta visita; as demais concluídas ficam no grupo.
   */
  visibleTasks: TaskListItem[];
  /** Grupo "Concluídas (N)" no fim de "Todos" (#406); vazio nos outros filtros. */
  completedTasks: TaskListItem[];
  /** O grupo de concluídas está aberto (começa fechado). */
  completedExpanded: boolean;
  pendingCount: number;
  totalCount: number;
  filter: TaskFilter;
  /** Busca pelo título, somada ao filtro (#477). */
  query: string;
  selectionMode: boolean;
  selectedIds: string[];
  /** Verdadeiro quando todas as selecionadas estão fixadas; a ação passa a desafixar. */
  allSelectedPinned: boolean;
  /** Verdadeiro quando todas as tarefas visíveis estão selecionadas: "Selecionar todas" vira "Limpar". */
  allSelected: boolean;
  confirmDeleteVisible: boolean;
  /** Quantas tarefas a confirmação vai excluir (uma, pelo "•••", ou as selecionadas). */
  deleteCount: number;
  /** Tarefas que a folha de confirmação lista (ODS 1.4), na ordem da lista. */
  deleteItems: { id: string; title: string }[];
  /** Aviso curto de exclusão recente com opção de desfazer (#317). */
  deletedTasksNotice: DeletedTasksNotice | null;
  /** Categorias salvas no DataSource para exibir nome e ícone atualizados nos cards (issue #213). */
  categories?: readonly Category[];
  loading: boolean;
  /** Releitura pedida por "Tentar novamente" em andamento: o botão anuncia `busy` e o cartão fica até o resultado (#531). */
  reloading: boolean;
  errorKey: "error.load" | "error.save" | null;
};

export type TasksActions = {
  /** Abre ou fecha o grupo "Concluídas (N)" de "Todos" (#406). */
  toggleCompletedGroup: () => void;
  selectFilter: (filter: TaskFilter) => void;
  setQuery: (query: string) => void;
  toggleCompleted: (id: string) => void;
  startSelection: (id: string) => void;
  toggleSelected: (id: string) => void;
  cancelSelection: () => void;
  /** "Selecionar todas" marca todas as visíveis; "Limpar", com todas marcadas, desmarca todas (ODS 1.4). */
  toggleSelectAll: () => void;
  pinSelected: () => void;
  /** "•••" → Fixar ou Desafixar uma tarefa (menu-opcoes.md). */
  togglePinTask: (id: string) => void;
  requestDelete: () => void;
  /** "•••" → Excluir uma tarefa: abre a mesma confirmação da seleção. */
  requestDeleteTask: (id: string) => void;
  cancelDelete: () => void;
  confirmDelete: () => void;
  undoDelete: () => void;
  /** "Tentar novamente": relê a lista; o aviso de erro só sai quando a leitura dá certo (#531). */
  reload: () => Promise<void>;
  /** Abre o formulário de Nova tarefa. */
  handleCreateTask: () => void;
  /** Abre o formulário de edição da tarefa. */
  handleEditTask: (id: string) => void;
  /** Toque no card: abre o detalhe da tarefa (protótipo 2.4). */
  handleOpenTask: (id: string) => void;
};

const shortDisplayDate = (displayDate: string): string => displayDate.slice(0, 5);

/** Formata data e horário de prazo no padrão curto dos cards (ex.: `19/10 · 08:00–09:00`). */
export function formatTaskDueLabel(
  task: Pick<Task, "startDate" | "startTime" | "endDate" | "endTime">,
): string | undefined {
  const { startDate, startTime, endDate, endTime } = task;
  const timeRange = startTime && endTime ? `${startTime}–${endTime}` : (startTime ?? (endTime ? `até ${endTime}` : undefined));

  if (startDate && endDate && startDate !== endDate) {
    const startPart = `${shortDisplayDate(startDate)}${startTime ? ` ${startTime}` : ""}`;
    const endPart = `${shortDisplayDate(endDate)}${endTime ? ` ${endTime}` : ""}`;
    return `${startPart} – ${endPart}`;
  }

  const singleDate = startDate ?? endDate;
  if (singleDate) {
    const dateLabel = !startDate && endDate ? `Até ${shortDisplayDate(singleDate)}` : shortDisplayDate(singleDate);
    if (!startDate && endDate && !startTime && endTime) {
      return `${dateLabel} · ${endTime}`;
    }
    return timeRange ? `${dateLabel} · ${timeRange}` : dateLabel;
  }

  if (startTime && endTime) {
    return `${startTime}–${endTime}`;
  }
  if (startTime) {
    return startTime;
  }
  if (endTime) {
    return `Até ${endTime}`;
  }
  return undefined;
}

const toTaskListItem = (task: Task): TaskListItem => ({
  id: task.id,
  title: task.title,
  dueLabel: formatTaskDueLabel(task),
  category: task.category,
  completed: task.completed,
  pinned: task.pinned,
  startDate: task.startDate,
  startTime: task.startTime,
  updatedAt: task.updatedAt,
});

const resolveErrorKey = (caught: unknown, fallback: "error.load" | "error.save"): "error.load" | "error.save" => {
  if (caught instanceof DomainError) {
    return fallback;
  }
  return fallback;
};

const DEFAULT_FALLBACK_CATEGORIES: readonly Category[] = createDefaultCategories();
/** Janela em ms para desfazer a exclusão antes de confirmar no repositório (snackbar.md). */
const UNDO_WINDOW_MS = 5000;

/**
 * Estado da tela Tarefas. Usa `ITaskUseCases` em produção/testes e aceita uma lista inicial
 * em memória quando chamada com um array (compatível com histórias isoladas do Storybook).
 * Cuida também da navegação da tela: recarrega ao ganhar foco, esconde a barra de abas na
 * seleção múltipla, trata o voltar do Android e abre o formulário de tarefa.
 */
export const useTasksViewModel = (
  source?: ITaskUseCases | readonly TaskListItem[],
): [TasksState, TasksActions] => {
  const isPrototypeMode = Array.isArray(source);
  const injectedUseCases = isPrototypeMode ? undefined : (source as ITaskUseCases | undefined);
  const useCases = resolveUseCase(injectedUseCases, container.useCases.tasks);

  const [items, setItems] = useState<TaskListItem[]>(() => (isPrototypeMode ? [...source] : []));
  const [categories, setCategories] = useState<readonly Category[]>(DEFAULT_FALLBACK_CATEGORIES);
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[] | null>(null);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);
  // Exclusão de uma tarefa só, aberta pelo "•••" fora da seleção múltipla.
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deletedTasksNotice, setDeletedTasksNotice] = useState<DeletedTasksNotice | null>(null);
  const [loading, setLoading] = useState(!isPrototypeMode);
  const [errorKey, setErrorKey] = useState<"error.load" | "error.save" | null>(null);
  // Espelho do aviso na tela, atualizado junto com o estado: as decisões sobre o aviso usam o valor já publicado,
  // e não um updater que só roda na próxima renderização.
  const errorKeyRef = useRef<"error.load" | "error.save" | null>(null);
  const showError = useCallback((next: "error.load" | "error.save" | null) => {
    errorKeyRef.current = next;
    setErrorKey(next);
  }, []);
  const [reloading, setReloading] = useState(false);
  // Conta os avisos de erro publicados. Uma leitura que dá certo só limpa o aviso se nenhum outro foi publicado
  // depois de ela começar: uma gravação que falha durante a leitura continua avisada (#531).
  const publishedErrorsRef = useRef(0);
  // Falha de gravação que chegou com o aviso de leitura na tela: ele fica, porque oferece a nova tentativa, e esta
  // falha aparece quando uma leitura der certo e tirar o aviso de leitura.
  const deferredSaveErrorRef = useRef<"error.load" | "error.save" | null>(null);
  // Publica a falha de uma gravação sem tirar o aviso de leitura: com ele na tela, a falha espera a próxima leitura.
  const publishSaveError = useCallback((saveError: "error.load" | "error.save") => {
    publishedErrorsRef.current += 1;
    if (errorKeyRef.current === "error.load") {
      deferredSaveErrorRef.current = saveError;
      return;
    }
    showError(saveError);
  }, [showError]);
  // Um novo toque limpa o aviso da tela e também a falha que esperava a leitura.
  const clearErrors = useCallback(() => {
    deferredSaveErrorRef.current = null;
    showError(null);
  }, [showError]);
  const [completedExpanded, setCompletedExpanded] = useState(false);
  // Concluídas nesta visita: ficam na lista principal, riscadas, até sair da aba ou trocar de filtro (#406).
  const [justCompletedIds, setJustCompletedIds] = useState<readonly string[]>([]);
  const mountedRef = useRef(true);
  // Versão dos dados na última leitura: voltar à aba sem gravações no meio não relê o banco (#407).
  const lastReadVersionRef = useRef<number | undefined>(undefined);
  /** A aba está na frente: só ela relê ao voltar do segundo plano (#282). */
  const focusedRef = useRef(false);
  // Só a leitura mais recente publica a lista: uma antiga não sobrescreve dados mais novos.
  const latestReadRef = useRef(0);
  // Só a nova tentativa mais recente desliga `reloading`.
  const latestRetryRef = useRef(0);
  // Muda ao sair da aba ou trocar de filtro: uma conclusão que responde depois não volta para a lista principal.
  const visitRef = useRef(0);
  const pendingTogglesRef = useRef(new Set<string>());
  const pendingDeletionRef = useRef<{
    ids: string[];
    items: TaskListItem[];
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const pending = pendingDeletionRef.current;
      if (pending) {
        clearTimeout(pending.timer);
        pendingDeletionRef.current = null;
        if (!isPrototypeMode) {
          void useCases.deleteTasks(pending.ids).catch(() => undefined);
        }
      }
    };
  }, [isPrototypeMode, useCases]);

  // Releitura da lista. O aviso de erro continua até a leitura dar certo: limpar antes deixaria a tela sem aviso
  // e sem lista durante uma leitura lenta (#531).
  const loadTasks = useCallback(async () => {
    if (isPrototypeMode) {
      return;
    }
    const request = ++latestReadRef.current;
    const isLatest = () => request === latestReadRef.current;
    const errorsAtStart = publishedErrorsRef.current;
    lastReadVersionRef.current = useCases.dataVersion?.();
    try {
      const [loaded, loadedCategories] = await Promise.all([
        useCases.listTasks(),
        useCases.listCategories(),
      ]);
      await useCases.reconcileScheduledReminders?.();
      if (mountedRef.current && isLatest()) {
        const pendingIds = pendingDeletionRef.current?.ids ?? [];
        const mapped = loaded.map(toTaskListItem);
        setItems(pendingIds.length > 0 ? mapped.filter((item) => !pendingIds.includes(item.id)) : mapped);
        setCategories(loadedCategories);
        const deferred = deferredSaveErrorRef.current;
        deferredSaveErrorRef.current = null;
        const current = errorKeyRef.current;
        // A leitura que deu certo resolve o aviso de leitura e mostra a falha de gravação que esperava por ela;
        // um aviso de gravação publicado durante a leitura fica.
        showError(current === "error.load" || publishedErrorsRef.current === errorsAtStart ? deferred : current);
      }
    } catch (caught) {
      if (!isLatest()) return;
      lastReadVersionRef.current = undefined;
      if (mountedRef.current) {
        publishedErrorsRef.current += 1;
        showError(resolveErrorKey(caught, "error.load"));
      }
    } finally {
      if (mountedRef.current && isLatest()) {
        setLoading(false);
      }
    }
  }, [isPrototypeMode, showError, useCases]);

  // "Tentar novamente" anuncia `busy` até o resultado; as releituras automáticas (foco da aba, gravações) não.
  const reload = useCallback(async () => {
    const request = ++latestRetryRef.current;
    setReloading(true);
    try {
      await loadTasks();
    } finally {
      if (mountedRef.current && request === latestRetryRef.current) setReloading(false);
    }
  }, [loadTasks]);

  useEffect(() => {
    if (isPrototypeMode) {
      return;
    }
    let active = true;
    const request = ++latestReadRef.current;
    const isLatest = () => active && request === latestReadRef.current;
    const errorsAtStart = publishedErrorsRef.current;
    lastReadVersionRef.current = useCases.dataVersion?.();
    Promise.all([
      useCases.listTasks(),
      useCases.listCategories(),
    ]).then(
      ([loaded, loadedCategories]) => {
        void useCases.reconcileScheduledReminders?.();
        if (isLatest()) {
          const pendingIds = pendingDeletionRef.current?.ids ?? [];
          const mapped = loaded.map(toTaskListItem);
          setItems(pendingIds.length > 0 ? mapped.filter((item) => !pendingIds.includes(item.id)) : mapped);
          setCategories(loadedCategories);
          const deferred = deferredSaveErrorRef.current;
          deferredSaveErrorRef.current = null;
          const current = errorKeyRef.current;
          // A leitura que deu certo resolve o aviso de leitura e mostra a falha de gravação que esperava por ela;
          // um aviso de gravação publicado durante a leitura fica.
          showError(current === "error.load" || publishedErrorsRef.current === errorsAtStart ? deferred : current);
          setLoading(false);
        }
      },
      (caught: unknown) => {
        if (!isLatest()) return;
        lastReadVersionRef.current = undefined;
        publishedErrorsRef.current += 1;
        showError(resolveErrorKey(caught, "error.load"));
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [isPrototypeMode, showError, useCases]);

  const foundItems = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("pt-BR");
    return term === "" ? items : items.filter((task) => task.title.toLocaleLowerCase("pt-BR").includes(term));
  }, [items, query]);
  // Em "Todos", a concluída nesta visita ordena como pendente: fica riscada no mesmo lugar (#406).
  const sortedTasks = useMemo(() => {
    if (filter !== "all" || justCompletedIds.length === 0) return filterAndSortTasks(foundItems, filter);
    const byId = new Map(foundItems.map((task) => [task.id, task]));
    const forSort = foundItems.map((task) => (justCompletedIds.includes(task.id) ? { ...task, completed: false } : task));
    return filterAndSortTasks(forSort, filter).map((task) => byId.get(task.id) ?? task);
  }, [filter, foundItems, justCompletedIds]);
  const visibleTasks = useMemo(
    () =>
      filter === "all"
        ? sortedTasks.filter((task) => !task.completed || justCompletedIds.includes(task.id))
        : sortedTasks,
    [filter, justCompletedIds, sortedTasks],
  );
  const completedTasks = useMemo(
    () => (filter === "all" ? sortedTasks.filter((task) => task.completed && !justCompletedIds.includes(task.id)) : []),
    [filter, justCompletedIds, sortedTasks],
  );
  // Selecionar todas vale para o que está à vista: com o grupo aberto, as concluídas entram.
  const selectableTasks = useMemo(
    () => (completedExpanded ? [...visibleTasks, ...completedTasks] : visibleTasks),
    [completedExpanded, completedTasks, visibleTasks],
  );
  const selectFilter = useCallback(
    (next: TaskFilter) => {
      // Tocar no filtro já escolhido não encerra a visita: a concluída continua riscada no lugar (#507).
      if (next === filter) return;
      visitRef.current += 1;
      setJustCompletedIds([]);
      setFilter(next);
    },
    [filter],
  );
  const toggleCompletedGroup = useCallback(() => {
    setCompletedExpanded(!completedExpanded);
    if (!completedExpanded) return;
    // Ao recolher, as concluídas saem da seleção: nada fica marcado para excluir sem estar à vista (#507).
    const hidden = new Set(completedTasks.map((task) => task.id));
    setSelectedIds((current) => current && current.filter((id) => !hidden.has(id)));
  }, [completedExpanded, completedTasks]);
  const rememberCompletion = useCallback((id: string, completed: boolean) => {
    setJustCompletedIds((current) => {
      const others = current.filter((item) => item !== id);
      return completed ? [...others, id] : others;
    });
  }, []);
  const deleteItems = useMemo(() => {
    if (!confirmDeleteVisible) return [];
    const ids = new Set(deleteTargetId ? [deleteTargetId] : (selectedIds ?? []));
    return items.filter((task) => ids.has(task.id)).map(({ id, title }) => ({ id, title }));
  }, [confirmDeleteVisible, deleteTargetId, items, selectedIds]);

  const allSelectedPinned = useMemo(() => {
    if (!selectedIds || selectedIds.length === 0) {
      return false;
    }
    const selectedSet = new Set(selectedIds);
    const selectedItems = items.filter((item) => selectedSet.has(item.id));
    return selectedItems.length > 0 && selectedItems.every((item) => item.pinned);
  }, [items, selectedIds]);

  const toggleCompleted = useCallback(
    (id: string) => {
      if (isPrototypeMode) {
        const target = items.find((task) => task.id === id);
        if (target) rememberCompletion(id, !target.completed);
        setItems((current) => current.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task)));
        return;
      }
      // Um toque por vez em cada tarefa: com a gravação anterior pendente, a tela mostraria um estado não salvo,
      // e a reversão de uma falha poderia restaurar outra marcação otimista (#398).
      if (pendingTogglesRef.current.has(id)) return;
      const target = items.find((task) => task.id === id);
      const wasJustCompleted = justCompletedIds.includes(id);
      pendingTogglesRef.current.add(id);
      void (async () => {
        clearErrors();
        const visit = visitRef.current;
        // Marca na hora (#398): a gravação confirma o estado salvo e, se falhar, desfaz a marcação.
        if (target) {
          rememberCompletion(id, !target.completed);
          setItems((current) => current.map((task) => (task.id === id ? { ...task, completed: !target.completed } : task)));
        }
        try {
          const updated = await useCases.toggleTaskCompletion(id);
          if (mountedRef.current) {
            const mapped = toTaskListItem(updated);
            if (visit === visitRef.current) rememberCompletion(id, mapped.completed);
            setItems((current) => current.map((task) => (task.id === id ? mapped : task)));
          }
        } catch (caught) {
          // A conclusão grava a tarefa antes do registro do dia: se só o registro falhar, a tarefa já está
          // concluída no banco. A tela mostra a tarefa salva (marcação e `updatedAt`, que ordena as concluídas),
          // relida aqui; sem leitura, volta à marcação de antes.
          const recovered =
            target && mountedRef.current
              ? await useCases.getTask(id).then(toTaskListItem).catch(() => null)
              : null;
          if (mountedRef.current) {
            if (target) {
              const saved = recovered !== null && recovered.completed !== target.completed;
              // Volta ao grupo de antes: reabrir uma concluída que falha não a leva para a lista principal.
              if (visit === visitRef.current) rememberCompletion(id, saved ? recovered.completed : wasJustCompleted);
              const revert = (task: TaskListItem) =>
                task.id === id ? (recovered ?? { ...task, completed: target.completed }) : task;
              setItems((current) => current.map(revert));
              // Excluída enquanto gravava: o "Desfazer" devolve o valor salvo, não o otimista.
              const pending = pendingDeletionRef.current;
              if (pending) pending.items = pending.items.map(revert);
            }
            // Uma releitura que falhou enquanto esta recuperação esperava fica com o aviso dela, que oferece a
            // nova tentativa: o toque limpou o aviso anterior, então um `error.load` aqui é mais recente.
            publishSaveError(resolveErrorKey(caught, "error.save"));
          }
        } finally {
          pendingTogglesRef.current.delete(id);
        }
      })();
    },
    [clearErrors, isPrototypeMode, items, justCompletedIds, publishSaveError, rememberCompletion, useCases],
  );

  const startSelection = useCallback((id: string) => setSelectedIds([id]), []);
  const toggleSelected = useCallback((id: string) => {
    setSelectedIds((current) => {
      const ids = current ?? [];
      return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
    });
  }, []);
  const cancelSelection = useCallback(() => {
    setSelectedIds(null);
    setConfirmDeleteVisible(false);
  }, []);
  const allSelected = useMemo(
    () => selectableTasks.length > 0 && selectableTasks.every((task) => (selectedIds ?? []).includes(task.id)),
    [selectedIds, selectableTasks],
  );
  const toggleSelectAll = useCallback(
    () => setSelectedIds(allSelected ? [] : selectableTasks.map((task) => task.id)),
    [allSelected, selectableTasks],
  );

  const pinSelected = useCallback(() => {
    const ids = selectedIds ?? [];
    setSelectedIds(null);
    if (ids.length === 0) {
      return;
    }
    if (isPrototypeMode) {
      setItems((current) => {
        const selectedSet = new Set(ids);
        const targets = current.filter((task) => selectedSet.has(task.id));
        const nextPinned = !targets.every((task) => task.pinned);
        return current.map((task) => (selectedSet.has(task.id) ? { ...task, pinned: nextPinned } : task));
      });
      return;
    }
    void (async () => {
      clearErrors();
      try {
        await useCases.togglePinTasks(ids);
        const loaded = await useCases.listTasks();
        if (mountedRef.current) {
          setItems(loaded.map(toTaskListItem));
        }
      } catch (caught) {
        if (mountedRef.current) {
          publishedErrorsRef.current += 1;
          showError(resolveErrorKey(caught, "error.save"));
        }
      }
    })();
  }, [clearErrors, isPrototypeMode, selectedIds, showError, useCases]);

  const togglePinTask = useCallback(
    (id: string) => {
      if (isPrototypeMode) {
        setItems((current) => current.map((task) => (task.id === id ? { ...task, pinned: !task.pinned } : task)));
        return;
      }
      void (async () => {
        clearErrors();
        try {
          await useCases.togglePinTasks([id]);
          const loaded = await useCases.listTasks();
          if (mountedRef.current) {
            setItems(loaded.map(toTaskListItem));
          }
        } catch (caught) {
          if (mountedRef.current) {
            publishedErrorsRef.current += 1;
            showError(resolveErrorKey(caught, "error.save"));
          }
        }
      })();
    },
    [clearErrors, isPrototypeMode, showError, useCases],
  );

  const requestDelete = useCallback(() => {
    if ((selectedIds ?? []).length > 0) {
      setDeleteTargetId(null);
      setConfirmDeleteVisible(true);
    }
  }, [selectedIds]);
  const requestDeleteTask = useCallback((id: string) => {
    setDeleteTargetId(id);
    setConfirmDeleteVisible(true);
  }, []);
  // Cancelar a exclusão (Cancelar, véu ou voltar) também sai da seleção: nada fica marcado.
  const cancelDelete = useCallback(() => {
    setConfirmDeleteVisible(false);
    setDeleteTargetId(null);
    setSelectedIds(null);
  }, []);

  const commitPendingDelete = useCallback(
    (ids: readonly string[]) => {
      if (isPrototypeMode || ids.length === 0) {
        return;
      }
      void (async () => {
        clearErrors();
        try {
          await useCases.deleteTasks(ids);
        } catch (caught) {
          if (!mountedRef.current) return;
          // A releitura devolve as tarefas que não saíram. O aviso da falha vem depois dela, que limpa o erro
          // quando dá certo; se a releitura falhar, fica o aviso dela, que oferece a nova tentativa.
          const saveError = resolveErrorKey(caught, "error.save");
          await loadTasks();
          if (mountedRef.current) publishSaveError(saveError);
        }
      })();
    },
    [clearErrors, isPrototypeMode, loadTasks, publishSaveError, useCases],
  );

  const confirmDelete = useCallback(() => {
    const ids = deleteTargetId ? [deleteTargetId] : (selectedIds ?? []);
    setConfirmDeleteVisible(false);
    setDeleteTargetId(null);
    setSelectedIds(null);
    if (ids.length === 0) {
      return;
    }
    const previous = pendingDeletionRef.current;
    if (previous) {
      clearTimeout(previous.timer);
      pendingDeletionRef.current = null;
      commitPendingDelete(previous.ids);
    }
    const removed = items.filter((task) => ids.includes(task.id));
    if (removed.length === 0) {
      return;
    }
    setItems((current) => current.filter((task) => !ids.includes(task.id)));
    setDeletedTasksNotice({
      count: removed.length,
      title: removed.length === 1 ? removed[0].title : undefined,
    });
    const timer = setTimeout(() => {
      pendingDeletionRef.current = null;
      if (mountedRef.current) {
        setDeletedTasksNotice(null);
      }
      commitPendingDelete(ids);
    }, UNDO_WINDOW_MS);
    pendingDeletionRef.current = { ids, items: removed, timer };
  }, [commitPendingDelete, deleteTargetId, items, selectedIds]);

  const undoDelete = useCallback(() => {
    const pending = pendingDeletionRef.current;
    if (!pending) {
      return;
    }
    clearTimeout(pending.timer);
    pendingDeletionRef.current = null;
    setDeletedTasksNotice(null);
    setItems((current) => [
      ...pending.items.filter((restored) => !current.some((existing) => existing.id === restored.id)),
      ...current,
    ]);
  }, []);

  const selectionMode = selectedIds !== null;
  const navigation = useNavigation();

  // Recarrega ao voltar para a aba, para refletir o que mudou em Nova tarefa.
  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      const version = useCases.dataVersion?.();
      // Sem gravações desde a última leitura, a lista já está em dia (#407).
      if (version === undefined || version !== lastReadVersionRef.current) {
        void loadTasks();
      } else {
        // Sem gravação, a lista não é relida; só os lembretes, se a permissão foi ligada nas configurações.
        void useCases.reconcileRemindersIfPermissionGranted?.();
      }
      // Ao sair da aba, as concluídas desta visita vão para o grupo "Concluídas".
      return () => {
        focusedRef.current = false;
        visitRef.current += 1;
        setJustCompletedIds([]);
      };
    }, [loadTasks, useCases]),
  );

  // Uma ação num widget da tela inicial (#282) grava com o app em segundo plano. Ao voltar ao app com a aba
  // na frente, relê se houve gravação; com outra aba na frente, quem relê é o foco desta aba.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active" || !focusedRef.current) return;
      // Uma conclusão tocada no widget pode ainda estar gravando: a versão só muda depois dela (#282).
      void (async () => {
        await useCases.whenTogglesSettled?.().catch(() => undefined);
        if (!mountedRef.current || !focusedRef.current) return;
        const version = useCases.dataVersion?.();
        if (version === undefined || version !== lastReadVersionRef.current) void reload();
      })();
    });
    return () => subscription.remove();
  }, [reload, useCases]);

  // A barra de abas some durante a seleção múltipla, para dar lugar à barra de ações.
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

  const handleCreateTask = useCallback(() => {
    router.navigate({ pathname: "/new-task", params: { id: "" } });
  }, []);

  const handleEditTask = useCallback((id: string) => {
    router.navigate({ pathname: "/new-task", params: { id } });
  }, []);

  const handleOpenTask = useCallback((id: string) => {
    router.navigate({ pathname: "/task-details", params: { id, from: "tasks" } });
  }, []);

  return [
    {
      visibleTasks,
      completedTasks,
      completedExpanded,
      pendingCount: items.filter((task) => !task.completed).length,
      totalCount: items.length,
      filter,
      query,
      selectionMode,
      selectedIds: selectedIds ?? [],
      allSelectedPinned,
      allSelected,
      confirmDeleteVisible,
      deleteCount: deleteTargetId ? 1 : (selectedIds ?? []).length,
      deleteItems,
      deletedTasksNotice,
      categories,
      loading,
      reloading,
      errorKey,
    },
    {
      selectFilter,
      setQuery,
      toggleCompletedGroup,
      toggleCompleted,
      startSelection,
      toggleSelected,
      cancelSelection,
      toggleSelectAll,
      pinSelected,
      togglePinTask,
      requestDelete,
      requestDeleteTask,
      cancelDelete,
      confirmDelete,
      undoDelete,
      reload,
      handleCreateTask,
      handleEditTask,
      handleOpenTask,
    },
  ];
};
