import { MemoryOnboardingDataSource } from "@/infra/datasources/memoryOnboardingDataSource";
import { DataSourceError } from "@/model/errors";
import { OnboardingUseCases } from "./onboardingUseCases";

describe("OnboardingUseCases", () => {
  it("mostra o onboarding na primeira abertura", async () => {
    const useCases = new OnboardingUseCases(new MemoryOnboardingDataSource());

    expect(await useCases.shouldShow()).toBe(true);
  });

  it("não mostra de novo depois de concluído ou pulado", async () => {
    const useCases = new OnboardingUseCases(new MemoryOnboardingDataSource());

    await useCases.complete();

    expect(await useCases.shouldShow()).toBe(false);
  });

  it("propaga a falha do DataSource", async () => {
    const failing = {
      isCompleted: jest.fn().mockRejectedValue(new DataSourceError()),
      markCompleted: jest.fn().mockRejectedValue(new DataSourceError()),
    };
    const useCases = new OnboardingUseCases(failing);

    await expect(useCases.shouldShow()).rejects.toBeInstanceOf(DataSourceError);
    await expect(useCases.complete()).rejects.toBeInstanceOf(DataSourceError);
  });
});
