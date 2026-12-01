import type { IOnboardingDataSource } from "@/model/datasources/iOnboardingDataSource";

export type OnboardingDataSourceHarness = {
  dataSource: IOnboardingDataSource;
  reopen?: () => Promise<IOnboardingDataSource>;
  cleanup?: () => void;
};

/** Suíte de contrato que toda implementação de IOnboardingDataSource deve cumprir. */
export function describeOnboardingDataSourceContract(
  name: string,
  factory: () => Promise<OnboardingDataSourceHarness>,
): void {
  describe(`${name} (contrato IOnboardingDataSource)`, () => {
    let harness: OnboardingDataSourceHarness;

    beforeEach(async () => {
      harness = await factory();
    });

    afterEach(() => {
      harness.cleanup?.();
    });

    it("começa como não concluído", async () => {
      expect(await harness.dataSource.isCompleted()).toBe(false);
    });

    it("marca como concluído e mantém nas consultas seguintes", async () => {
      await harness.dataSource.markCompleted();

      expect(await harness.dataSource.isCompleted()).toBe(true);
      expect(await harness.dataSource.isCompleted()).toBe(true);
    });

    it("marcar de novo não falha nem desfaz", async () => {
      await harness.dataSource.markCompleted();
      await harness.dataSource.markCompleted();

      expect(await harness.dataSource.isCompleted()).toBe(true);
    });

    it("continua concluído depois de reabrir o app", async () => {
      if (!harness.reopen) return;
      await harness.dataSource.markCompleted();

      const reopened = await harness.reopen();

      expect(await reopened.isCompleted()).toBe(true);
    });
  });
}
