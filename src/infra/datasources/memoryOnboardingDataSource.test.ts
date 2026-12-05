import { MemoryOnboardingDataSource } from "./memoryOnboardingDataSource";
import { describeOnboardingDataSourceContract } from "./onboardingDataSource.contract";

describeOnboardingDataSourceContract("MemoryOnboardingDataSource", async () => ({
  dataSource: new MemoryOnboardingDataSource(),
}));

describe("MemoryOnboardingDataSource", () => {
  it("aceita começar já concluído", async () => {
    expect(await new MemoryOnboardingDataSource(true).isCompleted()).toBe(true);
  });
});
