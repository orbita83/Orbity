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
   * com a estrela de cada uma (RF-0017 CA-02) e avisa quem assina. Devolve as desbloqueadas agora.
   * Nunca lança: uma falha devolve `[]`, para não desfazer a ação que disparou a verificação (D9).
   */
  checkAfterAction(context: AchievementActionContext): Promise<AchievementDefinition[]>;
  /** Mesma verificação, sem aviso: libera o progresso de quem vem da 0.1.0 (D4). */
  syncSilently(): Promise<void>;
  getUnlockedCount(): Promise<number>;
  /** Assina os avisos de desbloqueio para o toast global (D10). */
  subscribeUnlocked(listener: AchievementUnlockedListener): () => void;
}
