import { useWindowDimensions } from "react-native";
import { accessibilityTokens } from "./tokens";

/**
 * Indica se a escala de fonte do sistema chegou a `text.large-scale` (150%). Linhas com vários elementos
 * (avatar, ícone, resumo, seta) usam isso para empilhar e deixar a largura toda para o texto, que então
 * quebra entre palavras em vez de no meio delas (06-acessibilidade.md, Texto ampliado; WCAG 1.4.4 e 1.4.10).
 * Acompanha a mudança da preferência com o app aberto.
 */
export function useLargeText(): boolean {
  const { fontScale } = useWindowDimensions();
  return fontScale >= accessibilityTokens.text.largeScale;
}
