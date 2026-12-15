"use no memo";
import { PixelRatio } from "react-native";
import { requestWidgetUpdate } from "react-native-android-widget";

import { loadOrbityWidgetState, type OrbityWidgetState } from "@/viewmodel/orbityWidgetViewModel";

import { ORBITY_WIDGET_NAMES, renderOrbityWidget, type OrbityWidgetName } from "./orbity-widgets";

/**
 * Redesenha com um estado já lido todas as instâncias dos widgets que estiverem na tela inicial. Inclui as do
 * widget tocado: duas instâncias do mesmo widget mostram os mesmos dados, e a biblioteca só filtra por nome.
 * Widgets ausentes são ignorados pela biblioteca.
 */
export async function updateOrbityWidgets(state: OrbityWidgetState): Promise<void> {
  const names: readonly OrbityWidgetName[] = ORBITY_WIDGET_NAMES;
  await Promise.all(
    names.map((widgetName) => requestWidgetUpdate({ widgetName, renderWidget: (info) => renderOrbityWidget(widgetName, state, info, PixelRatio.getFontScale()) })),
  );
}

/**
 * Redesenha os widgets que estiverem na tela inicial com o estado atual (ADR-0007, item 5). Lê os dados
 * uma vez e reaproveita para os cinco.
 */
export async function refreshOrbityWidgets(): Promise<void> {
  await updateOrbityWidgets(await loadOrbityWidgetState());
}
