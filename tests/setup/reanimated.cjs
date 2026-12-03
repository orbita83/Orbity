/* global jest */
// O Jest não tem o runtime nativo de worklets: o mapa do céu (pinça e arraste) usa os mocks oficiais.
jest.mock("react-native-worklets", () => require("react-native-worklets/src/mock"));
jest.mock("react-native-reanimated", () => require("react-native-reanimated/mock"));
