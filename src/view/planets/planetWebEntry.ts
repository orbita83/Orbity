import {
  mountPlanetCanvas,
  type PlanetBootTiming,
  type PlanetCanvasHandle,
  type PlanetScenePayload,
} from "./mountPlanetCanvas";

type PlanetBridgeMessage =
  | { type: "boot" | "ready" }
  | ({ type: "timing" } & PlanetBootTiming)
  | { type: "error"; message: string };

declare global {
  interface Window {
    ReactNativeWebView?: {
      postMessage: (data: string) => void;
    };
    __orbityPlanetUpdate?: (payload: PlanetScenePayload) => void;
  }
}

function post(message: PlanetBridgeMessage) {
  window.ReactNativeWebView?.postMessage(JSON.stringify(message));
}

function formatError(value: unknown, fallback: string): string {
  if (value instanceof Error) return value.message;
  if (typeof value === "string" && value.length > 0) return value;
  return fallback;
}

let handle: PlanetCanvasHandle | null = null;

window.addEventListener("error", (event) => {
  post({
    type: "error",
    message: formatError(event.error ?? event.message, "window-error"),
  });
});

window.addEventListener("unhandledrejection", (event) => {
  post({
    type: "error",
    message: formatError(event.reason, "unhandledrejection"),
  });
});

window.__orbityPlanetUpdate = (payload: PlanetScenePayload) => {
  try {
    if (handle) {
      handle.update(payload);
      return;
    }
    const root = document.getElementById("root");
    if (!root) {
      post({ type: "error", message: "root-element-missing" });
      return;
    }
    handle = mountPlanetCanvas(root, payload, {
      onReady: () => post({ type: "ready" }),
      onTiming: (timing) => post({ type: "timing", ...timing }),
      onError: (message) => post({ type: "error", message }),
    });
  } catch (error) {
    post({ type: "error", message: formatError(error, "planet-update-failed") });
  }
};

window.addEventListener("beforeunload", () => {
  handle?.dispose();
  handle = null;
});

post({ type: "boot" });
