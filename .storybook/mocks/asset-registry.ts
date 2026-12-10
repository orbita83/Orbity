// O Skia web pede o AssetRegistry do React Native para carregar imagens por require(), e o
// react-native-svg web pede o mesmo registro em @react-native/assets-registry/registry.
// As histórias não usam imagens por require(), e o react-native-web não tem esse módulo.
export function getAssetByID(): undefined {
  return undefined;
}
