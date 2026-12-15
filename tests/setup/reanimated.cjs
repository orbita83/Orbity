/* global jest */
// O Jest não tem o runtime nativo de worklets: o mapa do céu (pinça e arraste) usa os mocks oficiais.
jest.mock("react-native-worklets", () => require("react-native-worklets/src/mock"));
// No Reanimated 4.7, o mock oficial importa o index, que roda o inicializador nativo e chama
// setCSSEventHandler no JSReanimated, que lança erro no Jest. O inicializador da web não registra
// o handler das animações CSS nativas, que não existem no Jest.
jest.mock("react-native-reanimated/src/initializers", () =>
  jest.requireActual("react-native-reanimated/src/initializers.ts"),
);
jest.mock("react-native-reanimated", () => require("react-native-reanimated/mock"));
