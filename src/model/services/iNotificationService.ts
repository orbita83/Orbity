export type NotificationPermissionStatus = "granted" | "denied" | "undetermined";

/**
 * Se o sistema deixa os lembretes dispararem no horário exato (RN-0011, ADR-0004).
 * - `granted`: o estudante permitiu alarmes exatos;
 * - `denied`: o sistema pode adiar o lembrete por alguns minutos;
 * - `not-required`: a plataforma não exige permissão (ex.: Android anterior ao 12) ou não informa.
 */
export type ExactSchedulingStatus = "granted" | "denied" | "not-required";

export type ScheduleNotificationInput = {
  /** Identificador lógico determinístico do lembrete (ex.: "task-reminder:123" ou "focus-cycle-end"). */
  readonly id: string;
  readonly title: string;
  readonly body: string;
  /** Data e hora do disparo em ISO-8601 com deslocamento local (ex.: "2026-11-22T18:30:00-03:00"). */
  readonly triggerAt: string;
  /** Metadados opcionais puros do domínio (ex.: `{ route: "/tasks", taskId: "123" }`). */
  readonly data?: Readonly<Record<string, string>>;
};

export type ScheduledNotification = {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly triggerAt: string;
  readonly data?: Readonly<Record<string, string>>;
};

/**
 * Contrato puro de notificações locais do domínio (ADR-0002).
 * Nenhum tipo ou constante do `expo-notifications` atravessa esta fronteira.
 */
export interface INotificationService {
  /** Consulta o estado atual da permissão de notificações sem abrir o diálogo do sistema. */
  getPermissionStatus(): Promise<NotificationPermissionStatus>;
  /**
   * Solicita a permissão ao estudante no momento contextual (nunca na primeira abertura do app). `onPrompt` é
   * chamado logo antes de abrir o diálogo do sistema, e não é chamado se ele não for necessário.
   */
  requestPermission(onPrompt?: () => void): Promise<NotificationPermissionStatus>;
  /** Agenda (ou substitui, se já existir com o mesmo `id`) um lembrete local para a data e hora informadas. */
  schedule(input: ScheduleNotificationInput): Promise<void>;
  /** Cancela um lembrete agendado pelo seu identificador lógico. Não falha se não existir. */
  cancel(id: string): Promise<void>;
  /** Lista todos os lembretes atualmente agendados para reconciliação. */
  listScheduled(): Promise<ScheduledNotification[]>;
  /**
   * Faz os lembretes aparecerem (banner e central de notificações) também com o app em primeiro plano.
   * Chamado na inicialização do app; idempotente.
   */
  configureForegroundPresentation?(): void;
  /**
   * Escuta o toque do estudante em uma notificação entregue, repassando seus metadados puros (`data`).
   * Também entrega a resposta que abriu o app (início a frio), e cada resposta é entregue uma única vez.
   * O ouvinte retorna `true` quando tratou a resposta; enquanto nenhum ouvinte tratar uma resposta (por exemplo,
   * a que abriu o app, ou uma que chegou antes de o seu ouvinte assinar), ela é oferecida a cada novo ouvinte registrado.
   */
  onNotificationResponse?(listener: (data: Readonly<Record<string, string>>) => boolean | void): () => void;
  /** Consulta, sem abrir nada, se os lembretes podem disparar no horário exato. */
  getExactSchedulingStatus?(): Promise<ExactSchedulingStatus>;
  /**
   * Abre a tela do sistema em que o estudante permite alarmes exatos ao Orbity.
   * A escolha é percebida depois, quando o app volta ao primeiro plano.
   */
  openExactSchedulingSettings?(): Promise<void>;
}
