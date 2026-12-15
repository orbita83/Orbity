import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, BackHandler, Platform } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import type { IOnboardingUseCases } from "@/usecase/iOnboardingUseCases";

/** Quantidade de passos da apresentação (padrão F0, design-system/05-padroes.md). */
export const ONBOARDING_STEP_COUNT = 4;

/**
 * Duração da tela 0 (Splash) antes de avançar automaticamente para o primeiro passo (ms). Com o leitor de
 * tela ligado não há avanço automático (WCAG 2.2.1): o estudante avança pelo botão "Continuar".
 */
export const ONBOARDING_SPLASH_DURATION_MS = 1000;

/**
 * Prazo para registrar a conclusão ao sair por Pular ou Começar (ms). Se a gravação não responder, a saída
 * segue mesmo assim, e a gravação continua em segundo plano: o acesso nunca fica preso nela (#354).
 */
export const ONBOARDING_LEAVE_TIMEOUT_MS = 3000;

export type OnboardingState = {
  /** Verdadeiro enquanto exibe a splash inicial (tela 0) antes dos quatro passos. */
  showSplash: boolean;
  /** Passo atual, de 1 a `totalSteps`. */
  step: number;
  totalSteps: number;
  isLastStep: boolean;
};

export type OnboardingActions = {
  /** Encerra a splash imediatamente e mostra o primeiro passo da apresentação. */
  handleDismissSplash: () => void;
  /** Avança um passo; no último passo conclui a apresentação e abre a Início (ou volta a Configurações). */
  handleNext: () => void;
  /** Volta um passo; no primeiro passo não faz nada. */
  handleBack: () => void;
  /** Pula a apresentação (✕) a qualquer momento e abre a Início. */
  handleSkip: () => void;
};

/**
 * Estado e navegação do onboarding (F0). Começa pela splash interna (tela 0) e avança para os quatro
 * passos após um intervalo breve ou por toque; com o leitor de tela ligado, só por toque. Concluir e pular têm o mesmo efeito: registram que a
 * apresentação foi vista e trocam para a Início. Se o registro falhar, o estudante segue para a Início
 * do mesmo jeito (nada bloqueia o acesso, 05-padroes.md F0); a apresentação só reaparece na próxima
 * abertura. No Android, o voltar do sistema volta um passo a partir do passo 2 e, na splash ou no
 * primeiro passo, segue o comportamento padrão.
 *
 * Aberta por "Como funciona?" em Configurações (`from=settings`, #379), a apresentação recomeça no
 * passo 1 sem a splash e, ao concluir ou pular, volta para Configurações em vez da Início.
 */
export const useOnboardingViewModel = (override?: IOnboardingUseCases): [OnboardingState, OnboardingActions] => {
  const onboarding = resolveUseCase(override, container.useCases.onboarding);
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromSettings = from === "settings";
  const [showSplash, setShowSplash] = useState(true);
  const [step, setStep] = useState(1);
  const leavingRef = useRef(false);
  // Visita em foco: muda a cada foco e vira null ao perder o foco. Uma conclusão só navega se ainda for
  // da visita que a iniciou, para não fechar uma ajuda reaberta de Configurações.
  const visitRef = useRef<number | null>(null);
  const visitCountRef = useRef(0);
  // null enquanto a consulta ao sistema não responde: o avanço automático só começa com a resposta "desligado".
  const [screenReaderEnabled, setScreenReaderEnabled] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      visitCountRef.current += 1;
      visitRef.current = visitCountRef.current;
      leavingRef.current = false;
      // A tela continua montada entre as visitas: rever a ajuda sempre começa do primeiro passo.
      if (fromSettings) {
        setShowSplash(false);
        setStep(1);
      }
      return () => {
        visitRef.current = null;
      };
    }, [fromSettings]),
  );

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((enabled) => {
        if (active) setScreenReaderEnabled(enabled);
      })
      .catch(() => {
        if (active) setScreenReaderEnabled(false);
      });
    const subscription = AccessibilityInfo.addEventListener("screenReaderChanged", (enabled: boolean) => {
      if (active) setScreenReaderEnabled(enabled);
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const handleDismissSplash = useCallback(() => {
    setShowSplash(false);
  }, []);

  useEffect(() => {
    if (!showSplash || screenReaderEnabled !== false) return;
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, ONBOARDING_SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [showSplash, screenReaderEnabled]);

  const handleLeave = useCallback(async () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    const visit = visitRef.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const saving = onboarding.complete();
      // Se o prazo vencer, a gravação segue sozinha; uma falha depois disso não fica sem tratamento.
      saving.catch(() => undefined);
      const deadline = new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ONBOARDING_LEAVE_TIMEOUT_MS);
      });
      await Promise.race([saving, deadline]);
    } catch {
      // Falha ao registrar não impede o acesso à Início.
    } finally {
      clearTimeout(timer);
    }
    if (visit !== null && visitRef.current === visit) {
      router.replace(fromSettings ? "/settings" : "/");
    }
  }, [fromSettings, onboarding]);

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
      if (Platform.OS !== "android" || showSplash || step === 1) return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        handleBack();
        return true;
      });
      return () => subscription.remove();
    }, [handleBack, showSplash, step]),
  );

  return [
    { showSplash, step, totalSteps: ONBOARDING_STEP_COUNT, isLastStep: step === ONBOARDING_STEP_COUNT },
    { handleDismissSplash, handleNext, handleBack, handleSkip },
  ];
};
