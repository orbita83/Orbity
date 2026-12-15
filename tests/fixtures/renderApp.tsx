import { renderRouter } from "expo-router/testing-library";

import RootLayout from "@/app/_layout";
import AchievementsRoute from "@/app/achievements";
import CategoriesRoute from "@/app/categories";
import CosmosRoute from "@/app/cosmos";
import FocusSessionRoute from "@/app/focus-session";
import IndexRoute from "@/app/index";
import NewRoutineRoute from "@/app/new-routine";
import NewTaskRoute from "@/app/new-task";
import OnboardingRoute from "@/app/onboarding";
import RoutineDetailsRoute from "@/app/routine-details";
import RoutinesRoute from "@/app/routines";
import SettingsRoute from "@/app/settings";
import TaskDetailsRoute from "@/app/task-details";
import TasksRoute from "@/app/tasks";

import { setActiveAppContainer } from "./activeAppContainer";
import type { SqliteApp } from "./sqliteAppContainer";

/** As rotas reais de `src/app/`, com o layout raiz (abas, aviso de conquista e efeitos globais). */
const ROUTES = {
  _layout: RootLayout,
  index: IndexRoute,
  tasks: TasksRoute,
  routines: RoutinesRoute,
  cosmos: CosmosRoute,
  "new-task": NewTaskRoute,
  "new-routine": NewRoutineRoute,
  "task-details": TaskDetailsRoute,
  "routine-details": RoutineDetailsRoute,
  "focus-session": FocusSessionRoute,
  achievements: AchievementsRoute,
  categories: CategoriesRoute,
  settings: SettingsRoute,
  onboarding: OnboardingRoute,
};

/**
 * Renderiza o app a partir de `initialUrl` com as telas, as ViewModels e o container reais (#549). Só o
 * container é o do teste: SQLite em memória, relógio controlado e dublês de notificação e virada do dia
 * (`createSqliteApp`). A apresentação já é dada como vista, para o `OnboardingGate` não desviar a rota.
 * A navegação é a do `expo-router` em memória: confira a rota com `expect(screen).toHavePathname(...)`.
 *
 * O arquivo de teste precisa trocar o container do app antes de importar qualquer tela:
 * `jest.mock("@/di/container", () => jest.requireActual("../fixtures/activeAppContainer").appContainerModule());`
 */
export async function renderApp(sqlite: SqliteApp, initialUrl = "/") {
  setActiveAppContainer(sqlite.app);
  await sqlite.useCases.onboarding.complete();
  return renderRouter(ROUTES, { initialUrl });
}
