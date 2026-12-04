import type { IOnboardingDataSource } from "@/model/datasources/iOnboardingDataSource";
import type { IOnboardingUseCases } from "@/usecase/iOnboardingUseCases";

/**
 * Regra do onboarding: aparece uma única vez; concluir e pular têm o mesmo efeito (nada de cadastro obrigatório).
 */
export class OnboardingUseCases implements IOnboardingUseCases {
  constructor(private readonly onboarding: IOnboardingDataSource) {}

  async shouldShow(): Promise<boolean> {
    return !(await this.onboarding.isCompleted());
  }

  async complete(): Promise<void> {
    await this.onboarding.markCompleted();
  }
}
