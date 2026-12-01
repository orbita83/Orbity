import { describeAchievementDataSourceContract } from "@/infra/datasources/achievementDataSource.contract";
import { MemoryAchievementDataSource } from "@/infra/datasources/memoryAchievementDataSource";

describeAchievementDataSourceContract("MemoryAchievementDataSource", async () => ({
  dataSource: new MemoryAchievementDataSource(),
}));
