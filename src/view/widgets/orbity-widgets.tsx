"use no memo";
import { FlexWidget, TextWidget } from "react-native-android-widget";

import { cosmicColors } from "@/view/theme/tokens";
import type { OrbityWidgetState } from "@/viewmodel/orbityWidgetViewModel";

import {
  ACHIEVEMENTS_URI,
  AchievementBlock,
  COSMOS_URI,
  Caption,
  describeFocusForWidget,
  EmptyTasks,
  ErrorNotice,
  FocusButton,
  Planet,
  TaskRow,
  WidgetFrame,
  starsText,
  streakText,
  widgetFont,
  widgetRadius,
  widgetSpace,
} from "./widget-parts";

/** Nomes estáveis dos widgets (ADR-0007, item 8): o launcher os guarda; trocar remove o widget da tela. */
export const ORBITY_WIDGET_NAMES = ["OrbityFull", "OrbityTasks", "OrbityFocus", "OrbityCosmos", "OrbityAchievements"] as const;
export type OrbityWidgetName = (typeof ORBITY_WIDGET_NAMES)[number];

type Props = { state: OrbityWidgetState };

const PLANET_LARGE = 72;
const PLANET_SMALL = 56;

function SectionTitle({ text }: { text: string }) {
  return (
    <TextWidget
      text={text}
      style={{
        color: cosmicColors.muted,
        fontSize: widgetFont.caption.fontSize,
        fontWeight: widgetFont.label.fontWeight,
        marginBottom: widgetSpace.sm / 2,
      }}
    />
  );
}

function FocusRow({ state, planetSize }: Props & { planetSize: number }) {
  const snapshot = state.snapshot!;
  const focus = describeFocusForWidget(snapshot.focus);
  return (
    <FlexWidget style={{ width: "match_parent", flexDirection: "row", alignItems: "center" }}>
      <Planet stage={snapshot.planetStage} stars={snapshot.stars} size={planetSize} />
      <FlexWidget style={{ flex: 1, flexDirection: "column", marginHorizontal: widgetSpace.sm }}>
        <TextWidget
          text={focus.title}
          maxLines={1}
          truncate="END"
          style={{ color: cosmicColors.text, fontSize: widgetFont.label.fontSize, fontWeight: widgetFont.label.fontWeight }}
        />
        <Caption text={focus.detail} />
      </FlexWidget>
      <FocusButton text={focus.button} clickAction={focus.clickAction} clickActionData={focus.clickActionData} />
    </FlexWidget>
  );
}

/** Completo 4×4: próxima tarefa, Modo Foco com o planeta, sequência e estrelas, e a próxima conquista. */
export function OrbityFullWidget({ state }: Props) {
  if (!state.snapshot) return <WidgetFrame><ErrorNotice /></WidgetFrame>;
  const snapshot = state.snapshot;
  return (
    <WidgetFrame>
      <FlexWidget style={{ width: "match_parent", flexDirection: "column", flexGap: widgetSpace.sm }}>
        <SectionTitle text="PRÓXIMA TAREFA" />
        {snapshot.nextTask ? <TaskRow task={snapshot.nextTask} /> : <EmptyTasks />}
        <FocusRow state={state} planetSize={PLANET_LARGE} />
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: COSMOS_URI }}
          accessibilityLabel="Abrir o Cosmos"
          style={{ width: "match_parent", flexDirection: "row", justifyContent: "space-between" }}
        >
          <Caption text={streakText(snapshot.streakDays)} />
          <Caption text={starsText(snapshot.stars)} />
        </FlexWidget>
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: ACHIEVEMENTS_URI }}
          accessibilityLabel="Abrir conquistas"
          style={{ width: "match_parent", backgroundColor: cosmicColors.card, borderRadius: widgetRadius.md, padding: widgetSpace.sm }}
        >
          <AchievementBlock achievement={state.achievement} />
        </FlexWidget>
      </FlexWidget>
    </WidgetFrame>
  );
}

/** Tarefas 4×2: a próxima (com concluir), a seguinte e quantas faltam. */
export function OrbityTasksWidget({ state }: Props) {
  if (!state.snapshot) return <WidgetFrame><ErrorNotice /></WidgetFrame>;
  const snapshot = state.snapshot;
  return (
    <WidgetFrame>
      <FlexWidget style={{ width: "match_parent", flexDirection: "column", flexGap: widgetSpace.sm / 2 }}>
        <FlexWidget style={{ width: "match_parent", flexDirection: "row", justifyContent: "space-between" }}>
          <SectionTitle text="PRÓXIMAS TAREFAS" />
          {snapshot.moreCount > 0 ? <Caption text={`+${snapshot.moreCount} ${snapshot.moreCount === 1 ? "tarefa" : "tarefas"}`} /> : null}
        </FlexWidget>
        {snapshot.nextTask ? <TaskRow task={snapshot.nextTask} compact /> : <EmptyTasks />}
        {snapshot.followingTask ? <TaskRow task={snapshot.followingTask} compact /> : null}
      </FlexWidget>
    </WidgetFrame>
  );
}

/** Foco 4×2: planeta que evolui com o ciclo, estado da sessão e Iniciar, Pausar ou Retomar. */
export function OrbityFocusWidget({ state }: Props) {
  if (!state.snapshot) return <WidgetFrame><ErrorNotice /></WidgetFrame>;
  return (
    <WidgetFrame>
      <SectionTitle text="MODO FOCO" />
      <FocusRow state={state} planetSize={PLANET_LARGE} />
    </WidgetFrame>
  );
}

/** Cosmos 2×2: planeta com a sequência e a quantidade de estrelas. Tocar abre o Cosmos. */
export function OrbityCosmosWidget({ state }: Props) {
  if (!state.snapshot) return <WidgetFrame><ErrorNotice /></WidgetFrame>;
  const snapshot = state.snapshot;
  return (
    <WidgetFrame clickAction="OPEN_URI" clickActionData={{ uri: COSMOS_URI }}>
      <FlexWidget style={{ width: "match_parent", height: "match_parent", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <Planet stage={snapshot.planetStage} stars={snapshot.stars} size={PLANET_SMALL} />
        <TextWidget
          text={snapshot.streakDays > 0 ? `🔥 ${snapshot.streakDays}` : "Comece hoje"}
          style={{ color: cosmicColors.text, fontSize: widgetFont.label.fontSize, fontWeight: widgetFont.label.fontWeight }}
        />
        <Caption text={starsText(snapshot.stars)} />
      </FlexWidget>
    </WidgetFrame>
  );
}

/** Conquistas 2×2: a próxima com progresso, ou a alcançada hoje. Tocar abre Conquistas. */
export function OrbityAchievementsWidget({ state }: Props) {
  if (!state.snapshot) return <WidgetFrame><ErrorNotice /></WidgetFrame>;
  return (
    <WidgetFrame clickAction="OPEN_URI" clickActionData={{ uri: ACHIEVEMENTS_URI }}>
      <FlexWidget style={{ width: "match_parent", height: "match_parent", flexDirection: "column", justifyContent: "center" }}>
        <AchievementBlock achievement={state.achievement} />
      </FlexWidget>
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
