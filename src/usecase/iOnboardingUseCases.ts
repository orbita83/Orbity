/**
 * Contrato público dos casos de uso do onboarding (F0).
 */
export interface IOnboardingUseCases {
  /**
   * Indica se a apresentação deve aparecer: só na primeira abertura do app.
   */
  shouldShow(): Promise<boolean>;

  /**
   * Registra que o estudante concluiu ou pulou a apresentação, para ela não aparecer de novo.
   */
  complete(): Promise<void>;
}
