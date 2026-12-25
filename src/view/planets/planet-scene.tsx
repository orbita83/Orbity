import { useCallback, useEffect, useRef } from "react";
import { StyleSheet } from "react-native";
import WebView, { type WebViewMessageEvent } from "react-native-webview";
import type { FocusWorld } from "@/model/entities/cosmos";
import { PLANET_SCENE_HTML } from "./planetSceneHtml";

export type PlanetSceneProps = {
  world: FocusWorld;
  size: number;
  progress: number;
  running: boolean;
  /** Tela fora de foco: a cena fica montada, sem desenhar quadros (#610). */
  paused?: boolean;
  onReady: () => void;
  onUnavailable: (reason?: string) => void;
};

type WebViewBridgeEvent =
  | { type: "boot" }
  | { type: "ready" }
  | { type: "timing"; cacheMs: number; buildMs: number; firstFrameMs: number }
  | { type: "error"; message?: string };

function parseBridgeEvent(raw: string): WebViewBridgeEvent | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !("type" in parsed)) {
      return null;
    }
    const record = parsed as { type?: unknown; message?: unknown };
    if (record.type === "boot" || record.type === "ready") {
      return { type: record.type };
    }
    if (record.type === "timing") {
      const timing = parsed as { cacheMs?: unknown; buildMs?: unknown; firstFrameMs?: unknown };
      return {
        type: "timing",
        cacheMs: Number(timing.cacheMs) || 0,
        buildMs: Number(timing.buildMs) || 0,
        firstFrameMs: Number(timing.firstFrameMs) || 0,
      };
    }
    if (record.type === "error") {
      return {
        type: "error",
        message: typeof record.message === "string" ? record.message : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/** Ponte nativa WebGL2 via HTML autocontido em react-native-webview (sem Expo DOM). */
const PlanetScene = ({
  world,
  size,
  progress,
  running,
  paused = false,
  onReady,
  onUnavailable,
}: PlanetSceneProps) => {
  const mountedAt = useRef(0);
  useEffect(() => {
    mountedAt.current = Date.now();
  }, []);
  // No react-native-webview 14, o genérico padrão (undefined) reduz as props a never: `object` mantém as props da WebView.
  const webViewRef = useRef<WebView<object>>(null);
  const bootedRef = useRef(false);
  const latestPayloadRef = useRef({ world, progress, running, paused });
  const callbacksRef = useRef({ onReady, onUnavailable });

  useEffect(() => {
    callbacksRef.current = { onReady, onUnavailable };
  }, [onReady, onUnavailable]);

  const sendPayload = useCallback(() => {
    const serialized = JSON.stringify(latestPayloadRef.current);
    webViewRef.current?.injectJavaScript(
      `window.__orbityPlanetUpdate && window.__orbityPlanetUpdate(${serialized}); true;`,
    );
  }, []);

  useEffect(() => {
    latestPayloadRef.current = { world, progress, running, paused };
    if (bootedRef.current) {
      sendPayload();
    }
  }, [world, progress, running, paused, sendPayload]);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      const parsed = parseBridgeEvent(event.nativeEvent.data);
      if (!parsed) return;
      if (parsed.type === "boot") {
        bootedRef.current = true;
        sendPayload();
        return;
      }
      if (parsed.type === "ready") {
        callbacksRef.current.onReady();
        return;
      }
      if (parsed.type === "timing") {
        if (__DEV__) {
          // Medição da espera no aparelho (#610): o total conta desde a criação da WebView.
          console.log(
            `[PlanetScene] ${latestPayloadRef.current.world.id}: 3D em ${Date.now() - mountedAt.current} ms ` +
              `(na página: cache ${parsed.cacheMs} ms, montagem ${parsed.buildMs} ms, primeiro quadro ${parsed.firstFrameMs} ms)`,
          );
        }
        return;
      }
      if (parsed.type === "error") {
        callbacksRef.current.onUnavailable(parsed.message);
      }
    },
    [sendPayload],
  );

  const handleLoadEnd = useCallback(() => {
    if (!bootedRef.current) {
      sendPayload();
    }
  }, [sendPayload]);

  return (
    <WebView
      ref={webViewRef}
      source={{ html: PLANET_SCENE_HTML, baseUrl: "https://orbity.local/" }}
      originWhitelist={["*"]}
      javaScriptEnabled
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      androidLayerType="hardware"
      pointerEvents="none"
      containerStyle={[styles.container, { width: size, height: size }]}
      style={styles.webview}
      onMessage={handleMessage}
      onLoadEnd={handleLoadEnd}
      onError={(event) =>
        callbacksRef.current.onUnavailable(
          event.nativeEvent.description || "webview-error",
        )
      }
      onHttpError={(event) =>
        callbacksRef.current.onUnavailable(`http-${event.nativeEvent.statusCode}`)
      }
      onRenderProcessGone={() =>
        callbacksRef.current.onUnavailable("render-process-gone")
      }
    />
  );
};

export default PlanetScene;

const styles = StyleSheet.create({
  container: {
    flex: 0,
    backgroundColor: "transparent",
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
});
