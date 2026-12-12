import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { constellations, worlds } from "@/model/entities/cosmos";
import { CosmosContent } from "@/view/cosmos-content";
import type { CosmosActions, CosmosState } from "@/viewmodel/useCosmosViewModel";

jest.mock("@/view/components/FocusWorldPlanet", () => ({
  FocusWorldPlanet: () => null,
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

const renderCosmos = (
  snapshotOverrides?: Partial<CosmosState>["snapshot"],
  overrides: Partial<CosmosState> & { actions?: CosmosActions } = {},
) => {
  const actions: CosmosActions = overrides.actions ?? {
    reload: jest.fn(async () => undefined),
    equip: jest.fn(async () => undefined),
    purchase: jest.fn(async () => true),
  };
  const snapshot =
    snapshotOverrides === undefined
      ? { balance: 100, lit: [], equipped: "default-observatory" }
      : snapshotOverrides;
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CosmosContent
        constellations={constellations}
        worlds={worlds}
        visible
        snapshot={snapshot}
        busy={false}
        message=""
        {...overrides}
        actions={actions}
      />
    </SafeAreaProvider>,
  ).then(() => ({ actions }));
};

// O mapa fica oculto para o leitor de tela (os chips são o caminho acessível); os testes o consultam mesmo assim.
const HIDDEN = { includeHiddenElements: true };

type JsonNode = { props?: { supportedOrientations?: string[] }; children?: unknown[] | null };
/** Procura na árvore renderizada as orientações declaradas pelo Modal. */
function findOrientations(node: unknown): string[] | undefined {
  if (!node || typeof node !== "object") return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findOrientations(child);
      if (found) return found;
    }
    return undefined;
  }
  const json = node as JsonNode;
  return json.props?.supportedOrientations ?? findOrientations(json.children);
}

describe("CosmosContent", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("exibe cabeçalho com título Cosmos e pílula de saldo com pluralização correta", async () => {
    await renderCosmos({
      balance: 100,
      lit: [],
      equipped: "default-observatory",
    });
    expect(screen.getByRole("header", { name: "Cosmos" })).toBeTruthy();
    expect(screen.getByLabelText("Poeira estelar: 100")).toBeTruthy();
    expect(screen.getByText("100")).toBeTruthy();
    expect(screen.queryByText(/★ 100/)).toBeNull();

    await renderCosmos({
      balance: 1,
      lit: [],
      equipped: "default-observatory",
    });
    expect(screen.getByLabelText("Poeira estelar: 1")).toBeTruthy();

    await renderCosmos({
      balance: 0,
      lit: [],
      equipped: "default-observatory",
    });
    expect(screen.getByLabelText("Poeira estelar: 0")).toBeTruthy();
  });

  it("exibe Carregando saldo… enquanto snapshot é null", async () => {
    await renderCosmos(null);
    expect(screen.getByRole("header", { name: "Cosmos" })).toBeTruthy();
    expect(screen.getByText("Carregando saldo…")).toBeTruthy();
  });

  it("dispara ignição somente após compra confirmada e cancela timer ao trocar de aba ou desmontar", async () => {
    const clearSpy = jest.spyOn(global, "clearTimeout");
    const purchase = jest.fn(async () => true);
    const view = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <CosmosContent
          constellations={constellations}
          worlds={worlds}
          visible
          snapshot={{ balance: 10, lit: [], equipped: "default-observatory" }}
          busy={false}
          message=""
          actions={{
            reload: jest.fn(async () => undefined),
            equip: jest.fn(async () => undefined),
            purchase,
          }}
        />
      </SafeAreaProvider>,
    );

    await fireEvent.press(screen.getByTestId("constellation-star-hit-lyra-1", HIDDEN));
    await fireEvent.press(
      screen.getByRole("button", { name: /Acender 2 de poeira estelar em Vega/ }),
    );
    expect(purchase).toHaveBeenCalledTimes(1);
    expect(
      screen.getByTestId("constellation-ignition-lyra-1", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();

    clearSpy.mockClear();
    await fireEvent.press(screen.getByRole("tab", { name: /Cygnus/ }));
    expect(clearSpy).toHaveBeenCalled();
    expect(
      screen.queryByTestId("constellation-ignition-lyra-1", {
        includeHiddenElements: true,
      }),
    ).toBeNull();

    await fireEvent.press(screen.getByTestId("constellation-star-hit-cyg-1", HIDDEN));
    await fireEvent.press(
      screen.getByRole("button", { name: /Acender 2 de poeira estelar em Deneb/ }),
    );
    expect(
      screen.getByTestId("constellation-ignition-cyg-1", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();

    clearSpy.mockClear();
    await view.unmount();
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();

    await act(async () => {
      jest.runOnlyPendingTimers();
    });
  });

  it("não dispara ignição quando compra é rejeitada", async () => {
    const purchase = jest.fn(async () => false);
    await renderCosmos(
      { balance: 10, lit: [], equipped: "default-observatory" },
      {
        actions: {
          reload: jest.fn(async () => undefined),
          equip: jest.fn(async () => undefined),
          purchase,
        },
      },
    );

    await fireEvent.press(screen.getByTestId("constellation-star-hit-lyra-1", HIDDEN));
    await fireEvent.press(
      screen.getByRole("button", { name: /Acender 2 de poeira estelar em Vega/ }),
    );
    expect(purchase).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByTestId("constellation-ignition-lyra-1", {
        includeHiddenElements: true,
      }),
    ).toBeNull();
  });

  it("não calcula texto de desbloqueio inline na View ao comprar a última estrela", async () => {
    const purchase = jest.fn(async () => true);
    await renderCosmos(
      {
        balance: 10,
        lit: ["lyra-1", "lyra-2", "lyra-3", "lyra-4"],
        equipped: "default-observatory",
      },
      {
        actions: {
          reload: jest.fn(async () => undefined),
          equip: jest.fn(async () => undefined),
          purchase,
        },
      },
    );

    await fireEvent.press(screen.getByTestId("constellation-star-hit-lyra-5", HIDDEN));
    await fireEvent.press(
      screen.getByRole("button", { name: /Acender 3 de poeira estelar em Sulafat/ }),
    );
    expect(purchase).toHaveBeenCalledWith("lyra-5", "Sulafat está acesa.");
  });

  it("mostra a meta como progresso e a dica até escolher uma estrela", async () => {
    await renderCosmos({ balance: 10, lit: ["lyra-1", "lyra-2"], equipped: "default-observatory" });
    expect(
      screen.getByRole("progressbar", { name: "2 de 5 estrelas acesas para liberar Cristais de Lyra" }),
    ).toBeTruthy();
    expect(screen.getByText("2/5")).toBeTruthy();
    expect(screen.getByLabelText("Bônus ao completar: 4 de poeira estelar")).toBeTruthy();
    expect(screen.queryByText(/Complete Lyra/)).toBeNull();
    expect(screen.getByText("Toque numa estrela")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Vega, acesa" }));
    expect(screen.queryByText("Toque numa estrela")).toBeNull();
  });

  it("mostra a reflexão só depois de acesa e o que falta quando o saldo não basta", async () => {
    await renderCosmos({ balance: 1, lit: ["lyra-1"], equipped: "default-observatory" });
    const lyra = constellations[0];
    const [vega, second] = lyra.stars;

    await fireEvent.press(screen.getByRole("button", { name: "Vega, acesa" }));
    expect(screen.getByText(vega.reflection)).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: new RegExp(`^${second.name}, apagada`) }));
    expect(screen.queryByText(second.reflection)).toBeNull();
    const missing = screen.getByRole("button", {
      name: new RegExp(`Faltam .* para acender ${second.name}`),
    });
    expect(missing.props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("abre o mapa do céu pelo botão do cabeçalho, desabilitado enquanto o saldo carrega", async () => {
    await renderCosmos(null);
    expect(screen.getByRole("button", { name: "Abrir mapa do céu" }).props.accessibilityState).toMatchObject({
      disabled: true,
    });

    await renderCosmos({ balance: 0, lit: [], equipped: "default-observatory" });
    await fireEvent.press(screen.getByRole("button", { name: "Abrir mapa do céu" }));
    expect(screen.getByRole("header", { name: "Seu céu" })).toBeTruthy();
    // ACE-11: o modal do mapa não trava a orientação em retrato.
    expect(findOrientations(screen.toJSON())).toEqual(["portrait", "landscape"]);
    await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("header", { name: "Seu céu" })).toBeNull();
  });
});
