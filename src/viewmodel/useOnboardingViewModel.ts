import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { BackHandler, Platform } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import type { IOnboardingUseCases } from "@/usecase/iOnboardingUseCases";

/** Quantidade de passos da apresentação (padrão F0, design-system/05-padroes.md). */
export const ONBOARDING_STEP_COUNT = 4;

export type OnboardingState = {
  /** Passo atual, de 1 a `totalSteps`. */
  step: number;
  totalSteps: number;
  isLastStep: boolean;
};

export type OnboardingActions = {
  /** Avança um passo; no último passo conclui a apresentação e abre a Início. */
  handleNext: () => void;
  /** Volta um passo; no primeiro passo não faz nada. */
  handleBack: () => void;
  /** Pula a apresentação (✕) a qualquer momento e abre a Início. */
  handleSkip: () => void;
};

/**
 * Estado e navegação do onboarding (F0). Concluir e pular têm o mesmo efeito: registram que a apresentação
 * foi vista e trocam para a Início. Se o registro falhar, o estudante segue para a Início do mesmo jeito
 * (nada bloqueia o acesso, 05-padroes.md F0); a apresentação só reaparece na próxima abertura.
 * No Android, o voltar do sistema volta um passo e, no primeiro, segue o comportamento padrão.
 */
export const useOnboardingViewModel = (override?: IOnboardingUseCases): [OnboardingState, OnboardingActions] => {
  const onboarding = resolveUseCase(override, container.useCases.onboarding);
  const [step, setStep] = useState(1);
  const leavingRef = useRef(false);

  const handleLeave = useCallback(async () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    try {
      await onboarding.complete();
    } catch {
      // Falha ao registrar não impede o acesso à Início.
    }
    router.replace("/");
  }, [onboarding]);

  const handleNext = useCallback(() => {
    if (step < ONBOARDING_STEP_COUNT) {
      setStep(step + 1);
      return;
    }
    void handleLeave();
  }, [handleLeave, step]);

  const handleBack = useCallback(() => {
    setStep((current) => Math.max(1, current - 1));
  }, []);

  const handleSkip = useCallback(() => {
    void handleLeave();
  }, [handleLeave]);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android" || step === 1) return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        handleBack();
        return true;
      });
      return () => subscription.remove();
    }, [handleBack, step]),
  );

  return [
    { step, totalSteps: ONBOARDING_STEP_COUNT, isLastStep: step === ONBOARDING_STEP_COUNT },
    { handleNext, handleBack, handleSkip },
  ];
};
