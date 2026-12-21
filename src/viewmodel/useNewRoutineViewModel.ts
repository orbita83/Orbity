import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Platform } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import { createDefaultCategories, type Category } from "@/model/entities/category";
import { formatMinutes } from "@/model/entities/displayDate";
import { DEFAULT_ROUTINE_ICON, type RoutineIcon, type RoutineTaskDraft } from "@/model/entities/routine";
import { ValidationError } from "@/model/errors";
import type { IRoutineUseCases } from "@/usecase/iRoutineUseCases";

export type NewRoutineState = {
  name: string;
  icon: RoutineIcon;
  description: string;
  /** Dias ativos, 0 = domingo, em ordem (RF-0012). */
  days: number[];
  /** Horário opcional da rotina, "hh:mm"; `null` sem horário (#501). */
  startTime: string | null;
  /** Grade de horário aberta: primeiro a hora (`hour` nulo), depois os minutos. `null` com a grade fechada. */
  timePicker: { hour: number | null } | null;
  /** Lembrete nos dias da rotina, no horário dela (#501); só aparece com horário. */
  reminder: boolean;
  /** Salvou com lembrete, mas sem permissão de notificações: o aviso de sucesso explica como ativar. */
  reminderPermissionNotice: string | null;
  tasks: string[];
  draft: string;
  nameError: boolean;
  daysError: boolean;
  /** Sobe a cada envio recusado: a tela rola até o erro, mesmo que ele já estivesse visível antes. */
  rejectedSubmits: number;
  /** Falha ao carregar ou salvar, com o formulário preservado. */
  formError: string | null;
  submitting: boolean;
  /** Salvou: criou a rotina ou, na edição, gravou as alterações. */
  created: boolean;
  /** Editando uma rotina que já existe (RF-0009, #137). */
  editing: boolean;
  /** Carregando a rotina a editar. */
  loading: boolean;
  /** Confirmação "Descartar alterações?" aberta. */
  discardVisible: boolean;
  /** Categorias salvas no DataSource para o seletor de ícone da rotina (issue #213). */
  categories?: readonly Category[];
  /** Descrição aberta: pelo botão "Adicionar descrição" ou porque a rotina já tem descrição (ODS 1.4). */
  descriptionOpen: boolean;
};

export type NewRoutineActions = {
  setName: (value: string) => void;
  setIcon: (icon: RoutineIcon) => void;
  setDescription: (value: string) => void;
  toggleDay: (day: number) => void;
  /** Atalho de dias (Todo dia, Seg a Sex, Fim de semana): troca os dias marcados pelos do atalho. */
  setDays: (days: readonly number[]) => void;
  /** Abre a grade de horário, na escolha da hora (#501). */
  openTimePicker: () => void;
  pickHour: (hour: number) => void;
  /** Escolhe os minutos e fecha a grade com o horário escolhido. */
  pickQuarter: (minute: number) => void;
  backToHours: () => void;
  closeTimePicker: () => void;
  /** "Sem horário": tira o horário da rotina. */
  clearTime: () => void;
  /** Liga ou desliga o lembrete da rotina (#501). */
  toggleReminder: () => void;
  setDraft: (value: string) => void;
  addTask: () => void;
  /** Adiciona uma tarefa sugerida; uma tarefa que já está na lista não se repete. */
  addSuggestedTask: (title: string) => void;
  /** Renomeia uma tarefa no lugar, preservando id e posição; texto vazio é ignorado (#495). */
  renameTask: (index: number, nextTitle: string) => void;
  removeTask: (index: number) => void;
  moveTaskUp: (index: number) => void;
  submit: (pendingRename?: { index: number; title: string }) => void;
  reset: () => void;
  /** `true` quando pode sair já; na edição com alterações, abre a confirmação e devolve `false`. */
  requestLeave: () => boolean;
  /** "Continuar editando": fecha a confirmação. */
  cancelLeave: () => void;
  openDescription: () => void;
  /** Limpa o formulário e volta para a tela de origem: a lista ou, na edição aberta por ele, o detalhe (#461). */
  handleLeave: () => void;
  /** Botão do aviso de sucesso: abre o detalhe na edição e a lista na criação (FL-0007, passo 5). */
  handleFinish: () => void;
};

type FormFields = {
  name: string;
  icon: RoutineIcon;
  description: string;
  days: number[];
  startTime: string | null;
  reminder: boolean;
  /** Tarefas com `id` já existem; sem `id`, são novas (RoutineTaskDraft). */
  items: RoutineTaskDraft[];
};

const EMPTY_FIELDS: FormFields = { name: "", icon: DEFAULT_ROUTINE_ICON, description: "", days: [], startTime: null, reminder: false, items: [] };
const REMINDER_PERMISSION_NOTICE =
  "Rotina salva! Para receber o lembrete no horário dela, ative as notificações nas configurações do aparelho.";
const SAVE_FAILED = "Não foi possível salvar a rotina agora. Tente de novo.";
const LOAD_FAILED = "Não foi possível carregar a rotina agora. Tente de novo.";
const CATEGORIES_LOAD_FAILED = "Não foi possível carregar as categorias agora.";
const NOT_FOUND = "Esta rotina não está mais na sua lista.";

const DEFAULT_FALLBACK_CATEGORIES: readonly Category[] = createDefaultCategories();

const snapshotOf = (fields: FormFields): string => JSON.stringify(fields);

/**
 * Estado do formulário de Nova rotina (protótipo 3.1, RF-0007 e RF-0012) e da edição (RF-0009,
 * UC-0007, #137), que reaproveita o mesmo formulário quando recebe `routineId`. Nome e pelo menos
 * um dia são obrigatórios, e o que foi digitado nunca se perde num erro.
 */
export const useNewRoutineViewModel = (
  routineUseCases?: IRoutineUseCases,
  routineId?: string,
): [NewRoutineState, NewRoutineActions] => {
  const useCases = resolveUseCase(routineUseCases, container.useCases.routines);
  // O `id` vem da rota (`/new-routine?id=...`); o parâmetro `routineId` substitui a rota em testes e histórias.
  const params = useLocalSearchParams<{ id?: string | string[]; from?: string }>();
  // Origem da edição: `routines` é o "•••" da lista; `home` é o detalhe aberto pela Início, que mantém essa origem.
  const fromHome = params.from === "home";
  const fromList = params.from === "routines";
  const routeId = Array.isArray(params.id) ? params.id[0] : params.id;
  const requestedId = routineId ?? routeId;
  const editingId = requestedId && requestedId.trim().length > 0 ? requestedId.trim() : undefined;
  const editing = Boolean(editingId);

  const [trackedId, setTrackedId] = useState(editingId);
  const [fields, setFields] = useState<FormFields>(EMPTY_FIELDS);
  const [baseline, setBaseline] = useState(() => snapshotOf(EMPTY_FIELDS));
  const [draft, setDraft] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [rejectedSubmits, setRejectedSubmits] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(false);
  const [reminderPermissionNotice, setReminderPermissionNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(editing);
  const [discardVisible, setDiscardVisible] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [timePicker, setTimePicker] = useState<{ hour: number | null } | null>(null);
  const [categories, setCategories] = useState<readonly Category[]>(DEFAULT_FALLBACK_CATEGORIES);
  // Tarefas da rotina quando o formulário abriu: salvar só remove as que o estudante tirou dele (#515).
  const loadedTaskIds = useRef<readonly string[]>([]);
  const mounted = useRef(true);
  const loadRequestRef = useRef(0);

  // A tela fica montada na pilha: outra rotina (ou a criação) recomeça o formulário do zero.
  if (trackedId !== editingId) {
    setTrackedId(editingId);
    setFields(EMPTY_FIELDS);
    setBaseline(snapshotOf(EMPTY_FIELDS));
    setDraft("");
    setShowErrors(false);
    setRejectedSubmits(0);
    setFormError(null);
    setSubmitting(false);
    setCreated(false);
    setReminderPermissionNotice(null);
    setLoading(Boolean(editingId));
    setDiscardVisible(false);
    setDescriptionExpanded(false);
    setTimePicker(null);
  }

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const loadCategories = useCallback(() => {
    useCases.listCategories().then(
      (loaded) => {
        if (mounted.current) {
          setCategories(loaded);
        }
      },
      () => {
        if (mounted.current) {
          setFormError(CATEGORIES_LOAD_FAILED);
        }
      },
    );
  }, [useCases]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // RF-0009 CA-02: a edição abre com as informações atuais da rotina (inclusive ao reabrir o mesmo id).
  const fetchRoutine = useCallback(
    (id: string) => {
      const request = ++loadRequestRef.current;
      useCases.getRoutine(id).then(
        (details) => {
          if (!mounted.current || request !== loadRequestRef.current) return;
          setLoading(false);
          if (!details) {
            setFormError(NOT_FOUND);
            return;
          }
          const loaded: FormFields = {
            name: details.routine.title,
            icon: details.routine.icon,
            description: details.routine.description ?? "",
            days: [...details.routine.days],
            startTime: details.routine.startTime ?? null,
            reminder: Boolean(details.routine.startTime && details.routine.reminder),
            items: details.tasks.map(({ task }) => ({ id: task.id, title: task.title })),
          };
          loadedTaskIds.current = details.tasks.map(({ task }) => task.id);
          setFields(loaded);
          setBaseline(snapshotOf(loaded));
          setDraft("");
          setShowErrors(false);
          setFormError(null);
          setCreated(false);
          setDiscardVisible(false);
          setDescriptionExpanded(false);
        },
        () => {
          if (!mounted.current || request !== loadRequestRef.current) return;
          setLoading(false);
          setFormError(LOAD_FAILED);
        },
      );
    },
    [useCases],
  );

  useEffect(() => {
    if (!editingId) return;
    fetchRoutine(editingId);
    return () => {
      loadRequestRef.current += 1;
    };
  }, [editingId, fetchRoutine]);

  const update = useCallback((change: (current: FormFields) => FormFields) => setFields(change), []);
  const setName = useCallback((name: string) => update((current) => ({ ...current, name })), [update]);
  const setIcon = useCallback((icon: RoutineIcon) => update((current) => ({ ...current, icon })), [update]);
  const setDescription = useCallback(
    (description: string) => update((current) => ({ ...current, description })),
    [update],
  );

  const toggleDay = useCallback(
    (day: number) =>
      update((current) => ({
        ...current,
        days: current.days.includes(day)
          ? current.days.filter((item) => item !== day)
          : [...current.days, day].sort((a, b) => a - b),
      })),
    [update],
  );

  const setDays = useCallback(
    (days: readonly number[]) => update((current) => ({ ...current, days: [...days].sort((a, b) => a - b) })),
    [update],
  );

  // Horário em dois toques, a hora e depois os minutos, com a mesma grade de Tarefas (#501).
  const openTimePicker = useCallback(() => setTimePicker({ hour: null }), []);
  const pickHour = useCallback((hour: number) => setTimePicker((current) => (current ? { hour } : current)), []);
  const backToHours = useCallback(() => setTimePicker((current) => (current ? { hour: null } : current)), []);
  const closeTimePicker = useCallback(() => setTimePicker(null), []);
  const pickQuarter = useCallback(
    (minute: number) => {
      const hour = timePicker?.hour;
      if (hour === null || hour === undefined) return;
      // Escolher o primeiro horário já liga o lembrete, como em Tarefas; trocar o horário mantém a escolha.
      update((current) => ({
        ...current,
        startTime: formatMinutes(hour * 60 + minute),
        reminder: current.startTime === null ? true : current.reminder,
      }));
      setTimePicker(null);
    },
    [timePicker, update],
  );
  // Sem horário não há quando lembrar: o lembrete sai junto.
  const clearTime = useCallback(() => update((current) => ({ ...current, startTime: null, reminder: false })), [update]);
  const toggleReminder = useCallback(
    () => update((current) => (current.startTime === null ? current : { ...current, reminder: !current.reminder })),
    [update],
  );

  const addSuggestedTask = useCallback(
    (title: string) =>
      update((current) =>
        current.items.some((item) => item.title === title) ? current : { ...current, items: [...current.items, { title }] },
      ),
    [update],
  );

  const addTask = useCallback(() => {
    const title = draft.trim();
    if (title === "") return;
    update((current) => ({ ...current, items: [...current.items, { title }] }));
    setDraft("");
  }, [draft, update]);

  const renameTask = useCallback(
    (index: number, nextTitle: string) => {
      const trimmed = nextTitle.trim();
      if (trimmed === "") return;
      update((current) => {
        if (index < 0 || index >= current.items.length) return current;
        if (current.items[index].title === trimmed) return current;
        const items = current.items.map((item, i) => (i === index ? { ...item, title: trimmed } : item));
        return { ...current, items };
      });
    },
    [update],
  );

  const removeTask = useCallback(
    (index: number) => update((current) => ({ ...current, items: current.items.filter((_, i) => i !== index) })),
    [update],
  );
  const moveTaskUp = useCallback(
    (index: number) => {
      if (index <= 0) return;
      update((current) => {
        const items = [...current.items];
        [items[index - 1], items[index]] = [items[index], items[index - 1]];
        return { ...current, items };
      });
    },
    [update],
  );

  const nameMissing = fields.name.trim() === "";
  const daysMissing = fields.days.length === 0;
  const submit = useCallback(
    (pendingRename?: { index: number; title: string }) => {
      if (submitting || loading) return;
      if (nameMissing || daysMissing) {
        setShowErrors(true);
        setRejectedSubmits((count) => count + 1);
        return;
      }
      setFormError(null);
      setSubmitting(true);
      const { name, description, icon, days, startTime, reminder, items } = fields;
      const renamedTrimmed = pendingRename?.title.trim() ?? "";
      const renamedItems =
        pendingRename && renamedTrimmed !== "" && pendingRename.index >= 0 && pendingRename.index < items.length
          ? items.map((item, i) => (i === pendingRename.index ? { ...item, title: renamedTrimmed } : item))
          : items;
      const pendingTitle = draft.trim();
      const itemsToSave = pendingTitle !== "" ? [...renamedItems, { title: pendingTitle }] : renamedItems;
      if (renamedItems !== items || pendingTitle !== "") {
        setFields((current) => ({ ...current, items: itemsToSave }));
      }
      if (pendingTitle !== "") {
        setDraft("");
      }
      const withReminder = reminder && startTime !== null;
      const saving = editingId
        ? useCases.updateRoutine({
            id: editingId,
            title: name,
            description,
            icon,
            days,
            startTime,
            reminder: withReminder,
            tasks: itemsToSave,
            knownTaskIds: loadedTaskIds.current,
          })
        : useCases.createRoutine({
            title: name,
            description,
            icon,
            days,
            startTime,
            reminder: withReminder,
            tasks: itemsToSave.map((item) => item.title),
          });
      saving.then(
        async () => {
          // A rotina já está salva; a permissão só decide se o aviso de sucesso explica como ativar (#501).
          const status = withReminder && useCases.ensureReminderPermission ? await useCases.ensureReminderPermission() : "granted";
          if (status === "granted" && withReminder) {
            // Permissão concedida agora: agenda os lembretes sem esperar a próxima abertura do app.
            void useCases.reconcileRoutineReminders?.();
          }
          if (!mounted.current) return;
          setReminderPermissionNotice(status === "granted" ? null : REMINDER_PERMISSION_NOTICE);
          setSubmitting(false);
          setCreated(true);
        },
        (caught: unknown) => {
          if (!mounted.current) return;
          setSubmitting(false);
          setFormError(caught instanceof ValidationError ? caught.message : SAVE_FAILED);
        },
      );
    },
    [daysMissing, draft, editingId, fields, loading, nameMissing, submitting, useCases],
  );

  const reset = useCallback(() => {
    setFields(EMPTY_FIELDS);
    setBaseline(snapshotOf(EMPTY_FIELDS));
    setDraft("");
    setShowErrors(false);
    setRejectedSubmits(0);
    setFormError(null);
    setSubmitting(false);
    setCreated(false);
    setReminderPermissionNotice(null);
    setDiscardVisible(false);
    setDescriptionExpanded(false);
    setTimePicker(null);
  }, []);

  const dirty = snapshotOf(fields) !== baseline || draft.trim() !== "";
  const requestLeave = useCallback(() => {
    // Só a edição pergunta: sair da criação continua como no protótipo 3.1 ("Voltar sem criar").
    if (editing && dirty && !created) {
      setDiscardVisible(true);
      return false;
    }
    return true;
  }, [created, dirty, editing]);
  const cancelLeave = useCallback(() => setDiscardVisible(false), []);
  const openDescription = useCallback(() => setDescriptionExpanded(true), []);

  const tasks = useMemo(() => fields.items.map((item) => item.title), [fields.items]);

  const leaveTo = useCallback(
    (destination: "details" | "list") => {
      reset();
      router.setParams({ id: "", from: "" });
      if (editingId && destination === "details") {
        router.navigate({ pathname: "/routine-details", params: fromHome ? { id: editingId, from: "home" } : { id: editingId } });
      } else {
        router.navigate("/routines");
      }
    },
    [editingId, fromHome, reset],
  );
  const handleLeave = useCallback(() => leaveTo(fromList ? "list" : "details"), [fromList, leaveTo]);
  const handleFinish = useCallback(() => leaveTo("details"), [leaveTo]);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
      if (editingId) {
        setLoading(true);
        fetchRoutine(editingId);
      }
    }, [editingId, fetchRoutine, loadCategories]),
  );

  const backStateRef = useRef({ discardVisible, cancelLeave, requestLeave, handleLeave });
  useEffect(() => {
    backStateRef.current = { discardVisible, cancelLeave, requestLeave, handleLeave };
  });

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        const current = backStateRef.current;
        if (current.discardVisible) {
          current.cancelLeave();
          return true;
        }
        if (current.requestLeave()) {
          current.handleLeave();
        }
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  return [
    {
      name: fields.name,
      icon: fields.icon,
      description: fields.description,
      days: fields.days,
      startTime: fields.startTime,
      timePicker,
      reminder: fields.reminder,
      reminderPermissionNotice,
      tasks,
      draft,
      nameError: showErrors && nameMissing,
      daysError: showErrors && daysMissing,
      rejectedSubmits,
      formError,
      submitting,
      created,
      editing,
      loading,
      discardVisible,
      categories,
      descriptionOpen: descriptionExpanded || fields.description.length > 0,
    },
    {
      setName,
      setIcon,
      setDescription,
      toggleDay,
      setDays,
      openTimePicker,
      pickHour,
      pickQuarter,
      backToHours,
      closeTimePicker,
      clearTime,
      toggleReminder,
      setDraft,
      addTask,
      addSuggestedTask,
      renameTask,
      removeTask,
      moveTaskUp,
      submit,
      reset,
      requestLeave,
      cancelLeave,
      openDescription,
      handleLeave,
      handleFinish,
    },
  ];
};
