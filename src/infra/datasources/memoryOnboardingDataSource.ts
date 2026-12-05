import type { IOnboardingDataSource } from "@/model/datasources/iOnboardingDataSource";

/**
 * Adapter em memória do estado do onboarding, para testes e execução sem banco.
 */
export class MemoryOnboardingDataSource implements IOnboardingDataSource {
  constructor(private completed = false) {}

  async isCompleted(): Promise<boolean> {
    return this.completed;
  }

  async markCompleted(): Promise<void> {
    this.completed = true;
  }
}
