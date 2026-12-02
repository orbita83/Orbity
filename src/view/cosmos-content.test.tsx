import { render, screen } from "@testing-library/react-native";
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
  overrides: Partial<CosmosState> = {},
) => {
  const actions: CosmosActions = {
    reload: jest.fn(async () => undefined),
    equip: jest.fn(async () => undefined),
    purchase: jest.fn(async () => undefined),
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
        actions={actions}
        {...overrides}
      />
    </SafeAreaProvider>,
  );
};

describe("CosmosContent", () => {
  it("exibe cabeçalho com título Cosmos e pílula de saldo com pluralização correta", async () => {
    await renderCosmos({
      balance: 100,
      lit: [],
      equipped: "default-observatory",
    });
    expect(screen.getByRole("header", { name: "Cosmos" })).toBeTruthy();
    expect(screen.getByLabelText("100 estrelas disponíveis")).toBeTruthy();
    expect(screen.getByText("100")).toBeTruthy();
    expect(screen.queryByText(/★ 100/)).toBeNull();

    await renderCosmos({
      balance: 1,
      lit: [],
      equipped: "default-observatory",
    });
    expect(screen.getByLabelText("1 estrela disponível")).toBeTruthy();

    await renderCosmos({
      balance: 0,
      lit: [],
      equipped: "default-observatory",
    });
    expect(screen.getByLabelText("0 estrelas disponíveis")).toBeTruthy();
  });

  it("exibe Carregando saldo… enquanto snapshot é null", async () => {
    await renderCosmos(null);
    expect(screen.getByRole("header", { name: "Cosmos" })).toBeTruthy();
    expect(screen.getByText("Carregando saldo…")).toBeTruthy();
  });
});
