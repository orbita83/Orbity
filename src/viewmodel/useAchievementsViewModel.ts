import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { BackHandler, Platform } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import type { AchievementProgress } from "@/model/entities/achievement";
import { SchemaVersionError } from "@/model/errors";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";

export type AchievementsErrorKey = "error.persistence" | "error.schema";

export type AchievementsState = {
  loading: boolean;
  errorKey: AchievementsErrorKey | null;
  /** Conquistas que aparecem na lista: as visíveis e as secretas já descobertas, filtradas pela busca. */
  items: readonly AchievementProgress[];
  /** Secretas ainda não descobertas: só a quantidade aparece (conquistas.md D13). */
  secretsLeft: number;
  query: string;
  /** Conquista em destaque, vinda do toque no toast. */
  highlightId: string | null;
  /** Conquista com o detalhe aberto (#333), ou `null`. */
  selected: AchievementProgress | null;
};

export type AchievementsActions = {
  setQuery: (query: string) => void;
  /** Abre o detalhe da conquista (FL-0013, passo 3). */
  openDetail: (id: string) => void;
  /** Fecha o detalhe e volta à lista. */
  closeDetail: () => void;
  reload: () => Promise<void>;
  /** Volta para Meu perfil, de onde o atalho Conquistas abre. */
  handleReturnToProfile: () => void;
};

/** Busca sem diferenciar maiúsculas, minúsculas e acentos (FL-0013, 3a). */
const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

/**
 * Tela Conquistas (UC-0013, FL-0013, issue #216). Carrega o catálogo com o progresso ao ganhar foco,
 * esconde as secretas ainda não descobertas (também da busca) e volta para Meu perfil pelo botão da
 * tela e pelo voltar do Android.
 */
export const useAchievementsViewModel = (
  achievementUseCases?: IAchievementUseCases,
): [AchievementsState, AchievementsActions] => {
  const useCases = resolveUseCase(achievementUseCases, container.useCases.achievements);
  const params = useLocalSearchParams<{ highlight?: string }>();
  const [all, setAll] = useState<readonly AchievementProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorKey, setErrorKey] = useState<AchievementsErrorKey | null>(null);
  const [query, setQuery] = useState("");
  // `undefined`: segue o destaque vindo do toast (abre o detalhe dele); `null`: fechado.
  const [chosenId, setChosenId] = useState<string | null | undefined>(undefined);
  const [lastHighlight, setLastHighlight] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    try {
      const next = await useCases.listAchievements();
      if (request !== latestRequest.current) return;
      setAll(next);
      setErrorKey(null);
    } catch (error) {
      if (request !== latestRequest.current) return;
      setErrorKey(error instanceof SchemaVersionError ? "error.schema" : "error.persistence");
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [useCases]);

  const handleReturnToProfile = useCallback(() => {
    router.replace("/profile");
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  // O voltar do Android só é tratado enquanto a tela está em foco.
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        handleReturnToProfile();
        return true;
      });
      return () => subscription.remove();
    }, [handleReturnToProfile]),
  );

  const { items, secretsLeft } = useMemo(() => {
    const discovered = all.filter((item) => !item.definition.hidden || item.unlocked);
    const term = normalize(query);
    return {
      items: term
        ? discovered.filter((item) => normalize(`${item.definition.title} ${item.definition.criterion}`).includes(term))
        : discovered,
      secretsLeft: all.length - discovered.length,
    };
  }, [all, query]);

  const highlightId = typeof params.highlight === "string" && params.highlight !== "" ? params.highlight : null;
  // Um toque novo no toast (outro destaque) volta a abrir o detalhe, mesmo depois de fechado o anterior.
  if (highlightId !== lastHighlight) {
    setLastHighlight(highlightId);
    setChosenId(undefined);
  }
  const selectedId = chosenId === undefined ? highlightId : chosenId;
  const selected = useMemo(
    () => all.find((item) => item.definition.id === selectedId && (!item.definition.hidden || item.unlocked)) ?? null,
    [all, selectedId],
  );

  const openDetail = useCallback((id: string) => setChosenId(id), []);
  const closeDetail = useCallback(() => setChosenId(null), []);

  return [
    { loading, errorKey, items, secretsLeft, query, highlightId, selected },
    { setQuery, openDetail, closeDetail, reload, handleReturnToProfile },
  ];
};
