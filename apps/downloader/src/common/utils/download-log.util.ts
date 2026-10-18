import { DownloadQueue, DownloadStatus } from "@aksai/database";
import { claimTasks } from "../../dbQueries/claim-tasks.query";

export const downloadLogTask = (
  task: Awaited<ReturnType<typeof claimTasks>>[number],
  status: DownloadStatus,
) => {
  console.log(
    `[${new Date().toISOString()}] [${status}] { task: ${task.id} type: ${task.type} eid: ${task.trackEid} }`,
  );
};
