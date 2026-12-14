import type { AchievementIcon, AchievementMetric } from "@/model/entities/achievement";
import type { MaterialSymbolName } from "./components/MaterialSymbol";
import { formatStardust } from "./stardustCopy";

/** Textos da tela Conquistas, do detalhe (#333) e do toast (#216). Tom encorajador (01-principios.md). */
export const ACHIEVEMENTS_COPY = {
  title: "Conquistas",
  backLabel: "Voltar às configurações",
  backLabelHome: "Voltar ao início",
  subtitle: "Seu progresso fica guardado, mesmo depois de uma pausa.",
  search: "Buscar conquistas",
  loading: "Carregando suas conquistas…",
  "error.persistence": "Não foi possível carregar suas conquistas agora.",
  "error.schema": "Esta versão do app não consegue ler seus dados. Atualize o Orbity para continuar.",
  "error.retry": "Tentar de novo",
  "noResults.title": "Nenhuma conquista com esse nome",
  "noResults.message": "Tente outra palavra.",
  unlockedOn: "Desbloqueada em {date}",
  progress: "{current} de {target} {unit}",
  secret: "Secreta",
  "secretsLeft.one": "Ainda há 1 conquista secreta para descobrir. Ela aparece aqui quando você a encontrar.",
  "secretsLeft.other":
    "Ainda há {count} conquistas secretas para descobrir. Elas aparecem aqui quando você as encontrar.",
  "badge.unlocked": "{title}, desbloqueada em {date}",
  "badge.locked": "{title}, {progress}. {criterion}",
  "toast.title": "Conquista alcançada!",
  "toast.secretTitle": "Conquista secreta descoberta!",
  "toast.reward": "{amount} para coletar",
  "toast.queue": "+{count} na fila",
  "toast.dismiss": "Dispensar aviso",
  "toast.label": "{heading} {title}. {reward}. Toque para ver suas conquistas.",
  "item.hint": "Abre os detalhes da conquista",
  "detail.close": "Fechar",
  "detail.unlocked": "Conquista concluída",
  "detail.remaining": "Faltam {count} {unit} para esta conquista.",
  "detail.progressLabel": "Progresso: {progress}",
  // Coleta de poeira estelar (ODS 1.4, #454).
  collect: "Coletar {amount}",
  "collect.a11y": "Coletar {amount} de {title}",
  "collect.all": "Coletar tudo",
  "collect.allA11y": "Coletar tudo: {amount} de {count}",
  worth: "Vale {amount} ao concluir.",
  "reward.a11y": "Vale {amount}",
} as const;

/** "2 de poeira estelar coletada". */
export const formatCollected = (amount: number): string => `${formatStardust(amount)} coletada`;

/** "1 conquista" ou "N conquistas". */
export const formatConquests = (count: number): string => (count === 1 ? "1 conquista" : `${count} conquistas`);

/** Aviso do topo quando há o que coletar: "2 conquistas com 3 de poeira estelar para coletar". */
export const formatPendingBanner = (conquests: number, amount: number): string =>
  `${formatConquests(conquests)} com ${formatStardust(amount)} para coletar`;

/** Anúncio ao leitor de tela depois de coletar. */
export const formatCollectAnnouncement = (amount: number, balance: number | null): string =>
  balance === null ? `+${formatCollected(amount)}.` : `+${formatCollected(amount)}. Saldo: ${balance}.`;

export type AchievementsCopyKey = keyof typeof ACHIEVEMENTS_COPY;

export function formatAchievementsCopy(key: AchievementsCopyKey, values: Record<string, string | number>): string {
  return ACHIEVEMENTS_COPY[key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

/** Glifo do Material Symbols de cada símbolo de conquista do domínio. */
export const ACHIEVEMENT_ICON_SYMBOLS: Record<AchievementIcon, MaterialSymbolName> = {
  task: "check_circle",
  list: "assignment",
  orbit: "rocket_launch",
  routine: "autorenew",
  timer: "timer",
  star: "star",
  sky: "auto_awesome",
  fire: "local_fire_department",
  target: "track_changes",
  bolt: "bolt",
  trophy: "emoji_events",
  moon: "dark_mode",
  sun: "light_mode",
};

/** Unidade do progresso "x de y", no singular e no plural. */
const METRIC_UNITS: Record<AchievementMetric, readonly [string, string]> = {
  completedTasks: ["tarefa", "tarefas"],
  completedRoutines: ["rotina", "rotinas"],
  focusSessions: ["sessão", "sessões"],
  stars: ["de poeira estelar", "de poeira estelar"],
  currentStreak: ["dia", "dias"],
  nightCompletions: ["tarefa", "tarefas"],
  earlyCompletions: ["tarefa", "tarefas"],
  tasksCompletedToday: ["tarefa hoje", "tarefas hoje"],
  comebacks: ["retorno", "retornos"],
  maxFocusCycles: ["ciclo", "ciclos"],
};

/** Quanto falta para a meta, em linguagem encorajadora (ex.: "Faltam 2 dias para esta conquista."). */
export function formatAchievementRemaining(metric: AchievementMetric, current: number, target: number): string {
  const [singular, plural] = METRIC_UNITS[metric];
  const count = Math.max(target - current, 0);
  const text = formatAchievementsCopy("detail.remaining", { count, unit: count === 1 ? singular : plural });
  return count === 1 ? text.replace("Faltam", "Falta") : text;
}

export function formatAchievementProgress(metric: AchievementMetric, current: number, target: number): string {
  const [singular, plural] = METRIC_UNITS[metric];
  return formatAchievementsCopy("progress", { current, target, unit: target === 1 ? singular : plural });
}
