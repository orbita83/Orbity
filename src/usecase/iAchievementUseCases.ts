import type {
  AchievementActionContext,
  AchievementDefinition,
  AchievementProgress,
} from "@/model/entities/achievement";
import type { AchievementUnlockedListener } from "@/model/services/iAchievementEvents";

export interface IAchievementUseCases {
  /** Catálogo com o estado e o progresso atuais (inclui as secretas; quem apresenta decide ocultá-las). */
  listAchievements(): Promise<AchievementProgress[]>;
  /**
   * Verifica as conquistas logo depois de uma ação do estudante (conquistas.md D1), registra as novas
   * e avisa quem assina. Devolve as desbloqueadas agora. As estrelas de cada uma ficam para coletar
   * (`collectStars`). Nunca lança: uma falha devolve `[]`, para não desfazer a ação (D9).
   */
  checkAfterAction(context: AchievementActionContext): Promise<AchievementDefinition[]>;
  /**
   * Coleta as estrelas que faltam de uma conquista desbloqueada (RF-0017 CA-02, ODS 1.4) e toca o som
   * de moeda. Devolve quantas estrelas entraram agora (0 se já estavam coletadas ou se está bloqueada).
   */
  collectStars(achievementId: string): Promise<number>;
  /** Coleta de uma vez as estrelas pendentes de todas as conquistas desbloqueadas. */
  collectAllStars(): Promise<number>;
  /** Mesma verificação, sem aviso: libera o progresso de quem vem da 0.1.0 (D4). */
  syncSilently(): Promise<void>;
  getUnlockedCount(): Promise<number>;
  /** Assina os avisos de desbloqueio para o toast global (D10). */
  subscribeUnlocked(listener: AchievementUnlockedListener): () => void;
}
