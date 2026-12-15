import { fireEvent, screen, waitFor } from "expo-router/testing-library";

import { renderApp } from "../../fixtures/renderApp";
import { createSqliteApp, type SqliteApp } from "../../fixtures/sqliteAppContainer";

jest.mock("@/di/container", () => jest.requireActual("../../fixtures/activeAppContainer").appContainerModule());

// Integração de telas (#549): o aviso global de conquista (AchievementToastHost, no layout raiz) e Conquistas.
describe("telas integradas: aviso de conquista e Conquistas", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    sqlite = createSqliteApp({ now: "2026-11-16T10:00:00-03:00" });
  });

  afterEach(() => sqlite.close());

  it("a primeira tarefa concluída mostra o aviso, e o toque leva a Conquistas com ela em destaque", async () => {
    await sqlite.useCases.tasks.createTask({ title: "Revisar Cálculo" });

    await renderApp(sqlite, "/tasks");
    await fireEvent.press(await screen.findByRole("checkbox", { name: "Concluir tarefa: Revisar Cálculo" }));

    const toast = await screen.findByRole("button", { name: /^Conquista alcançada! Primeira tarefa\./ });
    expect(toast.props.accessibilityLabel).toContain("Toque para ver suas conquistas");
    await fireEvent.press(toast);

    await waitFor(() => expect(screen).toHavePathname("/achievements"));
    expect(screen).toHaveSearchParams(expect.objectContaining({ highlight: "first-task" }));
    expect(await screen.findByRole("header", { name: "Conquistas" })).toBeTruthy();
    expect(screen.getAllByText("Conclua sua primeira tarefa.").length).toBeGreaterThan(0);
    // O aviso sai depois da animação de saída (relógio falso do renderRouter).
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Conquista alcançada!/ })).toBeNull());
  });
});
