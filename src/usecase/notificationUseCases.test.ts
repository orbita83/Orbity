import { NotificationServiceError } from "@/model/errors";
import type { INotificationService, ScheduleNotificationInput } from "@/model/services/iNotificationService";
import { NotificationUseCases } from "@/usecase/notificationUseCases";
import { FakeNotificationService } from "../../tests/fixtures/fakeNotificationService";

describe("NotificationUseCases", () => {
  it("configura a apresentação em primeiro plano no serviço de notificações", () => {
    const notifications = new FakeNotificationService();
    const useCases = new NotificationUseCases(notifications);

    useCases.startForegroundPresentation();

    expect(notifications.foregroundPresentationCalls).toBe(1);
  });

  it("não propaga falha do serviço ao configurar a apresentação", () => {
    const notifications = new FakeNotificationService();
    const failing: INotificationService = Object.assign(Object.create(notifications), {
      configureForegroundPresentation: () => {
        throw new NotificationServiceError("falha nativa");
      },
    });
    const useCases = new NotificationUseCases(failing);

    expect(() => useCases.startForegroundPresentation()).not.toThrow();
  });

  it("não faz nada sem serviço de notificações ou sem suporte à apresentação", () => {
    expect(() => new NotificationUseCases().startForegroundPresentation()).not.toThrow();

    const withoutSupport: INotificationService = {
      getPermissionStatus: async () => "granted",
      requestPermission: async () => "granted",
      schedule: async () => undefined,
      cancel: async () => undefined,
      listScheduled: async () => [],
    };
    expect(() => new NotificationUseCases(withoutSupport).startForegroundPresentation()).not.toThrow();
  });

  it("repassa só o toque em lembretes de tarefa e para de escutar ao encerrar (RF-0021 CA-06)", () => {
    const notifications = new FakeNotificationService();
    const useCases = new NotificationUseCases(notifications);
    const pressedIds: (string | undefined)[] = [];

    const unsubscribe = useCases.onTaskReminderPress((taskId) => {
      pressedIds.push(taskId);
    });
    notifications.emitNotificationResponse({ route: "/tasks", taskId: "t-1" });
    notifications.emitNotificationResponse({ route: "/focus-session" });
    unsubscribe();
    notifications.emitNotificationResponse({ route: "/tasks", taskId: "ignorada" });

    expect(pressedIds).toEqual(["t-1"]);
  });

  it("trata o toque de tarefa que abriu o app e deixa os de outras rotas para outro ouvinte (#270)", () => {
    const notifications = new FakeNotificationService();
    const useCases = new NotificationUseCases(notifications);

    notifications.setLaunchResponse({ route: "/focus-session" });
    const ignored: (string | undefined)[] = [];
    useCases.onTaskReminderPress((taskId) => {
      ignored.push(taskId);
    })();
    expect(ignored).toEqual([]);

    notifications.setLaunchResponse({ route: "/tasks", taskId: "t-9" });
    const pressedIds: (string | undefined)[] = [];
    useCases.onTaskReminderPress((taskId) => {
      pressedIds.push(taskId);
    })();
    // Já tratada: o próximo ouvinte não recebe a mesma resposta de novo.
    useCases.onTaskReminderPress((taskId) => {
      pressedIds.push(taskId);
    })();

    expect(pressedIds).toEqual(["t-9"]);
  });

  it("não escuta nada sem serviço de notificações", () => {
    const unsubscribe = new NotificationUseCases().onTaskReminderPress(() => undefined);

    expect(() => unsubscribe()).not.toThrow();
  });

  describe("alarmes exatos (#293)", () => {
    const NOW = "2026-11-29T09:00:00-03:00";
    const clock = { now: () => NOW, todayLocal: jest.fn() };

    const scheduleReminder = (notifications: FakeNotificationService, id: string, triggerAt: string) =>
      notifications.schedule({ id, title: "Hora de estudar", body: "Revisar SOLID", triggerAt, data: { route: "/tasks" } });

    it("convida a permitir alarmes exatos só com notificações permitidas e alarmes exatos negados", async () => {
      const notifications = new FakeNotificationService("granted");
      const useCases = new NotificationUseCases(notifications, clock);

      notifications.exactSchedulingStatus = "denied";
      expect(await useCases.shouldAskForExactReminders()).toBe(true);

      notifications.exactSchedulingStatus = "granted";
      expect(await useCases.shouldAskForExactReminders()).toBe(false);

      notifications.exactSchedulingStatus = "not-required";
      expect(await useCases.shouldAskForExactReminders()).toBe(false);

      notifications.exactSchedulingStatus = "denied";
      notifications.setPermissionStatus("denied");
      expect(await useCases.shouldAskForExactReminders()).toBe(false);
    });

    it("não convida nem propaga falha quando o serviço falha ou não informa a permissão", async () => {
      const notifications = new FakeNotificationService("granted");
      const failing: INotificationService = Object.assign(Object.create(notifications), {
        getExactSchedulingStatus: async () => {
          throw new NotificationServiceError("falha nativa");
        },
        openExactSchedulingSettings: async () => {
          throw new NotificationServiceError("falha nativa");
        },
      });

      await expect(new NotificationUseCases(failing, clock).shouldAskForExactReminders()).resolves.toBe(false);
      await expect(new NotificationUseCases(failing, clock).openExactReminderSettings()).resolves.toBeUndefined();
      await expect(new NotificationUseCases().shouldAskForExactReminders()).resolves.toBe(false);
      await expect(new NotificationUseCases(failing, clock).refreshExactReminders()).resolves.toBeUndefined();
    });

    it("abre a tela de alarmes e lembretes do sistema", async () => {
      const notifications = new FakeNotificationService();
      await new NotificationUseCases(notifications, clock).openExactReminderSettings();

      expect(notifications.exactSchedulingSettingsOpened).toBe(1);
    });

    it("reagenda na primeira conferência só os lembretes futuros, preservando os dados", async () => {
      const notifications = new FakeNotificationService();
      notifications.exactSchedulingStatus = "denied";
      await scheduleReminder(notifications, "task-reminder:futura", "2026-11-29T10:00:00-03:00");
      await scheduleReminder(notifications, "task-reminder:passada", "2026-11-29T08:00:00-03:00");
      await notifications.schedule({ id: "focus-cycle-end", title: "Ciclo", body: "Fim", triggerAt: "2026-11-29T09:05:00-03:00" });
      notifications.scheduleCalls = 0;

      await new NotificationUseCases(notifications, clock).refreshExactReminders();

      expect(notifications.scheduleCalls).toBe(2);
      expect(await notifications.listScheduled()).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: "task-reminder:futura", data: { route: "/tasks" } }),
          expect.objectContaining({ id: "focus-cycle-end" }),
        ]),
      );
    });

    it("só reagenda de novo quando a permissão muda", async () => {
      const notifications = new FakeNotificationService();
      notifications.exactSchedulingStatus = "denied";
      await scheduleReminder(notifications, "task-reminder:futura", "2026-11-29T10:00:00-03:00");
      const useCases = new NotificationUseCases(notifications, clock);
      await useCases.refreshExactReminders();
      notifications.scheduleCalls = 0;

      await useCases.refreshExactReminders();
      expect(notifications.scheduleCalls).toBe(0);

      notifications.exactSchedulingStatus = "granted";
      await useCases.refreshExactReminders();
      expect(notifications.scheduleCalls).toBe(1);

      notifications.exactSchedulingStatus = "denied";
      await useCases.refreshExactReminders();
      expect(notifications.scheduleCalls).toBe(2);
    });

    it("tenta de novo na próxima volta ao app se a conferência falhar ao listar os lembretes", async () => {
      const notifications = new FakeNotificationService();
      notifications.exactSchedulingStatus = "denied";
      await scheduleReminder(notifications, "task-reminder:futura", "2026-11-29T10:00:00-03:00");
      let rescheduled = 0;
      let failListing = true;
      const flaky: INotificationService = Object.assign(Object.create(notifications), {
        schedule: async (input: ScheduleNotificationInput) => {
          rescheduled += 1;
          return notifications.schedule(input);
        },
        listScheduled: async () => {
          if (failListing) {
            throw new NotificationServiceError("falha nativa");
          }
          return notifications.listScheduled();
        },
      });
      const useCases = new NotificationUseCases(flaky, clock);

      await useCases.refreshExactReminders();
      expect(rescheduled).toBe(0);

      failListing = false;
      await useCases.refreshExactReminders();
      expect(rescheduled).toBe(1);
    });

    it("não reagenda quando a plataforma não exige a permissão", async () => {
      const notifications = new FakeNotificationService();
      await scheduleReminder(notifications, "task-reminder:futura", "2026-11-29T10:00:00-03:00");
      notifications.scheduleCalls = 0;

      await new NotificationUseCases(notifications, clock).refreshExactReminders();

      expect(notifications.scheduleCalls).toBe(0);
    });

    it("não reagenda em paralelo quando o app volta ao primeiro plano várias vezes seguidas", async () => {
      const notifications = new FakeNotificationService();
      notifications.exactSchedulingStatus = "denied";
      await scheduleReminder(notifications, "task-reminder:futura", "2026-11-29T10:00:00-03:00");
      notifications.scheduleCalls = 0;
      const useCases = new NotificationUseCases(notifications, clock);

      await Promise.all([useCases.refreshExactReminders(), useCases.refreshExactReminders()]);

      expect(notifications.scheduleCalls).toBe(1);
    });
  });
});
