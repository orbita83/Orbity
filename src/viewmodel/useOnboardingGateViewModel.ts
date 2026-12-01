import { router } from "expo-router";
import { useEffect, useState } from "react";
import { container, resolveUseCase } from "@/di/container";
import type { IOnboardingUseCases } from "@/usecase/iOnboardingUseCases";

export type OnboardingGateState = {
  /** Verdadeiro até saber se a apresentação deve aparecer; a View cobre a tela para não piscar a Início. */
  checking: boolean;
};

export type OnboardingGateActions = Record<never, never>;

/**
 * ViewModel da raiz do app: na abertura, leva o estudante ao onboarding se ele ainda não o viu.
 * Se a consulta falhar, o app segue para a Início (o acesso nunca fica bloqueado por essa verificação).
 */
export const useOnboardingGateViewModel = (
  override?: IOnboardingUseCases,
): [OnboardingGateState, OnboardingGateActions] => {
  const onboarding = resolveUseCase(override, container.useCases.onboarding);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      let show = false;
      try {
        show = await onboarding.shouldShow();
      } catch {
        show = false;
      }
      if (!active) return;
      if (show) router.replace("/onboarding");
      setChecking(false);
    };
    void verify();
    return () => {
      active = false;
    };
  }, [onboarding]);

  return [{ checking }, {}];
};
