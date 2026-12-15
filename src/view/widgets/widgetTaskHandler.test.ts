import type { WidgetTaskHandlerProps } from "react-native-android-widget";

import { widgetTaskHandler } from "@/view/widgets/widgetTaskHandler";

const mockRequestWidgetUpdate = jest.fn(async (_: { widgetName: string; renderWidget: () => unknown }) => undefined);
jest.mock("react-native-android-widget", () => ({
  requestWidgetUpdate: (options: { widgetName: string; renderWidget: () => unknown }) => mockRequestWidgetUpdate(options),
}));

const mockState = { snapshot: "estado" };
const mockLoad = jest.fn(async (_toggled?: unknown) => mockState);
const mockRun = jest.fn(async (_action: string, _data: unknown) => "t1");
jest.mock("@/viewmodel/orbityWidgetViewModel", () => ({
  loadOrbityWidgetState: (toggled?: unknown) => mockLoad(toggled),
  runOrbityWidgetAction: (action: string, data: unknown) => mockRun(action, data),
}));

jest.mock("@/view/widgets/orbity-widgets", () => ({
  ORBITY_WIDGET_NAMES: ["OrbityFull", "OrbityTasks", "OrbityFocus", "OrbityCosmos", "OrbityAchievements"],
  renderOrbityWidget: (name: string, state: unknown) => ({ name, state }),
}));

const propsFor = (overrides: Partial<WidgetTaskHandlerProps>): WidgetTaskHandlerProps =>
  ({
    widgetInfo: { widgetName: "OrbityTasks", widgetId: 1, width: 0, height: 0 },
    widgetAction: "WIDGET_UPDATE",
    renderWidget: jest.fn(),
    ...overrides,
  }) as unknown as WidgetTaskHandlerProps;

describe("widgetTaskHandler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("#282: depois de uma ação, redesenha o widget tocado e os outros com o mesmo estado", async () => {
    const renderWidget = jest.fn();
    await widgetTaskHandler(
      propsFor({ widgetAction: "WIDGET_CLICK", clickAction: "TOGGLE_TASK", clickActionData: { id: "t1" }, renderWidget }),
    );

    expect(mockRun).toHaveBeenCalledWith("TOGGLE_TASK", { id: "t1" });
    expect(mockLoad).toHaveBeenCalledTimes(1);
    expect(renderWidget).toHaveBeenCalledWith({ name: "OrbityTasks", state: mockState });
    const updated = mockRequestWidgetUpdate.mock.calls.map(([options]) => options.widgetName);
    expect(updated).toEqual(["OrbityFull", "OrbityFocus", "OrbityCosmos", "OrbityAchievements"]);
    expect(mockRequestWidgetUpdate.mock.calls[0][0].renderWidget()).toEqual({ name: "OrbityFull", state: mockState });
  });

  it("#282: numa atualização do sistema, sem ação, redesenha só o widget pedido", async () => {
    const renderWidget = jest.fn();
    await widgetTaskHandler(propsFor({ widgetAction: "WIDGET_UPDATE", renderWidget }));

    expect(mockRun).not.toHaveBeenCalled();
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
