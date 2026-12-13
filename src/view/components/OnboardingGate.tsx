import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { useOnboardingGateViewModel } from "@/viewmodel/useOnboardingGateViewModel";
import { cosmicColors } from "../theme/tokens";

/**
 * Ponto raiz do onboarding. Montado uma vez em `src/app/_layout.tsx`: na primeira abertura leva o estudante
 * à apresentação e, enquanto verifica, cobre a tela com o fundo do app para a Início não piscar (atrás da
 * splash nativa, que a raiz mantém até `onReady`).
 */
export type OnboardingGateProps = {
  /**
   * Chamado uma vez quando a verificação termina (com sucesso, falha ou prazo vencido). A raiz usa para
   * esconder a splash nativa só quando já se sabe qual tela mostrar, sem quadro vazio entre as duas splashes.
   */
  onReady?: () => void;
};

export const OnboardingGate = ({ onReady }: OnboardingGateProps) => {
  const [{ checking }] = useOnboardingGateViewModel();
  useEffect(() => {
    if (!checking) onReady?.();
  }, [checking, onReady]);
  if (!checking) return null;
  return <View pointerEvents="auto" accessible={false} importantForAccessibility="no-hide-descendants" style={styles.cover} />;
};

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: cosmicColors.background },
});
