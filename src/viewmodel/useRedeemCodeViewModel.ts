import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import { DomainError } from "@/model/errors";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";

export type RedeemCodeState = {
  readonly code: string;
  readonly applying: boolean;
  readonly error: string | null;
  /** Aviso enquanto a visualização dos astros está ativa; `null` quando não há. */
  readonly statusText: string | null;
};

export type RedeemCodeActions = {
  readonly setCode: (value: string) => void;
  readonly submit: () => Promise<void>;
};

const toStatusText = (until: string | null): string | null =>
  until
    ? `Todos os astros estão liberados para visualização até ${new Date(until).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      })}.`
    : null;

/**
 * Campo de código de Configurações: aplica o código que libera todos os astros do Cosmos para
 * visualização por um tempo e mostra até quando vale. Nada do que o estudante conquistou muda.
 */
export const useRedeemCodeViewModel = (override?: ICosmosUseCases): [RedeemCodeState, RedeemCodeActions] => {
  const cosmos = resolveUseCase(override, container.useCases.cosmos);
  const [code, setCodeState] = useState("");
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUntil, setPreviewUntil] = useState<string | null>(null);
  const applyingRef = useRef(false);

  // Relê ao ganhar foco: a visualização pode ter acabado desde a última vez que a tela esteve aberta.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      cosmos
        .getPreviewUntil()
        .then((until) => {
          if (active) setPreviewUntil(until);
        })
        // O aviso é acessório: sem ele, o campo continua funcionando.
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, [cosmos]),
  );

  // O aviso some quando a visualização acaba, mesmo com a tela aberta, e é conferido ao voltar do segundo plano.
  useEffect(() => {
    if (!previewUntil) return;
    const timer = setTimeout(() => setPreviewUntil(null), Math.max(0, Date.parse(previewUntil) - Date.now()));
    const appState = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      cosmos
        .getPreviewUntil()
        .then(setPreviewUntil)
        .catch(() => undefined);
    });
    return () => {
      clearTimeout(timer);
      appState.remove();
    };
  }, [previewUntil, cosmos]);

  const setCode = useCallback((value: string) => {
    setCodeState(value);
    setError(null);
  }, []);

  const submit = useCallback(async () => {
    if (applyingRef.current || code.trim() === "") return;
    applyingRef.current = true;
    setApplying(true);
    setError(null);
    const submitted = code;
    try {
      const result = await cosmos.redeemCode(submitted);
      setPreviewUntil(result.previewUntil);
      // Só limpa o que foi aplicado: se o estudante já digitou outra coisa durante o envio, o rascunho fica.
      setCodeState((current) => (current === submitted ? "" : current));
    } catch (cause) {
      setError(cause instanceof DomainError ? cause.message : "Não foi possível aplicar o código. Tente novamente.");
    } finally {
      applyingRef.current = false;
      setApplying(false);
    }
  }, [code, cosmos]);

  return [{ code, applying, error, statusText: toStatusText(previewUntil) }, { setCode, submit }];
};
