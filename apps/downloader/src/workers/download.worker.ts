import cron from "node-cron";
import { downloadTask } from "../tasks/download.task";

cron.schedule("*/5 * * * * *", async () => {
  await downloadTask(5);
});
