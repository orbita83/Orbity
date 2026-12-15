import type { Category } from "@/model/entities/category";
import type { LocalDate } from "@/model/entities/localDate";
import type { CreateTaskInput, Task, UpdateTaskInput } from "@/model/entities/task";
import type { NotificationPermissionStatus } from "@/model/services/iNotificationService";

/** Casos de uso da funcionalidade de Tarefas (ARCHITECTURE.md). */
export interface ITaskUseCases {
  listTasks(): Promise<Task[]>;
  /** Lista as categorias disponíveis no DataSource para o seletor e os cards de tarefas (issue #213). */
  listCategories(): Promise<Category[]>;
  /**
   * Busca uma tarefa avulsa pelo id, para editá-la.
   *
   * @throws {ValidationError} Caso a tarefa não exista ou seja de uma rotina.
   */
  getTask(id: string): Promise<Task>;
  /** Data local de hoje, referência das opções de data do formulário de tarefa. */
  todayLocal(): LocalDate;
  /** @throws {ValidationError} Com `field: "title"` quando o título está em branco. */
  createTask(input: CreateTaskInput): Promise<Task>;
  /** @throws {ValidationError} Com `field: "title"` quando o título está em branco. */
  updateTask(input: UpdateTaskInput): Promise<Task>;
  /** Responde logo depois de gravar; conquistas e lembrete seguem em fila (#398). */
  toggleTaskCompletion(id: string): Promise<Task>;
  /** Espera as conquistas e os lembretes em fila terminarem. Opcional para dublês de teste. */
  whenSideEffectsSettled?(): Promise<void>;
  /**
   * Espera as conclusões em andamento gravarem (inclusive as do widget, #282). Não espera os efeitos em fila.
   * Opcional para dublês de teste.
   */
  whenTogglesSettled?(): Promise<void>;
  togglePinTasks(ids: readonly string[]): Promise<Task[]>;
  deleteTasks(ids: readonly string[]): Promise<void>;
  /** Sincroniza os lembretes agendados no sistema com as tarefas avulsas abertas que possuem horário futuro (RF-0021, RN-0011). */
  reconcileScheduledReminders?(): Promise<void>;
  /**
   * Reconcilia os lembretes só se a permissão de notificações passou a valer desde a última consulta
   * (ex.: o estudante a ligou nas configurações). Barato quando nada mudou: só consulta a permissão.
   */
  reconcileRemindersIfPermissionGranted?(): Promise<void>;
  /**
   * Versão dos dados salvos (muda a cada gravação), para a lista pular a releitura quando nada mudou (#407).
   * `undefined` quando a composição não tem a versão: aí a lista relê sempre.
   */
  dataVersion?(): number | undefined;
  /** Consulta ou solicita permissão de notificações sem bloquear o salvamento da tarefa (RF-0021 CA-05). */
  ensureReminderPermission?(): Promise<NotificationPermissionStatus>;
}
