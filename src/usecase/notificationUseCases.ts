import { ROUTINE_REMINDER_ROUTE } from "@/model/entities/routine";
import { TASK_REMINDER_ROUTE } from "@/model/entities/task";
import type { IClockService } from "@/model/services/iClockService";
import type { ExactSchedulingStatus, INotificationService } from "@/model/services/iNotificationService";
import type { INotificationUseCases } from "@/usecase/iNotificationUseCases";

export class NotificationUseCases implements INotificationUseCases {
  /** Último estado conhecido da permissão de alarmes exatos nesta execução do app. */
  private lastExactStatus: ExactSchedulingStatus | undefined;
  private refreshInFlight: Promise<void> | undefined;

  constructor(
    private readonly notificationService?: INotificationService,
    private readonly clock?: IClockService,
  ) {}

  startForegroundPresentation(): void {
    try {
      this.notificationService?.configureForegroundPresentation?.();
    } catch {
      // Sem o handler o lembrete ainda aparece com o app em segundo plano; nada a mostrar ao estudante.
    }
  }

  onTaskReminderPress(onPress: (taskId?: string) => void): () => void {
    if (!this.notificationService?.onNotificationResponse) {
      return () => undefined;
    }
    return this.notificationService.onNotificationResponse((data) => {
      if (data.route !== TASK_REMINDER_ROUTE) {
        // Não é um lembrete de tarefa: fica para outro ouvinte (ex.: o fim de ciclo do Modo Foco).
        return false;
      }
      onPress(data.taskId);
      return true;
    });
  }

  onRoutineReminderPress(onPress: (routineId: string) => void): () => void {
    if (!this.notificationService?.onNotificationResponse) {
      return () => undefined;
    }
    return this.notificationService.onNotificationResponse((data) => {
      if (data.route !== ROUTINE_REMINDER_ROUTE || !data.routineId) {
        return false;
      }
      onPress(data.routineId);
      return true;
    });
  }

  async shouldAskForExactReminders(): Promise<boolean> {
    const service = this.notificationService;
    if (!service?.getExactSchedulingStatus) {
      return false;
    }
    try {
      // Sem notificações permitidas, não há lembrete para chegar na hora: o convite não faria sentido.
      if ((await service.getPermissionStatus()) !== "granted") {
        return false;
      }
      return (await service.getExactSchedulingStatus()) === "denied";
    } catch {
      return false;
    }
  }

  async openExactReminderSettings(): Promise<void> {
    try {
      await this.notificationService?.openExactSchedulingSettings?.();
    } catch {
      // Sem a tela do sistema, o lembrete continua chegando no horário aproximado.
    }
  }

  refreshExactReminders(): Promise<void> {
    // Voltar ao primeiro plano várias vezes seguidas não reagenda em paralelo.
    this.refreshInFlight ??= this.refreshExactRemindersOnce().finally(() => {
      this.refreshInFlight = undefined;
    });
    return this.refreshInFlight;
  }

  private async refreshExactRemindersOnce(): Promise<void> {
    const service = this.notificationService;
    if (!service?.getExactSchedulingStatus || !this.clock) {
      return;
    }
    try {
      const status = await service.getExactSchedulingStatus();
      if (status === "not-required") {
        this.lastExactStatus = status;
        return;
      }
      if (this.lastExactStatus === status) {
        return;
      }
      // Na primeira chamada (`lastExactStatus` indefinido) o estado anterior é desconhecido: revogar a permissão
      // encerra o app e apaga os alarmes exatos, então os lembretes futuros são sempre reagendados.
      await this.rescheduleFutureReminders(service, this.clock);
      // Só registra o estado depois de reagendar: se `listScheduled()` falhar, a próxima volta ao primeiro plano tenta de novo.
      this.lastExactStatus = status;
    } catch {
      // Uma falha aqui só mantém os lembretes como estavam; nada a mostrar ao estudante.
    }
  }

  private async rescheduleFutureReminders(service: INotificationService, clock: IClockService): Promise<void> {
    const nowMs = Date.parse(clock.now());
    const scheduled = await service.listScheduled();
    for (const item of scheduled) {
      const triggerMs = Date.parse(item.triggerAt);
      if (Number.isNaN(triggerMs) || triggerMs <= nowMs) {
        continue;
      }
      try {
        // Agendar com o mesmo `id` substitui o alarme, que passa a usar a permissão atual.
        await service.schedule({
          id: item.id,
          title: item.title,
          body: item.body,
          triggerAt: item.triggerAt,
          ...(item.data ? { data: item.data } : {}),
        });
      } catch {
        // Um lembrete que falhar não impede reagendar os demais.
      }
    }
  }
}
