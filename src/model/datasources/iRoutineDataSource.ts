import type { LocalDate } from "@/model/entities/localDate";
import type { Routine } from "@/model/entities/routine";
import type { Task } from "@/model/entities/task";

/** Mudanças nas tarefas de uma rotina editada (#137), gravadas junto com a rotina. */
export type RoutineTaskChanges = {
  readonly created: readonly Task[];
  readonly updated: readonly Task[];
  /** Saem da rotina, com as marcações delas. */
  readonly deletedIds: readonly string[];
  /** Marcações gravadas na mesma transação, como a de hoje de uma tarefa devolvida pelo "Desfazer" (#584). */
  readonly checks?: readonly { readonly taskId: string; readonly date: LocalDate }[];
};

/**
 * Persistência de rotinas, ocorrências e marcações por dia (rotinas.md, ADR-0001).
 * As tarefas da rotina são `Task` com `routineId`; só a criação e a edição delas passam por aqui, para
 * entrar na mesma transação da rotina. A leitura e a reordenação usam o `ITaskDataSource`.
 */
export interface IRoutineDataSource {
  /** Rotinas não excluídas, da mais antiga para a mais nova. */
  listActive(): Promise<Routine[]>;
  /** `null` quando não existe ou foi excluída. */
  findById(id: string): Promise<Routine | null>;
  /** Cria a rotina e as tarefas dela de uma vez: ou tudo, ou nada. */
  create(routine: Routine, tasks: readonly Task[]): Promise<void>;
  /** Atualiza a rotina e as tarefas dela de uma vez: ou tudo, ou nada (#137). */
  update(routine: Routine, changes: RoutineTaskChanges): Promise<void>;
  /** Fixa ou desafixa a rotina no topo do grupo dela na lista (#497). */
  setPinned(id: string, pinned: boolean, updatedAt: string): Promise<void>;
  /** Exclusão reversível (R7). */
  markDeleted(id: string, deletedAt: string): Promise<void>;
  restore(id: string): Promise<void>;

  /** Total de ocorrências de rotina concluídas em todos os dias (conquistas.md D11). */
  countCompletedOccurrences(): Promise<number>;
  /** Ids das rotinas com a ocorrência concluída nesta data. */
  listCompletedOn(date: LocalDate): Promise<string[]>;
  /** Datas em que a rotina teve a ocorrência concluída no intervalo [from, to], em ordem crescente (#498). */
  listCompletedDates(routineId: string, from: LocalDate, to: LocalDate): Promise<LocalDate[]>;
  /** Conclui a ocorrência e marca as tarefas, sem duplicar o que já existe (RN-0004, EC-0005). */
  completeOccurrence(routineId: string, date: LocalDate, taskIds: readonly string[], completedAt: string): Promise<void>;
  /** Reabre a ocorrência e desmarca as tarefas da data ("Desmarcar todos"). */
  reopenOccurrence(routineId: string, date: LocalDate): Promise<void>;

  /** Ids das tarefas marcadas nesta data. */
  listTaskChecks(routineId: string, date: LocalDate): Promise<string[]>;
  setTaskCheck(routineId: string, taskId: string, date: LocalDate, checked: boolean): Promise<void>;
}
