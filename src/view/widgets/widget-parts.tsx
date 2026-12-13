"use no memo";
import { FlexWidget, SvgWidget, TextWidget } from "react-native-android-widget";

import { cosmicColors, planetColors, themes } from "@/view/theme/tokens";
import type { WidgetAchievement, WidgetFocus, WidgetTask } from "@/viewmodel/orbityWidgetViewModel";

/**
 * Partes compartilhadas dos widgets da tela inicial (issue #282, ADR-0007). Só o tema cósmico, com os
 * tokens de `tokens.ts`; todo estado tem ícone e texto, nunca só cor (06-acessibilidade.md).
 */
const theme = themes.cosmic;
export const widgetSpace = theme.space;
export const widgetRadius = theme.radius;
export const widgetFont = theme.font;

export const FOCUS_URI = "orbity://focus-session";
export const COSMOS_URI = "orbity://cosmos";
export const ACHIEVEMENTS_URI = "orbity://achievements";
export const TASKS_URI = "orbity://tasks";

/** Moldura de todo widget: fundo do tema e cantos do card grande. */
export function WidgetFrame({ children, clickAction, clickActionData }: {
  children: unknown;
  clickAction?: string;
  clickActionData?: Record<string, unknown>;
}) {
  return (
    <FlexWidget
      clickAction={clickAction}
      clickActionData={clickActionData}
      style={{
        height: "match_parent",
        width: "match_parent",
        flexDirection: "column",
        backgroundColor: cosmicColors.background,
        borderRadius: widgetRadius.lg,
        padding: widgetSpace.md,
      }}
    >
      {children}
    </FlexWidget>
  );
}

export function Caption({ text }: { text: string }) {
  return (
    <TextWidget
      text={text}
      maxLines={1}
      truncate="END"
      style={{ color: cosmicColors.muted, fontSize: widgetFont.caption.fontSize, fontFamily: widgetFont.caption.fontFamily }}
    />
  );
}

/**
 * Planeta do Modo Foco: cresce com o estágio do ciclo (RN-0006: 0 fora de sessão, 1 a 4 durante) e tem as
 * estrelas do estudante em volta (no máximo oito desenhadas; o número exato aparece em texto).
 */
export function planetSvg(stage: number, stars: number): string {
  const radius = 22 + stage * 3;
  const glow = stage > 0 ? `<circle cx="50" cy="50" r="${radius + 8}" fill="${planetColors.glow}" fill-opacity="0.35"/>` : "";
  const ring =
    stage >= 2
      ? `<ellipse cx="50" cy="52" rx="${radius + 12}" ry="${(radius + 12) / 4}" fill="none" stroke="${planetColors.ring}" stroke-width="2.5"/>`
      : "";
  const shown = Math.min(stars, 8);
  const starDots = Array.from({ length: shown }, (_, index) => {
    const angle = (index / Math.max(shown, 1)) * Math.PI * 2 - Math.PI / 2;
    const x = (50 + Math.cos(angle) * 45).toFixed(1);
    const y = (50 + Math.sin(angle) * 45).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="2.4" fill="${cosmicColors.streakFlameCore}"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${glow}
<circle cx="50" cy="50" r="${radius}" fill="${planetColors.surface}" stroke="${planetColors.border}" stroke-width="2"/>
<circle cx="${50 - radius / 3}" cy="${50 - radius / 3}" r="${radius / 3}" fill="${planetColors.light}"/>
<circle cx="${50 + radius / 3}" cy="${50 + radius / 4}" r="${radius / 5}" fill="${planetColors.relief}"/>
${ring}${starDots}</svg>`;
}

export function Planet({ stage, stars, size }: { stage: number; stars: number; size: number }) {
  return <SvgWidget svg={planetSvg(stage, stars)} style={{ height: size, width: size }} />;
}

/** "🔥 5 dias" ou, sem sequência, um convite (nunca cobrança, 01-principios.md). */
export function streakText(days: number): string {
  if (days === 0) return "Comece sua sequência hoje";
  return days === 1 ? "🔥 1 dia de sequência" : `🔥 ${days} dias de sequência`;
}

export function starsText(stars: number): string {
  return stars === 1 ? "★ 1 estrela" : `★ ${stars} estrelas`;
}

/** Linha da próxima tarefa: um toque conclui; se já concluída pelo widget, um toque reabre. */
export function TaskRow({ task, compact = false }: { task: WidgetTask; compact?: boolean }) {
  const label = task.completed ? `Reabrir a tarefa ${task.title}` : `Concluir a tarefa ${task.title}`;
  return (
    <FlexWidget
      clickAction="TOGGLE_TASK"
      clickActionData={{ id: task.id }}
      accessibilityLabel={label}
      style={{
        width: "match_parent",
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: cosmicColors.card,
        borderRadius: widgetRadius.md,
        paddingHorizontal: widgetSpace.md,
        paddingVertical: compact ? widgetSpace.sm / 2 : widgetSpace.sm,
      }}
    >
      <TextWidget
        text={task.completed ? "✓" : "○"}
        style={{ color: task.completed ? cosmicColors.unlocked : cosmicColors.text, fontSize: widgetFont.body.fontSize }}
      />
      <FlexWidget style={{ flex: 1, flexDirection: "column", marginLeft: widgetSpace.sm }}>
        <TextWidget
          text={task.title}
          maxLines={1}
          truncate="END"
          style={{
            color: cosmicColors.text,
            fontSize: widgetFont.label.fontSize,
            fontFamily: widgetFont.label.fontFamily,
            fontWeight: widgetFont.label.fontWeight,
          }}
        />
        <Caption text={task.completed ? "Concluída · toque para reabrir" : task.when} />
      </FlexWidget>
    </FlexWidget>
  );
}

export function EmptyTasks() {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: TASKS_URI }}
      accessibilityLabel="Abrir tarefas"
      style={{ width: "match_parent", backgroundColor: cosmicColors.card, borderRadius: widgetRadius.md, padding: widgetSpace.sm }}
    >
      <TextWidget
        text="✨ Nada marcado por agora"
        style={{ color: cosmicColors.text, fontSize: widgetFont.label.fontSize, fontWeight: widgetFont.label.fontWeight }}
      />
      <Caption text="Aproveite o respiro ou planeje a próxima" />
    </FlexWidget>
  );
}

function phaseName(phase: string): string {
  return phase === "focus" ? "Em foco" : phase === "long-break" ? "Pausa longa" : "Pausa curta";
}

/** Texto e ação do Modo Foco no widget (sem contagem ao vivo: horário de término ou tempo restante). */
export function describeFocusForWidget(focus: WidgetFocus): {
  title: string;
  detail: string;
  button: string;
  clickAction: string;
  clickActionData?: Record<string, unknown>;
} {
  switch (focus.kind) {
    case "running":
      return { title: `${phaseName(focus.phase)} · até ${focus.endsAt}`, detail: focus.target, button: "⏸ Pausar", clickAction: "PAUSE_FOCUS" };
    case "paused":
      return { title: `⏸ Pausado · faltam ${focus.remainingMinutes} min`, detail: focus.target, button: "▶ Retomar", clickAction: "RESUME_FOCUS" };
    case "cycleDone":
      return {
        title: "✓ Ciclo concluído",
        detail: focus.target,
        button: "Abrir o foco",
        clickAction: "OPEN_URI",
        clickActionData: { uri: FOCUS_URI },
      };
    default:
      return {
        title: "Pronto para focar?",
        detail: "Escolha uma tarefa no app",
        button: "▶ Iniciar",
        clickAction: "OPEN_URI",
        clickActionData: { uri: FOCUS_URI },
      };
  }
}

export function FocusButton({ text, clickAction, clickActionData }: {
  text: string;
  clickAction: string;
  clickActionData?: Record<string, unknown>;
}) {
  return (
    <FlexWidget
      clickAction={clickAction}
      clickActionData={clickActionData}
      accessibilityLabel={text.replace(/^[^\p{L}]+/u, "")}
      style={{
        backgroundColor: cosmicColors.action,
        borderRadius: widgetRadius.md,
        paddingHorizontal: widgetSpace.md,
        paddingVertical: widgetSpace.sm,
      }}
    >
      <TextWidget
        text={text}
        style={{ color: cosmicColors.text, fontSize: widgetFont.label.fontSize, fontWeight: widgetFont.label.fontWeight }}
      />
    </FlexWidget>
  );
}

/** Barra de progresso com o número ao lado: o avanço não depende só da cor. */
export function ProgressBar({ progress }: { progress: number }) {
  const done = Math.max(0, Math.min(1, progress));
  return (
    <FlexWidget
      style={{ width: "match_parent", height: widgetSpace.sm, flexDirection: "row", backgroundColor: cosmicColors.track, borderRadius: widgetRadius.md }}
    >
      {done > 0 ? <FlexWidget style={{ flex: done, height: "match_parent", backgroundColor: cosmicColors.progress, borderRadius: widgetRadius.md }} /> : null}
      {done < 1 ? <FlexWidget style={{ flex: 1 - done, height: "match_parent" }} /> : null}
    </FlexWidget>
  );
}

export function AchievementBlock({ achievement }: { achievement: WidgetAchievement | null }) {
  if (!achievement) {
    return (
      <FlexWidget style={{ width: "match_parent", flexDirection: "column" }}>
        <TextWidget text="🏆 Conquistas em dia" style={{ color: cosmicColors.text, fontSize: widgetFont.label.fontSize }} />
        <Caption text="Novas aparecem conforme você estuda" />
      </FlexWidget>
    );
  }
  if (achievement.kind === "unlockedToday") {
    return (
      <FlexWidget style={{ width: "match_parent", flexDirection: "column" }}>
        <TextWidget
          text="🏆 Conquista alcançada hoje!"
          style={{ color: cosmicColors.unlocked, fontSize: widgetFont.label.fontSize, fontWeight: widgetFont.label.fontWeight }}
        />
        <TextWidget text={achievement.title} maxLines={1} truncate="END" style={{ color: cosmicColors.text, fontSize: widgetFont.label.fontSize }} />
      </FlexWidget>
    );
  }
  return (
    <FlexWidget style={{ width: "match_parent", flexDirection: "column", flexGap: widgetSpace.sm / 2 }}>
      <Caption text="Próxima conquista" />
      <TextWidget
        text={`🏅 ${achievement.title}`}
        maxLines={1}
        truncate="END"
        style={{ color: cosmicColors.text, fontSize: widgetFont.label.fontSize, fontWeight: widgetFont.label.fontWeight }}
      />
      <ProgressBar progress={achievement.progress} />
      <Caption text={`${achievement.current} de ${achievement.target}`} />
    </FlexWidget>
  );
}

export function ErrorNotice() {
  return (
    <FlexWidget clickAction="OPEN_APP" accessibilityLabel="Abrir o Orbity" style={{ width: "match_parent", flexDirection: "column" }}>
      <TextWidget text="Orbity" style={{ color: cosmicColors.text, fontSize: widgetFont.label.fontSize, fontWeight: widgetFont.label.fontWeight }} />
      <Caption text="Toque para abrir e atualizar" />
    </FlexWidget>
  );
}
