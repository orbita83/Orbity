import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { container, resolveUseCase } from "@/di/container";
import {
  constellations,
  worlds,
  type CosmosSnapshot,
} from "@/model/entities/cosmos";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";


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
      setMessage("Não foi possível carregar o Cosmos. Tente novamente.");
    }
  }, [cosmos]);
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
      const suppressMessage = await operation();
      setSnapshot(await cosmos.load());
      setMessage(suppressMessage ? "" : feedback);
      return true;
    } catch {
      setMessage("Confira o saldo e tente novamente.");
      await reload();
      return false;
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
        }, "Planeta equipado para o modo foco.");
      },
      purchase: (id: string, feedback: string) =>
        act(async () => (await cosmos.purchase(id)).completed, feedback),
    },
  ];
}
