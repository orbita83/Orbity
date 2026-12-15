import { fireEvent, screen, waitFor } from "expo-router/testing-library";

import { TASKS_COPY } from "@/view/tasksCopy";

import { renderApp } from "../../fixtures/renderApp";
import { createSqliteApp, type SqliteApp } from "../../fixtures/sqliteAppContainer";

jest.mock("@/di/container", () => jest.requireActual("../../fixtures/activeAppContainer").appContainerModule());

// Integração de telas (#549): Tarefas com as ViewModels, a navegação e o container reais sobre o SQLite.
describe("telas integradas: Tarefas", () => {
  let sqlite: SqliteApp;

  beforeEach(() => {
    sqlite = createSqliteApp({ now: "2026-11-16T10:00:00-03:00" });
  });

  afterEach(() => sqlite.close());

  it("criar pela Nova tarefa e voltar mostra a tarefa na lista", async () => {
    await renderApp(sqlite, "/tasks");
    expect(await screen.findByText(TASKS_COPY["empty.title"])).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY.new }));
    await waitFor(() => expect(screen).toHavePathname("/new-task"));
    await fireEvent.changeText(screen.getByLabelText(TASKS_COPY["form.name"]), "Revisar Cálculo");
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["form.submit"] }));

    expect(await screen.findByText(TASKS_COPY["created.title"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: TASKS_COPY["created.action"] }));

    await waitFor(() => expect(screen).toHavePathname("/tasks"));
    expect(await screen.findByText("Revisar Cálculo")).toBeTruthy();
    expect(screen.getByText("1 tarefa pendente")).toBeTruthy();
  });

  it("a busca e os filtros usam os dados gravados, e concluir leva a tarefa para as concluídas", async () => {
    const { tasks } = sqlite.useCases;
    await tasks.createTask({ title: "Estudar PDM" });
    await tasks.createTask({ title: "Ler capítulo de IHC" });
    const done = await tasks.createTask({ title: "Lista de física" });
    await tasks.toggleTaskCompletion(done.id);

    await renderApp(sqlite, "/tasks");
    expect(await screen.findByText("Estudar PDM")).toBeTruthy();
    expect(screen.getByText("2 tarefas pendentes")).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText(TASKS_COPY.search), "ihc");
    await waitFor(() => expect(screen.queryByText("Estudar PDM")).toBeNull());
    expect(screen.getByText("Ler capítulo de IHC")).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(TASKS_COPY.search), "");

    await fireEvent.press(screen.getByRole("radio", { name: `Filtrar por ${TASKS_COPY["filter.completed"]}` }));
    await waitFor(() => expect(screen.getByText("Lista de física")).toBeTruthy());
    expect(screen.queryByText("Estudar PDM")).toBeNull();
    await fireEvent.press(screen.getByRole("radio", { name: `Filtrar por ${TASKS_COPY["filter.all"]}` }));

    await fireEvent.press(await screen.findByRole("checkbox", { name: "Concluir tarefa: Estudar PDM" }));
    await waitFor(() => expect(screen.getByText("1 tarefa pendente")).toBeTruthy());
    expect((await tasks.listTasks()).find((task) => task.title === "Estudar PDM")).toMatchObject({ completed: true });
    // Concluída nesta visita, fica riscada no mesmo lugar (#406); ao trocar de filtro, vai para o grupo.
    expect(screen.getByText("Estudar PDM")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Concluídas, 1" })).toBeTruthy();

    await fireEvent.press(screen.getByRole("radio", { name: `Filtrar por ${TASKS_COPY["filter.pending"]}` }));
    await waitFor(() => expect(screen.queryByText("Estudar PDM")).toBeNull());
    await fireEvent.press(screen.getByRole("radio", { name: `Filtrar por ${TASKS_COPY["filter.all"]}` }));
    expect(await screen.findByRole("button", { name: "Concluídas, 2" })).toBeTruthy();
  });
});
