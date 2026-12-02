/* global jest */
// O Jest não registra o TurboModule nativo RNCWebViewModule do react-native-webview.
jest.mock("react-native-webview", () => {
  const MockWebView = () => null;
  return { __esModule: true, default: MockWebView, WebView: MockWebView };
});
