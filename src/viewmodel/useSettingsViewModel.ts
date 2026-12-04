import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { BackHandler, Platform } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import { PRIVACY_POLICY_URL } from "@/model/entities/privacyPolicy";
import { ExternalLinkServiceError } from "@/model/errors";
import type { IPrivacyUseCases } from "@/usecase/iPrivacyUseCases";

/** Tela de onde Configurações foi aberta: o voltar leva de volta a ela. */
export type SettingsReturnTo = "home" | "profile";

export type SettingsState = {
  policyUrl: string;
  returnTo: SettingsReturnTo;
  openingPolicy: boolean;
  error: string | null;
};

export type SettingsActions = {
  /** Volta para a tela de origem: Início (engrenagem) ou Meu perfil (atalho Configurações). */
  handleReturn: () => void;
  handleOpenPrivacyPolicy: () => Promise<void>;
};

/**
 * Estado e navegação de Configurações. Volta para a tela de origem (`from=home` vem da engrenagem do
 * Início; sem ele, Meu perfil) pelo botão da tela e, no Android, pelo voltar do sistema, inclusive
 * quando a tela foi aberta direto pela URL.
 */
export const useSettingsViewModel = (override?: IPrivacyUseCases): [SettingsState, SettingsActions] => {
  const privacy = resolveUseCase(override, container.useCases.privacy);
  const { from } = useLocalSearchParams<{ from?: string }>();
  const returnTo: SettingsReturnTo = from === "home" ? "home" : "profile";
  const [openingPolicy, setOpeningPolicy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const openingRef = useRef(false);
  const handleOpenPrivacyPolicy = useCallback(async () => {
    if (openingRef.current) return;
    openingRef.current = true;
    setOpeningPolicy(true);
    setError(null);
    try {
      await privacy.openPolicy();
    } catch (cause) {
      setError(cause instanceof ExternalLinkServiceError
        ? cause.message
        : "Não foi possível abrir a política de privacidade. Tente novamente ou copie o endereço abaixo para o navegador.");
    } finally {
      openingRef.current = false;
      setOpeningPolicy(false);
    }
  }, [privacy]);
  const handleReturn = useCallback(() => {
    router.replace(returnTo === "home" ? "/" : "/profile");
  }, [returnTo]);

  // O voltar do Android só é tratado enquanto a tela está em foco.
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        handleReturn();
        return true;
      });
      return () => subscription.remove();
    }, [handleReturn]),
  );

  return [{ policyUrl: PRIVACY_POLICY_URL, returnTo, openingPolicy, error }, { handleReturn, handleOpenPrivacyPolicy }];
};
