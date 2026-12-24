import type { Category } from "@/model/entities/category";
import type {
  CreateRoutineInput,
  RemovedRoutineTask,
  Routine,
  RoutineDetails,
  RoutineOverview,
  RoutineTaskRemoval,
  UpdateRoutineInput,
} from "@/model/entities/routine";
import type { DayChangeListener } from "@/model/services/iDayChangeService";
import type { NotificationPermissionStatus } from "@/model/services/iNotificationService";

/** Casos de uso de Rotinas (rotinas.md). O "hoje" é sempre a data local do relógio. */
export interface IRoutineUseCases {
  /** Rotinas não excluídas, com o estado de hoje (RF-0008). */
  listRoutines(): Promise<RoutineOverview[]>;
  /** Lista as categorias disponíveis no DataSource para o seletor de ícone e os cards de rotina (issue #213). */
  listCategories(): Promise<Category[]>;
  /** `null` quando a rotina não existe ou foi excluída. */
  getRoutine(id: string): Promise<RoutineDetails | null>;
  /** Cria a rotina e as tarefas dela (RF-0007, RF-0012). */
  createRoutine(input: CreateRoutineInput): Promise<Routine>;
  /** Duplica uma rotina existente com sufixo " (cópia)", sem levar marcações nem conclusão de hoje (#496). */
  duplicateRoutine(id: string): Promise<Routine>;
  /**
   * Edita a rotina e as tarefas dela (RF-0009, UC-0007, #137). Tarefas com `id` são mantidas, as
   * novas entram desmarcadas, e as ausentes saem com a marcação de hoje. A ocorrência e a sequência
   * não mudam. Pode ser feita em qualquer dia.
   */
  updateRoutine(input: UpdateRoutineInput): Promise<RoutineDetails>;
  /** Fixa ou desafixa a rotina no topo do grupo dela na lista (#497). */
  setPinned(id: string, pinned: boolean): Promise<Routine>;
  /** Exclusão reversível por `restoreRoutine` (RF-0010, R7). */
  deleteRoutine(id: string): Promise<void>;
  restoreRoutine(id: string): Promise<void>;
  /**
   * Conclui a ocorrência de hoje e marca as tarefas (RF-0011, RN-0004, RN-0002). Nas três ações da ocorrência,
   * `occurrenceDate` é a data que a tela mostrava (`RoutineOverview.occurrenceDate`): se já não for hoje, nada é
   * gravado e a ação rejeita com `DayChangedError` (#505). Sem ela, vale o hoje do relógio.
   */
  completeOccurrence(id: string, occurrenceDate?: string): Promise<RoutineDetails>;
  /** "Desmarcar todos": reabre a ocorrência de hoje sem apagar o dia da sequência (R4). */
  reopenOccurrence(id: string, occurrenceDate?: string): Promise<RoutineDetails>;
  /** Marca ou desmarca uma tarefa só hoje, sem registrar o dia nem reabrir a ocorrência (R3). */
  toggleRoutineTask(routineId: string, taskId: string, occurrenceDate?: string): Promise<RoutineDetails>;
  /** Adiciona uma tarefa no fim da rotina, desmarcada, em qualquer dia; não muda a ocorrência nem a sequência (R12, #504). */
  addRoutineTask(routineId: string, title: string): Promise<RoutineDetails>;
  /**
   * Tira uma tarefa da rotina, em qualquer dia, com a marcação dela (#584). As outras mantêm a ordem e a marcação de
   * hoje; a ocorrência e a sequência não mudam. Devolve o que `restoreRoutineTask` precisa para o "Desfazer".
   */
  removeRoutineTask(routineId: string, taskId: string): Promise<RoutineTaskRemoval>;
  /** "Desfazer" de `removeRoutineTask`: devolve a tarefa à posição dela e, se ainda for o mesmo dia, a marcação de hoje. */
  restoreRoutineTask(removed: RemovedRoutineTask): Promise<RoutineDetails>;
  /** Sobe a tarefa uma posição (alça do protótipo 3.2). */
  moveRoutineTaskUp(routineId: string, index: number): Promise<RoutineDetails>;
  /** Inscreve um ouvinte para recarregar as rotinas na virada do dia local (issue #210). */
  subscribeDayChange?(listener: DayChangeListener): () => void;
  /** Versão dos dados salvos e do dia local: igual à da última leitura, a lista não precisa ser relida (#467). */
  /** Deixa agendados os lembretes das rotinas para os próximos dias (#501). Nunca lança. */
  reconcileRoutineReminders?(): Promise<void>;
  /** Permissão de notificações antes de ligar um lembrete; pede só se ainda não foi decidida (#501). */
  ensureReminderPermission?(): Promise<NotificationPermissionStatus>;
  dataVersion?(): string | undefined;
}
