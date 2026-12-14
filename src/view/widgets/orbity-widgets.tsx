"use no memo";
import { FlexWidget } from "react-native-android-widget";

import type { OrbityWidgetState } from "@/viewmodel/orbityWidgetViewModel";

import {
  ACHIEVEMENTS_URI,
  Accent,
  AchievementContent,
  Block,
  COSMOS_URI,
  EmptyTasks,
  ErrorNotice,
  FocusBlock,
  FollowingTaskRow,
  IconLine,
  NextTaskBlock,
  Planet,
  StreakAndStars,
  TASKS_URI,
  Title,
  WidgetFrame,
  widgetSpace,
} from "./widget-parts";

/** Nomes estáveis dos widgets (ADR-0007, item 8): o launcher os guarda; trocar remove o widget da tela. */
export const ORBITY_WIDGET_NAMES = ["OrbityFull", "OrbityTasks", "OrbityFocus", "OrbityCosmos", "OrbityAchievements"] as const;
export type OrbityWidgetName = (typeof ORBITY_WIDGET_NAMES)[number];

type Props = { state: OrbityWidgetState };

// Planeta do foco e do Cosmos (preview aprovado: 64 dp no bloco do foco, um pouco maior sozinho no Cosmos).
const PLANET_FOCUS = 64;
const PLANET_COSMOS = 72;

/** Completo 4×4: próxima tarefa, Modo Foco com o planeta e, embaixo, sequência e estrelas ao lado da conquista. */
export function OrbityFullWidget({ state }: Props) {
  if (!state.snapshot) return <WidgetFrame><ErrorNotice /></WidgetFrame>;
  const snapshot = state.snapshot;
  return (
    <WidgetFrame>
      {snapshot.nextTask ? <NextTaskBlock task={snapshot.nextTask} /> : <EmptyTasks />}
      <FocusBlock focus={snapshot.focus} planetStage={snapshot.planetStage} planetSize={PLANET_FOCUS} />
      <FlexWidget style={{ width: "match_parent", flex: 1, flexDirection: "row", flexGap: widgetSpace.sm }}>
        <FlexWidget style={{ flex: 1, height: "match_parent" }}>
          <Block grow clickAction="OPEN_URI" clickActionData={{ uri: COSMOS_URI }} accessibilityLabel="Abrir o Cosmos">
            <StreakAndStars streakDays={snapshot.streakDays} stars={snapshot.stars} />
          </Block>
        </FlexWidget>
        <FlexWidget style={{ flex: 1, height: "match_parent" }}>
          <Block grow clickAction="OPEN_URI" clickActionData={{ uri: ACHIEVEMENTS_URI }} accessibilityLabel="Abrir conquistas">
            <AchievementContent achievement={state.achievement} />
          </Block>
        </FlexWidget>
      </FlexWidget>
    </WidgetFrame>
  );
}

/** Tarefas 4×2: cabeçalho com quantas faltam, a próxima (com concluir) e a seguinte. */
export function OrbityTasksWidget({ state }: Props) {
  if (!state.snapshot) return <WidgetFrame><ErrorNotice /></WidgetFrame>;
  const snapshot = state.snapshot;
  const more = snapshot.moreCount;
  return (
    <WidgetFrame>
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: TASKS_URI }}
        accessibilityLabel="Abrir tarefas"
        style={{ width: "match_parent", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: widgetSpace.sm / 2 }}
      >
        <IconLine icon="list">
          <Title text="Tarefas" />
        </IconLine>
        {more > 0 ? <Accent text={`+${more} ${more === 1 ? "tarefa" : "tarefas"}`} /> : null}
      </FlexWidget>
      {snapshot.nextTask ? <NextTaskBlock task={snapshot.nextTask} control="planet" /> : <EmptyTasks />}
      {snapshot.followingTask ? <FollowingTaskRow task={snapshot.followingTask} /> : null}
    </WidgetFrame>
  );
}

/** Foco 4×2: planeta que evolui com o ciclo, horário em destaque e Iniciar, Pausar ou Retomar. */
export function OrbityFocusWidget({ state }: Props) {
  if (!state.snapshot) return <WidgetFrame><ErrorNotice /></WidgetFrame>;
  const snapshot = state.snapshot;
  return (
    <WidgetFrame>
      <FocusBlock focus={snapshot.focus} planetStage={snapshot.planetStage} planetSize={PLANET_FOCUS} grow />
    </WidgetFrame>
  );
}

/** Cosmos 2×2: planeta com as estrelas em volta, sequência e estrelas. Tocar abre o Cosmos. */
export function OrbityCosmosWidget({ state }: Props) {
  if (!state.snapshot) return <WidgetFrame><ErrorNotice /></WidgetFrame>;
  const snapshot = state.snapshot;
  return (
    <WidgetFrame>
      <Block grow center clickAction="OPEN_URI" clickActionData={{ uri: COSMOS_URI }} accessibilityLabel="Abrir o Cosmos">
        <Planet stage={0} stars={snapshot.stars} size={PLANET_COSMOS} />
        <StreakAndStars streakDays={snapshot.streakDays} stars={snapshot.stars} center />
      </Block>
    </WidgetFrame>
  );
}

/** Conquistas 2×2: a próxima com progresso, ou a alcançada hoje. Tocar abre Conquistas. */
export function OrbityAchievementsWidget({ state }: Props) {
  if (!state.snapshot) return <WidgetFrame><ErrorNotice /></WidgetFrame>;
  return (
    <WidgetFrame>
      <Block grow clickAction="OPEN_URI" clickActionData={{ uri: ACHIEVEMENTS_URI }} accessibilityLabel="Abrir conquistas">
        <AchievementContent achievement={state.achievement} />
      </Block>
    </WidgetFrame>
  );
}

/** Escolhe o desenho pelo nome que o launcher informa. */
export function renderOrbityWidget(name: string, state: OrbityWidgetState) {
  switch (name) {
    case "OrbityTasks":
      return <OrbityTasksWidget state={state} />;
    case "OrbityFocus":
      return <OrbityFocusWidget state={state} />;
    case "OrbityCosmos":
      return <OrbityCosmosWidget state={state} />;
    case "OrbityAchievements":
      return <OrbityAchievementsWidget state={state} />;
    default:
      return <OrbityFullWidget state={state} />;
  }
}

