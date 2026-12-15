import type { WidgetTaskHandlerProps } from "react-native-android-widget";

import { widgetTaskHandler } from "@/view/widgets/widgetTaskHandler";

const mockRequestWidgetUpdate = jest.fn(async (_: { widgetName: string; renderWidget: () => unknown }) => undefined);
jest.mock("react-native-android-widget", () => ({
  requestWidgetUpdate: (options: { widgetName: string; renderWidget: () => unknown }) => mockRequestWidgetUpdate(options),
}));

const mockState = { snapshot: "estado" };
const mockResult = { toggled: null, failedAction: "TOGGLE_TASK" };
const mockLoad = jest.fn(async (_after?: unknown) => mockState);
const mockRun = jest.fn(async (_action: string, _data: unknown) => mockResult);
jest.mock("@/viewmodel/orbityWidgetViewModel", () => ({
  loadOrbityWidgetState: (after?: unknown) => mockLoad(after),
  runOrbityWidgetAction: (action: string, data: unknown) => mockRun(action, data),
}));

jest.mock("@/view/widgets/orbity-widgets", () => ({
  ORBITY_WIDGET_NAMES: ["OrbityFull", "OrbityTasks", "OrbityFocus", "OrbityCosmos", "OrbityAchievements"],
  renderOrbityWidget: (name: string, state: unknown, size?: { width: number; height: number }) =>
    size ? { name, state, height: size.height } : { name, state },
}));

const propsFor = (overrides: Partial<WidgetTaskHandlerProps>): WidgetTaskHandlerProps =>
  ({
    widgetInfo: { widgetName: "OrbityTasks", widgetId: 1, width: 320, height: 140 },
    widgetAction: "WIDGET_UPDATE",
    renderWidget: jest.fn(),
    ...overrides,
  }) as unknown as WidgetTaskHandlerProps;

describe("widgetTaskHandler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("#282: depois de uma ação, redesenha o widget tocado, as outras instâncias dele e os outros widgets com o mesmo estado", async () => {
    const renderWidget = jest.fn();
    await widgetTaskHandler(
      propsFor({ widgetAction: "WIDGET_CLICK", clickAction: "TOGGLE_TASK", clickActionData: { id: "t1" }, renderWidget }),
    );

    expect(mockRun).toHaveBeenCalledWith("TOGGLE_TASK", { id: "t1" });
    // NIE-9: o resultado da ação (inclusive a falha) chega ao desenho.
    expect(mockLoad).toHaveBeenCalledWith(mockResult);
    // O desenho usa o tamanho que o launcher informa.
    expect(renderWidget).toHaveBeenCalledWith({ name: "OrbityTasks", state: mockState, height: 140 });
    const updated = mockRequestWidgetUpdate.mock.calls.map(([options]) => options.widgetName);
    // Inclui o nome do widget tocado: outra instância dele também precisa do estado novo.
    expect(updated).toEqual(["OrbityFull", "OrbityTasks", "OrbityFocus", "OrbityCosmos", "OrbityAchievements"]);
    expect(mockRequestWidgetUpdate.mock.calls[0][0].renderWidget()).toEqual({ name: "OrbityFull", state: mockState });
  });

  it("#282: numa atualização do sistema, sem ação, redesenha só o widget pedido", async () => {
    const renderWidget = jest.fn();
    await widgetTaskHandler(propsFor({ widgetAction: "WIDGET_UPDATE", renderWidget }));

    expect(mockRun).not.toHaveBeenCalled();
    expect(mockLoad).toHaveBeenCalledWith(undefined);
    expect(renderWidget).toHaveBeenCalledTimes(1);
    expect(mockRequestWidgetUpdate).not.toHaveBeenCalled();
  });

  it("#282: uma falha ao redesenhar os outros widgets não desfaz a ação nem o widget tocado", async () => {
    mockRequestWidgetUpdate.mockRejectedValueOnce(new Error("launcher indisponível"));
    const renderWidget = jest.fn();
    await expect(
      widgetTaskHandler(propsFor({ widgetAction: "WIDGET_CLICK", clickAction: "PAUSE_FOCUS", renderWidget })),
    ).resolves.toBeUndefined();

    expect(mockRun).toHaveBeenCalledWith("PAUSE_FOCUS", {});
    expect(renderWidget).toHaveBeenCalledTimes(1);
  });
});
