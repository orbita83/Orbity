import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { container, resolveUseCase } from "@/di/container";
import type { Star } from "@/model/entities/star";
import { SchemaVersionError } from "@/model/errors";
import type { IStreakUseCases } from "@/usecase/iStreakUseCases";

export type CosmosView = "graph" | "list";

export type CosmosState = {
  status: "loading" | "error" | "ready";
  error: { retryable: boolean } | null;
  /** Estrelas conquistadas em ordem cronológica (RF-0018: só as conquistadas, nunca bloqueadas). */
  stars: readonly Star[];
  view: CosmosView;
  selectedId: string | null;
};

export type CosmosActions = {
  retry: () => Promise<void>;
  handleChangeView: (view: CosmosView) => void;
  /** Toque numa estrela do grafo: seleciona; tocar de novo na mesma, ou no fundo, limpa. */
  handleSelect: (id: string | null) => void;
  handleClearSelection: () => void;
  /** Toque num item da lista: abre a constelação com a estrela selecionada. */
  handleOpenFromList: (id: string) => void;
};

/**
 * Estado da tela Cosmos (RF-0018, FL-0012). Recarrega as estrelas ao ganhar foco, para refletir o que foi
 * conquistado em Tarefas e Rotinas. Um recarregamento que falha depois de pronto mantém o que já está na tela.
 */
export const useCosmosViewModel = (override?: IStreakUseCases): [CosmosState, CosmosActions] => {
  const streak = resolveUseCase(override, container.useCases.streak);
  const [status, setStatus] = useState<CosmosState["status"]>("loading");
  const [error, setError] = useState<CosmosState["error"]>(null);
  const [stars, setStars] = useState<readonly Star[]>([]);
  const [view, setView] = useState<CosmosView>("graph");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const loaded = useRef(false);
  const latestRequest = useRef(0);
  const mounted = useRef(true);

  const fetchStars = useCallback((): Promise<void> => {
    const request = ++latestRequest.current;
    const isCurrent = () => mounted.current && request === latestRequest.current;
    return streak.listStars().then(
      (next) => {
        if (!isCurrent()) return;
        loaded.current = true;
        setStars(next);
        setError(null);
        setStatus("ready");
        // Uma seleção que já não existe é descartada.
        setSelectedId((current) => (current && next.some((star) => star.id === current) ? current : null));
      },
      (caught: unknown) => {
        if (!isCurrent() || loaded.current) return;
        setError({ retryable: !(caught instanceof SchemaVersionError) });
        setStatus("error");
      },
    );
  }, [streak]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchStars();
    }, [fetchStars]),
  );

  const retry = useCallback((): Promise<void> => {
    setStatus("loading");
    setError(null);
    return fetchStars();
  }, [fetchStars]);

  const handleChangeView = useCallback((next: CosmosView) => setView(next), []);
  const handleSelect = useCallback(
    (id: string | null) => setSelectedId((current) => (id === null || id === current ? null : id)),
    [],
  );
  const handleClearSelection = useCallback(() => setSelectedId(null), []);
  const handleOpenFromList = useCallback((id: string) => {
    setSelectedId(id);
    setView("graph");
  }, []);

  return [
    { status, error, stars, view, selectedId },
    { retry, handleChangeView, handleSelect, handleClearSelection, handleOpenFromList },
  ];
};
