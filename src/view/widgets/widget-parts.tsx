"use no memo";
import { FlexWidget, OverlapWidget, SvgWidget, TextWidget } from "react-native-android-widget";

import { formatAchievementProgress } from "@/view/achievementsCopy";
import {
  accessibilityTokens,
  borderTokens,
  coinTokens,
  cosmicBorders,
  cosmicColors,
  planetColors,
  primitives,
  sizeTokens,
  themes,
} from "@/view/theme/tokens";
import type { WidgetAchievement, WidgetFocus, WidgetTask } from "@/viewmodel/orbityWidgetViewModel";

/**
 * Partes compartilhadas dos widgets da tela inicial (issue #282, ADR-0007), no desenho do preview aprovado
 * (artifact "Widgets do Orbity", Preview 3): blocos de card dentro da moldura, ícones em vetor, horário do
 * foco em destaque e alvos de toque de 48 dp. Só o tema cósmico, com os tokens de `tokens.ts`; todo estado
 * tem ícone e texto, nunca só cor (06-acessibilidade.md).
 */
const theme = themes.cosmic;
export const widgetSpace = theme.space;
export const widgetRadius = theme.radius;
export const widgetFont = theme.font;

const HALF_SPACE = widgetSpace.sm / 2;
const ICON_SIZE = coinTokens.size.text;
const TARGET = accessibilityTokens.target.minSize;
// Contorno do quadrado de concluir: 2 dp, como o anel de foco, para o controle se destacar do card.
const CHECK_BORDER = accessibilityTokens.focus.ringWidth;

export const FOCUS_URI = "orbity://focus-session";
export const COSMOS_URI = "orbity://cosmos";
export const ACHIEVEMENTS_URI = "orbity://achievements";
export const TASKS_URI = "orbity://tasks";

// ---------------------------------------------------------------- ícones

type IconName = "flame" | "star" | "timer" | "pause" | "play" | "check" | "trophy" | "list" | "sun";

const stroke = (d: string, color: string) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

function iconSvg(name: IconName, color: string): string {
  const body: Record<IconName, string> = {
    flame: `<path fill="${cosmicColors.streakFlame}" d="M12 2c1 3.5 5 5.6 5 10.2A5 5 0 0 1 12 17a5 5 0 0 1-5-4.8c0-2.2 1.2-3.7 2.4-4.8.2 1.8 1 2.8 2 3.2C11 8 11.4 5 12 2zM12 22a6 6 0 0 1-6-5.5 6.5 6.5 0 0 0 12 0A6 6 0 0 1 12 22z"/>`,
    star: `<path fill="${cosmicColors.streakFlame}" d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>`,
    timer: `<circle cx="12" cy="13" r="8" fill="none" stroke="${color}" stroke-width="2"/>${stroke("M12 9v4l3 2M9 2h6", color)}`,
    pause: `<rect x="6" y="5" width="4" height="14" rx="1" fill="${color}"/><rect x="14" y="5" width="4" height="14" rx="1" fill="${color}"/>`,
    play: `<path d="M8 5l11 7-11 7z" fill="${color}"/>`,
    check: stroke("M5 12.5l4.5 4.5L19 7.5", color),
    trophy: stroke("M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8", color),
    list: stroke("M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1", color),
    sun: `<circle cx="12" cy="12" r="4" fill="none" stroke="${color}" stroke-width="2"/>${stroke("M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2", color)}`,
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body[name]}</svg>`;
}

/** Ícone decorativo: o significado sempre está no texto ao lado. */
export function Icon({ name, color = cosmicColors.text }: { name: IconName; color?: string }) {
  return <SvgWidget svg={iconSvg(name, color)} style={{ height: ICON_SIZE, width: ICON_SIZE }} />;
}

// ---------------------------------------------------------------- moldura, blocos e textos

/** Moldura de todo widget: fundo do tema, contorno sutil e os cantos da folha. */
export function WidgetFrame({ children, clickAction, clickActionData, accessibilityLabel }: {
  children: unknown;
  clickAction?: string;
  clickActionData?: Record<string, unknown>;
  accessibilityLabel?: string;
}) {
  return (
    <FlexWidget
      clickAction={clickAction}
      clickActionData={clickActionData}
      accessibilityLabel={accessibilityLabel}
      style={{
        height: "match_parent",
        width: "match_parent",
        flexDirection: "column",
        flexGap: widgetSpace.sm,
        backgroundColor: cosmicColors.background,
        borderColor: cosmicBorders.card,
        borderWidth: borderTokens.widthThin,
        borderRadius: widgetRadius.sheet,
        padding: widgetSpace.sm,
      }}
    >
      {children}
    </FlexWidget>
  );
}

type BlockProps = {
  children: unknown;
  /** Ocupa o espaço que sobrar na moldura (na direção da moldura). */
  grow?: boolean;
  direction?: "row" | "column";
  center?: boolean;
  clickAction?: string;
  clickActionData?: Record<string, unknown>;
  accessibilityLabel?: string;
};

/** Bloco com a superfície de card, como os cards do app. */
export function Block({ children, grow, direction = "column", center, clickAction, clickActionData, accessibilityLabel }: BlockProps) {
  return (
    <FlexWidget
      clickAction={clickAction}
      clickActionData={clickActionData}
      accessibilityLabel={accessibilityLabel}
      style={{
        width: "match_parent",
        ...(grow ? { flex: 1 } : {}),
        flexDirection: direction,
        alignItems: center || direction === "row" ? "center" : "flex-start",
        justifyContent: "center",
        flexGap: direction === "row" ? widgetSpace.sm : HALF_SPACE,
        backgroundColor: cosmicColors.card,
        borderColor: cosmicBorders.card,
        borderWidth: borderTokens.widthThin,
        borderRadius: widgetRadius.lg,
        paddingHorizontal: widgetSpace.sm + HALF_SPACE / 2,
        paddingVertical: widgetSpace.sm,
      }}
    >
      {children}
    </FlexWidget>
  );
}

type HexColor = `#${string}`;
type TextProps = { text: string; color?: HexColor; align?: "left" | "center" };

/** Título de bloco (16, semibold). */
export function Title({ text, color = cosmicColors.text, align }: TextProps) {
  const font = widgetFont["card-title"];
  return (
    <TextWidget
      text={text}
      maxLines={1}
      truncate="END"
      style={{ color, fontSize: font.fontSize, fontFamily: font.fontFamily, fontWeight: font.fontWeight, textAlign: align }}
    />
  );
}

/** Texto de apoio (14, cor secundária). */
export function Muted({ text, color = cosmicColors.muted, align }: TextProps) {
  const font = widgetFont["body-sm"];
  return (
    <TextWidget
      text={text}
      maxLines={1}
      truncate="END"
      style={{ color, fontSize: font.fontSize, fontFamily: font.fontFamily, textAlign: align }}
    />
  );
}

/** Rótulo de destaque (14, médio), como o "Próxima · Hoje" e o "+2 tarefas". */
export function Accent({ text, color = cosmicColors.focus }: TextProps) {
  const font = widgetFont.label;
  return (
    <TextWidget
      text={text}
      maxLines={1}
      truncate="END"
      style={{ color, fontSize: font.fontSize, fontFamily: font.fontFamily, fontWeight: font.fontWeight }}
    />
  );
}

/** Número grande do foco ("até 21:35", "12 min"). */
export function BigNumber({ text }: { text: string }) {
  const font = widgetFont.title;
  return (
    <TextWidget
      text={text}
      maxLines={1}
      truncate="END"
      style={{ color: cosmicColors.text, fontSize: font.fontSize, fontFamily: font.fontFamily, fontWeight: font.fontWeight }}
    />
  );
}

/** Ícone e texto na mesma linha. */
export function IconLine({ icon, iconColor, children, center }: { icon: IconName; iconColor?: string; children: unknown; center?: boolean }) {
  return (
    <FlexWidget style={{ flexDirection: "row", alignItems: "center", justifyContent: center ? "center" : "flex-start", flexGap: HALF_SPACE }}>
      <Icon name={icon} color={iconColor} />
      {children}
    </FlexWidget>
  );
}

// ---------------------------------------------------------------- planeta

/** Gerador determinístico: as estrelas ficam no mesmo lugar a cada redesenho. */
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

// Brilho atrás do planeta por estágio do ciclo de foco (RN-0006: 0 fora de sessão, 1 a 4 durante).
const GLOW_BY_STAGE = [0, 0.25, 0.4, 0.55, 0.75];
const MAX_DRAWN_STARS = 14;

// Geometria do símbolo do Orbity (design-system/images/brand/orbity-symbol.svg), sem a escala do ícone.
const SYMBOL_CENTER = 512;
const SPHERE_RADIUS = 268;
// Raio do vão que esconde a parte de trás do anel atrás da esfera.
const SPHERE_GAP = 295;
const RING_FRONT = "M452 0A452 134 0 0 1 -452 0L-386 0A386 84 0 0 0 386 0Z";
const RING_FULL = "M452 0A452 134 0 1 0 -452 0A452 134 0 1 0 452 0ZM386 0A386 84 0 1 1 -386 0A386 84 0 1 1 386 0Z";
const RING_TRANSFORM = `translate(${SYMBOL_CENTER} ${SYMBOL_CENTER}) rotate(-25)`;

/**
 * O planeta dos widgets é o símbolo do Orbity, com as cores do planeta nos tokens. Atrás dele, um brilho
 * que cresce com o estágio do ciclo de foco; em volta, as estrelas do estudante (no máximo 14 desenhadas;
 * o número exato aparece em texto). O vão entre o anel e a esfera, transparente no ícone, é pintado na cor
 * do card onde o planeta fica (`backdrop`). Decorativo.
 */
export function planetSvg(stage: number, stars: number, backdrop: string = cosmicColors.card): string {
  const c = SYMBOL_CENTER;
  const step = Math.max(0, Math.min(4, stage));
  const random = seeded(11);
  const starDots = Array.from({ length: Math.min(stars, MAX_DRAWN_STARS) }, () => {
    const angle = random() * Math.PI * 2;
    const distance = SPHERE_RADIUS * 1.25 + random() * 150;
    const x = (c + Math.cos(angle) * distance).toFixed(0);
    const y = (c + Math.sin(angle) * distance * 0.85).toFixed(0);
    return `<circle cx="${x}" cy="${y}" r="${(10 + random() * 12).toFixed(0)}" fill="${cosmicColors.streakFlameCore}"/>`;
  }).join("");
  const glow =
    step > 0
      ? `<circle cx="${c}" cy="${c}" r="${SPHERE_RADIUS * 1.45}" fill="${planetColors.glow}" fill-opacity="${GLOW_BY_STAGE[step]}"/>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="32 32 960 960">
<defs>
<radialGradient id="sphere" gradientUnits="userSpaceOnUse" cx="430" cy="400" r="430" fx="390" fy="350">
<stop offset="0" stop-color="${planetColors.highlight}"/><stop offset="0.22" stop-color="${planetColors.light}"/><stop offset="0.48" stop-color="${planetColors.surface}"/><stop offset="0.74" stop-color="${planetColors.shadow}"/><stop offset="1" stop-color="${planetColors.night}"/>
</radialGradient>
<linearGradient id="rim" gradientUnits="userSpaceOnUse" x1="330" y1="300" x2="700" y2="740">
<stop offset="0" stop-color="${planetColors.highlight}"/><stop offset="0.45" stop-color="${planetColors.light}"/><stop offset="0.8" stop-color="${primitives["blue-600"]}"/>
</linearGradient>
<linearGradient id="ring" gradientUnits="userSpaceOnUse" x1="-452" y1="0" x2="452" y2="0">
<stop offset="0" stop-color="${planetColors.ring}"/><stop offset="0.55" stop-color="${planetColors.ring}"/><stop offset="1" stop-color="${planetColors.ringHighlight}"/>
</linearGradient>
</defs>
${glow}${starDots}
<path transform="${RING_TRANSFORM}" d="${RING_FULL}" fill="url(#ring)" fill-rule="evenodd"/>
<circle cx="${c}" cy="${c}" r="${SPHERE_GAP}" fill="${backdrop}"/>
<circle cx="${c}" cy="${c}" r="${SPHERE_RADIUS}" fill="url(#sphere)" stroke="url(#rim)" stroke-width="18"/>
<path transform="${RING_TRANSFORM}" d="${RING_FRONT}" fill="${backdrop}" stroke="${backdrop}" stroke-width="36" stroke-linejoin="round"/>
<path transform="${RING_TRANSFORM}" d="${RING_FRONT}" fill="url(#ring)"/>
</svg>`;
}

export function Planet({ stage, stars, size }: { stage: number; stars: number; size: number }) {
  return <SvgWidget svg={planetSvg(stage, stars)} style={{ height: size, width: size }} />;
}

// ---------------------------------------------------------------- textos

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/** "12 dias" ou, sem sequência, um convite (nunca cobrança, 01-principios.md). */
export function streakText(days: number): string {
  return days === 0 ? "Comece hoje" : `${days} ${plural(days, "dia", "dias")}`;
}

export function starsText(stars: number): string {
  return `${stars} ${plural(stars, "estrela", "estrelas")}`;
}

// ---------------------------------------------------------------- tarefas

/** Quadrado de concluir (48 dp): um toque conclui; se a tarefa foi concluída pelo widget, reabre. */
function CheckBox({ task }: { task: WidgetTask }) {
  return (
    <FlexWidget
      clickAction="TOGGLE_TASK"
      clickActionData={{ id: task.id }}
      accessibilityLabel={task.completed ? `Reabrir a tarefa ${task.title}` : `Concluir a tarefa ${task.title}`}
      style={{
        height: TARGET,
        width: TARGET,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: widgetRadius.md,
        borderWidth: CHECK_BORDER,
        borderColor: task.completed ? cosmicColors.action : cosmicColors.borderControl,
        backgroundColor: task.completed ? cosmicColors.action : cosmicColors.card,
      }}
    >
      {task.completed ? <Icon name="check" /> : <FlexWidget style={{ height: ICON_SIZE, width: ICON_SIZE }} />}
    </FlexWidget>
  );
}

// Selo de concluída sobre o planeta: o ✓ marca o estado além da cor (06-acessibilidade.md).
const DONE_BADGE = ICON_SIZE + HALF_SPACE / 2;

/**
 * O planeta como botão de concluir (widget de Tarefas): um toque conclui; se a tarefa foi concluída pelo
 * widget, reabre. Concluída, ganha um selo com ✓ no canto.
 */
function PlanetCheck({ task }: { task: WidgetTask }) {
  return (
    <FlexWidget
      clickAction="TOGGLE_TASK"
      clickActionData={{ id: task.id }}
      accessibilityLabel={task.completed ? `Reabrir a tarefa ${task.title}` : `Concluir a tarefa ${task.title}`}
      style={{ height: TARGET, width: TARGET }}
    >
      <OverlapWidget style={{ height: TARGET, width: TARGET }}>
        <Planet stage={0} stars={0} size={TARGET} />
        {task.completed ? (
          <FlexWidget style={{ height: TARGET, width: TARGET, alignItems: "flex-end", justifyContent: "flex-end" }}>
            <FlexWidget
              style={{
                height: DONE_BADGE,
                width: DONE_BADGE,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: DONE_BADGE / 2,
                borderWidth: CHECK_BORDER,
                borderColor: cosmicColors.card,
                backgroundColor: cosmicColors.action,
              }}
            >
              <Icon name="check" />
            </FlexWidget>
          </FlexWidget>
        ) : null}
      </OverlapWidget>
    </FlexWidget>
  );
}

/**
 * A próxima tarefa em destaque: o controle de concluir à esquerda (quadrado ou, no widget de Tarefas, o
 * planeta) e, ao tocar no texto, abre Tarefas.
 */
export function NextTaskBlock({ task, control = "check" }: { task: WidgetTask; control?: "check" | "planet" }) {
  return (
    <Block direction="row">
      {control === "planet" ? <PlanetCheck task={task} /> : <CheckBox task={task} />}
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: TASKS_URI }}
        accessibilityLabel={`Abrir tarefas. Próxima: ${task.title}`}
        style={{ flex: 1, flexDirection: "column" }}
      >
        <Accent text={task.completed ? "Concluída · toque para reabrir" : `Próxima · ${task.when}`} />
        <Title text={task.title} color={task.completed ? cosmicColors.muted : cosmicColors.text} />
      </FlexWidget>
    </Block>
  );
}

/** Tarefa seguinte, mais discreta: tocar abre Tarefas. */
export function FollowingTaskRow({ task }: { task: WidgetTask }) {
  const font = widgetFont["body-sm"];
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: TASKS_URI }}
      accessibilityLabel={`Abrir tarefas. Depois: ${task.title}, ${task.when}`}
      style={{ width: "match_parent", height: TARGET, flexDirection: "row", alignItems: "center", flexGap: widgetSpace.sm, paddingHorizontal: HALF_SPACE }}
    >
      <Accent text={task.when} color={cosmicColors.muted} />
      <FlexWidget style={{ flex: 1 }}>
        <TextWidget text={task.title} maxLines={1} truncate="END" style={{ color: cosmicColors.text, fontSize: font.fontSize, fontFamily: font.fontFamily }} />
      </FlexWidget>
    </FlexWidget>
  );
}

export function EmptyTasks() {
  return (
    <Block direction="row" clickAction="OPEN_URI" clickActionData={{ uri: TASKS_URI }} accessibilityLabel="Abrir tarefas">
      <Icon name="sun" />
      <FlexWidget style={{ flex: 1, flexDirection: "column" }}>
        <Title text="Nada marcado por enquanto" />
        <Muted text="Aproveite o tempo livre ou planeje a próxima." />
      </FlexWidget>
    </Block>
  );
}

// ---------------------------------------------------------------- foco

function phaseName(phase: string): string {
  return phase === "focus" ? "Em foco" : phase === "long-break" ? "Pausa longa" : "Pausa curta";
}

type FocusView = {
  icon: IconName | null;
  label: string;
  main: string | null;
  detail: string;
  button: { text: string; icon: IconName; clickAction: string; clickActionData?: Record<string, unknown> } | null;
};

/** Texto e ação do Modo Foco no widget (sem contagem ao vivo: horário de término ou tempo restante). */
export function describeFocusForWidget(focus: WidgetFocus): FocusView {
  switch (focus.kind) {
    case "running":
      return {
        icon: "timer",
        label: phaseName(focus.phase),
        main: `até ${focus.endsAt}`,
        detail: focus.target,
        button: { text: "Pausar", icon: "pause", clickAction: "PAUSE_FOCUS" },
      };
    case "paused":
      return {
        icon: "pause",
        label: "Pausado",
        main: `${focus.remainingMinutes} min`,
        detail: `restantes · ${focus.target}`,
        button: { text: "Retomar", icon: "play", clickAction: "RESUME_FOCUS" },
      };
    case "cycleDone":
      return { icon: "check", label: "Ciclo concluído", main: "Bom trabalho!", detail: "Abra para seguir para a pausa", button: null };
    default:
      return {
        icon: null,
        label: "Modo Foco",
        main: null,
        detail: "Seu planeta cresce enquanto você foca.",
        button: { text: "Iniciar", icon: "play", clickAction: "OPEN_URI", clickActionData: { uri: FOCUS_URI } },
      };
  }
}

function FocusButton({ button }: { button: NonNullable<FocusView["button"]> }) {
  const font = widgetFont["card-title"];
  return (
    <FlexWidget
      clickAction={button.clickAction}
      clickActionData={button.clickActionData}
      accessibilityLabel={`${button.text} o foco`}
      style={{
        height: TARGET,
        flexDirection: "row",
        alignItems: "center",
        flexGap: HALF_SPACE,
        backgroundColor: cosmicColors.action,
        borderRadius: widgetRadius.md,
        paddingHorizontal: widgetSpace.sm + HALF_SPACE,
      }}
    >
      <Icon name={button.icon} />
      <TextWidget
        text={button.text}
        style={{ color: cosmicColors.text, fontSize: widgetFont.label.fontSize, fontFamily: font.fontFamily, fontWeight: font.fontWeight }}
      />
    </FlexWidget>
  );
}

/** Bloco do Modo Foco: planeta e estado abrem o foco; o botão age sem abrir o app. */
export function FocusBlock({ focus, planetStage, planetSize, grow }: { focus: WidgetFocus; planetStage: number; planetSize: number; grow?: boolean }) {
  const view = describeFocusForWidget(focus);
  return (
    <Block direction="row" grow={grow}>
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: FOCUS_URI }}
        accessibilityLabel={`Abrir o Modo Foco. ${view.label}${view.main ? `, ${view.main}` : ""}`}
        style={{ flex: 1, flexDirection: "row", alignItems: "center", flexGap: widgetSpace.sm }}
      >
        <Planet stage={planetStage} stars={0} size={planetSize} />
        <FlexWidget style={{ flex: 1, flexDirection: "column" }}>
          {view.icon ? (
            <IconLine icon={view.icon}>
              <Title text={view.label} />
            </IconLine>
          ) : (
            <Title text={view.label} />
          )}
          {view.main ? <BigNumber text={view.main} /> : null}
          <Muted text={view.detail} />
        </FlexWidget>
      </FlexWidget>
      {view.button ? <FocusButton button={view.button} /> : null}
    </Block>
  );
}

// ---------------------------------------------------------------- cosmos e conquistas

/** Sequência e estrelas, com chama e estrela desenhadas. */
export function StreakAndStars({ streakDays, stars, center }: { streakDays: number; stars: number; center?: boolean }) {
  const align = center ? "center" : "left";
  return (
    <FlexWidget style={{ flexDirection: "column", alignItems: center ? "center" : "flex-start", flexGap: HALF_SPACE }}>
      <IconLine icon="flame" center={center}>
        <Title text={streakText(streakDays)} align={align} />
      </IconLine>
      <IconLine icon="star" center={center}>
        <Muted text={starsText(stars)} align={align} />
      </IconLine>
    </FlexWidget>
  );
}

/** Barra de progresso; o número fica em texto embaixo, o avanço não depende só da cor. */
export function ProgressBar({ progress }: { progress: number }) {
  const done = Math.max(0, Math.min(1, progress));
  return (
    <FlexWidget
      style={{ width: "match_parent", height: sizeTokens.achievementProgressHeight, flexDirection: "row", backgroundColor: cosmicColors.track, borderRadius: HALF_SPACE }}
    >
      {done > 0 ? <FlexWidget style={{ flex: done, height: "match_parent", backgroundColor: cosmicColors.progress, borderRadius: HALF_SPACE }} /> : null}
      {done < 1 ? <FlexWidget style={{ flex: 1 - done, height: "match_parent" }} /> : null}
    </FlexWidget>
  );
}

/** Conteúdo do bloco de conquista: a próxima com progresso, a alcançada hoje ou nenhuma pendente. */
function AchievementColumn({ children }: { children: unknown }) {
  return <FlexWidget style={{ width: "match_parent", flexDirection: "column", flexGap: HALF_SPACE }}>{children}</FlexWidget>;
}

export function AchievementContent({ achievement }: { achievement: WidgetAchievement | null }) {
  if (!achievement) {
    return (
      <AchievementColumn>
        <IconLine icon="trophy">
          <Title text="Conquistas em dia" />
        </IconLine>
        <Muted text="Novas aparecem conforme você estuda" />
      </AchievementColumn>
    );
  }
  if (achievement.kind === "unlockedToday") {
    return (
      <AchievementColumn>
        <IconLine icon="trophy" iconColor={cosmicColors.unlocked}>
          <Title text="Alcançada hoje!" color={cosmicColors.unlocked} />
        </IconLine>
        <Title text={achievement.title} />
        <Muted text="Veja a recompensa" />
      </AchievementColumn>
    );
  }
  return (
    <AchievementColumn>
      <IconLine icon="trophy" iconColor={cosmicColors.muted}>
        <Muted text="Próxima conquista" />
      </IconLine>
      <Title text={achievement.title} />
      <ProgressBar progress={achievement.progress} />
      <Muted text={formatAchievementProgress(achievement.metric, achievement.current, achievement.target)} />
    </AchievementColumn>
  );
}

export function ErrorNotice() {
  return (
    <Block grow clickAction="OPEN_APP" accessibilityLabel="Abrir o Orbity">
      <Title text="Orbity" />
      <Muted text="Toque para abrir e atualizar" />
    </Block>
  );
}
