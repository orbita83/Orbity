import type { createAppContainer } from "@/di/container";

type AppContainer = ReturnType<typeof createAppContainer>;

let active: AppContainer | null = null;

/** Define o container que as telas vão usar no teste atual (#549). */
export function setActiveAppContainer(app: AppContainer | null): void {
  active = app;
}

/**
 * Fábrica do `jest.mock("@/di/container")` dos testes de integração de telas (#549). Mantém tudo do módulo
 * real e troca só o `container` global, que as ViewModels resolvem quando a tela não recebe casos de uso,
 * pelo container isolado do teste. Fica num módulo sem importar o app para não criar dependência circular
 * com o próprio mock.
 *
 * Uso, no topo do arquivo de teste:
 * `jest.mock("@/di/container", () => jest.requireActual("../fixtures/activeAppContainer").appContainerModule());`
 */
export function appContainerModule(): Record<string, unknown> {
  const actual = jest.requireActual<Record<string, unknown>>("@/di/container");
  return Object.defineProperty({ ...actual }, "container", {
    enumerable: true,
    get: () => {
      if (!active) throw new Error("Nenhum container ativo: renderize a tela com renderApp().");
      return active;
    },
  });
}
