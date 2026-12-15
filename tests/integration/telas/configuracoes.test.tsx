import { screen } from "expo-router/testing-library";

import { renderApp } from "../../fixtures/renderApp";
import { createSqliteApp, type SqliteApp } from "../../fixtures/sqliteAppContainer";

jest.mock("@/di/container", () => jest.requireActual("../../fixtures/activeAppContainer").appContainerModule());

// Integração de telas (#549): "Sua jornada", em Configurações, calculada dos dados gravados pelos casos de uso.
describe("telas integradas: Configurações e perfil", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    sqlite = createSqliteApp({ now: "2026-11-16T10:00:00-03:00" });
  });

  afterEach(() => sqlite.close());

  it("as métricas de Sua jornada refletem a tarefa, as conquistas, o tempo de foco e a estrela acesa", async () => {
    const { tasks, focus, cosmos, achievements } = sqlite.useCases;
    const task = await tasks.createTask({ title: "Física" });
    await tasks.toggleTaskCompletion(task.id);
    await focus.startSession({ targetKind: "standalone-task", targetId: task.id, durationMinutes: 25 });
    sqlite.clock.advanceMinutes(25);
    // Passa para a pausa antes de encerrar: encerrar direto no fim do ciclo ainda não conta o ciclo (#589).
    await focus.advanceCycle();
    await focus.endSession();
    await focus.whenSideEffectsSettled?.();
    // 1 da tarefa e 3 do bloco de 25 min de foco: dá para acender a primeira estrela de Lyra (custo 3).
    await cosmos.purchase("lyra-1");
    const list = await achievements.listAchievements();
    const unlocked = list.filter((item) => item.unlocked).map((item) => item.definition.id);
    // A tarefa libera a Primeira tarefa e a sessão de foco, a Primeira sessão de foco.
    expect(unlocked).toEqual(expect.arrayContaining(["first-task", "first-focus"]));

    await renderApp(sqlite, "/settings");

    expect(await screen.findByRole("header", { name: "Sua jornada" })).toBeTruthy();
    expect(await screen.findByLabelText("1 dia de sequência")).toBeTruthy();
    expect(screen.getByLabelText(`${unlocked.length} de ${list.length} conquistas`)).toBeTruthy();
    expect(screen.getByLabelText("25 minutos de estudo")).toBeTruthy();
    expect(screen.getByLabelText("1 estrela acesa")).toBeTruthy();
  });
});
