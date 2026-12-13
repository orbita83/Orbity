"use no memo";
import type { WidgetTaskHandlerProps } from "react-native-android-widget";

import { loadOrbityWidgetState, runOrbityWidgetAction } from "@/viewmodel/orbityWidgetViewModel";

import { renderOrbityWidget } from "./orbity-widgets";

/**
 * Tarefa headless dos widgets (ADR-0007, item 3): roda com o app fechado. Executa a ação tocada pelos
 * casos de uso do app e redesenha o widget com o estado atual. Erros ficam na ViewModel.
 */
export async function widgetTaskHandler({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget }: WidgetTaskHandlerProps): Promise<void> {
  if (widgetAction === "WIDGET_DELETED") return;
  const toggled =
    widgetAction === "WIDGET_CLICK" && clickAction ? await runOrbityWidgetAction(clickAction, clickActionData ?? {}) : null;
  renderWidget(renderOrbityWidget(widgetInfo.widgetName, await loadOrbityWidgetState(toggled)));
}
