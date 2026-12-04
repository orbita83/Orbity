import { StyleSheet, View } from "react-native";
import { useOnboardingGateViewModel } from "@/viewmodel/useOnboardingGateViewModel";
import { cosmicColors } from "../theme/tokens";

/**
 * Ponto raiz do onboarding. Montado uma vez em `src/app/_layout.tsx`: na primeira abertura leva o estudante
 * à apresentação e, enquanto verifica, cobre a tela com o fundo do app para a Início não piscar.
 */
export const OnboardingGate = () => {
  const [{ checking }] = useOnboardingGateViewModel();
  if (!checking) return null;
  return <View pointerEvents="auto" accessible={false} importantForAccessibility="no-hide-descendants" style={styles.cover} />;
};

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: cosmicColors.background },
});
