import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { BackHandler, Platform } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import type { AchievementProgress } from "@/model/entities/achievement";
import { SchemaVersionError } from "@/model/errors";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";

export type AchievementsErrorKey = "error.persistence" | "error.schema";

/** Última coleta, para a tela animar as moedas e anunciar o resultado ao leitor de tela. */
export type AchievementCollect = {
  /** Conquista coletada, ou `"all"` no Coletar tudo. */
  readonly target: string;
  readonly amount: number;
  /** Saldo lido depois desta coleta, ou `null` se não deu para ler (o anúncio fica só com a quantidade). */
  readonly balance: number | null;
  /** Muda a cada coleta, para a tela disparar a animação mesmo com o mesmo valor. */
  readonly key: number;
};

/** Estrelas que faltam coletar de uma conquista (0 se bloqueada ou já coletada). */
export const pendingStarsOf = (item: AchievementProgress): number =>
  item.unlocked ? Math.max(item.definition.reward - item.collected, 0) : 0;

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
  /** Saldo de estrelas do Cosmos (`null` enquanto carrega ou sem o Cosmos). */
  balance: number | null;
  /** Conquistas com estrelas para coletar e o total delas. */
  pendingCount: number;
  pendingStars: number;
  /** Coleta em andamento (id ou `"all"`), para desabilitar o botão e evitar toque duplo. */
  collecting: string | null;
  lastCollect: AchievementCollect | null;
  /** Tela de onde Conquistas foi aberta: o voltar leva de volta a ela (`from=home` vem do Início). */
  returnTo: "home" | "settings";
};

export type AchievementsActions = {
  /** Coleta as estrelas de uma conquista (ODS 1.4). */
  collect: (id: string) => Promise<void>;
  /** Coleta de uma vez as estrelas de todas as conquistas pendentes. */
  collectAll: () => Promise<void>;
  setQuery: (query: string) => void;
  /** Abre o detalhe da conquista (FL-0013, passo 3). */
  openDetail: (id: string) => void;
  /** Fecha o detalhe e volta à lista. */
  closeDetail: () => void;
  reload: () => Promise<void>;
  /** Volta para a tela de origem: Início (atalho do troféu) ou Configurações. */
  handleReturn: () => void;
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
 * esconde as secretas ainda não descobertas (também da busca) e volta para a tela de origem (Início
 * ou Configurações) pelo botão da tela e pelo voltar do Android.
 */
export const useAchievementsViewModel = (
  achievementUseCases?: IAchievementUseCases,
  cosmosUseCases?: ICosmosUseCases,
): [AchievementsState, AchievementsActions] => {
  const useCases = resolveUseCase(achievementUseCases, container.useCases.achievements);
  // Em testes que injetam só as conquistas, o saldo fica de fora.
  const cosmos =
    achievementUseCases && !cosmosUseCases ? undefined : resolveUseCase(cosmosUseCases, container.useCases.cosmos);
  const params = useLocalSearchParams<{ highlight?: string; from?: string }>();
  const returnTo = params.from === "home" ? "home" : "settings";
  const [all, setAll] = useState<readonly AchievementProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorKey, setErrorKey] = useState<AchievementsErrorKey | null>(null);
  const [query, setQuery] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [collecting, setCollecting] = useState<string | null>(null);
  const [lastCollect, setLastCollect] = useState<AchievementCollect | null>(null);
  // `undefined`: segue o destaque vindo do toast (abre o detalhe dele); `null`: fechado.
  const [chosenId, setChosenId] = useState<string | null | undefined>(undefined);
  const [lastHighlight, setLastHighlight] = useState<string | null>(null);
  const latestRequest = useRef(0);
  const collectKey = useRef(0);
  const collectingRef = useRef(false);

  const loadBalance = useCallback(async (): Promise<number | null> => {
    if (!cosmos) return null;
    try {
      const next = (await cosmos.load()).balance;
      setBalance(next);
      return next;
    } catch {
      // O saldo é complementar: sem ele, a lista e a coleta continuam.
      return null;
    }
  }, [cosmos]);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    void loadBalance();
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
  }, [loadBalance, useCases]);

  const runCollect = useCallback(
    async (target: string, run: () => Promise<number>) => {
      // Toque duplo não dispara duas coletas (a coleta já é idempotente; isto evita som e animação em dobro).
      if (collectingRef.current) return;
      collectingRef.current = true;
      setCollecting(target);
      try {
        const amount = await run();
        const listing = useCases.listAchievements();
        // A rejeição é tratada no await abaixo; isto só evita o aviso de rejeição sem tratamento.
        listing.catch(() => undefined);
        // O anúncio sai só depois do saldo novo, para não ler o saldo de antes da coleta, e sai mesmo
        // se a releitura da lista falhar: as estrelas já entraram.
        const balanceAfter = await loadBalance();
        if (amount > 0) setLastCollect({ target, amount, balance: balanceAfter, key: ++collectKey.current });
        setAll(await listing);
        setErrorKey(null);
      } catch (error) {
        setErrorKey(error instanceof SchemaVersionError ? "error.schema" : "error.persistence");
        // Parte das estrelas pode já estar salva (a coleta grava uma a uma): relê a lista e o saldo, mantendo o erro.
        void Promise.all([useCases.listAchievements().then(setAll), loadBalance()]).catch(() => undefined);
      } finally {
        collectingRef.current = false;
        setCollecting(null);
      }
    },
    [loadBalance, useCases],
  );

  const collect = useCallback((id: string) => runCollect(id, () => useCases.collectStars(id)), [runCollect, useCases]);
  const collectAll = useCallback(() => runCollect("all", () => useCases.collectAllStars()), [runCollect, useCases]);

  const handleReturn = useCallback(() => {
    router.replace(returnTo === "home" ? "/" : "/settings");
  }, [returnTo]);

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
        handleReturn();
        return true;
      });
      return () => subscription.remove();
    }, [handleReturn]),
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

  const pending = useMemo(() => all.filter((item) => pendingStarsOf(item) > 0), [all]);
  const pendingStars = pending.reduce((sum, item) => sum + pendingStarsOf(item), 0);

  return [
    {
      loading,
      errorKey,
      items,
      secretsLeft,
      query,
      highlightId,
      selected,
      balance,
      pendingCount: pending.length,
      pendingStars,
      collecting,
      lastCollect,
      returnTo,
    },
    { collect, collectAll, setQuery, openDetail, closeDetail, reload, handleReturn },
  ];
};
