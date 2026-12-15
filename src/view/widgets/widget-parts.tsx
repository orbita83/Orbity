"use no memo";
import { FlexWidget, OverlapWidget, SvgWidget, TextWidget } from "react-native-android-widget";

import { formatAchievementProgress } from "@/view/achievementsCopy";
import { formatStardustBalance } from "@/view/stardustCopy";
import {
  accessibilityTokens,
  borderTokens,
  coinTokens,
  cosmicBorders,
  cosmicColors,
  cosmicGradients,
  orbitBackgroundTokens,
  planetColors,
  primitives,
  sizeTokens,
  themes,
} from "@/view/theme/tokens";
import type {
  OrbityWidgetAction,
  OrbityWidgetSnapshot,
  WidgetAchievement,
  WidgetFocus,
  WidgetTask,
} from "@/viewmodel/orbityWidgetViewModel";

/**
 * Partes compartilhadas dos widgets da tela inicial (issue #282, ADR-0007). Só o tema cósmico, com os
 * tokens de `tokens.ts`. Regras do desenho (09-fundamentos-ihc.md):
 *
 * - **Um alvo grande por área.** O widget inteiro (ou cada bloco, no Completo) abre a seção que mostra; só
 *   as ações que não abrem o app (concluir, pausar, retomar) são alvos próprios, de 48 dp (MOB-2).
 * - **O cabeçalho diz para onde o toque leva** ("Tarefas ›"), com o nome da seção no app (SHN-1).
 * - **Nada depende só de cor.** Todo estado tem ícone e texto (06-acessibilidade.md); os rótulos acessíveis
 *   começam pelo texto visível (ACE-6).
 * - **O texto cresce com a fonte do sistema.** Nenhum contêiner com texto tem altura fixa; os 48 dp do
 *   botão vêm do preenchimento (ACE-3).
 */
const theme = themes.cosmic;
export const widgetSpace = theme.space;
export const widgetRadius = theme.radius;
export const widgetFont = theme.font;

const HALF_SPACE = widgetSpace.sm / 2;
const ICON_SIZE = coinTokens.size.text;
const SMALL_ICON = ICON_SIZE - HALF_SPACE;
const TARGET = accessibilityTokens.target.minSize;
// Contorno do círculo de concluir: 2 dp, como o anel de foco, para o controle se destacar do card.
const RING = accessibilityTokens.focus.ringWidth;
const CHECK_SIZE = ICON_SIZE + widgetSpace.sm;
export const FRAME_PADDING = widgetSpace.sm + HALF_SPACE;

export const FOCUS_URI = "orbity://focus-session";
export const COSMOS_URI = "orbity://cosmos";
export const ACHIEVEMENTS_URI = "orbity://achievements";
export const TASKS_URI = "orbity://tasks";

type Font = (typeof widgetFont)[keyof typeof widgetFont];
type HexColor = `#${string}`;

/** Preenchimento vertical que leva uma linha de texto a 48 dp sem fixar a altura (ACE-3). */
const targetPadding = (font: Font) => Math.max(HALF_SPACE, (TARGET - font.lineHeight) / 2);

// ---------------------------------------------------------------- ícones

type IconName =
  | "flame"
  | "star"
  | "timer"
  | "pause"
  | "play"
  | "check"
  | "trophy"
  | "list"
  | "sun"
  | "chevron"
  | "open"
  | "orbit"
  | "error";

const stroke = (d: string, color: string) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

function iconSvg(name: IconName, color: string): string {
  const body: Record<IconName, string> = {
    flame: `<path fill="${cosmicColors.streakFlame}" d="M12 2c1 3.5 5 5.6 5 10.2A5 5 0 0 1 12 17a5 5 0 0 1-5-4.8c0-2.2 1.2-3.7 2.4-4.8.2 1.8 1 2.8 2 3.2C11 8 11.4 5 12 2zM12 22a6 6 0 0 1-6-5.5 6.5 6.5 0 0 0 12 0A6 6 0 0 1 12 22z"/>`,
    star: `<path fill="${color}" d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>`,
    timer: `<circle cx="12" cy="13" r="8" fill="none" stroke="${color}" stroke-width="2"/>${stroke("M12 9v4l3 2M9 2h6", color)}`,
    pause: `<rect x="6" y="5" width="4" height="14" rx="1" fill="${color}"/><rect x="14" y="5" width="4" height="14" rx="1" fill="${color}"/>`,
    play: `<path d="M8 5l11 7-11 7z" fill="${color}"/>`,
    check: stroke("M5 12.5l4.5 4.5L19 7.5", color),
    trophy: stroke("M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8", color),
    list: stroke("M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1", color),
    sun: `<circle cx="12" cy="12" r="4" fill="none" stroke="${color}" stroke-width="2"/>${stroke("M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2", color)}`,
    chevron: stroke("M9 6l6 6-6 6", color),
    open: stroke("M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5", color),
    orbit: `<circle cx="12" cy="12" r="5" fill="${color}"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="${color}" stroke-width="2" transform="rotate(-25 12 12)"/>`,
    error: `<circle cx="12" cy="12" r="10" fill="${color}"/>${stroke("M12 7v6", cosmicColors.background)}<circle cx="12" cy="16.5" r="1.3" fill="${cosmicColors.background}"/>`,
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body[name]}</svg>`;
}

/** Ícone decorativo: o significado sempre está no texto ao lado. */
export function Icon({ name, color = cosmicColors.text, size = ICON_SIZE }: { name: IconName; color?: string; size?: number }) {
  return <SvgWidget svg={iconSvg(name, color)} style={{ height: size, width: size }} />;
}

/** Moeda da poeira estelar, o mesmo desenho do `CoinIcon` do app (ODS 1.4). Decorativa. */
export function coinSvg(): string {
  const glyph = coinTokens.glyphRatio * 24;
  const offset = (24 - glyph) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
<defs><radialGradient id="coin" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${coinTokens.light}"/><stop offset="0.55" stop-color="${coinTokens.base}"/><stop offset="1" stop-color="${coinTokens.dark}"/></radialGradient></defs>
<circle cx="12" cy="12" r="11.5" fill="url(#coin)" stroke="${coinTokens.light}" stroke-width="1"/>
<path transform="translate(${offset} ${offset}) scale(${glyph / 24})" fill="${coinTokens.glyph}" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
</svg>`;
}

function Coin() {
  return <SvgWidget svg={coinSvg()} style={{ height: ICON_SIZE, width: ICON_SIZE }} />;
}

// ---------------------------------------------------------------- textos

type TextProps = { text: string; color?: HexColor; align?: "left" | "center"; maxLines?: number };

function Text({ text, font, color = cosmicColors.text, align, maxLines = 1 }: TextProps & { font: Font }) {
  return (
    <TextWidget
      text={text}
      maxLines={maxLines}
      truncate="END"
      style={{ color, fontSize: font.fontSize, fontFamily: font.fontFamily, fontWeight: font.fontWeight, textAlign: align }}
    />
  );
}

/** Título de bloco (16, semibold). */
export const Title = (props: TextProps) => <Text font={widgetFont["card-title"]} {...props} />;
/** Texto de apoio (14, cor secundária). */
export const Muted = (props: TextProps) => <Text font={widgetFont["body-sm"]} color={cosmicColors.muted} {...props} />;
/** Rótulo de destaque (14, médio), como o "Hoje, 15:00". */
export const Accent = (props: TextProps) => <Text font={widgetFont.label} color={cosmicColors.focus} {...props} />;
/** Número grande do foco ("até 21:35", "12 min"). */
export const BigNumber = (props: TextProps) => <Text font={widgetFont.title} {...props} />;

/** Ícone e texto na mesma linha. */
export function IconLine({ icon, iconColor, children, center }: { icon: IconName; iconColor?: string; children: unknown; center?: boolean }) {
  return (
    <FlexWidget style={{ flexDirection: "row", alignItems: "center", justifyContent: center ? "center" : "flex-start", flexGap: HALF_SPACE }}>
      <Icon name={icon} color={iconColor} />
      {children}
    </FlexWidget>
  );
}

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/** "12 dias" ou, sem sequência, um convite (nunca cobrança, 01-principios.md). */
export function streakText(days: number): string {
  return days === 0 ? "Comece hoje" : `${days} ${plural(days, "dia", "dias")}`;
}

type Constellation = OrbityWidgetSnapshot["constellation"];

/** Como a Início mostra a constelação em andamento: "Lyra 3/5". */
export const constellationText = ({ name, lit, total }: Constellation) => `${name} ${lit}/${total}`;
export const constellationLabel = ({ name, lit, total }: Constellation) => `${name}: ${lit} de ${total} estrelas acesas`;

// ---------------------------------------------------------------- moldura, cabeçalho e blocos

// Canto com o brilho e as órbitas do fundo das telas (OrbitBackground, #373), em escala de widget.
const CORNER = { width: 168, height: 120 };

/** Decoração do canto de cima: brilho de `color.action` e três órbitas finas. Decorativa e estática. */
export function cornerSvg(): string {
  const { width: w, height: h } = CORNER;
  const o = orbitBackgroundTokens;
  const line = borderTokens.widthThin;
  const r = widgetRadius.sheet - line;
  const ellipse = (rx: number, ry: number, color: string, extra = "") =>
    `<ellipse cx="${w}" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="${color}" stroke-width="${line}" ${extra}/>`;
  // `width` e `height` explícitos: sem eles a biblioteca desenha o SVG num quadrado e o reduz para caber,
  // e o canto fica menor e afastado da borda (visto no A06).
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="${w}" cy="0" r="${w}"><stop offset="0" stop-color="${o.glow}" stop-opacity="${o.glowOpacity}"/><stop offset="0.7" stop-color="${o.glow}" stop-opacity="0"/></radialGradient>
<clipPath id="corner"><rect x="${-r}" y="${line}" width="${w - line + r}" height="${h + r}" rx="${r}"/></clipPath>
</defs>
<g clip-path="url(#corner)">
<rect width="${w}" height="${h}" fill="url(#glow)"/>
<g transform="rotate(-18 ${w} 0)">
${ellipse(w * 0.95, h * 0.62, o.lineOuter)}
${ellipse(w * 0.68, h * 0.44, o.lineMiddle)}
${ellipse(w * 0.42, h * 0.27, o.lineInner, `stroke-opacity="${o.lineInnerOpacity}" stroke-dasharray="${o.lineInnerDash}"`)}
</g>
<circle cx="${w * 0.38}" cy="${h * 0.42}" r="${HALF_SPACE - 1}" fill="${o.planet}" fill-opacity="${o.bodyOpacity}"/>
</g>
</svg>`;
}

type ClickProps = { clickAction?: string; clickActionData?: Record<string, unknown>; accessibilityLabel?: string };

/**
 * Moldura de todo widget: o fundo das telas do app (`color.surface`) com o canto de órbitas. O toque na moldura abre
 * a seção do widget (o maior alvo possível); controles dentro dela têm alvo próprio.
 */
export function WidgetFrame({ children, clickAction, clickActionData, accessibilityLabel }: ClickProps & { children: unknown }) {
  return (
    <FlexWidget
      clickAction={clickAction}
      clickActionData={clickActionData}
      accessibilityLabel={accessibilityLabel}
      style={{
        height: "match_parent",
        width: "match_parent",
        backgroundColor: cosmicColors.background,
        borderColor: cosmicBorders.sheet,
        borderWidth: borderTokens.widthThin,
        borderRadius: widgetRadius.sheet,
      }}
    >
      <OverlapWidget style={{ height: "match_parent", width: "match_parent" }}>
        <FlexWidget style={{ height: "match_parent", width: "match_parent", alignItems: "flex-end" }}>
          <SvgWidget svg={cornerSvg()} style={{ width: CORNER.width, height: CORNER.height }} />
        </FlexWidget>
        <FlexWidget style={{ height: "match_parent", width: "match_parent", flexDirection: "column", flexGap: widgetSpace.sm, padding: FRAME_PADDING }}>
          {children}
        </FlexWidget>
      </OverlapWidget>
    </FlexWidget>
  );
}

/**
 * Cabeçalho do widget: ícone e nome da seção, com a seta que diz que o toque abre essa seção, e um resumo
 * opcional à direita. Não é alvo próprio: faz parte do alvo da moldura.
 */
export function WidgetHeader({ icon, title, trailing }: { icon: IconName; title: string; trailing?: unknown }) {
  return (
    <FlexWidget style={{ width: "match_parent", flexDirection: "row", alignItems: "center", flexGap: HALF_SPACE }}>
      <Icon name={icon} color={cosmicColors.iconAccent} />
      <Text text={title} font={widgetFont.label} color={cosmicColors.muted} />
      <Icon name="chevron" color={cosmicColors.muted} size={SMALL_ICON} />
      <FlexWidget style={{ flex: 1 }} />
      {trailing ?? null}
    </FlexWidget>
  );
}

type BlockProps = ClickProps & {
  children: unknown;
  /** Ocupa o espaço que sobrar na moldura (na direção da moldura). */
  grow?: boolean;
  direction?: "row" | "column";
  center?: boolean;
  /** `focus` usa o gradiente do card do Modo Foco da Início (`cosmicGradients.focusCard`). */
  tone?: "card" | "focus";
};

/** Bloco com a superfície de card, como os cards do app. */
export function Block({ children, grow, direction = "column", center, tone = "card", clickAction, clickActionData, accessibilityLabel }: BlockProps) {
  const [from, to] = tone === "focus" ? cosmicGradients.focusCard : cosmicGradients.card;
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
        backgroundGradient: { from, to, orientation: tone === "focus" ? "TL_BR" : "TOP_BOTTOM" },
        borderColor: cosmicBorders.card,
        borderWidth: borderTokens.widthThin,
        borderRadius: widgetRadius.lg,
        paddingHorizontal: widgetSpace.sm + HALF_SPACE,
        paddingVertical: widgetSpace.sm,
      }}
    >
      {children}
    </FlexWidget>
  );
}

// ---------------------------------------------------------------- avisos

const FAILURE_TEXT: Record<OrbityWidgetAction, string> = {
  TOGGLE_TASK: "Não deu para salvar a tarefa",
  PAUSE_FOCUS: "Não deu para pausar",
  RESUME_FOCUS: "Não deu para retomar",
};
const FAILURE_HINT = "Toque para abrir e tentar de novo";

/**
 * Aviso de que a ação tocada não deu certo (NIE-9): ícone `error` e texto em `color.on-surface`, com a saída
 * (abrir o app, onde a ação tem nova tentativa). Fica no lugar do cabeçalho.
 */
export function ActionFailedNotice({ action }: { action: OrbityWidgetAction }) {
  return (
    <FlexWidget style={{ width: "match_parent", flexDirection: "row", alignItems: "center", flexGap: widgetSpace.sm }}>
      <Icon name="error" color={theme.color.error} />
      <FlexWidget style={{ flex: 1, flexDirection: "column" }}>
        <Text text={FAILURE_TEXT[action]} font={widgetFont.label} />
        <Muted text={FAILURE_HINT} />
      </FlexWidget>
    </FlexWidget>
  );
}

export const failureLabel = (action: OrbityWidgetAction) => `${FAILURE_TEXT[action]}. ${FAILURE_HINT}`;

/** A leitura dos dados falhou: diz o que houve e o que fazer (NIE-9). O toque na moldura abre o app. */
export function ErrorNotice() {
  return (
    <Block grow>
      <IconLine icon="error" iconColor={theme.color.error}>
        <Title text="Não deu para carregar" />
      </IconLine>
      <Muted text="Toque para abrir o Orbity" maxLines={2} />
    </Block>
  );
}

export const ERROR_LABEL = "Não deu para carregar. Toque para abrir o Orbity";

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
 * que cresce com o estágio do ciclo de foco; em volta, as estrelas acesas da constelação em andamento (no
 * máximo 14 desenhadas; o número exato aparece em texto). O vão entre o anel e a esfera, transparente no
 * ícone, é pintado na cor de fundo onde o planeta fica (`backdrop`). Decorativo.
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

export function Planet({ stage, stars, size, backdrop }: { stage: number; stars: number; size: number; backdrop?: string }) {
  return <SvgWidget svg={planetSvg(stage, stars, backdrop)} style={{ height: size, width: size }} />;
}

// ---------------------------------------------------------------- tarefas

/**
 * Círculo de concluir, com alvo de 48 dp: um toque conclui; se a tarefa foi concluída pelo widget, reabre.
 * Concluída, o círculo fica cheio com ✓ e o texto ao lado diz "Concluída" (não só a cor).
 */
function CheckCircle({ task }: { task: WidgetTask }) {
  return (
    <FlexWidget
      clickAction="TOGGLE_TASK"
      clickActionData={{ id: task.id }}
      accessibilityLabel={task.completed ? `Reabrir a tarefa ${task.title}` : `Concluir a tarefa ${task.title}`}
      style={{ height: TARGET, width: TARGET, alignItems: "center", justifyContent: "center" }}
    >
      <FlexWidget
        style={{
          height: CHECK_SIZE,
          width: CHECK_SIZE,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: CHECK_SIZE / 2,
          borderWidth: RING,
          borderColor: task.completed ? cosmicColors.action : cosmicColors.borderControl,
          backgroundColor: task.completed ? cosmicColors.action : cosmicColors.card,
        }}
      >
        {task.completed ? <Icon name="check" size={SMALL_ICON} /> : null}
      </FlexWidget>
    </FlexWidget>
  );
}

export const nextTaskText = (task: WidgetTask) => (task.completed ? "Concluída · reabra no ✓" : task.when);

/** A próxima tarefa em destaque: o círculo de concluir à esquerda, o horário e o título ao lado. */
export function NextTaskBlock({ task, clickable }: { task: WidgetTask; clickable?: boolean }) {
  const open = clickable
    ? { clickAction: "OPEN_URI", clickActionData: { uri: TASKS_URI }, accessibilityLabel: `${nextTaskText(task)}, ${task.title}. Abrir tarefas` }
    : {};
  return (
    <Block direction="row" {...open}>
      <CheckCircle task={task} />
      <FlexWidget style={{ flex: 1, flexDirection: "column" }}>
        <Accent text={nextTaskText(task)} color={task.completed ? cosmicColors.muted : cosmicColors.focus} />
        <Title text={task.title} color={task.completed ? cosmicColors.muted : cosmicColors.text} />
      </FlexWidget>
    </Block>
  );
}

/** Tarefa seguinte, mais discreta, alinhada ao texto da próxima. Faz parte do alvo da moldura. */
export function FollowingTaskRow({ task }: { task: WidgetTask }) {
  return (
    <FlexWidget
      style={{ width: "match_parent", flexDirection: "row", alignItems: "center", flexGap: widgetSpace.sm, paddingHorizontal: widgetSpace.sm + HALF_SPACE }}
    >
      <Muted text="Depois" />
      <FlexWidget style={{ flex: 1 }}>
        <Text text={task.title} font={widgetFont["body-sm"]} />
      </FlexWidget>
      <Muted text={task.when} />
    </FlexWidget>
  );
}

const EMPTY_TITLE = "Nada marcado por enquanto";
const EMPTY_HINT = "Toque para planejar a próxima";

/** Sem tarefas: convite, nunca cobrança (01-principios.md), e o que o toque faz. */
export function EmptyTasks({ clickable }: { clickable?: boolean }) {
  const open = clickable
    ? { clickAction: "OPEN_URI", clickActionData: { uri: TASKS_URI }, accessibilityLabel: `${EMPTY_TITLE}. ${EMPTY_HINT}` }
    : {};
  return (
    <Block direction="row" {...open}>
      <FlexWidget style={{ height: TARGET, width: TARGET, alignItems: "center", justifyContent: "center" }}>
        <Icon name="sun" color={cosmicColors.streakFlame} />
      </FlexWidget>
      <FlexWidget style={{ flex: 1, flexDirection: "column" }}>
        <Title text={EMPTY_TITLE} />
        <Muted text={EMPTY_HINT} />
      </FlexWidget>
    </Block>
  );
}

export const moreText = (more: number) => `+${more} na lista`;

/** Rótulo da moldura do widget de Tarefas: começa pelo texto visível do cabeçalho (ACE-6). */
export function tasksLabel(snapshot: OrbityWidgetSnapshot): string {
  const parts = ["Tarefas"];
  if (snapshot.moreCount > 0) parts.push(moreText(snapshot.moreCount));
  parts.push(snapshot.nextTask ? `${nextTaskText(snapshot.nextTask)}, ${snapshot.nextTask.title}` : EMPTY_TITLE);
  if (snapshot.followingTask) parts.push(`Depois: ${snapshot.followingTask.title}, ${snapshot.followingTask.when}`);
  return `${parts.join(". ")}. Abrir tarefas`;
}

// ---------------------------------------------------------------- foco

const phaseName = (phase: string) => (phase === "focus" ? "Foco" : phase === "long-break" ? "Pausa longa" : "Pausa curta");

type FocusButtonView = { text: string; icon: IconName; label: string; clickAction: string; clickActionData?: Record<string, unknown> };

type FocusView = {
  icon: IconName;
  label: string;
  main: string | null;
  detail: string;
  button: FocusButtonView;
};

const OPEN_FOCUS = { clickAction: "OPEN_URI", clickActionData: { uri: FOCUS_URI } };

/**
 * Texto e ação do Modo Foco no widget (sem contagem ao vivo: horário de término ou tempo restante). O ciclo
 * de foco só conta com a sessão na tela (#433): pausado, o widget não o retoma, e o botão abre a sessão. As
 * pausas curta e longa continuam contando fora do app, então o widget as pausa e retoma.
 */
export function describeFocusForWidget(focus: WidgetFocus): FocusView {
  switch (focus.kind) {
    case "running":
      return {
        icon: "timer",
        label: focus.phase === "focus" ? "Em foco" : phaseName(focus.phase),
        main: `até ${focus.endsAt}`,
        detail: focus.target,
        button: { text: "Pausar", icon: "pause", label: focus.phase === "focus" ? "Pausar o foco" : `Pausar a ${phaseName(focus.phase).toLowerCase()}`, clickAction: "PAUSE_FOCUS" },
      };
    case "paused":
      return focus.phase === "focus"
        ? {
            icon: "pause",
            label: "Pausado",
            main: `${focus.remainingMinutes} min`,
            detail: "Retome no app",
            button: { text: "Abrir", icon: "open", label: "Abrir o Modo Foco para retomar", ...OPEN_FOCUS },
          }
        : {
            icon: "pause",
            label: `${phaseName(focus.phase)} pausada`,
            main: `${focus.remainingMinutes} min`,
            detail: "restantes",
            button: { text: "Retomar", icon: "play", label: "Retomar a pausa", clickAction: "RESUME_FOCUS" },
          };
    case "cycleDone":
      return focus.phase === "focus"
        ? {
            icon: "check",
            label: "Ciclo concluído",
            main: "Bom trabalho!",
            detail: "Abra para seguir para a pausa",
            button: { text: "Abrir", icon: "open", label: "Abrir o Modo Foco", ...OPEN_FOCUS },
          }
        : {
            icon: "check",
            label: "Pausa concluída",
            main: "Pronto?",
            detail: "Abra para o próximo ciclo",
            button: { text: "Abrir", icon: "open", label: "Abrir o Modo Foco", ...OPEN_FOCUS },
          };
    default:
      return {
        icon: "sun",
        label: "Pronto para focar?",
        main: null,
        detail: "Seu planeta cresce enquanto você foca",
        button: { text: "Iniciar", icon: "play", label: "Iniciar o foco no app", ...OPEN_FOCUS },
      };
  }
}

/** Botão do foco: 48 dp de altura pelo preenchimento, então cresce com a fonte (ACE-3). */
function FocusButton({ button }: { button: FocusButtonView }) {
  const font = widgetFont.label;
  return (
    <FlexWidget
      clickAction={button.clickAction}
      clickActionData={button.clickActionData}
      accessibilityLabel={button.label}
      style={{
        flexDirection: "row",
        alignItems: "center",
        flexGap: HALF_SPACE,
        backgroundGradient: { from: cosmicGradients.action[0], to: cosmicGradients.action[1], orientation: "LEFT_RIGHT" },
        borderRadius: widgetRadius.md,
        paddingVertical: targetPadding(font),
        paddingLeft: widgetSpace.sm + HALF_SPACE,
        paddingRight: widgetSpace.md,
      }}
    >
      <Icon name={button.icon} size={SMALL_ICON} />
      <TextWidget
        text={button.text}
        style={{ color: cosmicColors.text, fontSize: font.fontSize, fontFamily: font.fontFamily, fontWeight: widgetFont["card-title"].fontWeight }}
      />
    </FlexWidget>
  );
}

/** Rótulo do Modo Foco: começa pelo nome da seção e repete o que está escrito (ACE-6). */
export function focusLabel(focus: WidgetFocus): string {
  const view = describeFocusForWidget(focus);
  return ["Modo Foco", view.label, view.main, view.detail].filter(Boolean).join(". ");
}

/**
 * Bloco do Modo Foco: planeta que acende com o ciclo, estado, horário em destaque e o botão, que age sem
 * abrir o app quando pode (pausar, retomar a pausa).
 */
export function FocusBlock({ focus, planetStage, planetSize, grow, clickable, showPlanet = true }: {
  focus: WidgetFocus;
  planetStage: number;
  planetSize: number;
  grow?: boolean;
  clickable?: boolean;
  /** Com a fonte do sistema grande, o planeta (decorativo) cede o espaço ao texto. */
  showPlanet?: boolean;
}) {
  const view = describeFocusForWidget(focus);
  const open = clickable ? { ...OPEN_FOCUS, accessibilityLabel: `${focusLabel(focus)}. Abrir o Modo Foco` } : {};
  return (
    <Block direction="row" grow={grow} tone="focus" {...open}>
      {showPlanet ? <Planet stage={planetStage} stars={0} size={planetSize} backdrop={cosmicColors.track} /> : null}
      <FlexWidget style={{ flex: 1, flexDirection: "column" }}>
        <IconLine icon={view.icon} iconColor={cosmicColors.focus}>
          <Accent text={view.label} />
        </IconLine>
        {view.main ? <BigNumber text={view.main} /> : null}
        <Muted text={view.detail} maxLines={2} />
      </FlexWidget>
      <FocusButton button={view.button} />
    </Block>
  );
}

// ---------------------------------------------------------------- cosmos e conquistas

/**
 * Sequência e saldo de poeira estelar, lado a lado ou um sob o outro (`column`). O saldo é a moeda e o
 * número, como a pílula do app; o nome "poeira estelar" vai no rótulo acessível (`streakAndStardustLabel`).
 */
export function StreakAndStardust({ streakDays, stardust, column }: { streakDays: number; stardust: number; column?: boolean }) {
  return (
    <FlexWidget
      style={{
        ...(column ? { flex: 1 } : {}),
        flexDirection: column ? "column" : "row",
        alignItems: column ? "flex-start" : "center",
        flexGap: column ? HALF_SPACE : widgetSpace.md,
      }}
    >
      <IconLine icon="flame">
        <Title text={streakText(streakDays)} maxLines={column ? 2 : 1} />
      </IconLine>
      <FlexWidget style={{ flexDirection: "row", alignItems: "center", flexGap: HALF_SPACE }}>
        <Coin />
        <Title text={String(stardust)} />
      </FlexWidget>
    </FlexWidget>
  );
}

export function streakAndStardustLabel(streakDays: number, stardust: number): string {
  const streak = streakDays === 0 ? "Comece hoje a sua sequência" : `Sequência de ${streakText(streakDays)}`;
  return `${streak}. ${formatStardustBalance(stardust)}`;
}

// A biblioteca trata `flex` como peso inteiro do Android: 0,8 e 0,2 viravam 0 e a barra ficava vazia.
const PROGRESS_STEPS = 100;

/** Barra de progresso; o número fica em texto ao lado, o avanço não depende só da cor. */
export function ProgressBar({ progress }: { progress: number }) {
  const done = Math.round(Math.max(0, Math.min(1, progress)) * PROGRESS_STEPS);
  const [from, to] = cosmicGradients.progress;
  return (
    <FlexWidget
      style={{ width: "match_parent", height: sizeTokens.achievementProgressHeight, flexDirection: "row", backgroundColor: cosmicColors.track, borderRadius: HALF_SPACE }}
    >
      {done > 0 ? (
        <FlexWidget style={{ flex: done, height: "match_parent", backgroundGradient: { from, to, orientation: "LEFT_RIGHT" }, borderRadius: HALF_SPACE }} />
      ) : null}
      {done < PROGRESS_STEPS ? <FlexWidget style={{ flex: PROGRESS_STEPS - done, height: "match_parent" }} /> : null}
    </FlexWidget>
  );
}

/** Constelação em andamento: nome e "3/5" com a barra, como na Início. */
export function ConstellationProgress({ constellation }: { constellation: Constellation }) {
  return (
    <FlexWidget style={{ width: "match_parent", flexDirection: "column", flexGap: HALF_SPACE }}>
      <IconLine icon="star" iconColor={cosmicColors.streakFlameCore}>
        <Muted text={constellationText(constellation)} />
      </IconLine>
      <ProgressBar progress={constellation.total ? constellation.lit / constellation.total : 0} />
    </FlexWidget>
  );
}

const NO_ACHIEVEMENT = { title: "Tudo em dia", hint: "Novas conquistas aparecem conforme você estuda" };
const REWARD_HINT = "Veja a recompensa";

/** Conteúdo de conquista: a próxima com progresso, a alcançada hoje ou nenhuma pendente. */
export function AchievementContent({ achievement }: { achievement: WidgetAchievement | null }) {
  const column = { width: "match_parent", flexDirection: "column", flexGap: HALF_SPACE } as const;
  if (!achievement) {
    return (
      <FlexWidget style={column}>
        <Title text={NO_ACHIEVEMENT.title} />
        <Muted text={NO_ACHIEVEMENT.hint} maxLines={2} />
      </FlexWidget>
    );
  }
  if (achievement.kind === "unlockedToday") {
    return (
      <FlexWidget style={column}>
        <IconLine icon="check" iconColor={cosmicColors.unlocked}>
          <Accent text="Alcançada hoje!" color={cosmicColors.unlocked} />
        </IconLine>
        <Title text={achievement.title} maxLines={2} />
        <Muted text={REWARD_HINT} />
      </FlexWidget>
    );
  }
  return (
    <FlexWidget style={column}>
      <Title text={achievement.title} maxLines={2} />
      <ProgressBar progress={achievement.progress} />
      <Muted text={formatAchievementProgress(achievement.metric, achievement.current, achievement.target)} />
    </FlexWidget>
  );
}

export function achievementLabel(achievement: WidgetAchievement | null): string {
  if (!achievement) return `Conquistas. ${NO_ACHIEVEMENT.title}. ${NO_ACHIEVEMENT.hint}`;
  if (achievement.kind === "unlockedToday") return `Conquistas. Alcançada hoje! ${achievement.title}. ${REWARD_HINT}`;
  return `Conquistas. ${achievement.title}. ${formatAchievementProgress(achievement.metric, achievement.current, achievement.target)}`;
}
