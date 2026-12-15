import { act, fireEvent, screen, waitFor } from "expo-router/testing-library";

import { FOCUS_COPY } from "@/view/focusCopy";
import { formatCopy } from "@/view/homeCopy";

import { renderApp } from "../../fixtures/renderApp";
import { createSqliteApp, type SqliteApp } from "../../fixtures/sqliteAppContainer";

jest.mock("@/di/container", () => jest.requireActual("../../fixtures/activeAppContainer").appContainerModule());

// Integração de telas (#549): o Modo Foco pela tela, com o relógio controlado, até o resumo na Tela Inicial.
describe("telas integradas: Modo Foco", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    sqlite = createSqliteApp({ now: "2026-11-16T10:00:00-03:00" });
  });

  afterEach(() => sqlite.close());

  it("iniciar, pausar e encerrar pela tela registra a sessão e a Início mostra o resumo", async () => {
    await sqlite.useCases.tasks.createTask({ title: "Física" });

    await renderApp(sqlite, "/focus-session");
    await fireEvent.press(await screen.findByRole("button", { name: FOCUS_COPY["start.cta"] }));
    expect(await screen.findByRole("button", { name: FOCUS_COPY["controls.pause"] })).toBeTruthy();
    expect((await sqlite.useCases.focus.loadSnapshot()).activeSession).toMatchObject({ status: "running", targetTitle: "Física" });

    // Dez minutos de foco: o relógio do container anda, e o cronômetro da tela recalcula a cada segundo.
    sqlite.clock.advanceMinutes(10);
    await act(async () => {
      jest.advanceTimersByTime(1_000);
    });
    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["controls.pause"] }));
    expect(await screen.findByRole("button", { name: FOCUS_COPY["controls.resume"] })).toBeTruthy();
    expect((await sqlite.useCases.focus.loadSnapshot()).activeSession).toMatchObject({ status: "paused" });

    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY["controls.end"] }));
    await fireEvent.press(await screen.findByRole("button", { name: FOCUS_COPY["confirmEnd.confirm"] }));
    expect(await screen.findByText(formatCopy("lastSession.summary", { minutes: 10, title: "Física" }))).toBeTruthy();
    expect((await sqlite.useCases.focus.loadSnapshot()).activeSession).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: FOCUS_COPY.back }));
    await waitFor(() => expect(screen).toHavePathname("/"));
    expect(await screen.findByText(formatCopy("lastSession.summary", { minutes: 10, title: "Física" }))).toBeTruthy();
  });
});
