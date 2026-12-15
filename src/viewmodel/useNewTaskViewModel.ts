import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { container, resolveUseCase } from "@/di/container";
import { createDefaultCategories, type Category } from "@/model/entities/category";
import { formatMinutes, parseDisplayDate, parseMinutes, toDisplayDate } from "@/model/entities/displayDate";
import type { LocalDate } from "@/model/entities/localDate";
import { weekdayOf } from "@/model/entities/routine";
import { type TaskCategoryId } from "@/model/entities/task";
import { ValidationError } from "@/model/errors";
import type { INotificationUseCases } from "@/usecase/iNotificationUseCases";
import type { ITaskUseCases } from "@/usecase/iTaskUseCases";

export type NewTaskPickerField = "startDate" | "startTime" | "endDate" | "endTime" | "category";

export type NewTaskTextField = "title" | "description" | "startDate" | "startTime" | "endDate" | "endTime";

export type TaskPickerOption = {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly hint?: string;
};

export type NewTaskFields = {
  title: string;
  description: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  category?: TaskCategoryId;
};

export type NewTaskState = {
  fields: NewTaskFields;
  /** Erro de validação do título, mostrado só depois de tentar criar. */
  titleError: boolean;
  /** Aviso (toast) de título em branco: aparece a cada envio recusado por falta de título e some sozinho. */
  titleWarning?: boolean;
  /** Sobe a cada envio recusado: a tela rola até o erro, mesmo que ele já estivesse visível antes. */
  rejectedSubmits: number;
  /** Erro de validação de datas/horários ou falha ao salvar, preservando o formulário. */
  formError: string | null;
  /** Aviso acolhedor e não bloqueante quando a permissão de notificações não está concedida (RF-0021 CA-05). */
  reminderPermissionNotice?: string | null;
  /**
   * Convida a permitir alarmes exatos depois de salvar uma tarefa com horário, quando o sistema pode atrasar
   * o lembrete (#293). O convite fica na confirmação, sem bloquear nada.
   */
  exactReminderPrompt?: boolean;
  activePicker: NewTaskPickerField | null;
  dateOptions: readonly TaskPickerOption[];
  timeOptions: readonly TaskPickerOption[];
  /** Ids das categorias do seletor; a view decide rótulo e ícone de cada uma (issues #159 e #213). */
  categoryOptions: readonly TaskCategoryId[];
  /** Categorias completas salvas no DataSource para exibir nome e ícone personalizados (issue #213). */
  categories?: readonly Category[];
  submitting: boolean;
  created: boolean;
  editing?: boolean;
  /** Faixa "Quando" (ODS 1.4): hoje e os sete dias seguintes. */
  dayStrip: readonly StripDay[];
  /** Dia escolhido (`null`: sem data). */
  selectedDay: StripDay | null;
  /** Início, término e duração em minutos desde a meia-noite (`null`: sem horário). */
  startMinutes: number | null;
  endMinutes: number | null;
  durationMinutes: number | null;
  /**
   * Término salvo em outro dia (tarefa criada antes da 1.4), mantido como está até o estudante mudar o horário
   * ou o dia: a tela mostra "Termina em …" para nada sumir sem aviso.
   */
  otherDayEnd?: { readonly date: string; readonly time: string } | null;
  /** O término salvo em outro dia passou para o mesmo dia do início por uma mudança do estudante: a tela avisa. */
  endMovedToSameDay?: boolean;
  /** Grade de horas aberta: para o início ou o término; `hour` preenchido mostra os quartos de hora. */
  timePicker: TimePickerState | null;
  /** Descrição aberta (ou já preenchida, na edição). */
  descriptionOpen: boolean;
};

/** Um dia da faixa "Quando": a View monta "Hoje", "Amanhã" ou o dia da semana. */
export type StripDay = {
  readonly value: string;
  /** Dias a partir de hoje (0: hoje; negativo: data passada salva). */
  readonly offset: number;
  /** 0 = domingo … 6 = sábado. */
  readonly weekday: number;
  readonly day: number;
  readonly month: number;
};

export type TimePickerState = { readonly target: "start" | "end"; readonly hour: number | null };

export type NewTaskActions = {
  setField: (field: NewTaskTextField, value: string) => void;
  /** Recebe o valor do seletor (id da categoria ou vazio para "Sem categoria"). */
  selectCategory: (value?: string) => void;
  openPicker: (picker: NewTaskPickerField) => void;
  closePicker: () => void;
  submit: () => void;
  reset: () => void;
  /** Limpa o formulário e volta para a lista de Tarefas (fechar ou depois de salvar). */
  handleClose: () => void;
  /** Abre a tela do sistema para permitir alarmes exatos e volta para a lista de Tarefas (#293). */
  allowExactReminders: () => void;
  /** Escolhe o dia (`dd/mm/aaaa`) ou "Sem data" (vazio, que também tira o horário). */
  selectDay: (value: string) => void;
  /** Define o início mantendo a duração (atalhos Manhã, Tarde e Noite e a grade de horas). */
  setStartMinutes: (minutes: number) => void;
  /** − e +: muda o início em 15 minutos, mantendo a duração. */
  shiftStart: (deltaMinutes: number) => void;
  setDurationMinutes: (minutes: number) => void;
  /** Término escolhido à mão, no mesmo dia e depois do início. */
  setEndMinutes: (minutes: number) => void;
  clearTime: () => void;
  openTimePicker: (target: "start" | "end") => void;
  pickHour: (hour: number) => void;
  /** Escolhe o quarto de hora (0, 15, 30 ou 45) da hora escolhida e fecha a grade. */
  pickQuarter: (minute: number) => void;
  backToHours: () => void;
  closeTimePicker: () => void;
  openDescription: () => void;
};

const EMPTY_FIELDS: NewTaskFields = {
  title: "",
  description: "",
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
  category: undefined,
};

const DEFAULT_FALLBACK_CATEGORIES: readonly Category[] = createDefaultCategories();

/** Tempo (ms) em que o aviso de título em branco fica na tela, para leitura confortável (snackbar.md). */
export const TITLE_WARNING_MS = 5000;
/** Faixa "Quando": hoje e os sete dias seguintes (ODS 1.4). */
export const DAY_STRIP_DAYS = 8;
/** "Outra data" abre os próximos 90 dias (decisão do operador, 04/12/2026). */
export const OTHER_DATE_DAYS = 90;
export const DURATION_OPTIONS = [25, 50, 60, 120] as const;
export const DEFAULT_DURATION = 60;
/** Atalhos do Horário: Manhã 08:00, Tarde 14:00 e Noite 19:00. */
export const PERIOD_STARTS = { morning: 8 * 60, afternoon: 14 * 60, night: 19 * 60 } as const;
/** Horas da grade: das 6 às 23. */
export const PICKER_FIRST_HOUR = 6;
export const QUARTERS = [0, 15, 30, 45] as const;
const STEP_MINUTES = 15;
const LAST_START = 23 * 60 + 45;
/** O término fica no mesmo dia do início. */
export const LAST_MINUTE = 23 * 60 + 59;

// A tela de Nova tarefa formata os horários pela própria ViewModel (a View não importa funções do model).
export { formatMinutes };

export function toStripDay(date: LocalDate, today: LocalDate): StripDay {
  const offset = Math.round(
    (Date.UTC(date.year, date.month - 1, date.day) - Date.UTC(today.year, today.month - 1, today.day)) / 86_400_000,
  );
  return { value: toDisplayDate(date), offset, weekday: weekdayOf(date), day: date.day, month: date.month };
}

/** Término em outro dia que o do início (só em tarefas salvas antes da 1.4). */
const endsOnOtherDay = (fields: NewTaskFields): boolean =>
  fields.startDate !== "" && fields.endDate !== "" && fields.endTime !== "" && fields.endDate !== fields.startDate;

/** Duração atual dos campos, ou a padrão (1 h) quando ainda não há término. */
const durationOf = (current: NewTaskFields): number => {
  const start = parseMinutes(current.startTime);
  const end = parseMinutes(current.endTime);
  return start !== null && end !== null && end > start ? end - start : DEFAULT_DURATION;
};

/**
 * Grava o horário nos campos de sempre: início e término no mesmo dia (ODS 1.4). Sem horário, tira o
 * término; o domínio e a persistência não mudam.
 */
export function applySchedule(fields: NewTaskFields, start: number | null, end: number | null): NewTaskFields {
  if (start === null) {
    return { ...fields, startTime: "", endTime: "", endDate: "" };
  }
  const safeEnd = Math.min(LAST_MINUTE, Math.max(end ?? start + DEFAULT_DURATION, start + 1));
  return { ...fields, startTime: formatMinutes(start), endTime: formatMinutes(safeEnd), endDate: fields.startDate };
}

const WEEKDAYS_PT = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."] as const;
const PICKER_DAYS = 14;

const pad2 = (value: number): string => String(value).padStart(2, "0");

/** Gera opções de data a partir da data local atual (Hoje, Amanhã e próximos dias). */
export function buildDatePickerOptions(today: LocalDate, days = PICKER_DAYS): readonly TaskPickerOption[] {
  const options: TaskPickerOption[] = [{ id: "clear", label: "Sem data", value: "" }];
  for (let offset = 0; offset < days; offset += 1) {
    const candidate = today.addDays(offset);
    const display = toDisplayDate(candidate);
    if (offset === 0) {
      options.push({ id: "today", label: "Hoje", hint: display, value: display });
    } else if (offset === 1) {
      options.push({ id: "tomorrow", label: "Amanhã", hint: display, value: display });
    } else {
      const weekday = WEEKDAYS_PT[weekdayOf(candidate)];
      options.push({
        id: candidate.toString(),
        label: `${weekday}, ${display.slice(0, 5)}`,
        hint: display,
        value: display,
      });
    }
  }
  return Object.freeze(options);
}

/** Gera horários em intervalos de 30 minutos no padrão 24h. */
export const TIME_PICKER_OPTIONS: readonly TaskPickerOption[] = Object.freeze([
  Object.freeze({ id: "clear", label: "Sem horário", value: "" }),
  ...Array.from({ length: 48 }, (_, index) => {
    const hour = Math.floor(index / 2);
    const minute = index % 2 === 0 ? "00" : "30";
    const value = `${pad2(hour)}:${minute}`;
    return Object.freeze({ id: value, label: value, value });
  }),
]);

function extractDigitsFromSegments(value: string, separatorPattern: RegExp, maxPadIndex: number): string {
  const rawSegments = value.split(separatorPattern);
  return rawSegments
    .map((segment, index) => {
      const digits = segment.replace(/\D/g, "");
      const hasFollowingSeparator = index < rawSegments.length - 1;
      if (index <= maxPadIndex && hasFollowingSeparator && digits.length === 1) {
        return `0${digits}`;
      }
      return digits;
    })
    .join("");
}

/** Máscara de digitação: formata aos poucos uma data no padrão brasileiro `dd/mm/aaaa` (tarefas.md, T7). */
export function formatDisplayDateInput(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return "";
  }

  const trailingSeparator = /[/.-]$/.test(trimmed);
  const digits = extractDigitsFromSegments(trimmed, /[/.-]+/, 1).slice(0, 8);
  if (digits.length === 0) {
    return "";
  }
  if (digits.length <= 2) {
    return digits.length === 2 && trailingSeparator ? `${digits}/` : digits;
  }
  if (digits.length <= 4) {
    const formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits.length === 4 && trailingSeparator ? `${formatted}/` : formatted;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

/** Máscara de digitação: formata aos poucos um horário 24h no padrão `hh:mm` (tarefas.md, T7). */
export function formatDisplayTimeInput(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return "";
  }

  const trailingSeparator = /[:hH.-]$/.test(trimmed);
  const hasSeparator = /[:hH.-]/.test(trimmed);
  let digits = extractDigitsFromSegments(trimmed, /[:hH.-]+/, 0);
  if (digits.length === 0) {
    return "";
  }
  if (!hasSeparator && digits.length >= 2 && digits[0] >= "3") {
    digits = `0${digits}`;
  }
  digits = digits.slice(0, 4);

  if (digits.length <= 2) {
    return digits.length === 2 && trailingSeparator ? `${digits}:` : digits;
  }
  return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
}

/**
 * Estado e ações do formulário de Nova tarefa conectado ao domínio e à persistência.
 * As regras (título obrigatório, datas válidas) ficam no Use Case; a ViewModel só mostra o erro.
 */
export const useNewTaskViewModel = (
  taskUseCases?: ITaskUseCases,
  notificationUseCases?: INotificationUseCases,
): [NewTaskState, NewTaskActions] => {
  const useCases = resolveUseCase(taskUseCases, container.useCases.tasks);
  // Com só as tarefas injetadas (testes), o convite de alarmes exatos fica desligado, como na Home.
  const notifications =
    taskUseCases && !notificationUseCases
      ? undefined
      : resolveUseCase(notificationUseCases, container.useCases.notifications);
  // O `id` vem da rota (`/new-task?id=...`).
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const routeTaskId = Array.isArray(params.id) ? params.id[0] : params.id;
  const normalizedTaskId = routeTaskId && routeTaskId.trim().length > 0 ? routeTaskId.trim() : undefined;
  const editing = Boolean(normalizedTaskId);

  const [trackedTaskId, setTrackedTaskId] = useState<string | undefined>(normalizedTaskId);
  const [fields, setFields] = useState<NewTaskFields>(EMPTY_FIELDS);
  const [titleError, setTitleError] = useState(false);
  const [titleWarning, setTitleWarning] = useState(false);
  const [rejectedSubmits, setRejectedSubmits] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [reminderPermissionNotice, setReminderPermissionNotice] = useState<string | null>(null);
  const [exactReminderPrompt, setExactReminderPrompt] = useState(false);
  const [activePicker, setActivePicker] = useState<NewTaskPickerField | null>(null);
  const [categories, setCategories] = useState<readonly Category[]>(DEFAULT_FALLBACK_CATEGORIES);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(false);
  const [timePicker, setTimePicker] = useState<TimePickerState | null>(null);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  // A tarefa carregada terminava em outro dia: se o término mudar para o mesmo dia, a tela avisa.
  const [loadedOtherDayEnd, setLoadedOtherDayEnd] = useState(false);
  const mountedRef = useRef(true);
  // Sobe a cada mudança do título, ao limpar o formulário e ao trocar de tarefa: um envio que ainda não
  // respondeu só mostra o erro do título se o título continua o mesmo de quando ele foi enviado.
  const titleRevisionRef = useRef(0);

  if (trackedTaskId !== normalizedTaskId) {
    setTrackedTaskId(normalizedTaskId);
    setFields(EMPTY_FIELDS);
    setTitleError(false);
    setTitleWarning(false);
    setRejectedSubmits(0);
    setFormError(null);
    setReminderPermissionNotice(null);
    setExactReminderPrompt(false);
    setActivePicker(null);
    setSubmitting(false);
    setCreated(false);
    setTimePicker(null);
    setDescriptionExpanded(false);
    setLoadedOtherDayEnd(false);
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Trocar de tarefa invalida os envios que ainda não responderam.
  useEffect(() => {
    titleRevisionRef.current += 1;
  }, [normalizedTaskId]);

  // O aviso some sozinho; um novo envio recusado (`rejectedSubmits`) reinicia a contagem.
  useEffect(() => {
    if (!titleWarning) return undefined;
    const timer = setTimeout(() => setTitleWarning(false), TITLE_WARNING_MS);
    return () => clearTimeout(timer);
  }, [rejectedSubmits, titleWarning]);

  const loadCategories = useCallback(() => {
    useCases.listCategories().then(
      (loaded) => {
        if (mountedRef.current) {
          setCategories(loaded);
        }
      },
      () => {
        if (mountedRef.current) {
          setFormError("Não foi possível carregar as categorias agora.");
        }
      },
    );
  }, [useCases]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // A aba fica montada: ao voltar a ela, "Hoje" da faixa de dias acompanha a data do aparelho.
  const [today, setToday] = useState<LocalDate>(() => useCases.todayLocal());
  useFocusEffect(
    useCallback(() => {
      loadCategories();
      const current = useCases.todayLocal();
      setToday((previous) => (previous.equals(current) ? previous : current));
    }, [loadCategories, useCases]),
  );

  useEffect(() => {
    if (!normalizedTaskId) {
      return;
    }

    let active = true;
    useCases.getTask(normalizedTaskId).then(
      (found) => {
        if (!active) {
          return;
        }
        const loaded: NewTaskFields = {
          title: found.title,
          description: found.description ?? "",
          startDate: found.startDate ?? "",
          startTime: found.startTime ?? "",
          endDate: found.endDate ?? "",
          endTime: found.endTime ?? "",
          category: found.category,
        };
        // O título carregado substitui o que estava no formulário: envios feitos antes disso não valem mais.
        titleRevisionRef.current += 1;
        setTitleError(false);
        setTitleWarning(false);
        setFields(loaded);
        setLoadedOtherDayEnd(endsOnOtherDay(loaded));
      },
      () => {
        if (active) {
          setFormError("Não foi possível carregar a tarefa agora.");
        }
      },
    );

    return () => {
      active = false;
    };
  }, [normalizedTaskId, useCases]);

  const dateOptions = useMemo(() => buildDatePickerOptions(today, OTHER_DATE_DAYS), [today]);
  const dayStrip = useMemo(
    () => Array.from({ length: DAY_STRIP_DAYS }, (_, offset) => toStripDay(today.addDays(offset), today)),
    [today],
  );
  const parsedDay = parseDisplayDate(fields.startDate);
  const selectedDay = parsedDay ? toStripDay(parsedDay, today) : null;
  const startMinutes = parsedDay ? parseMinutes(fields.startTime) : null;
  const parsedEnd = startMinutes === null ? null : parseMinutes(fields.endTime);
  const endMinutes = parsedEnd !== null && startMinutes !== null && parsedEnd > startMinutes ? parsedEnd : null;
  const otherDayEnd = startMinutes !== null && endsOnOtherDay(fields) ? { date: fields.endDate, time: fields.endTime } : null;
  // Com o término em outro dia, nenhuma duração do mesmo dia está certa: nenhum chip fica marcado.
  const durationMinutes =
    otherDayEnd === null && startMinutes !== null && endMinutes !== null ? endMinutes - startMinutes : null;
  const endMovedToSameDay = loadedOtherDayEnd && otherDayEnd === null && startMinutes !== null && fields.endTime !== "";

  const updateSchedule = useCallback((change: (current: NewTaskFields) => NewTaskFields) => {
    setFields(change);
    setFormError(null);
  }, []);

  const selectDay = useCallback(
    (value: string) => {
      updateSchedule((current) => {
        if (!value) return { ...current, startDate: "", startTime: "", endDate: "", endTime: "" };
        const start = parseMinutes(current.startTime);
        if (start === null) return { ...current, startDate: value, endDate: current.endTime ? value : "" };
        // Mesmo dia, mantendo a duração: um término salvo em outro dia não fica antes do início.
        return applySchedule({ ...current, startDate: value }, start, start + durationOf(current));
      });
      setActivePicker(null);
    },
    [updateSchedule],
  );

  const setStartMinutes = useCallback(
    (minutes: number) => {
      const start = Math.max(0, Math.min(LAST_START, minutes));
      updateSchedule((current) => applySchedule(current, start, start + durationOf(current)));
    },
    [updateSchedule],
  );

  const shiftStart = useCallback(
    (deltaMinutes: number) => {
      updateSchedule((current) => {
        const start = parseMinutes(current.startTime);
        if (start === null) return current;
        const next = Math.max(0, Math.min(LAST_START, start + deltaMinutes));
        return applySchedule(current, next, next + durationOf(current));
      });
    },
    [updateSchedule],
  );

  const setDurationMinutes = useCallback(
    (minutes: number) => {
      updateSchedule((current) => {
        const start = parseMinutes(current.startTime);
        return start === null ? current : applySchedule(current, start, start + minutes);
      });
    },
    [updateSchedule],
  );

  const setEndMinutes = useCallback(
    (minutes: number) => {
      updateSchedule((current) => {
        const start = parseMinutes(current.startTime);
        if (start === null) return current;
        // Término antes do início vira o primeiro quarto de hora depois dele.
        return applySchedule(current, start, minutes > start ? minutes : start + STEP_MINUTES);
      });
    },
    [updateSchedule],
  );

  const clearTime = useCallback(() => updateSchedule((current) => applySchedule(current, null, null)), [updateSchedule]);

  const openTimePicker = useCallback((target: "start" | "end") => setTimePicker({ target, hour: null }), []);
  const pickHour = useCallback((hour: number) => setTimePicker((current) => (current ? { ...current, hour } : current)), []);
  const backToHours = useCallback(() => setTimePicker((current) => (current ? { ...current, hour: null } : current)), []);
  const closeTimePicker = useCallback(() => setTimePicker(null), []);
  const pickQuarter = useCallback(
    (minute: number) => {
      if (!timePicker || timePicker.hour === null) return;
      const value = timePicker.hour * 60 + minute;
      if (timePicker.target === "start") setStartMinutes(value);
      else setEndMinutes(value);
      setTimePicker(null);
    },
    [setEndMinutes, setStartMinutes, timePicker],
  );
  const openDescription = useCallback(() => setDescriptionExpanded(true), []);

  const setField = useCallback((field: NewTaskTextField, value: string) => {
    const formatted =
      field === "startDate" || field === "endDate"
        ? formatDisplayDateInput(value)
        : field === "startTime" || field === "endTime"
          ? formatDisplayTimeInput(value)
          : value;
    setFields((current) => ({ ...current, [field]: formatted }));
    if (field === "title") {
      titleRevisionRef.current += 1;
      setTitleError(false);
      setTitleWarning(false);
    }
    setFormError(null);
  }, []);

  const selectCategory = useCallback(
    (value?: string) => {
      const trimmed = value?.trim();
      const allowed = Boolean(trimmed) && categories.some((item) => item.id === trimmed);
      const category = allowed ? trimmed : undefined;
      setFields((current) => ({ ...current, category }));
      setActivePicker(null);
      setFormError(null);
    },
    [categories],
  );

  const openPicker = useCallback((picker: NewTaskPickerField) => {
    setActivePicker(picker);
  }, []);

  const closePicker = useCallback(() => {
    setActivePicker(null);
  }, []);

  const submit = useCallback(() => {
    if (submitting) {
      return;
    }

    setTitleError(false);
    setFormError(null);
    setReminderPermissionNotice(null);
    setExactReminderPrompt(false);
    setSubmitting(true);
    const titleRevision = titleRevisionRef.current;

    void (async () => {
      try {
        if (normalizedTaskId) {
          await useCases.updateTask({
            id: normalizedTaskId,
            title: fields.title,
            description: fields.description.trim() || null,
            startDate: fields.startDate.trim() || null,
            startTime: fields.startTime.trim() || null,
            endDate: fields.endDate.trim() || null,
            endTime: fields.endTime.trim() || null,
            category: fields.category ?? null,
          });
        } else {
          await useCases.createTask(fields);
        }
        if (fields.startDate.trim() && fields.startTime.trim() && useCases.ensureReminderPermission) {
          const status = await useCases.ensureReminderPermission();
          if (mountedRef.current && status !== "granted") {
            setReminderPermissionNotice(
              "Tarefa salva! Para receber lembretes no horário agendado, ative as notificações nas configurações do aparelho.",
            );
          } else if (status === "granted" && (await notifications?.shouldAskForExactReminders())) {
            if (mountedRef.current) {
              setExactReminderPrompt(true);
            }
          }
        }
        if (mountedRef.current) {
          setCreated(true);
        }
      } catch (caught) {
        if (!mountedRef.current) {
          return;
        }
        const titleRejected = caught instanceof ValidationError && caught.field === "title";
        // Rejeição de um título que já mudou (ou de um formulário trocado ou limpo) não vale mais.
        if (titleRejected && titleRevisionRef.current !== titleRevision) {
          return;
        }
        setRejectedSubmits((count) => count + 1);
        if (titleRejected) {
          // O texto do erro do título fica na View (TASKS_COPY), junto do campo e no aviso (toast).
          setTitleError(true);
          setTitleWarning(true);
        } else {
          setFormError(
            caught instanceof ValidationError ? caught.message : "Não foi possível salvar a tarefa agora.",
          );
        }
      } finally {
        if (mountedRef.current) {
          setSubmitting(false);
        }
      }
    })();
  }, [fields, normalizedTaskId, notifications, submitting, useCases]);

  const reset = useCallback(() => {
    titleRevisionRef.current += 1;
    setFields(EMPTY_FIELDS);
    setTitleError(false);
    setTitleWarning(false);
    setRejectedSubmits(0);
    setFormError(null);
    setReminderPermissionNotice(null);
    setExactReminderPrompt(false);
    setActivePicker(null);
    setSubmitting(false);
    setCreated(false);
    setTimePicker(null);
    setDescriptionExpanded(false);
  }, []);

  const handleClose = useCallback(() => {
    reset();
    router.setParams({ id: "" });
    router.navigate("/tasks");
  }, [reset]);

  const allowExactReminders = useCallback(() => {
    void notifications?.openExactReminderSettings();
    handleClose();
  }, [handleClose, notifications]);

  const categoryOptions = useMemo(() => categories.map((item) => item.id), [categories]);

  return [
    {
      fields,
      titleError,
      titleWarning,
      rejectedSubmits,
      formError,
      reminderPermissionNotice,
      exactReminderPrompt,
      activePicker,
      dateOptions,
      timeOptions: TIME_PICKER_OPTIONS,
      categoryOptions,
      categories,
      submitting,
      created,
      editing,
      dayStrip,
      selectedDay,
      startMinutes,
      endMinutes,
      durationMinutes,
      otherDayEnd,
      endMovedToSameDay,
      timePicker,
      descriptionOpen: descriptionExpanded || fields.description.length > 0,
    },
    {
      setField,
      selectCategory,
      openPicker,
      closePicker,
      submit,
      reset,
      handleClose,
      allowExactReminders,
      selectDay,
      setStartMinutes,
      shiftStart,
      setDurationMinutes,
      setEndMinutes,
      clearTime,
      openTimePicker,
      pickHour,
      pickQuarter,
      backToHours,
      closeTimePicker,
      openDescription,
    },
  ];
};
