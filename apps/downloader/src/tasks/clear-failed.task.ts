import { PrismaService } from "@aksai/database";
import { TTL_1_HOUR } from "../common/constants/ttl.constant";
import { MAX_ATTEMPTS } from "../common/constants/global.contant";

export const clearFailedTasks = async () => {
  const db = new PrismaService();

  try {
    await db.$connect();

    const staleBefore = new Date(Date.now() - TTL_1_HOUR);

    const result = await db.downloadQueue.deleteMany({
      where: {
        OR: [
          {
            status: "FAILED",
            attempts: {
              gte: MAX_ATTEMPTS,
            },
          },
          {
            status: "PROCESSING",
            createdAt: {
              lt: staleBefore,
            },
          },
        ],
      },
    });

    if (result.count > 0) {
      console.log(`Cleared ${result.count} download queue tasks`);
    }
  } catch (error) {
    console.error("Failed to clear download tasks:", error);
  } finally {
    await db.$disconnect();
  }
};
