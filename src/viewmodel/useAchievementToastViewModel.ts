import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { container, resolveUseCase } from "@/di/container";
import type { AchievementDefinition } from "@/model/entities/achievement";
import type { IAchievementUseCases } from "@/usecase/iAchievementUseCases";

export type AchievementToastTiming = {
  /** Tempo visível de cada aviso (`motion.toast.visible`). */
  visibleMs: number;
  /** Tempo da saída antes do próximo aviso (`motion.duration.medium`). */
  exitMs: number;
};

export type AchievementToastState = {
  /** Conquista em exibição, ou `null` sem aviso. */
  current: AchievementDefinition | null;
  /** Quantos avisos esperam na fila depois do atual. */
  queued: number;
  /** O aviso atual está saindo: a View anima a saída. */
  leaving: boolean;
};

export type AchievementToastActions = {
  /** Toque no aviso: abre a tela Conquistas com a conquista em destaque e dispensa o aviso. */
  handlePress: () => void;
};

/**
 * Aviso global de conquista desbloqueada (conquistas.md D5 e D10). Assina os desbloqueios, mostra um
 * por vez em fila e, na montagem, libera em silêncio o progresso de quem vem da 0.1.0 (D4).
 */
export function useAchievementToastViewModel(
  timing: AchievementToastTiming,
  achievementUseCases?: IAchievementUseCases,
): [AchievementToastState, AchievementToastActions] {
  const useCases = resolveUseCase(achievementUseCases, container.useCases.achievements);
  const [queue, setQueue] = useState<readonly AchievementDefinition[]>([]);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const current = queue[0] ?? null;

  useEffect(() => {
    const unsubscribe = useCases.subscribeUnlocked((unlocked) => {
      setQueue((previous) => [...previous, ...unlocked]);
    });
    void useCases.syncSilently().catch(() => undefined);
    return unsubscribe;
  }, [useCases]);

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
    if (!current) return undefined;
    timer.current = setTimeout(leave, timing.visibleMs);
    return clearTimer;
  }, [current, leave, timing.visibleMs]);

  const handlePress = useCallback(() => {
    if (!current || leaving) return;
    router.navigate({ pathname: "/achievements", params: { highlight: current.id } });
    leave();
  }, [current, leave, leaving]);

  return [{ current, queued: Math.max(queue.length - 1, 0), leaving }, { handlePress }];
}
