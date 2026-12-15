"use no memo";
import { FlexWidget } from "react-native-android-widget";

import { cosmicColors } from "@/view/theme/tokens";
import type { OrbityWidgetAction, OrbityWidgetState } from "@/viewmodel/orbityWidgetViewModel";

import {
  ACHIEVEMENTS_URI,
  Accent,
  AchievementContent,
  ActionFailedNotice,
  Block,
  COSMOS_URI,
  ConstellationProgress,
  ERROR_LABEL,
  EmptyTasks,
  ErrorNotice,
  FOCUS_URI,
  FocusBlock,
  FollowingTaskRow,
  NextTaskBlock,
  Planet,
  StreakAndStardust,
  TASKS_URI,
  WidgetFrame,
  WidgetHeader,
  achievementLabel,
  constellationLabel,
  failureLabel,
  focusLabel,
  moreText,
  streakAndStardustLabel,
  tasksLabel,
  widgetSpace,
} from "./widget-parts";

/** Nomes estáveis dos widgets (ADR-0007, item 8): o launcher os guarda; trocar remove o widget da tela. */
export const ORBITY_WIDGET_NAMES = ["OrbityFull", "OrbityTasks", "OrbityFocus", "OrbityCosmos", "OrbityAchievements"] as const;
export type OrbityWidgetName = (typeof ORBITY_WIDGET_NAMES)[number];

/** Tamanho que o launcher informa, em dp (ADR-0007, "Tamanho real do widget"). */
export type WidgetSize = { readonly width: number; readonly height: number };

type Props = { state: OrbityWidgetState; size?: WidgetSize; fontScale?: number };

// Planeta do foco e do Cosmos.
const PLANET_FOCUS = 64;
const PLANET_SMALL = 56;

// Os dois blocos de baixo do Completo dividem a largura por igual: largura 0 com peso 1, como no Android.

// Alturas mínimas (dp) para mostrar a parte opcional sem cortar o resto: a tarefa seguinte, a constelação
// e, no Completo, os blocos de Cosmos e Conquistas (menos espaço quando o aviso de falha ocupa duas linhas no
// alto; sem eles, o card do foco ocupa a sobra). Sem tamanho informado, mostra tudo.
const ROOM = { following: 150, constellation: 150, fullTiles: 290, fullTilesWithNotice: 370 };
// Com a fonte do sistema ampliada (ACE-3) o texto ocupa mais: as alturas mínimas crescem na mesma proporção.
const hasRoom = (size: WidgetSize | undefined, minHeight: number, fontScale = 1) =>
  !size?.height || size.height >= minHeight * Math.max(1, fontScale);
// A partir desta escala de fonte, o planeta do card do foco sai para o horário caber inteiro.
const LARGE_FONT = 1.3;

const TASK_ACTIONS: readonly OrbityWidgetAction[] = ["TOGGLE_TASK"];
const FOCUS_ACTIONS: readonly OrbityWidgetAction[] = ["PAUSE_FOCUS", "RESUME_FOCUS"];

/** A ação que falhou, se ela pertence a este widget (o aviso só aparece onde o toque aconteceu). */
function failureIn(state: OrbityWidgetState, actions: readonly OrbityWidgetAction[]): OrbityWidgetAction | null {
  return state.failedAction && actions.includes(state.failedAction) ? state.failedAction : null;
}

function ErrorWidget() {
  return (
    <WidgetFrame clickAction="OPEN_APP" accessibilityLabel={ERROR_LABEL}>
      <ErrorNotice />
    </WidgetFrame>
  );
}

/**
 * Completo 4×4. No alto, a Início com a sequência e a poeira estelar; depois a próxima tarefa, o Modo Foco
 * e, embaixo, Cosmos e Conquistas. Cada bloco abre a sua seção; a moldura abre a Início.
 */
export function OrbityFullWidget({ state, size, fontScale = 1 }: Props) {
  if (!state.snapshot) return <ErrorWidget />;
  const snapshot = state.snapshot;
  const failed = failureIn(state, [...TASK_ACTIONS, ...FOCUS_ACTIONS]);
  const tiles = hasRoom(size, failed ? ROOM.fullTilesWithNotice : ROOM.fullTiles, fontScale);
  return (
    <WidgetFrame
      clickAction="OPEN_APP"
      accessibilityLabel={failed ? failureLabel(failed) : `Início. ${streakAndStardustLabel(snapshot.streakDays, snapshot.stardust)}. Abrir o Orbity`}
    >
      {failed ? (
        <ActionFailedNotice action={failed} />
      ) : (
        <WidgetHeader icon="orbit" title="Início" trailing={<StreakAndStardust streakDays={snapshot.streakDays} stardust={snapshot.stardust} />} />
      )}
      {snapshot.nextTask ? <NextTaskBlock task={snapshot.nextTask} clickable /> : <EmptyTasks clickable />}
      <FocusBlock focus={snapshot.focus} planetStage={snapshot.planetStage} planetSize={PLANET_SMALL} clickable showPlanet={fontScale < LARGE_FONT} grow={!tiles} />
      {tiles ? (
        <FlexWidget style={{ width: "match_parent", flex: 1, flexDirection: "row", flexGap: widgetSpace.sm }}>
          <FlexWidget style={{ flex: 1, width: 0, height: "match_parent" }}>
            <Block grow clickAction="OPEN_URI" clickActionData={{ uri: COSMOS_URI }} accessibilityLabel={`Cosmos. ${constellationLabel(snapshot.constellation)}`}>
              <WidgetHeader icon="orbit" title="Cosmos" />
              <ConstellationProgress constellation={snapshot.constellation} />
            </Block>
          </FlexWidget>
          <FlexWidget style={{ flex: 1, width: 0, height: "match_parent" }}>
            <Block grow clickAction="OPEN_URI" clickActionData={{ uri: ACHIEVEMENTS_URI }} accessibilityLabel={achievementLabel(state.achievement)}>
              <WidgetHeader icon="trophy" title="Conquistas" />
              <AchievementContent achievement={state.achievement} />
            </Block>
          </FlexWidget>
        </FlexWidget>
      ) : null}
    </WidgetFrame>
  );
}

/** Tarefas 4×2: cabeçalho com quantas mais há na lista, a próxima (com concluir) e a seguinte. */
export function OrbityTasksWidget({ state, size, fontScale = 1 }: Props) {
  if (!state.snapshot) return <ErrorWidget />;
  const snapshot = state.snapshot;
  const failed = failureIn(state, TASK_ACTIONS);
  const more = snapshot.moreCount;
  return (
    <WidgetFrame clickAction="OPEN_URI" clickActionData={{ uri: TASKS_URI }} accessibilityLabel={failed ? failureLabel(failed) : tasksLabel(snapshot)}>
      {failed ? (
        <ActionFailedNotice action={failed} />
      ) : (
        <WidgetHeader icon="list" title="Tarefas" trailing={more > 0 ? <Accent text={moreText(more)} /> : null} />
      )}
      {snapshot.nextTask ? <NextTaskBlock task={snapshot.nextTask} /> : <EmptyTasks />}
      {snapshot.followingTask && hasRoom(size, ROOM.following, fontScale) ? <FollowingTaskRow task={snapshot.followingTask} /> : null}
    </WidgetFrame>
  );
}

/** Foco 4×2: planeta que acende com o ciclo, horário em destaque e Pausar, Retomar (pausas) ou Abrir. */
export function OrbityFocusWidget({ state, fontScale = 1 }: Props) {
  if (!state.snapshot) return <ErrorWidget />;
  const snapshot = state.snapshot;
  const failed = failureIn(state, FOCUS_ACTIONS);
  return (
    <WidgetFrame clickAction="OPEN_URI" clickActionData={{ uri: FOCUS_URI }} accessibilityLabel={failed ? failureLabel(failed) : focusLabel(snapshot.focus)}>
      {failed ? <ActionFailedNotice action={failed} /> : <WidgetHeader icon="timer" title="Modo Foco" />}
      <FocusBlock focus={snapshot.focus} planetStage={snapshot.planetStage} planetSize={PLANET_FOCUS} grow showPlanet={fontScale < LARGE_FONT} />
    </WidgetFrame>
  );
}

/** Cosmos 2×2: planeta com as estrelas acesas em volta, sequência, poeira estelar e a constelação. */
export function OrbityCosmosWidget({ state, size, fontScale = 1 }: Props) {
  if (!state.snapshot) return <ErrorWidget />;
  const snapshot = state.snapshot;
  const label = `Cosmos. ${streakAndStardustLabel(snapshot.streakDays, snapshot.stardust)}. ${constellationLabel(snapshot.constellation)}`;
  return (
    <WidgetFrame clickAction="OPEN_URI" clickActionData={{ uri: COSMOS_URI }} accessibilityLabel={label}>
      <WidgetHeader icon="orbit" title="Cosmos" />
      <FlexWidget style={{ width: "match_parent", flex: 1, flexDirection: "row", alignItems: "center", flexGap: widgetSpace.sm }}>
        <Planet stage={0} stars={snapshot.constellation.lit} size={PLANET_SMALL} backdrop={cosmicColors.background} />
        <StreakAndStardust streakDays={snapshot.streakDays} stardust={snapshot.stardust} column />
      </FlexWidget>
      {hasRoom(size, ROOM.constellation, fontScale) ? <ConstellationProgress constellation={snapshot.constellation} /> : null}
    </WidgetFrame>
  );
}

/** Conquistas 2×2: a próxima com progresso, ou a alcançada hoje. Tocar abre Conquistas. */
export function OrbityAchievementsWidget({ state }: Props) {
  if (!state.snapshot) return <ErrorWidget />;
  return (
    <WidgetFrame clickAction="OPEN_URI" clickActionData={{ uri: ACHIEVEMENTS_URI }} accessibilityLabel={achievementLabel(state.achievement)}>
      <WidgetHeader icon="trophy" title="Conquistas" />
      <FlexWidget style={{ width: "match_parent", flex: 1, flexDirection: "column", justifyContent: "center" }}>
        <AchievementContent achievement={state.achievement} />
      </FlexWidget>
    </WidgetFrame>
  );
}

/**
 * Escolhe o desenho pelo nome que o launcher informa, no tamanho informado e com a escala da fonte do
 * sistema (`PixelRatio.getFontScale()`).
 */
export function renderOrbityWidget(name: string, state: OrbityWidgetState, size?: WidgetSize, fontScale = 1) {
  const props = { state, size, fontScale };
  switch (name) {
    case "OrbityTasks":
      return <OrbityTasksWidget {...props} />;
    case "OrbityFocus":
      return <OrbityFocusWidget {...props} />;
    case "OrbityCosmos":
      return <OrbityCosmosWidget {...props} />;
    case "OrbityAchievements":
      return <OrbityAchievementsWidget {...props} />;
    default:
      return <OrbityFullWidget {...props} />;
  }
}
