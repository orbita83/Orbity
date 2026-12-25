import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { constellations, worlds, type CosmosSnapshot } from "@/model/entities/cosmos";
import { CosmosContent } from "@/view/cosmos-content";
import type { CosmosActions, CosmosState } from "@/viewmodel/useCosmosViewModel";

const mockPlanetProps: { reduceMotion?: boolean; paused?: boolean }[] = [];
jest.mock("@/view/components/FocusWorldPlanet", () => ({
  FocusWorldPlanet: (props: { reduceMotion?: boolean; paused?: boolean }) => {
    mockPlanetProps.push(props);
    return null;
  },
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
    jest.restoreAllMocks();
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
          snapshot={{ balance: 10, lit: ["cyg-2"], equipped: "default-observatory" }}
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
      screen.getByRole("button", { name: /Acender 3 de poeira estelar em Vega/ }),
    );
    expect(purchase).toHaveBeenCalledTimes(1);
    expect(
      screen.getByTestId("constellation-ignition-lyra-1", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();

    clearSpy.mockClear();
    await fireEvent.press(screen.getByRole("button", { name: /^Abrir meus astros/ }));
    await fireEvent.press(screen.getByRole("radio", { name: /^Jardim Orbital de Cygnus/ }));
    expect(clearSpy).toHaveBeenCalled();
    expect(
      screen.queryByTestId("constellation-ignition-lyra-1", {
        includeHiddenElements: true,
      }),
    ).toBeNull();

    await fireEvent.press(screen.getByTestId("constellation-star-hit-cyg-1", HIDDEN));
    await fireEvent.press(
      screen.getByRole("button", { name: /Acender 4 de poeira estelar em Deneb/ }),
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
      screen.getByRole("button", { name: /Acender 3 de poeira estelar em Vega/ }),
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
      screen.getByRole("button", { name: /Acender 5 de poeira estelar em Sulafat/ }),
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
    expect(screen.getByLabelText("Dica: Toque numa estrela para ver o custo")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Vega, acesa" }));
    expect(screen.getByLabelText("Dica: Toque numa estrela para ver o custo")).toBeTruthy();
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
    // Sem saldo o botão só fica suave (inactive): segue tocável para abrir o guia de moedas.
    expect(missing.props.accessibilityState).toMatchObject({ disabled: false });
  });

  const shopCosmos = (
    snapshot: CosmosSnapshot | null,
    purchase: CosmosActions["purchase"] = jest.fn(async () => true),
  ) => (
    <SafeAreaProvider initialMetrics={metrics}>
      <CosmosContent
        constellations={constellations}
        worlds={worlds}
        visible
        snapshot={snapshot}
        busy={false}
        message=""
        actions={{
          reload: jest.fn(async () => undefined),
          equip: jest.fn(async () => undefined),
          purchase,
        }}
      />
    </SafeAreaProvider>
  );
  const withLit = (lit: readonly string[], balance = 10): CosmosSnapshot => ({
    balance,
    lit,
    equipped: "default-observatory",
  });
  const lyraStars = constellations[0].stars.map((star) => star.id);
  const openShop = () => fireEvent.press(screen.getByRole("button", { name: /^Abrir meus astros/ }));

  it("abre Meus astros pelo botão do topo, com os planetas numa grade que rola", async () => {
    await render(shopCosmos(withLit(lyraStars)));
    expect(
      screen.getByRole("button", { name: "Abrir meus astros, 1 de 8 astros desbloqueados" }),
    ).toBeTruthy();
    await openShop();

    expect(screen.getByRole("header", { name: "Meus astros" })).toBeTruthy();
    expect(screen.getByTestId("planet-shop-scroll")).toBeTruthy();
    expect(screen.getAllByRole("radio").map((card) => card.props.accessibilityLabel)).toEqual([
      "Cristais de Lyra, constelação Lyra, desbloqueado",
      "Jardim Orbital de Cygnus, constelação Cygnus, bloqueado, 0 de 5 estrelas acesas",
      "Farol de Orion, constelação Orion, bloqueado, 0 de 6 estrelas acesas",
      "Mar Sereno de Vela, constelação Vela, bloqueado, 0 de 4 estrelas acesas",
      "Sistema Solar de Cassiopeia, constelação Cassiopeia, bloqueado, 0 de 5 estrelas acesas",
      "Pulsar de Touro, constelação Touro, bloqueado, 0 de 6 estrelas acesas",
      "Abismo de Sagitário, constelação Sagitário, bloqueado, 0 de 6 estrelas acesas",
      "Hipernova de Carina, constelação Carina, bloqueado, 0 de 5 estrelas acesas",
    ]);
    expect(screen.getAllByRole("radio")[0].props.accessibilityState).toMatchObject({ checked: true });

    await fireEvent.press(screen.getByRole("button", { name: "Fechar meus astros" }));
    expect(screen.queryByRole("header", { name: "Meus astros" })).toBeNull();
  });

  it("leva o planeta escolhido ao preview, com cadeado, constelação abaixo e guia", async () => {
    await render(shopCosmos(withLit(["cyg-1", "cyg-2"])));
    await openShop();
    await fireEvent.press(screen.getByRole("radio", { name: /^Jardim Orbital de Cygnus/ }));

    expect(screen.queryByRole("header", { name: "Meus astros" })).toBeNull();
    expect(screen.getByRole("header", { name: "Jardim Orbital de Cygnus" })).toBeTruthy();
    expect(screen.getByRole("header", { name: "Cygnus" })).toBeTruthy();
    expect(screen.getByTestId("preview-lock", HIDDEN)).toBeTruthy();
    expect(screen.getByLabelText("Jardim Orbital de Cygnus, bloqueado. Faltam 3 estrelas para revelar")).toBeTruthy();
    expect(screen.getByText("Acenda as 3 estrelas que faltam em Cygnus para revelar o astro")).toBeTruthy();
    // As estrelas da constelação continuam à venda logo abaixo.
    expect(screen.getByRole("button", { name: /^Gienah, apagada/ })).toBeTruthy();
    expect(screen.getByLabelText(/^Astro bloqueado\. Acenda as estrelas de Cygnus.*Faltam 3 estrelas/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Equipar no foco" })).toBeNull();

    // Um planeta já revelado não abre o guia nem tem cadeado.
    await render(shopCosmos(withLit(lyraStars)));
    expect(screen.queryByTestId("preview-lock", HIDDEN)).toBeNull();
    expect(screen.getByRole("button", { name: "Equipar no foco" })).toBeTruthy();
  });

  it("revela o planeta com animação depois da ignição da última estrela", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
    const purchase = jest.fn(async () => true);
    const view = await render(shopCosmos(withLit(lyraStars.slice(0, 4)), purchase));
    await act(async () => undefined);
    await fireEvent.press(screen.getByRole("button", { name: /^Sulafat, apagada/ }));
    await fireEvent.press(screen.getByRole("button", { name: /Acender 5 de poeira estelar em Sulafat/ }));
    await view.rerender(shopCosmos(withLit(lyraStars), purchase));

    // Durante a ignição o cadeado continua fechado.
    expect(screen.getByTestId("preview-lock", HIDDEN)).toBeTruthy();
    expect(screen.queryByText("Astro revelado: Cristais de Lyra!")).toBeNull();

    await act(async () => {
      jest.advanceTimersByTime(800);
    });
    expect(screen.getByText("Astro revelado: Cristais de Lyra!")).toBeTruthy();
    // O cadeado segue na árvore enquanto se abre.
    expect(screen.getByTestId("preview-lock", HIDDEN)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Equipar no foco" })).toBeTruthy();
  });

  it("revela o planeta na hora com movimento reduzido", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    const purchase = jest.fn(async () => true);
    const view = await render(shopCosmos(withLit(lyraStars.slice(0, 4)), purchase));
    await act(async () => undefined);
    await fireEvent.press(screen.getByRole("button", { name: /^Sulafat, apagada/ }));
    await fireEvent.press(screen.getByRole("button", { name: /Acender 5 de poeira estelar em Sulafat/ }));
    await view.rerender(shopCosmos(withLit(lyraStars), purchase));

    expect(screen.getByText("Astro revelado: Cristais de Lyra!")).toBeTruthy();
    expect(screen.queryByTestId("preview-lock", HIDDEN)).toBeNull();
  });

  it("mostra o guia de moedas a cada toque no botão de acender sem saldo e chama a nave", async () => {
    // Saldo 3: dá para Vega (3), então ainda não está travado e a nave não aparece sozinha.
    await render(shopCosmos(withLit([], 3)));
    expect(screen.queryByRole("button", { name: "Abrir tutorial: como revelar astros" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Fechar orientação" }));

    await fireEvent.press(screen.getByRole("button", { name: /^Sheliak, apagada/ }));
    await fireEvent.press(screen.getByRole("button", { name: /Faltam \d+ de poeira estelar para acender Sheliak/ }));
    expect(screen.getByTestId("cosmos-guide-demo-coins", HIDDEN)).toBeTruthy();
    expect(screen.getByLabelText(/^Falta poeira estelar\. Conclua tarefas.*Toque na nave/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Abrir tutorial: como revelar astros" })).toBeTruthy();
  });

  it("mostra a nave quando o saldo não dá para nenhuma estrela e a recolhe depois do tutorial", async () => {
    await render(shopCosmos(withLit([], 1)));
    const ship = () => screen.queryByRole("button", { name: "Abrir tutorial: como revelar astros" });
    expect(ship()).toBeTruthy();

    await fireEvent.press(ship()!);
    expect(screen.getByRole("header", { name: "Como revelar astros" })).toBeTruthy();
    expect(screen.getByLabelText(/^Passo 1 de 4\. Ganhe poeira estelar/)).toBeTruthy();
    expect(ship()).toBeNull();
    // A orientação some ao abrir o tutorial.
    expect(screen.queryByRole("button", { name: "Fechar orientação" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Fechar tutorial" }));
    expect(screen.queryByRole("header", { name: "Como revelar astros" })).toBeNull();
    expect(ship()).toBeNull();

    // Travar de novo (tocar em "Faltam") traz a nave de volta.
    await fireEvent.press(screen.getByRole("button", { name: /^Vega, apagada/ }));
    await fireEvent.press(screen.getByRole("button", { name: /Faltam \d+ de poeira estelar para acender Vega/ }));
    expect(ship()).toBeTruthy();
  });

  it("não mostra a nave enquanto o saldo carrega nem com saldo suficiente", async () => {
    const view = await render(shopCosmos(null));
    expect(screen.queryByRole("button", { name: "Abrir tutorial: como revelar astros" })).toBeNull();
    await view.rerender(shopCosmos(withLit([], 10)));
    expect(screen.queryByRole("button", { name: "Abrir tutorial: como revelar astros" })).toBeNull();
  });

  it("ensina a acender a primeira estrela ao abrir a aba, até ser fechado ou expirar", async () => {
    await render(shopCosmos(withLit([], 3)));
    expect(screen.getByLabelText(/^Acenda sua primeira estrela\. Conclua tarefas/)).toBeTruthy();
    expect(screen.getByTestId("cosmos-guide-demo-star", HIDDEN)).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Fechar orientação" }));
    expect(screen.queryByTestId("cosmos-guide-demo-star", HIDDEN)).toBeNull();

    await render(shopCosmos(withLit([], 3)));
    await act(async () => {
      jest.advanceTimersByTime(8000);
    });
    expect(screen.queryByTestId("cosmos-guide-demo-star", HIDDEN)).toBeNull();
  });

  it("não mostra guia nem cadeado enquanto o saldo carrega", async () => {
    const view = await render(shopCosmos(null));
    expect(screen.queryByTestId("cosmos-guide-demo-star", HIDDEN)).toBeNull();
    expect(screen.queryByTestId("preview-lock", HIDDEN)).toBeNull();
    expect(
      screen.getByRole("button", { name: /^Abrir meus astros/ }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
    await view.rerender(shopCosmos(withLit(["lyra-1"], 3)));
    expect(screen.queryByTestId("cosmos-guide-demo-star", HIDDEN)).toBeNull();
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

describe("CosmosContent · planeta 3D fora da aba (#610)", () => {
  it("fora da aba, o planeta só pausa: a cena 3D não troca pela imagem parada", async () => {
    mockPlanetProps.length = 0;
    await renderCosmos(undefined, { visible: false });
    const hidden = mockPlanetProps.at(-1);
    expect(hidden?.paused).toBe(true);

    mockPlanetProps.length = 0;
    await renderCosmos(undefined, { visible: true });
    const shown = mockPlanetProps.at(-1);
    expect(shown?.paused).toBe(false);
    // A visibilidade não liga mais a imagem parada: só a preferência de redução de movimento a liga.
    expect(hidden?.reduceMotion).toBe(shown?.reduceMotion);
  });
});
