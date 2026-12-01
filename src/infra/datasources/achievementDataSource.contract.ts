import type { UnlockedAchievement } from "@/model/entities/achievement";
import { LocalDate } from "@/model/entities/localDate";
import type { IAchievementDataSource } from "@/model/datasources/iAchievementDataSource";

export type AchievementDataSourceHarness = {
  dataSource: IAchievementDataSource;
  reopen?: () => Promise<IAchievementDataSource>;
  cleanup?: () => void;
};

const unlocked = (achievementId: string, date: string, at: string): UnlockedAchievement => ({
  achievementId,
  unlockedAt: at,
  unlockedDate: LocalDate.parse(date),
});

/** Suíte de contrato que toda implementação de IAchievementDataSource deve cumprir (issue #216). */
export function describeAchievementDataSourceContract(
  name: string,
  factory: () => Promise<AchievementDataSourceHarness>,
): void {
  describe(`${name} (contrato IAchievementDataSource)`, () => {
    let harness: AchievementDataSourceHarness;

    beforeEach(async () => {
      harness = await factory();
    });

    afterEach(() => {
      harness.cleanup?.();
    });

    it("começa sem conquistas registradas", async () => {
      expect(await harness.dataSource.listUnlocked()).toEqual([]);
    });

    it("RN-0005: registrar a mesma conquista duas vezes é idempotente pelo id", async () => {
      const first = unlocked("first-task", "2026-12-01", "2026-12-01T10:00:00-03:00");
      expect(await harness.dataSource.unlockIfNew(first)).toBe(true);
      expect(
        await harness.dataSource.unlockIfNew(unlocked("first-task", "2026-12-02", "2026-12-02T10:00:00-03:00")),
      ).toBe(false);
      expect(await harness.dataSource.listUnlocked()).toEqual([first]);
    });

    it("lista em ordem de desbloqueio", async () => {
      await harness.dataSource.unlockIfNew(unlocked("streak-3", "2026-12-03", "2026-12-03T09:00:00-03:00"));
      await harness.dataSource.unlockIfNew(unlocked("first-task", "2026-12-01", "2026-12-01T09:00:00-03:00"));
      await harness.dataSource.unlockIfNew(unlocked("stars-5", "2026-12-01", "2026-12-01T09:00:00-03:00"));

      expect((await harness.dataSource.listUnlocked()).map((item) => item.achievementId)).toEqual([
        "first-task",
        "stars-5",
        "streak-3",
      ]);
    });

    it("conta as tarefas concluídas por dia local", async () => {
      const monday = LocalDate.parse("2026-11-30");
      const tuesday = LocalDate.parse("2026-12-01");
      expect(await harness.dataSource.getTaskCompletions(monday)).toBe(0);
      expect(await harness.dataSource.incrementTaskCompletions(monday)).toBe(1);
      expect(await harness.dataSource.incrementTaskCompletions(monday)).toBe(2);
      expect(await harness.dataSource.incrementTaskCompletions(tuesday)).toBe(1);
      expect(await harness.dataSource.getTaskCompletions(monday)).toBe(2);
    });

    it("as conquistas e as contagens permanecem salvas depois de reabrir", async () => {
      if (!harness.reopen) return;
      const item = unlocked("first-task", "2026-12-01", "2026-12-01T10:00:00-03:00");
      await harness.dataSource.unlockIfNew(item);
      await harness.dataSource.incrementTaskCompletions(LocalDate.parse("2026-12-01"));

      const reopened = await harness.reopen();
      expect(await reopened.listUnlocked()).toEqual([item]);
      expect(await reopened.getTaskCompletions(LocalDate.parse("2026-12-01"))).toBe(1);
    });
  });
}
