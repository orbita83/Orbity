import { router } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";
import { container, resolveUseCase } from "@/di/container";
import type { INotificationUseCases } from "@/usecase/iNotificationUseCases";

/** A raiz do app não tem estado próprio para apresentar (`RULES.md`, "Retorno da ViewModel"). */
export type AppLifecycleState = Record<never, never>;

/** A raiz só executa efeitos globais; não há ações disparadas pela interface. */
export type AppLifecycleActions = Record<never, never>;

/**
 * ViewModel dos efeitos globais do app (ADR-0003), montada uma vez pelo `AppLifecycle` no `_layout.tsx`.
 * Na inicialização, faz os lembretes aparecerem também com o app em primeiro plano (#269) e passa a abrir
 * a aba Tarefas ao tocar num lembrete de tarefa, a partir de qualquer tela e no início a frio (#270).
 * Também reagenda os lembretes futuros quando a permissão de alarmes exatos muda (#293): na inicialização e
 * sempre que o app volta ao primeiro plano, por exemplo depois de o estudante passar pela tela do sistema.
 * Por fim, redesenha os widgets da tela inicial (#282, ADR-0007) na abertura e sempre que o app vai para
 * o segundo plano, o que leva aos widgets tudo o que o estudante mudou com o app aberto.
 */
export function useAppLifecycleViewModel(
  notificationUseCases?: INotificationUseCases,
  refreshWidgets?: () => Promise<void>,
): [AppLifecycleState, AppLifecycleActions] {
  const useCases = resolveUseCase(notificationUseCases, container.useCases.notifications);

  useEffect(() => {
    if (!refreshWidgets) return;
    const refresh = () => {
      refreshWidgets().catch(() => {
        // Sem widget na tela ou launcher indisponível: o próximo ciclo do sistema redesenha.
      });
    };
    refresh();
    let active = true;
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "background") return;
      // Numa microtarefa, depois dos outros ouvintes deste evento: a tela do Modo Foco já pediu a pausa da saída
      // (#433), e a leitura do foco espera essa gravação; sem isso o widget mostrava o foco ainda correndo.
      // Não usa `setTimeout`: no Android os timers param com o app em segundo plano e o redesenho não acontecia.
      queueMicrotask(() => {
        if (active) refresh();
      });
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [refreshWidgets]);

  useEffect(() => {
    useCases.startForegroundPresentation();
    return useCases.onTaskReminderPress(() => {
      router.navigate("/tasks");
    });
  }, [useCases]);

  useEffect(() => {
    void useCases.refreshExactReminders();
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void useCases.refreshExactReminders();
      }
    });
    return () => {
      subscription.remove();
    };
  }, [useCases]);

  return [{}, {}];
}
