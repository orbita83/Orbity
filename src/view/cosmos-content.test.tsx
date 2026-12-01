import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { cosmosStarsExample } from "@/view/__fixtures__/cosmosStars.fixture";
import { CosmosScreenContent, type CosmosScreenContentProps } from "@/view/cosmos-content";
import { COSMOS_COPY, STAR_CATALOG, starFact, starName } from "@/view/cosmosCopy";
import { PUNITIVE_TERMS } from "@/view/homeCopy";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 760 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };

const renderContent = async (overrides: Partial<CosmosScreenContentProps> = {}) => {
  const props: CosmosScreenContentProps = {
    status: "ready",
    error: null,
    stars: cosmosStarsExample,
    view: "list",
    selectedId: null,
    reduceMotion: true,
    onRetry: jest.fn(),
    onChangeView: jest.fn(),
    onSelect: jest.fn(),
    onClearSelection: jest.fn(),
    onOpenFromList: jest.fn(),
    ...overrides,
  };
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CosmosScreenContent {...props} />
    </SafeAreaProvider>,
  );
  return props;
};

describe("CosmosScreenContent", () => {
  it("mostra título, subtítulo e o total de estrelas", async () => {
    await renderContent();

    expect(screen.getByRole("header", { name: COSMOS_COPY.title })).toBeTruthy();
    expect(screen.getByText(COSMOS_COPY.subtitle)).toBeTruthy();
    expect(screen.getByLabelText("24 estrelas")).toBeTruthy();
  });

  it("na lista mostra as estrelas, a mais recente primeiro, e abre a escolhida na constelação", async () => {
    const props = await renderContent();
    const newest = cosmosStarsExample[cosmosStarsExample.length - 1];

    expect(screen.getAllByRole("button", { name: /estrela de/i })).toHaveLength(24);
    await fireEvent.press(screen.getAllByRole("button", { name: /estrela de/i })[0]);

    expect(props.onOpenFromList).toHaveBeenCalledWith(newest.id);
  });

  it("alterna entre Constelação e Lista com o estado marcado", async () => {
    const props = await renderContent({ view: "list" });

    expect(screen.getByRole("radio", { name: COSMOS_COPY.viewList }).props.accessibilityState.checked).toBe(true);
    await fireEvent.press(screen.getByRole("radio", { name: COSMOS_COPY.viewGraph }));

    expect(props.onChangeView).toHaveBeenCalledWith("graph");
  });

  it("na constelação oferece uma área acessível por estrela, os controles de zoom e ativa pelo leitor de tela", async () => {
    const props = await renderContent({ view: "graph", selectedId: cosmosStarsExample[1].id });
    // O grafo mede a própria área no layout; no teste informamos o tamanho.
    await fireEvent(screen.getByLabelText(COSMOS_COPY.graphLabel), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 358, height: 500 } },
    });

    expect(screen.getAllByRole("button", { name: /estrela de/i })).toHaveLength(24);
    expect(screen.getByRole("button", { name: COSMOS_COPY.zoomIn })).toBeTruthy();
    expect(screen.getByRole("button", { name: COSMOS_COPY.zoomOut })).toBeTruthy();
    expect(screen.getByRole("button", { name: COSMOS_COPY.recenter })).toBeTruthy();
    const star = screen.getByRole("button", { name: new RegExp(`^${starName(0)}, `) });
    await fireEvent(star, "accessibilityAction", { nativeEvent: { actionName: "activate" } });

    expect(props.onSelect).toHaveBeenCalledWith(cosmosStarsExample[0].id);
    expect(screen.getByRole("button", { name: new RegExp(`^${starName(1)}, `) }).props.accessibilityState.selected).toBe(true);
  });

  it("o zoom aproxima e afasta sem quebrar a constelação", async () => {
    await renderContent({ view: "graph" });
    await fireEvent(screen.getByLabelText(COSMOS_COPY.graphLabel), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 358, height: 500 } },
    });

    await fireEvent.press(screen.getByRole("button", { name: COSMOS_COPY.zoomIn }));
    await fireEvent.press(screen.getByRole("button", { name: COSMOS_COPY.zoomOut }));
    await fireEvent.press(screen.getByRole("button", { name: COSMOS_COPY.recenter }));

    expect(screen.getAllByRole("button", { name: /estrela de/i })).toHaveLength(24);
  });

  it("mostra o detalhe da estrela selecionada e fecha pelo botão", async () => {
    const selected = cosmosStarsExample[8];
    const props = await renderContent({ view: "graph", selectedId: selected.id });

    expect(screen.getByRole("header", { name: starName(8) })).toBeTruthy();
    expect(screen.getByText(starFact(8))).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: COSMOS_COPY.closeDetail }));

    expect(props.onClearSelection).toHaveBeenCalledTimes(1);
  });

  it("mostra a mensagem acolhedora quando não há estrelas e esconde a alternância", async () => {
    await renderContent({ stars: [] });

    expect(screen.getByText(COSMOS_COPY.empty)).toBeTruthy();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it("mostra erro com nova tentativa", async () => {
    const props = await renderContent({ status: "error", error: { retryable: true }, stars: [] });

    await fireEvent.press(screen.getByRole("button", { name: COSMOS_COPY.retry }));

    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("não oferece nova tentativa quando o banco é de versão mais nova", async () => {
    await renderContent({ status: "error", error: { retryable: false }, stars: [] });

    expect(screen.getByText(COSMOS_COPY.errorSchema)).toBeTruthy();
    expect(screen.queryByRole("button", { name: COSMOS_COPY.retry })).toBeNull();
  });
});

describe("textos do Cosmos", () => {
  it("não usam termos punitivos", () => {
    const texts = [...Object.values(COSMOS_COPY), ...STAR_CATALOG.flat()].join(" ").toLowerCase();

    PUNITIVE_TERMS.forEach((term) => expect(texts).not.toContain(term.toLowerCase()));
  });

  it("repetem o catálogo com numeral romano depois da 24ª estrela", () => {
    expect(starName(0)).toBe("Sirius");
    expect(starName(24)).toBe("Sirius II");
    expect(starName(49)).toBe("Canopus III");
    expect(starFact(24)).toBe(starFact(0));
  });
});
