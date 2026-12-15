import { fireEvent, screen, waitFor } from "expo-router/testing-library";

import { HOME_COPY, formatCopy } from "@/view/homeCopy";

import { renderApp } from "../../fixtures/renderApp";
import { createSqliteApp, type SqliteApp } from "../../fixtures/sqliteAppContainer";

jest.mock("@/di/container", () => jest.requireActual("../../fixtures/activeAppContainer").appContainerModule());

// Integração de telas (#549): a Tela Inicial com a ViewModel, a navegação e o container reais sobre o SQLite.
describe("telas integradas: Início", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    sqlite = createSqliteApp({ now: "2026-11-16T10:00:00-03:00" });
  });

  afterEach(() => sqlite.close());

  it("sem dados, mostra o convite da sequência, o progresso zerado e o foco bloqueado com o motivo", async () => {
    await renderApp(sqlite, "/");

    expect(await screen.findByText(HOME_COPY["today.empty"])).toBeTruthy();
    expect(screen.getByLabelText(new RegExp(HOME_COPY["streak.empty"]))).toBeTruthy();
    expect(screen.getByText(formatCopy("progress.count", { completed: 0, total: 0 }))).toBeTruthy();
    expect(screen.getByText(HOME_COPY["focus.blocked"])).toBeTruthy();
    expect(screen.getByRole("button", { name: HOME_COPY["focus.start"] }).props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("concluir pelo Para hoje atualiza o progresso e a poeira estelar do dia", async () => {
    await sqlite.useCases.tasks.createTask({ title: "Revisar Cálculo" });

    await renderApp(sqlite, "/");
    expect(await screen.findByText(formatCopy("progress.count", { completed: 0, total: 1 }))).toBeTruthy();

    await fireEvent.press(screen.getByRole("checkbox", { name: "Concluir Revisar Cálculo" }));

    expect(await screen.findByText(formatCopy("progress.count", { completed: 1, total: 1 }))).toBeTruthy();
    expect(screen.getByText(HOME_COPY["progress.allDone"])).toBeTruthy();
    // A primeira atividade do dia rende a poeira estelar, e a Início celebra só nesse momento.
    expect(await screen.findByText(HOME_COPY["starEarned.notice"])).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Desmarcar Revisar Cálculo" }).props.accessibilityState).toMatchObject({ checked: true });
  });

  it("o card do foco acompanha a sessão: ativa, ciclo concluído e o atalho para a pausa", async () => {
    const task = await sqlite.useCases.tasks.createTask({ title: "Física" });
    await sqlite.useCases.focus.startSession({ targetKind: "standalone-task", targetId: task.id, durationMinutes: 15 });

    const active = await renderApp(sqlite, "/");
    expect(await screen.findByText(formatCopy("focus.activeDescription", { title: "Física" }))).toBeTruthy();
    expect(screen.getByRole("button", { name: HOME_COPY["focus.resume"] })).toBeTruthy();
    active.unmount();

    sqlite.clock.advanceMinutes(16);
    await renderApp(sqlite, "/");
    expect(await screen.findByText(formatCopy("focus.cycleCompletedDescription", { title: "Física" }))).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: HOME_COPY["focus.toBreak"] }));
    await waitFor(() => expect(screen).toHavePathname("/focus-session"));
  });
});
