/**
 * Textos das telas de Tarefas (protótipo do Claude Design, telas 2 a 2.3).
 * Nenhum texto pode ter termo punitivo (design-system/01-principios.md).
 */
export const TASKS_COPY = {
  title: "Tarefas",
  "summary.allDone": "Tudo concluído por hoje",
  "summary.one": "1 tarefa pendente",
  "summary.other": "{n} tarefas pendentes",
  "summary.empty": "Nenhuma tarefa por enquanto",
  search: "Buscar tarefas",
  filters: "Filtrar tarefas",
  "filter.all": "Todos",
  "filter.pending": "Pendentes",
  "filter.completed": "Concluídas",
  "completedGroup.title": "Concluídas ({n})",
  "completedGroup.label": "Concluídas, {n}",
  "completedGroup.hint": "Mostra ou esconde as tarefas concluídas.",
  new: "Nova tarefa",
  "empty.title": "Nenhuma tarefa em órbita",
  "empty.message": "Crie sua primeira tarefa para organizar os seus estudos.",
  "noResults.title": "Nenhuma tarefa encontrada",
  "noResults.message": "Tente outro nome ou crie uma tarefa nova.",
  "empty.pending.title": "Nenhuma tarefa pendente",
  "empty.pending.message": "Você está em dia. Quando quiser, planeje a próxima.",
  "empty.completed.title": "Nenhuma tarefa concluída ainda",
  "empty.completed.message": "As tarefas que você concluir aparecem aqui.",
  "selection.word.one": "selecionada",
  "selection.word.other": "selecionadas",
  "selection.selectAll": "Selecionar todas",
  "selection.clear": "Limpar",
  "selection.actions": "Ações das tarefas selecionadas",
  "selection.pin.one": "Fixar 1 tarefa",
  "selection.pin.other": "Fixar {n} tarefas",
  "selection.unpin.one": "Desafixar 1 tarefa",
  "selection.unpin.other": "Desafixar {n} tarefas",
  "selection.delete.one": "Excluir 1 tarefa",
  "selection.delete.other": "Excluir {n} tarefas",
  "action.edit": "Editar",
  "action.pin": "Fixar",
  "action.unpin": "Desafixar",
  "menu.delete": "Excluir",
  "details.title": "Tarefa",
  "details.loading": "Carregando a tarefa…",
  "details.back": "Voltar para Tarefas",
  "details.edit": "Editar",
  "details.when": "Quando",
  "details.start": "Início",
  "details.end": "Término",
  "details.none": "Sem data",
  "details.complete": "Marcar como concluída",
  "details.reopen": "Desmarcar conclusão",
  "details.status.pending": "Pendente",
  "details.status.done": "Concluída",
  "details.setDate": "Definir data",
  "details.moment": "{label}: {day}",
  "details.moment.time": "{label}: {day}, {time}",
  "details.missing.title": "Tarefa não encontrada",
  "details.missing.message": "Ela pode ter sido excluída. Volte para a lista de tarefas.",
  "delete.title.one": "Excluir tarefa?",
  "delete.title.other": "Excluir {n} tarefas?",
  "delete.message": "Dá para desfazer logo depois.",
  "delete.items": "Itens que serão excluídos",
  "delete.more.one": "+ 1 tarefa",
  "delete.more.other": "+ {n} tarefas",
  "delete.cancel": "Cancelar",
  "delete.confirm": "Excluir",
  "deleted.one": "Tarefa \"{title}\" excluída.",
  "deleted.other": "{n} tarefas excluídas.",
  "deleted.undo": "Desfazer",
  loading: "Carregando suas tarefas…",
  "form.title": "Nova tarefa",
  "form.close": "Voltar sem criar",
  "form.editTitle": "Editar tarefa",
  "form.editClose": "Voltar sem salvar",
  "form.name": "Título da tarefa",
  "form.name.placeholder": "O que você vai estudar?",
  "form.name.label": "Título",
  "form.name.error": "Dê um título para a tarefa.",
  "form.name.warning": "Escreva um título para salvar a tarefa.",
  "form.description": "Descrição",
  "form.description.placeholder": "Detalhes, links, páginas…",
  "form.description.add": "Adicionar descrição",
  "form.when": "Quando",
  "form.day": "Dia",
  "form.day.none": "Sem data",
  "form.day.none.top": "Sem",
  "form.day.none.main": "data",
  "form.day.today": "Hoje",
  "form.day.tomorrow": "Amanhã",
  "form.day.other": "Outra data",
  "form.day.other.top": "Outra",
  "form.day.long": "{name}, {day} de {month}",
  "form.schedule": "Horário",
  "form.schedule.none": "Sem horário",
  "form.period.morning": "Manhã",
  "form.period.afternoon": "Tarde",
  "form.period.night": "Noite",
  "form.period.other": "Outro",
  "form.period.long": "{label}, {time}",
  "form.time.earlier": "Começar 15 minutos antes",
  "form.time.later": "Começar 15 minutos depois",
  "form.time.startButton": "Início, {time}. Escolher outro horário",
  "form.time.endButton": "Término, {time}. Escolher outro horário",
  "form.time.range": "Das {start} às {end}",
  "form.end.otherDay": "Termina em {date} às {time}. Ao mudar o horário ou o dia, o término passa para o mesmo dia do início.",
  "form.end.sameDay": "O término agora fica no mesmo dia do início, às {time}.",
  "form.duration": "Duração",
  "form.duration.minutes": "{n} min",
  "form.duration.hours": "{h} h",
  "form.duration.hoursMinutes": "{h} h {m}",
  "form.reminderAt": "Lembrete às {time}",
  "timeGrid.start.title": "Que horas começa?",
  "timeGrid.start.minutes": "Começa às {hour}:",
  "timeGrid.end.title": "Que horas termina?",
  "timeGrid.end.minutes": "Termina às {hour}:",
  "timeGrid.back": "Voltar para as horas",
  "timeGrid.close": "Fechar",
  "timeGrid.hour": "{h} horas",
  "form.start": "Início",
  "form.end": "Término",
  "form.time": "Hora",
  "form.category": "Categoria",
  "form.category.empty": "Sem categoria",
  "picker.close": "Fechar seletor",
  "picker.date.title": "Escolher data",
  "error.load": "Não foi possível carregar as tarefas agora.",
  "error.save": "Não foi possível salvar as alterações agora.",
  "error.retry": "Tentar novamente",
  "form.submit": "Criar tarefa",
  "form.editSubmit": "Salvar alterações",
  "created.title": "Tarefa criada!",
  "created.message": "Sua tarefa foi adicionada à lista de tarefas.",
  "created.fallbackTitle": "Sua tarefa",
  "created.when": "{title} · {day}",
  "created.whenTime": "{title} · {day} às {time}",
  "created.action": "Ver minhas tarefas",
  "updated.title": "Tarefa atualizada!",
  "updated.message": "As alterações da sua tarefa foram salvas.",
  "updated.action": "Ver minhas tarefas",
  "reminder.permissionNotice":
    "Tarefa salva! Para receber lembretes no horário agendado, ative as notificações nas configurações do aparelho.",
  "reminder.exactNotice":
    "Sua tarefa foi salva. Para o lembrete chegar no horário exato, permita alarmes e lembretes para o Orbity.",
  "reminder.exactAction": "Permitir alarmes e lembretes",
} as const;

export type TasksCopyKey = keyof typeof TASKS_COPY;

/** Troca os marcadores `{nome}` pelos valores. */
export function formatTasksCopy(key: TasksCopyKey, values: Record<string, string | number> = {}): string {
  return TASKS_COPY[key].replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
}

const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
const WEEKDAY_LONG = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"] as const;
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"] as const;

/** Dia do formulário de tarefa, como a ViewModel entrega (`StripDay`). */
type FormDay = { readonly offset: number; readonly weekday: number; readonly day: number; readonly month: number };

/** Linha de cima do chip do dia: "Hoje", "Amanhã" ou "Qui". */
export function formatDayChipTop(day: FormDay): string {
  if (day.offset === 0) return TASKS_COPY["form.day.today"];
  if (day.offset === 1) return TASKS_COPY["form.day.tomorrow"];
  return WEEKDAY_SHORT[day.weekday];
}

/** Nome curto do dia: "Hoje", "Amanhã" ou "Sáb, 5". */
export function formatDayName(day: FormDay): string {
  return day.offset === 0 || day.offset === 1 ? formatDayChipTop(day) : `${WEEKDAY_SHORT[day.weekday]}, ${day.day}`;
}

/** Resumo do "Quando": "Hoje, 3 de dezembro" ou "Sáb, 5 de dezembro". */
export function formatDaySummary(day: FormDay): string {
  return formatTasksCopy("form.day.long", { name: formatDayChipTop(day), day: day.day, month: MONTHS[day.month - 1] });
}

/** Nome acessível do chip: "Hoje, 3 de dezembro" ou "sábado, 5 de dezembro". */
export function formatDayLong(day: FormDay): string {
  const name = day.offset === 0 || day.offset === 1 ? formatDayChipTop(day) : WEEKDAY_LONG[day.weekday];
  return formatTasksCopy("form.day.long", { name, day: day.day, month: MONTHS[day.month - 1] });
}

type Moment = { readonly weekday: number; readonly day: number; readonly month: number; readonly year: number };

/** Dia de uma ponta do detalhe: "ter, 20 de outubro". */
export function formatMomentDay(moment: Moment): string {
  return `${WEEKDAY_SHORT[moment.weekday].toLowerCase()}, ${moment.day} de ${MONTHS[moment.month - 1]}`;
}

/** Dia por extenso para o leitor de tela: "terça, 20 de outubro de 2026". */
export function formatMomentDayLong(moment: Moment): string {
  return `${WEEKDAY_LONG[moment.weekday].replace("-feira", "")}, ${moment.day} de ${MONTHS[moment.month - 1]} de ${moment.year}`;
}

/** Duração em texto: "25 min", "1 h", "1 h 30". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return formatTasksCopy("form.duration.minutes", { n: rest });
  if (rest === 0) return formatTasksCopy("form.duration.hours", { h: hours });
  return formatTasksCopy("form.duration.hoursMinutes", { h: hours, m: String(rest).padStart(2, "0") });
}
