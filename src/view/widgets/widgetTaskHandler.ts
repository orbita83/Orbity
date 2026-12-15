"use no memo";
import { PixelRatio } from "react-native";
import type { WidgetTaskHandlerProps } from "react-native-android-widget";

import { loadOrbityWidgetState, runOrbityWidgetAction } from "@/viewmodel/orbityWidgetViewModel";

import { renderOrbityWidget } from "./orbity-widgets";
import { updateOrbityWidgets } from "./refreshOrbityWidgets";

/**
 * Tarefa headless dos widgets (ADR-0007, item 3): roda com o app fechado. Executa a ação tocada pelos
 * casos de uso do app e redesenha o widget com o estado atual, no tamanho que o launcher informa. Depois de uma ação, os outros widgets da
 * tela inicial também são redesenhados, porque mostram os mesmos dados (#282). Erros ficam na ViewModel.
 */
export async function widgetTaskHandler({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget }: WidgetTaskHandlerProps): Promise<void> {
  if (widgetAction === "WIDGET_DELETED") return;
  const acted = widgetAction === "WIDGET_CLICK" && Boolean(clickAction);
  const result = acted && clickAction ? await runOrbityWidgetAction(clickAction, clickActionData ?? {}) : undefined;
  const state = await loadOrbityWidgetState(result);
  renderWidget(renderOrbityWidget(widgetInfo.widgetName, state, widgetInfo, PixelRatio.getFontScale()));
  // O widget tocado já está em dia: uma falha ao redesenhar os outros (e as outras instâncias dele) não desfaz
  // a ação, e o próximo ciclo do sistema (ou a volta ao app) os atualiza.
  if (acted) await updateOrbityWidgets(state).catch(() => undefined);
}
