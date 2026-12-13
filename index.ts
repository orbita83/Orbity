import "expo-router/entry";

import { registerWidgetTaskHandler } from "react-native-android-widget";

import { widgetTaskHandler } from "@/view/widgets/widgetTaskHandler";

// Widgets da tela inicial do Android (issue #282, ADR-0007): a tarefa headless roda com o app fechado.
registerWidgetTaskHandler(widgetTaskHandler);
