import { act, render } from "@testing-library/react-native";
import { worlds } from "@/model/entities/cosmos";
import PlanetScene from "@/view/planets/planet-scene";

type MockWebViewProps = {
  onMessage?: (event: { nativeEvent: { data: string } }) => void;
  onLoadEnd?: () => void;
  onError?: (event: { nativeEvent: { description: string } }) => void;
  onHttpError?: (event: { nativeEvent: { statusCode: number } }) => void;
  onRenderProcessGone?: () => void;
};

const mockInjectJavaScript = jest.fn<void, [string]>();
let mockLatestWebViewProps: MockWebViewProps | null = null;

jest.mock("react-native-webview", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const MockWebView = React.forwardRef<
    { injectJavaScript: jest.Mock },
    MockWebViewProps
  >((props, ref) => {
    mockLatestWebViewProps = props;
    React.useImperativeHandle(ref, () => ({
      injectJavaScript: mockInjectJavaScript,
    }));
    return null;
  });
  MockWebView.displayName = "MockWebView";
  return {
    __esModule: true,
    default: MockWebView,
  };
});

describe("PlanetScene (react-native-webview)", () => {
  beforeEach(() => {
    mockLatestWebViewProps = null;
    mockInjectJavaScript.mockClear();
  });

  it("completa handshake boot -> injectJavaScript -> ready e sincroniza atualizações de estado", async () => {
    const onReady = jest.fn();
    const onUnavailable = jest.fn();

    const view = await render(
      <PlanetScene
        world={worlds[0]}
        size={160}
        progress={0.25}
        running={false}
        onReady={onReady}
        onUnavailable={onUnavailable}
      />,
    );

    expect(mockLatestWebViewProps).not.toBeNull();
    expect(mockInjectJavaScript).not.toHaveBeenCalled();

    await act(async () => {
      mockLatestWebViewProps?.onMessage?.({
        nativeEvent: { data: JSON.stringify({ type: "boot" }) },
      });
    });

    expect(mockInjectJavaScript).toHaveBeenCalledTimes(1);
    const firstScript = mockInjectJavaScript.mock.calls[0]?.[0] ?? "";
    expect(firstScript).toContain("window.__orbityPlanetUpdate");
    expect(firstScript).toContain(worlds[0].id);
    expect(firstScript).toContain('"progress":0.25');

    await act(async () => {
      mockLatestWebViewProps?.onMessage?.({
        nativeEvent: { data: JSON.stringify({ type: "ready" }) },
      });
    });

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(onUnavailable).not.toHaveBeenCalled();

    await view.rerender(
      <PlanetScene
        world={worlds[1]}
        size={160}
        progress={0.9}
        running
        onReady={onReady}
        onUnavailable={onUnavailable}
      />,
    );

    expect(mockInjectJavaScript).toHaveBeenCalledTimes(2);
    const updatedScript = mockInjectJavaScript.mock.calls[1]?.[0] ?? "";
    expect(updatedScript).toContain(worlds[1].id);
    expect(updatedScript).toContain('"progress":0.9');
    expect(updatedScript).toContain('"running":true');
  });

  it("encaminha erro da WebView e renderProcessGone para onUnavailable", async () => {
    const onReady = jest.fn();
    const onUnavailable = jest.fn();

    await render(
      <PlanetScene
        world={worlds[0]}
        size={160}
        progress={0.5}
        running
        onReady={onReady}
        onUnavailable={onUnavailable}
      />,
    );

    await act(async () => {
      mockLatestWebViewProps?.onMessage?.({
        nativeEvent: { data: JSON.stringify({ type: "error", message: "boom" }) },
      });
      mockLatestWebViewProps?.onError?.({
        nativeEvent: { description: "load-failed" },
      });
      mockLatestWebViewProps?.onHttpError?.({
        nativeEvent: { statusCode: 500 },
      });
      mockLatestWebViewProps?.onRenderProcessGone?.();
    });

    expect(onReady).not.toHaveBeenCalled();
    expect(onUnavailable).toHaveBeenNthCalledWith(1, "boom");
    expect(onUnavailable).toHaveBeenNthCalledWith(2, "load-failed");
    expect(onUnavailable).toHaveBeenNthCalledWith(3, "http-500");
    expect(onUnavailable).toHaveBeenNthCalledWith(4, "render-process-gone");
  });

  it("#610: envia a pausa à página e registra a medição da montagem sem tratá-la como pronta", async () => {
    const onReady = jest.fn();
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);
    const view = await render(
      <PlanetScene world={worlds[0]} size={160} progress={1} running={false} onReady={onReady} onUnavailable={jest.fn()} />,
    );
    await act(async () => {
      mockLatestWebViewProps?.onMessage?.({ nativeEvent: { data: JSON.stringify({ type: "boot" }) } });
    });
    expect(mockInjectJavaScript.mock.calls.at(-1)?.[0]).toContain('"paused":false');

    await view.rerender(
      <PlanetScene world={worlds[0]} size={160} progress={1} running={false} paused onReady={onReady} onUnavailable={jest.fn()} />,
    );
    expect(mockInjectJavaScript.mock.calls.at(-1)?.[0]).toContain('"paused":true');

    await act(async () => {
      mockLatestWebViewProps?.onMessage?.({
        nativeEvent: { data: JSON.stringify({ type: "timing", cacheMs: 40, buildMs: 300, firstFrameMs: 650 }) },
      });
    });
    expect(onReady).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(expect.stringContaining("primeiro quadro 650 ms"));
    log.mockRestore();
  });
});
