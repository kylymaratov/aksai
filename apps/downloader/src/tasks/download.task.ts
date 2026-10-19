import { PrismaService } from "@aksai/database";
import { getCacheDirByName } from "../common/utils/cache-dir.util";
import { globalConfig } from "../common/constants/global.contant";
import { claimTasks } from "../dbQueries/claim-tasks.query";
import { processAudioTask, processClipTask } from "./proccess.task";

export const downloadTask = async (
  concurrency: number,
  type: "AUDIO" | "CLIP",
) => {
  const db = new PrismaService();
  const cacheDirPath = getCacheDirByName(globalConfig.APPNAME);

  try {
    await db.$connect();

    const tasks = await claimTasks(db, type);

    for (let i = 0; i < tasks.length; i += concurrency) {
      const batch = tasks.slice(i, i + concurrency);

      const processTask = type === "AUDIO" ? processAudioTask : processClipTask;

      await Promise.all(
        batch.map((task) => processTask(db, task, cacheDirPath)),
      );
    }
  } catch (error) {
    console.error("Download worker failed:", error);
  } finally {
    await db.$disconnect();
  }
};
