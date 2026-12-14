import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { container, resolveUseCase } from "@/di/container";
import type { AchievementDefinition } from "@/model/entities/achievement";
import type { UnlockedWorldEvent } from "@/model/entities/cosmos";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";
import type { ICosmosUseCases } from "@/usecase/iCosmosUseCases";

export type AchievementToastTiming = {
  /** Tempo visível de cada aviso (`motion.toast.visible`). */
  visibleMs: number;
  /** Tempo da saída antes do próximo aviso (`motion.duration.medium`). */
  exitMs: number;
};

export type ToastNotification =
  | {
      readonly kind: "achievement";
      readonly achievement: AchievementDefinition;
    }
  | {
      readonly kind: "planet";
      readonly event: UnlockedWorldEvent;
    };

export type AchievementToastState = {
  /** Conquista em exibição, ou `null` sem conquista ativa. */
  current: AchievementDefinition | null;
  /** Item ativo na fila global (conquista ou planeta desbloqueado). */
  currentItem: ToastNotification | null;
  /** Quantos avisos esperam na fila depois do atual. */
  queued: number;
  /** O aviso atual está saindo: a View anima a saída. */
  leaving: boolean;
};

export type AchievementToastActions = {
  /** Toque no aviso: abre Conquistas para conquistas ou apenas dispensa o aviso para planetas. */
  handlePress: () => void;
  /** Arrastar o aviso para cima (ou a ação de acessibilidade): só dispensa, sem navegar (#539). */
  dismiss: () => void;
};

/**
 * Aviso global de conquista ou planeta desbloqueado (conquistas.md D5 e D10). Assina os
 * desbloqueios numa fila FIFO única e, na montagem, libera em silêncio o progresso de quem vem da 0.1.0 (D4).
 */
export function useAchievementToastViewModel(
  timing: AchievementToastTiming,
  achievementUseCases?: IAchievementUseCases,
  cosmosUseCases?: ICosmosUseCases,
): [AchievementToastState, AchievementToastActions] {
  const useCases = resolveUseCase(
    achievementUseCases,
    container.useCases.achievements,
  );
  const cosmos = resolveUseCase(cosmosUseCases, container.useCases.cosmos);
  const [queue, setQueue] = useState<readonly ToastNotification[]>([]);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentItem = queue[0] ?? null;
  const current =
    currentItem?.kind === "achievement" ? currentItem.achievement : null;

  useEffect(() => {
    const unsubscribeAchievements = useCases.subscribeUnlocked((unlocked) => {
      setQueue((previous) => [
        ...previous,
        ...unlocked.map((achievement) => ({
          kind: "achievement" as const,
          achievement,
        })),
      ]);
    });
    const unsubscribeCosmos = cosmos.subscribeWorldUnlocked((event) => {
      setQueue((previous) => [...previous, { kind: "planet", event }]);
    });
    void useCases.syncSilently().catch(() => undefined);
    return () => {
      unsubscribeAchievements();
      unsubscribeCosmos();
    };
  }, [cosmos, useCases]);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const leave = useCallback(() => {
    clearTimer();
    setLeaving(true);
    timer.current = setTimeout(() => {
      setLeaving(false);
      setQueue((previous) => previous.slice(1));
    }, timing.exitMs);
  }, [timing.exitMs]);

  // Cada aviso fica `visibleMs` na tela e sai sozinho; o próximo da fila entra depois da saída.
  useEffect(() => {
    if (!currentItem) return undefined;
    timer.current = setTimeout(leave, timing.visibleMs);
    return clearTimer;
  }, [currentItem, leave, timing.visibleMs]);

  const handlePress = useCallback(() => {
    if (!currentItem || leaving) return;
    if (currentItem.kind === "achievement") {
      router.navigate({
        pathname: "/achievements",
        params: { highlight: currentItem.achievement.id },
      });
    }
    leave();
  }, [currentItem, leave, leaving]);

  const dismiss = useCallback(() => {
    if (!currentItem || leaving) return;
    leave();
  }, [currentItem, leave, leaving]);

  return [
    {
      current,
      currentItem,
      queued: Math.max(queue.length - 1, 0),
      leaving,
    },
    { handlePress, dismiss },
  ];
}
