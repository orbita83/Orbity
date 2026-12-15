import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import {
  constellations,
  worlds,
  type CosmosSnapshot,
} from "@/model/entities/cosmos";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";

const LOAD_ERROR = "Não foi possível carregar o Cosmos. Tente novamente.";
/** Folga depois do vencimento, para a releitura já encontrar a visualização encerrada. */
const EXPIRY_MARGIN_MS = 250;
/** Intervalo até tentar de novo quando a releitura do vencimento falha. */
const EXPIRY_RETRY_MS = 5000;

export type { FocusWorld } from "@/model/entities/cosmos";
export type CosmosState = {
  constellations: typeof constellations;
  worlds: typeof worlds;
  visible: boolean;
  snapshot: CosmosSnapshot | null;
  busy: boolean;
  message: string;
};
export type CosmosActions = {
  reload(): Promise<void>;
  equip(id: string): Promise<void>;
  purchase(id: string, feedback: string): Promise<boolean>;
};
export function useCosmosViewModel(
  override?: ICosmosUseCases,
): [CosmosState, CosmosActions] {
  const cosmos = resolveUseCase(override, container.useCases.cosmos);
  const [snapshot, setSnapshot] = useState<CosmosSnapshot | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const lock = useRef(false);
  const reload = useCallback(async () => {
    try {
      setSnapshot(await cosmos.load());
    } catch {
      setMessage(LOAD_ERROR);
    }
  }, [cosmos]);
  // Com a visualização liberada por código ativa, relê no vencimento e ao voltar do segundo plano:
  // a tela aberta não pode continuar mostrando astros que o estudante ainda não conquistou.
  const previewUntil = snapshot?.previewUntil ?? null;
  useEffect(() => {
    if (!previewUntil) return;
    let active = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    // Uma falha passageira não pode deixar a visualização vencida na tela: tenta de novo até conseguir.
    const refresh = async () => {
      if (retry) clearTimeout(retry);
      retry = undefined;
      try {
        const next = await cosmos.load();
        if (active) setSnapshot(next);
      } catch {
        if (!active) return;
        setMessage(LOAD_ERROR);
        retry = setTimeout(() => void refresh(), EXPIRY_RETRY_MS);
      }
    };
    const timer = setTimeout(() => void refresh(), Math.max(0, Date.parse(previewUntil) - Date.now()) + EXPIRY_MARGIN_MS);
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => {
      active = false;
      clearTimeout(timer);
      if (retry) clearTimeout(retry);
      appState.remove();
    };
  }, [previewUntil, cosmos]);
  useFocusEffect(
    useCallback(() => {
      setVisible(true);
      void reload();
      return () => setVisible(false);
    }, [reload]),
  );
  async function act(
    operation: () => Promise<boolean>,
    feedback: string,
  ): Promise<boolean> {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    try {
      let suppressMessage: boolean;
      try {
        suppressMessage = await operation();
      } catch {
        setMessage("Confira o saldo e tente novamente.");
        await reload();
        return false;
      }
      // A operação já foi confirmada: uma falha ao atualizar o snapshot não a desfaz.
      try {
        setSnapshot(await cosmos.load());
        setMessage(suppressMessage ? "" : feedback);
      } catch {
        setMessage(LOAD_ERROR);
      }
      return true;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return [
    { snapshot, message, busy, visible, constellations, worlds },
    {
      reload,
      equip: async (id: string) => {
        await act(async () => {
          await cosmos.equip(id);
          return false;
        }, "Astro equipado para o modo foco.");
      },
      purchase: (id: string, feedback: string) =>
        act(async () => (await cosmos.purchase(id)).completed, feedback),
    },
  ];
}
