/**
 * Contrato puro de domínio para o estado do onboarding (F0): se o estudante já viu a apresentação.
 */
export interface IOnboardingDataSource {
  /**
   * Indica se o onboarding já foi concluído ou pulado neste aparelho.
   */
  isCompleted(): Promise<boolean>;

  /**
   * Registra que o onboarding foi concluído ou pulado. Chamar de novo não altera o resultado.
   */
  markCompleted(): Promise<void>;
}
