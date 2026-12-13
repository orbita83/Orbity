"use no memo";
import { requestWidgetUpdate } from "react-native-android-widget";

import { loadOrbityWidgetState } from "@/viewmodel/orbityWidgetViewModel";

import { ORBITY_WIDGET_NAMES, renderOrbityWidget } from "./orbity-widgets";

/**
 * Redesenha os widgets que estiverem na tela inicial com o estado atual (ADR-0007, item 5). Lê os dados
 * uma vez e reaproveita para os cinco. Widgets ausentes são ignorados pela biblioteca.
 */
export async function refreshOrbityWidgets(): Promise<void> {
  const state = await loadOrbityWidgetState();
  await Promise.all(
    ORBITY_WIDGET_NAMES.map((widgetName) =>
      requestWidgetUpdate({ widgetName, renderWidget: () => renderOrbityWidget(widgetName, state) }),
    ),
  );
}
