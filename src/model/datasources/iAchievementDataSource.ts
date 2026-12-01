import type { LocalDate } from "@/model/entities/localDate";
import type { UnlockedAchievement } from "@/model/entities/achievement";

/**
 * Contrato de persistência das conquistas alcançadas (RN-0005, issue #216).
 * Não possui operação de remoção: conquistas nunca são retiradas (RN-0003).
 */
export interface IAchievementDataSource {
  /** Lista as conquistas registradas, em ordem de desbloqueio. */
  listUnlocked(): Promise<UnlockedAchievement[]>;
  /** Registra a conquista de forma idempotente pelo id. Retorna `true` se foi registrada agora. */
  unlockIfNew(achievement: UnlockedAchievement): Promise<boolean>;
  /** Soma uma tarefa concluída no dia local e devolve o total do dia (conquistas.md D14). */
  incrementTaskCompletions(date: LocalDate): Promise<number>;
  /** Total de tarefas concluídas registradas no dia local. */
  getTaskCompletions(date: LocalDate): Promise<number>;
}
