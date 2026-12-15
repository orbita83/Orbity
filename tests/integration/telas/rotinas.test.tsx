import { fireEvent, screen, waitFor } from "expo-router/testing-library";

import { ROUTINES_COPY, formatRoutinesCopy } from "@/view/routinesCopy";

import { renderApp } from "../../fixtures/renderApp";
import { createSqliteApp, type SqliteApp } from "../../fixtures/sqliteAppContainer";

jest.mock("@/di/container", () => jest.requireActual("../../fixtures/activeAppContainer").appContainerModule());

// Integração de telas (#549): Rotinas e o detalhe da rotina com as ViewModels, a navegação e o container reais.
describe("telas integradas: Rotinas", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    // 16/11/2026 é uma segunda-feira: a rotina de segunda a sexta vale hoje.
    sqlite = createSqliteApp({ now: "2026-11-16T10:00:00-03:00" });
  });

  afterEach(() => sqlite.close());

  it("concluir os passos e a rotina pelo detalhe mostra a sugestão e atualiza a lista de rotinas", async () => {
    await sqlite.useCases.routines.createRoutine({ title: "Rotina da manhã", days: [1, 2, 3, 4, 5], tasks: ["Ler", "Revisar"] });

    await renderApp(sqlite, "/routines");
    await fireEvent.press(await screen.findByRole("link", { name: /^Abrir rotina Rotina da manhã, 0 de 2/ }));
    await waitFor(() => expect(screen).toHavePathname("/routine-details"));
    expect(await screen.findByRole("header", { name: "Rotina da manhã" })).toBeTruthy();

    for (const name of ["Ler", "Revisar"]) {
      await fireEvent.press(screen.getByRole("checkbox", { name: formatRoutinesCopy("task.complete", { name }) }));
    }
    expect(await screen.findByText(ROUTINES_COPY["details.suggestComplete.message"])).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.suggestComplete.action"] }));
    await waitFor(() => expect(screen.queryByText(ROUTINES_COPY["details.suggestComplete.message"])).toBeNull());

    await fireEvent.press(screen.getByRole("button", { name: ROUTINES_COPY["details.back"] }));
    await waitFor(() => expect(screen).toHavePathname("/routines"));
    expect(await screen.findByText(ROUTINES_COPY["summary.allDone"])).toBeTruthy();
    // A rotina concluída hoje vai para o grupo das concluídas, que começa recolhido.
    await fireEvent.press(screen.getByRole("button", { name: "Concluídas, 1" }));
    expect(await screen.findByRole("link", { name: /^Abrir rotina Rotina da manhã, 2 de 2/ })).toBeTruthy();
  });
});
