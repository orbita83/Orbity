import { useOnboardingViewModel } from "../viewmodel/useOnboardingViewModel";
import { OnboardingSplash } from "./components/OnboardingSplash";
import { OnboardingScreenContent } from "./onboarding-content";
import { useReduceMotion } from "./theme/useReduceMotion";

/** Tela Onboarding (F0): liga a ViewModel à splash inicial e à apresentação (OnboardingScreenContent). */
const OnboardingScreen = () => {
  const [state, actions] = useOnboardingViewModel();
  // Sem movimento até o sistema responder: a entrada do onboarding não anima antes de saber a preferência.
  const reduceMotion = useReduceMotion(true);

  if (state.showSplash) {
    return (
      <OnboardingSplash
        reduceMotion={reduceMotion}
        onContinue={actions.handleDismissSplash}
      />
    );
  }

  return (
    <OnboardingScreenContent
      step={state.step}
      totalSteps={state.totalSteps}
      isLastStep={state.isLastStep}
      reduceMotion={reduceMotion}
      onNext={actions.handleNext}
      onBack={actions.handleBack}
      onSkip={actions.handleSkip}
    />
  );
};

export default OnboardingScreen;
