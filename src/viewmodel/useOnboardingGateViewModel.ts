import { router, usePathname } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { container, resolveUseCase } from "@/di/container";
import type { IOnboardingUseCases } from "@/usecase/iOnboardingUseCases";

/**
 * Prazo da consulta "já viu a apresentação?" (ms). Enquanto ela não responde, a splash nativa fica na tela;
 * se o prazo vencer, o app segue para a Início como numa falha, para o acesso nunca ficar bloqueado (#354).
 */
export const ONBOARDING_GATE_TIMEOUT_MS = 3000;

export type OnboardingGateState = {
  /** Verdadeiro até saber se a apresentação deve aparecer; a View cobre a tela para não piscar a Início. */
  checking: boolean;
};

export type OnboardingGateActions = Record<never, never>;

/**
 * ViewModel da raiz do app: na abertura, leva o estudante ao onboarding se ele ainda não o viu.
 * Se a consulta falhar ou passar do prazo, o app segue para a Início (o acesso nunca fica bloqueado por essa
 * verificação).
 */
export const useOnboardingGateViewModel = (
  override?: IOnboardingUseCases,
): [OnboardingGateState, OnboardingGateActions] => {
  const onboarding = resolveUseCase(override, container.useCases.onboarding);
  const [checking, setChecking] = useState(true);
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const pendingOnboardingRef = useRef(false);

  useEffect(() => {
    pathnameRef.current = pathname;
    if (pathname === "/onboarding") {
      pendingOnboardingRef.current = false;
      return;
    }
    if (pathname === "/" && pendingOnboardingRef.current) {
      pendingOnboardingRef.current = false;
      router.replace("/onboarding");
    }
  }, [pathname]);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const verify = async () => {
      let show = false;
      try {
        const timeout = new Promise<boolean>((resolve) => {
          timer = setTimeout(() => resolve(false), ONBOARDING_GATE_TIMEOUT_MS);
        });
        show = await Promise.race([onboarding.shouldShow(), timeout]);
      } catch {
        show = false;
      } finally {
        clearTimeout(timer);
      }
      if (!active) return;
      if (show) {
        if (pathnameRef.current === "/") {
          router.replace("/onboarding");
        } else if (pathnameRef.current !== "/onboarding") {
          pendingOnboardingRef.current = true;
        }
      }
      setChecking(false);
    };
    void verify();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [onboarding]);

  return [{ checking: checking && pathname === "/" }, {}];
};
