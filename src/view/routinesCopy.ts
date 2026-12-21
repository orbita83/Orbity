import type { Category } from "@/model/entities/category";
import type { NextActiveDay, RoutineWeekDay } from "@/model/entities/routine";
import type { RoutineIcon } from "../viewmodel/useRoutinesViewModel";
import { CATEGORY_ICON_SYMBOLS, TASK_CATEGORY_SYMBOLS, getCategoryLabel, getCategorySymbol } from "./categoryCopy";
import type { MaterialSymbolName } from "./components/MaterialSymbol";

/**
 * Textos das telas de Rotinas (protótipo do Claude Design, telas 3 a 3.4).
 * Nenhum texto pode ter termo punitivo (design-system/01-principios.md).
 */
export const ROUTINES_COPY = {
  title: "Rotinas",
  search: "Buscar rotinas",
  new: "Nova rotina",
  "summary.allDone": "Tudo concluído por hoje",
  "summary.one": "1 rotina pendente hoje",
  "summary.other": "{n} rotinas pendentes hoje",
  "summary.noneToday": "Nenhuma rotina para hoje",
  filters: "Filtrar rotinas",
  "filter.all": "Todos",
  "filter.pending": "Pendentes",
  "filter.completed": "Concluídas",
  otherDays: "Outros dias",
  "completedGroup.title": "Concluídas ({n})",
  "completedGroup.label": "Concluídas, {n}",
  "completedGroup.hint": "Mostra ou esconde as rotinas concluídas hoje.",
  "empty.title": "Nenhuma rotina em órbita",
  "empty.message": "Crie uma rotina para dar ritmo à sua semana de estudos.",
  "empty.pending.title": "Nenhuma rotina pendente hoje",
  "empty.pending.message": "Você está em dia. As rotinas dos outros dias ficam em Todos.",
  "empty.completed.title": "Nenhuma rotina concluída hoje",
  "empty.completed.message": "As rotinas que você concluir hoje aparecem aqui.",
  "noResults.title": "Nenhuma rotina encontrada",
  "noResults.message": "Tente outro nome ou crie uma rotina nova.",
  "card.tasks.one": "1 tarefa",
  "card.tasks.other": "{n} tarefas",
  "card.tasks.progress.one": "{done} de 1 tarefa",
  "card.tasks.progress.other": "{done} de {total} tarefas",
  "card.open": "Abrir rotina {name}, {detail}",
  "card.pinned": "Fixada",
  "card.complete": "Concluir rotina {name} hoje",
  "card.uncomplete": "Desmarcar rotina {name} hoje",
  "card.hint": "Abre a rotina. Toque longo para selecionar várias rotinas",
  "card.options": "Opções da rotina {name}",
  "card.options.hint": "Abre o menu com Editar, Duplicar, Fixar e Excluir",
  "menu.edit": "Editar",
  "menu.duplicate": "Duplicar",
  "menu.pin": "Fixar",
  "menu.unpin": "Desafixar",
  "menu.delete": "Excluir",
  "selection.word.one": "selecionada",
  "selection.word.other": "selecionadas",
  "selection.item": "Selecionar rotina {name}",
  "selection.selectAll": "Selecionar todas",
  "selection.clear": "Limpar",
  "selection.actions": "Ações das rotinas selecionadas",
  "selection.pin.one": "Fixar 1 rotina",
  "selection.pin.other": "Fixar {n} rotinas",
  "selection.unpin.one": "Desafixar 1 rotina",
  "selection.unpin.other": "Desafixar {n} rotinas",
  "selection.deleteLabel": "Excluir",
  "selection.delete.one": "Excluir 1 rotina",
  "selection.delete.other": "Excluir {n} rotinas",
  "delete.title.many": "Excluir {n} rotinas?",
  "sheet.title.one": "Excluir rotina?",
  "sheet.message.none": "Dá para desfazer logo depois.",
  "sheet.message.one": "1 tarefa sai junto. Dá para desfazer.",
  "sheet.message.other": "{n} tarefas saem junto. Dá para desfazer.",
  "sheet.items": "Itens que serão excluídos",
  "sheet.more.one": "+ 1 rotina",
  "sheet.more.other": "+ {n} rotinas",
  "sheet.cancel": "Cancelar",
  "sheet.confirm": "Excluir",
  "delete.message.many": "Elas saem da sua lista e não aparecem mais nos próximos dias. As {n} tarefas delas também serão excluídas.",
  "inactive.today": "Esta rotina não é de hoje.",
  "inactive.hint": "Fora do dia da rotina. Toque para ver quando ela volta.",
  "inactive.notice.singleDay": "Esta rotina é de {day}. Volte nesse dia para concluí-la.",
  "inactive.notice.singleDayTomorrow": "Esta rotina é de {day}. Volta amanhã para você concluí-la.",
  "inactive.notice.multiDay": "Esta rotina é de {days}. {returnText} para você concluí-la.",
  "inactive.notice.fallback": "Esta rotina não é de hoje. Volte em um dos dias dela para concluí-la.",
  "return.tomorrow": "Volta amanhã",
  "return.weekday.feminine": "Volta na {day}",
  "return.weekday.masculine": "Volta no {day}",
  "return.nextWeek.feminine": "Volta na próxima {day}",
  "return.nextWeek.masculine": "Volta no próximo {day}",
  loading: "Carregando suas rotinas…",
  "error.load": "Não foi possível carregar suas rotinas agora. Tente de novo em instantes.",
  "error.save": "Não foi possível salvar agora. Nada do que você fez antes se perdeu.",
  "error.retry": "Tentar novamente",
  "deleted.message": "Rotina {name} excluída.",
  "undo.deletedMany": "{count} rotinas excluídas.",
  "deleted.undo": "Desfazer",
  "duplicated.notice": "Cópia criada: {name}",
  "form.title": "Nova rotina",
  "form.back": "Voltar sem criar",
  "form.name": "Nome da rotina",
  "form.name.label": "Nome",
  "form.name.placeholder": "Nome da rotina",
  "form.name.error": "Dê um nome para a rotina.",
  "form.icon": "Ícone",
  "form.description": "Descrição",
  "form.description.add": "Adicionar descrição",
  "form.description.placeholder": "Detalhes, links, materiais…",
  "form.when": "Quando",
  "form.days.none": "Nenhum dia",
  "form.days.error": "Escolha ao menos um dia",
  "form.days.every": "Todo dia",
  "form.days.weekdays": "Seg a Sex",
  "form.days.weekend": "Fim de semana",
  "form.time": "Horário",
  "form.time.add": "Definir horário",
  "form.time.addLabel": "Definir o horário da rotina",
  "form.time.changeLabel": "Horário da rotina: {time}. Trocar",
  "form.time.clear": "Sem horário",
  "form.time.clearLabel": "Tirar o horário da rotina",
  "form.reminder.on": "Com lembrete",
  "form.reminder.off": "Sem lembrete",
  "form.reminder.label": "Lembrete às {time} nos dias da rotina",
  "timeGrid.title": "Que horas é a rotina?",
  "timeGrid.minutes": "Às {hour}:",
  "timeGrid.back": "Voltar para as horas",
  "timeGrid.close": "Fechar",
  "timeGrid.hour": "{h} horas",
  "form.steps": "Tarefas",
  "form.steps.one": "1 tarefa",
  "form.steps.other": "{n} tarefas",
  "form.steps.add": "Adicionar tarefa",
  "form.steps.draftLabel": "Nova tarefa",
  "form.steps.edit": "Editar tarefa {name}",
  "form.steps.editInput": "Nome da tarefa",
  "form.steps.suggest": "Adicionar a tarefa {name}",
  "form.submit": "Criar rotina",
  "task.moveUp": "Mover {name} para cima",
  "task.first": "Reordenar {name}, já é a primeira",
  "task.remove": "Remover {name}",
  "task.complete": "Concluir {name}",
  "task.uncomplete": "Desmarcar {name}",
  "created.title": "Rotina criada!",
  "created.message": "{name} já está na sua lista.",
  "created.fallbackName": "Sua rotina",
  "created.action": "Ver minhas rotinas",
  "form.editTitle": "Editar rotina",
  "form.editBack": "Voltar sem salvar",
  "form.editSubmit": "Salvar",
  "updated.title": "Rotina atualizada!",
  "updated.message": "As alterações foram salvas.",
  "updated.action": "Ver rotina",
  "discard.title": "Descartar alterações?",
  "discard.message": "A rotina continua como estava.",
  "discard.cancel": "Continuar editando",
  "discard.confirm": "Descartar",
  "details.title": "Rotina",
  "details.back": "Voltar para Rotinas",
  "details.edit": "Editar",
  "details.edit.hint": "Abre a edição da rotina",
  "details.tasks.add": "Adicionar tarefas",
  "details.tasks.draft": "Nome da tarefa",
  "details.tasks.draft.add": "Adicionar",
  "details.tasks.draft.addLabel": "Adicionar a tarefa na rotina",
  "details.tasks.draft.close": "Fechar",
  "details.tasks.draft.closeLabel": "Fechar o campo de tarefa nova",
  "details.tasks.draft.added": "Tarefa “{name}” adicionada.",
  "details.tasks.removed": "Tarefa “{name}” removida.",
  "details.tasks.removedLast": "Tarefa “{name}” removida. A rotina ficou sem tarefas; dá para adicionar outras quando quiser.",
  "details.tasks.removed.undo": "Desfazer",
  "details.tasks": "Tarefas da rotina",
  "details.tasks.empty": "Nenhuma tarefa nesta rotina",
  "details.progress": "{done} de {total} concluídas",
  "details.progress.counter": "{done}/{total}",
  "details.progress.percent": "{percent}%",
  "details.progress.a11y": "{done} de {total} concluídas, {percent}%",
  "details.loading": "Carregando a rotina…",
  "details.progress.label": "Tarefas concluídas hoje",
  "details.week.title": "Esta semana",
  "details.week.today": "Hoje",
  "details.week.dayCompleted": "{day}, concluída",
  "details.week.dayTodayCompleted": "{day}, hoje, concluída",
  "details.week.dayTodayPending": "{day}, hoje, pendente",
  "details.week.dayUpcoming": "{day}, programada",
  "details.week.dayUnscheduled": "{day}, fora dos dias da rotina",
  "details.week.dayTodayUnscheduled": "{day}, hoje, fora dos dias da rotina",
  "details.week.dayNeutral": "{day}, sem registro",
  "details.allDone": "Rotina de hoje concluída. Mais um passo no seu cosmos.",
  "details.suggestComplete.message": "Todas as tarefas foram marcadas. Quer concluir a rotina de hoje?",
  "details.suggestComplete.action": "Concluir rotina",
  "details.completeAll": "Marcar como concluída",
  "details.undoAll": "Desmarcar todos",
  "details.delete": "Excluir rotina",
  "details.missing.title": "Rotina indisponível",
  "details.missing.message": "Esta rotina não está mais na sua lista.",
  "delete.title": "Excluir a rotina {name}?",
  "delete.message.one": "Ela sai da sua lista e não aparece mais nos próximos dias. A tarefa dela também será excluída.",
  "delete.message.other": "Ela sai da sua lista e não aparece mais nos próximos dias. As {n} tarefas dela também serão excluídas.",
  "delete.note": "Sua sequência, sua poeira estelar e suas conquistas continuam do mesmo jeito.",
  "delete.cancel": "Manter rotina",
  "delete.confirm": "Excluir rotina",
} as const;

export type RoutinesCopyKey = keyof typeof ROUTINES_COPY;

/** Troca os marcadores `{nome}` pelos valores. */
export function formatRoutinesCopy(key: RoutinesCopyKey, values: Record<string, string | number> = {}): string {
  return ROUTINES_COPY[key].replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
}

const DAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
const DAY_LONG = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"] as const;

/** Dia da semana (0 = domingo) abreviado e por extenso, para chips e leitores de tela. */
export const weekdayShort = (day: number) => DAY_SHORT[day];
export const weekdayLong = (day: number) => DAY_LONG[day];

/** Rótulo acessível de um dia da semana atual no Detalhe da Rotina (#498). */
export function formatRoutineWeekDayLabel(
  day: Pick<RoutineWeekDay, "weekday" | "completed" | "scheduled" | "isToday" | "isFuture">,
): string {
  const longName = DAY_LONG[day.weekday];
  const dayLabel = longName.charAt(0).toLocaleUpperCase("pt-BR") + longName.slice(1);
  if (day.completed) {
    return formatRoutinesCopy(day.isToday ? "details.week.dayTodayCompleted" : "details.week.dayCompleted", {
      day: dayLabel,
    });
  }
  if (!day.scheduled) {
    return formatRoutinesCopy(day.isToday ? "details.week.dayTodayUnscheduled" : "details.week.dayUnscheduled", {
      day: dayLabel,
    });
  }
  if (day.isFuture) {
    return formatRoutinesCopy("details.week.dayUpcoming", { day: dayLabel });
  }
  if (day.isToday) {
    return formatRoutinesCopy("details.week.dayTodayPending", { day: dayLabel });
  }
  return formatRoutinesCopy("details.week.dayNeutral", { day: dayLabel });
}

/** Resumo dos dias ativos: "Todos os dias", "Seg a Sex" ou "Seg, Qua e Sex". */
export function formatDays(days: readonly number[]): string {
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 7) return "Todos os dias";
  if (sorted.join() === "1,2,3,4,5") return "Seg a Sex";
  const names = sorted.map((day) => DAY_SHORT[day]);
  return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}

/** Resumo dos dias no formulário (ODS 1.4): "Todo dia", "Seg a Sex", "Fim de semana" ou "Seg, Qua e Sex". */
export function formatFormDays(days: readonly number[]): string {
  const sorted = [...days].sort((a, b) => a - b).join();
  if (days.length === 0) return ROUTINES_COPY["form.days.none"];
  if (days.length === 7) return ROUTINES_COPY["form.days.every"];
  if (sorted === "0,6") return ROUTINES_COPY["form.days.weekend"];
  return formatDays(days);
}

/** Atalhos de dias do formulário, na ordem do protótipo. */
export const DAY_PRESETS: readonly { key: string; label: string; days: readonly number[] }[] = [
  { key: "every", label: ROUTINES_COPY["form.days.every"], days: [0, 1, 2, 3, 4, 5, 6] },
  { key: "weekdays", label: ROUTINES_COPY["form.days.weekdays"], days: [1, 2, 3, 4, 5] },
  { key: "weekend", label: ROUTINES_COPY["form.days.weekend"], days: [0, 6] },
];

const DAY_LETTER = ["D", "S", "T", "Q", "Q", "S", "S"] as const;
/** Letra do dia (0 = domingo) nos círculos do formulário. */
export const weekdayLetter = (day: number) => DAY_LETTER[day];

/** Contagem de tarefas no formulário: "1 tarefa", "3 tarefas" (#500). */
export const stepCountLabel = (n: number) =>
  n === 1 ? ROUTINES_COPY["form.steps.one"] : formatRoutinesCopy("form.steps.other", { n });

/**
 * Sugestões de tarefas pelo ícone da rotina (protótipo 0.4). Categorias criadas pelo estudante não têm
 * sugestões; o estudante sempre pode escrever a tarefa.
 */
export const ROUTINE_STEP_SUGGESTIONS: Readonly<Record<RoutineIcon, readonly string[]>> = {
  general: ["Revisar anotações", "Fazer exercícios", "Ler 10 páginas"],
  mathematics: ["Resolver exercícios", "Revisar fórmulas", "Refazer erros da prova"],
  reading: ["Ler 10 páginas", "Fazer resumo", "Anotar dúvidas"],
  languages: ["Praticar vocabulário", "Ouvir um podcast", "Escrever um parágrafo"],
  science: ["Revisar o capítulo", "Fazer mapa mental", "Resolver questões"],
  programming: ["Resolver um exercício", "Revisar o código", "Ler a documentação"],
  music: ["Aquecer", "Praticar escalas", "Tocar a música do dia"],
};

export const taskCountLabel = (n: number) =>
  n === 1 ? ROUTINES_COPY["card.tasks.one"] : formatRoutinesCopy("card.tasks.other", { n });

/** Andamento das tarefas concluídas hoje no card da lista de Rotinas (#492). */
export const taskProgressLabel = (done: number, total: number) =>
  total === 1
    ? formatRoutinesCopy("card.tasks.progress.one", { done })
    : formatRoutinesCopy("card.tasks.progress.other", { done, total });

/**
 * Texto acolhedor indicando quando a rotina volta a ficar ativa (issue #210).
 * - 1 dia à frente: "Volta amanhã"
 * - 2 a 6 dias à frente: "Volta na quarta-feira" / "Volta no sábado"
 * - 7 dias à frente (mesmo dia na semana que vem): "Volta na próxima segunda-feira" / "Volta no próximo domingo"
 */
export function formatRoutineReturn(nextActiveDay?: NextActiveDay): string {
  if (!nextActiveDay) {
    return ROUTINES_COPY["inactive.today"];
  }
  if (nextActiveDay.daysAhead === 1) {
    return ROUTINES_COPY["return.tomorrow"];
  }
  const day = DAY_LONG[nextActiveDay.weekday];
  const isMasculine = nextActiveDay.weekday === 0 || nextActiveDay.weekday === 6;
  if (nextActiveDay.daysAhead === 7) {
    return formatRoutinesCopy(isMasculine ? "return.nextWeek.masculine" : "return.nextWeek.feminine", { day });
  }
  return formatRoutinesCopy(isMasculine ? "return.weekday.masculine" : "return.weekday.feminine", { day });
}

/**
 * Aviso acolhedor exibido em toast quando o estudante toca num controle de uma rotina fora do dia (issue #344).
 * Diz de quais dias a rotina é e quando volta, sem tom punitivo (design-system/01-principios.md).
 */
export function formatInactiveRoutineNotice(days: readonly number[], nextActiveDay?: NextActiveDay): string {
  const uniqueDays = [...new Set(days)].filter((day) => day >= 0 && day <= 6).sort((a, b) => a - b);
  if (uniqueDays.length === 1) {
    const day = DAY_LONG[uniqueDays[0]];
    if (nextActiveDay?.daysAhead === 1) {
      return formatRoutinesCopy("inactive.notice.singleDayTomorrow", { day });
    }
    return formatRoutinesCopy("inactive.notice.singleDay", { day });
  }
  if (uniqueDays.length > 1 && nextActiveDay) {
    return formatRoutinesCopy("inactive.notice.multiDay", {
      days: formatDays(uniqueDays),
      returnText: formatRoutineReturn(nextActiveDay),
    });
  }
  return ROUTINES_COPY["inactive.notice.fallback"];
}

/** Nomes dos ícones que o estudante pode escolher para uma rotina (rotinas.md, R8). */
export const ROUTINE_ICON_LABELS: Readonly<Record<RoutineIcon, string>> = {
  general: "Geral",
  reading: "Livro",
  mathematics: "Cálculo",
  languages: "Idiomas",
  science: "Ciências",
  programming: "Programação",
  music: "Música",
};

/** Símbolo do Material Symbols de cada ícone de rotina: os mesmos das categorias, mais "Geral". */
export const ROUTINE_ICON_SYMBOLS: Readonly<Record<RoutineIcon, MaterialSymbolName>> = {
  general: "track_changes",
  ...TASK_CATEGORY_SYMBOLS,
};

/** Símbolo do ícone de uma rotina; "general" ou um ícone desconhecido mostram o "Geral" (RN-0009, issue #213). */
export function getRoutineIconSymbol(
  icon: string,
  categories?: readonly Pick<Category, "id" | "name" | "icon">[],
): MaterialSymbolName {
  if (icon === "general") {
    return ROUTINE_ICON_SYMBOLS.general;
  }
  const found = categories?.find((item) => item.id === icon);
  if (found) {
    return getCategorySymbol(found.icon);
  }
  return Object.hasOwn(CATEGORY_ICON_SYMBOLS, icon)
    ? CATEGORY_ICON_SYMBOLS[icon as keyof typeof CATEGORY_ICON_SYMBOLS]
    : ROUTINE_ICON_SYMBOLS.general;
}

/** Rótulo acessível do ícone de uma rotina no seletor, refletindo categorias criadas ou renomeadas (issue #213). */
export function getRoutineIconLabel(
  icon: string,
  categories?: readonly Pick<Category, "id" | "name" | "icon">[],
): string {
  if (icon === "general") {
    return ROUTINE_ICON_LABELS.general;
  }
  const found = categories?.find((item) => item.id === icon);
  if (found) {
    if (found.name) {
      return found.name;
    }
    return ROUTINE_ICON_LABELS[found.id] ?? getCategoryLabel(found.id, found.name);
  }
  return ROUTINE_ICON_LABELS[icon] ?? getCategoryLabel(icon);
}
