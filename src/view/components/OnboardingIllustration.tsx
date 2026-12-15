import { StyleSheet, View } from "react-native";
import { ONBOARDING_COPY } from "../onboardingCopy";
import { themes } from "../theme/tokens";
import { OnboardingConcludeDemo } from "./OnboardingConcludeDemo";
import { OnboardingFocusDemo } from "./OnboardingFocusDemo";
import { OnboardingRevealDemo } from "./OnboardingRevealDemo";
import { OnboardingUniverseDemo } from "./OnboardingUniverseDemo";

const theme = themes.cosmic;
/** Largura máxima das demonstrações: em telas largas elas não esticam além de um cartão legível. */
const DEMO_MAX_WIDTH = 360;

export type OnboardingIllustrationProps = {
  /** Passo do onboarding (1 a 4); cada um tem a sua demonstração. */
  step: number;
  reduceMotion?: boolean;
};

/**
 * Demonstração de cada passo do onboarding. O passo 1 é só uma imagem, com o resumo lido pelo leitor de
 * tela. Os passos 2 a 4 são exemplos que o estudante toca (concluir, ajustar o tempo, acender estrelas):
 * ficam fora de qualquer "imagem" para que cada controle tenha o seu papel, nome e estado. Os exemplos
 * têm altura livre, que cresce com a fonte ampliada (WCAG 1.4.4), e não gravam nada.
 */
export const OnboardingIllustration = ({ step, reduceMotion = false }: OnboardingIllustrationProps) => {
  if (step === 2) {
    return (
      <View style={styles.demo}>
        <OnboardingConcludeDemo reduceMotion={reduceMotion} />
      </View>
    );
  }
  if (step === 3) {
    return (
      <View style={styles.demo}>
        <OnboardingFocusDemo reduceMotion={reduceMotion} />
      </View>
    );
  }
  if (step === 4) {
    return (
      <View style={styles.demo}>
        <OnboardingRevealDemo reduceMotion={reduceMotion} />
      </View>
    );
  }
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={ONBOARDING_COPY.universe.summary}>
      <OnboardingUniverseDemo reduceMotion={reduceMotion} />
    </View>
  );
};

const styles = StyleSheet.create({
  demo: { alignSelf: "stretch", maxWidth: DEMO_MAX_WIDTH, minHeight: theme.target.minSize },
});
