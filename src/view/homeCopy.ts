import type { LocalDate } from "@/model/entities/localDate";

/**
 * Textos da Tela Inicial (ODS 1.4, 05-padroes.md F1/F2 e docs/designs/tela-inicial-base.md), mais os
 * textos de estado vazio e de acessibilidade. Nenhum texto pode ter termo punitivo.
 */
export const HOME_COPY = {
  brand: "Orbity",
  settings: "Configurações",
  "greeting.morning": "Bom dia",
  "greeting.afternoon": "Boa tarde",
  "greeting.evening": "Boa noite",
  "greeting.named": "{greeting}, {name}",
  "streak.unit.one": "dia de sequência",
  "streak.unit.other": "dias de sequência",
  "streak.empty": "Sua jornada começa com a primeira atividade concluída.",
  "streak.focusActive": "Modo Foco ativo (evolução {stage} de 4).",
  "streak.week": "Sua semana: {days}. Hoje é {today}.",
  "streak.today": "Hoje",
  "streak.weekEmpty": "nenhum dia de estudo ainda",
  "streak.weekStudied": "estudou {days}",
  "error.persistence": "Não conseguimos carregar seus dados agora.",
  "error.retry": "Tentar de novo",
  "error.schema": "Atualize o Orbity para ver seus dados.",
  "error.toggle": "Não deu para salvar agora. A marcação voltou como estava.",
  "focus.title": "Modo Foco",
  "focus.description": "Concentre-se no que importa.",
  "focus.activeDescription": "Sessão ativa em \"{title}\".",
  "focus.start": "Iniciar foco",
  "focus.resume": "Retomar foco",
  "focus.cycleCompletedDescription": "Ciclo concluído em \"{title}\". Ótimo ritmo até aqui!",
  "focus.toBreak": "Seguir para a pausa",
  "focus.toNextFocus": "Seguir para o próximo foco",
  "focus.blocked": "Para iniciar o foco, crie uma tarefa ou rotina primeiro.",
  "progress.title": "Seu progresso",
  "starEarned.notice": "Você ganhou poeira estelar pelo estudo de hoje.",
  "progress.starEarnedToday": "A poeira estelar de hoje já é sua.",
  "progress.starInvite": "Conclua uma atividade e ganhe a poeira estelar de hoje.",
  "progress.allDone": "Tudo concluído por hoje.",
  "progress.empty": "Crie uma tarefa ou rotina para começar.",
  "progress.value": "{completed} de {total} atividades concluídas",
  "progress.count": "{completed} de {total}",
  "progress.unit": "concluídas",
  "progress.percent": "{percent}%",
  "stars.constellation": "{name} {lit}/{total}",
  "stars.label": "{balance}. {name}: {lit} de {total} estrelas acesas para liberar {planet}. Abrir Cosmos",
  "stars.loading": "Carregando sua poeira estelar. Abrir Cosmos",
  "achievements.title": "Conquistas",
  "achievements.unit": "conquistas",
  "achievements.next": "Próxima: {title} · {current}/{target}",
  "achievements.allDone": "Todas alcançadas",
  "achievements.label": "Conquistas: {unlocked} de {total} alcançadas. {pending}{next}. Abrir conquistas",
  "achievements.labelPending": "{amount} para coletar. ",
  "achievements.pending": "+{count}",
  "achievements.labelNext": "Próxima, {title}, {progress}",
  "achievements.progress": "{current} de {target}",
  "lastSession.summary": "Última sessão: {minutes} min em \"{title}\"",
  "lastSession.underOneMinute": "Última sessão: menos de 1 min em \"{title}\"",
  "today.title": "Para hoje",
  "today.seeAll": "Ver tarefas",
  "today.seeAllLabel": "Ver tarefas",
  "today.empty": "Nada marcado para hoje. Quando quiser, planeje uma tarefa.",
  "today.task": "Tarefa",
  "today.routine": "Rotina",
  "today.taskCount.one": "1 tarefa",
  "today.taskCount.other": "{count} tarefas",
  "today.complete": "Concluir {title}",
  "today.reopen": "Desmarcar {title}",
  "today.openTaskHint": "Abre o detalhe da tarefa.",
  "today.openRoutineHint": "Abre o detalhe da rotina.",
  loading: "Carregando seu progresso",
} as const;

export type HomeCopyKey = keyof typeof HOME_COPY;

/** Termos que nenhum texto da Home pode usar (design-system/01-principios.md, RNF-0002). */
export const PUNITIVE_TERMS = ["zerou", "perdeu", "falhou", "fracasso", "quebrou"] as const;

/** Troca os marcadores `{nome}` pelos valores. */
export function formatCopy(key: HomeCopyKey, values: Record<string, string | number> = {}): string {
  return HOME_COPY[key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

export function streakUnit(days: number): string {
  return HOME_COPY[days === 1 ? "streak.unit.one" : "streak.unit.other"];
}

const WEEKDAYS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const WEEKDAY_SHORT = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
/** Abreviações da semana, de segunda a domingo: três letras, para nenhum dia se confundir com outro (#380). */
export const WEEK_SHORT = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const weekdayIndex = (date: LocalDate): number => new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay();

/** "Quinta-feira, 3 de dezembro". */
export function formatHomeDate(date: LocalDate): string {
  return `${WEEKDAYS[weekdayIndex(date)]}, ${date.day} de ${MONTHS[date.month - 1]}`;
}

/** Nome curto do dia ("quinta"), para o rótulo da semana. */
export function shortWeekday(date: LocalDate): string {
  return WEEKDAY_SHORT[weekdayIndex(date)];
}

/** Saudação pela hora local de um instante ISO-8601 ("Bom dia" de 5h a 12h, "Boa tarde" até 18h). */
export function greetingFor(localNow: string | undefined, name: string | null): string {
  const hour = localNow ? Number(/T(\d{2}):/.exec(localNow)?.[1] ?? 12) : 12;
  const greeting =
    hour >= 5 && hour < 12
      ? HOME_COPY["greeting.morning"]
      : hour >= 12 && hour < 18
        ? HOME_COPY["greeting.afternoon"]
        : HOME_COPY["greeting.evening"];
  return name ? formatCopy("greeting.named", { greeting, name }) : greeting;
}

/** Junta nomes em pt-BR: "segunda, terça e quinta". */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}
